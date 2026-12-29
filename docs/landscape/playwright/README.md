# Playwright MCP and Playwright CLI

## In short

Playwright is Microsoft's browser automation library. Two small packages open it to AI agents: an MCP server (`@playwright/mcp`) and a command line (`playwright-cli`, package `@playwright/cli`). Both use the same tools underneath, so this file treats them as one tool with two entrances.

- **Licence and price:** Apache-2.0, free ([MCP licence](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/LICENSE), [CLI licence](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/LICENSE)).
- **Versions read:** MCP 0.0.88 and CLI 0.1.27, both released 2026-12-17 ([MCP release](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.88), [CLI release](https://github.com/microsoft/playwright-cli/releases/tag/v0.1.27)). Source read on 2026-12-29 at commit `602ecb8` of `microsoft/playwright`.
- **Most useful for chrome-control:** the reply after an action holds only the changed lines, and the full page goes to a file. The browser extension gives each agent its own tabs in the user's signed-in browser.
- **Main warning:** Playwright MCP still waits a fixed 500 ms after an action such as a click. It is not a model of a wait-free design.

## How it works

**The parts.** An agent calls an MCP tool or runs a shell command. The CLI sends the command over a local socket to a background process, one for each session. That process calls the same tool code as the MCP server ([daemon.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/cli-daemon/daemon.ts)). Playwright then drives Chromium, Firefox or WebKit.

**Why there are two entrances.** Microsoft says that coding agents increasingly prefer a command line with a skill, because it avoids loading large tool schemas and long accessibility trees into the context. It keeps MCP for agent loops that need persistent state and repeated reasoning about the page ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)). It publishes no number for this claim; see "Speed and tokens".

**What the agent sees.** A snapshot is the accessibility tree as indented text. Each element that can be used has a short reference such as `e15`. The agent passes the reference, a CSS selector or a Playwright locator to the next command ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)).

**One click, step by step:**

1. The tool finds the element by its reference.
2. Playwright checks that the element is ready. For a click it must be one element, visible, enabled, not inert, stable, and the real target at the click point. "Stable" means the same box for two animation frames in a row ([auto-waiting guide](https://playwright.dev/docs/actionability)).
3. If a check fails, it tries again. The pauses between tries are 0, 20, 100, 100 and then 500 ms, until the time limit ([dom.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/server/dom.ts)). The MCP and CLI limit is 5 seconds for an action ([MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md)).
4. It scrolls the element into view and sends the click. During the click it checks again that no other element catches it, and tries again if one does ([dom.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/server/dom.ts)).
5. The tool waits for the page to settle, then takes a new snapshot.

**How it decides that the page has settled.** The rule is in one short function, [`waitForCompletion`](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/utils.ts):

1. Record every request that starts during the action.
2. Wait a fixed time, 500 ms by default (`--timeout-settle`).
3. If a request was a navigation, wait for the `load` event, at most 10 seconds, and stop there.
4. If not, wait for the recorded requests, at most 5 seconds. Page code and data requests must finish. Images and others need only a response.
5. If there was any request, wait the fixed time once more.

So a click costs at least 500 ms, and at least one second when it causes a request without a navigation. The function does not say when a limit ended the wait. `fill` without submit and `hover` do not use this wait ([keyboard.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/keyboard.ts), [snapshot.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/snapshot.ts)).

**Opening an address** waits for `domcontentloaded`, then at most 5 more seconds for `load`; the source says that the page can already be used at that point ([tab.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/tab.ts)).

**How output is kept small** ([response.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/response.ts), [find.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/find.ts)):

- After an action, the full snapshot goes to a file. The reply gives the path, the number of lines and the number of characters.
- Snapshots have revision names such as `r1`. The reply adds "Snapshot changes since r1" with `+` and `-` lines. If nothing changed, it says `None`.
- The change list is left out when it is over 4,000 characters or not shorter than the snapshot.
- `find` returns matching lines with three lines of context and their parents. `--max-results` limits the matches and the reply still gives the total.
- `snapshot --depth=N` and `snapshot <ref>` read a part of the page.
- An explicit `snapshot` has no size limit. The agent gets the whole tree.

`--output-max-size` limits something else: the total size of old files in the output folder. It does not limit a reply ([response.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/response.ts)).

## Sessions and sign-in

**Own browser.** The MCP server keeps a profile on disk for each workspace. One profile serves one browser at a time, so a second client in the same workspace needs `--isolated` or another folder ([MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md)). The CLI keeps the profile in memory unless `--persistent` is given, and `-s=name` selects a session ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)). A tab can also open in a named isolated context, which has its own cookies ([release 0.0.84](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.84)).

**The user's own browser, by extension.** This is the most developed route:

- The user installs the Playwright Extension from the Chrome Web Store. On the first connection a page opens, where the user picks one tab group or some tabs and clicks **Allow**. With no pick, the agent gets a blank tab ([extension README](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/README.md)).
- A tab has one owner or none. An agent can send commands only to its own tabs: those the user picked, those it opened, and those the user dragged into its group ([extension design](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/design.md)).
- Each session has a named, coloured tab group. When the agent leaves, the tabs stay and the group turns grey. The user can also disconnect an agent on the extension's page ([extension design](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/design.md)).
- `--background` stops the extension from taking the focus. Chrome slows timers and animation in background tabs ([extension README](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/README.md)).

**What is exposed after approval.** The tab limit is not a data limit. An agent can read browser-wide data such as the cookies of the full profile. It cannot change cookies or grant permissions, because the extension refuses those commands ([extension design](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/design.md)).

**Approval can be skipped.** A token from the extension page connects without a question. Such a client starts with a blank tab ([extension README](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/README.md)). A blank tab in a signed-in profile can still open any site where the user is signed in.

**The user's own browser, by remote debugging.** `attach --cdp=remote-debugging://chrome` connects to all tabs of a running Chrome. The user must first allow remote debugging at `chrome://inspect/#remote-debugging` ([session guide](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/skills/playwright-cli/references/session-management.md)). The extension route exposes fewer tabs.

**Help from a person.** `playwright-cli show` opens a dashboard with a live view of every session. A person can take over the mouse and keyboard and give them back ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)). No source describes a step that detects a password or a code prompt.

## Safety

Microsoft states that "Playwright MCP is **not** a security boundary" ([MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md)). Its [security model](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/SECURITY_MODEL.md) gives the duties to the MCP client: the client must ask the user before a tool runs, and must stop calls that a hostile page causes.

| Option | What it does | Its limit |
| --- | --- | --- |
| `--allowed-origins`, `--blocked-origins` | Aborts browser requests outside the list, or on the block list. The block list wins. | The vendor says that it is no security boundary and does not affect redirects ([MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md)). |
| `--secrets <file>` | Replaces each secret value in replies and text files with its name. The agent can give the name to `type` or `fill`, and the tool types the value ([context.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/context.ts), [form.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/form.ts)). | It matches exact text only. A value that the page encodes or changes is shown ([security model](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/SECURITY_MODEL.md)). |
| `--redact-url-params` | Hides the values of named address parameters, such as `access_token`. | The user must name them. |
| Header redaction | Hides cookie and authorization headers in error logs. On by default. | Described as a convenience, not a security feature ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)). |
| File limit | The MCP server keeps file access to the workspace and blocks `file://` pages. | The CLI does not limit uploads and output paths ([CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md)). |
| `--save-session` | Writes each call, its arguments and its result to `session.md` ([sessionLog.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/sessionLog.ts)). | Off by default. |

**Prompt injection.** Tools that a page offers through WebMCP are labelled "page-provided, untrusted" ([webmcp.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/webmcp.ts)). Ordinary page text has no such mark. The CLI removes terminal control codes from page text ([response.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/response.ts)).

**Code execution.** The tool that runs Playwright code is named `browser_run_code_unsafe`, and its description says that it equals remote code execution ([MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md)). It is in the default tool set.

**Site rules and pacing.** The READMEs and the security model give no advice on site rules and no option for pace. They also name no confirmation for a purchase or a message.

## Speed and tokens

Microsoft publishes no token number for the CLI against MCP. Its page says only "Lower" and "Higher" ([Playwright CLI introduction](https://playwright.dev/agent-cli/introduction)).

| Number | Who measured it |
| --- | --- |
| About 114,000 tokens with MCP and 26,000 to 27,000 with the CLI, for one multi-step task | Quoted by [Aswani Kumar](https://dev.to/aswani25/playwright-cli-vs-playwright-mcp-which-should-you-use-with-claude-code-1olh). The article names no measurer and says that this is older MCP behaviour. |
| About 3,580 characters with MCP 0.0.78 and 3,620 with CLI 0.1.17, for the same seven steps | The same author, July 2026 |
| A page of 300 rows: about 97,000 characters in full, 230 for the path to the file, 450 for a `find` | The same author, July 2026 |
| Fixed cost: about 18,000 characters of MCP tool definitions, or a skill of 12,600 characters read once | The same author, July 2026 |
| Context at the end of a shop task: 48,000 to 50,000 tokens with MCP, 45,000 to 48,000 with the CLI, three runs | [Checkly](https://www.checklyhq.com/blog/mcp-vs-cli-token-efficiency/), July 2026 |
| The CLI skill file is now 17,726 bytes | Measured for this study in package 0.1.27, without its reference files |

**What this means.** The fourfold gap belongs to older versions. Checkly gives two causes for its end: the MCP server now writes snapshots to files, and agent programs load tool definitions only when needed. The saving came from keeping the page out of the reply, more than from the command line itself.

No published latency was found. The waits in "How it works" come from the source and are not measurements.

## What to take from it

**Build:**

1. **Print the change, save the page.** After an action, print the changed lines and a path to the full text with its size. Set a hard limit on the change list, and say so when it is left out. This is the largest proven saving above.
2. **Say "None" when nothing changed.** The agent then knows that a press had no effect and does not read the page again.
3. **Check the control before the press, not the page.** Look for the target at short, growing pauses: found, enabled, same box in two reads, not covered. This replaces a wait before an action. chrome-control can read the box and the enabled state from the accessibility tree; whether it can test for a cover there needs a trial.
4. **Give each tab one owner, in one table.** All other rules follow from that table. Release a tab when the user drags it away, and never move on to another tab in silence. Release 0.0.87 fixed exactly that fault ([release notes](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.87)).
5. **Show the session in the browser.** A named, coloured tab group tells the user which tabs an agent holds, and dragging a tab out takes it back.
6. **Let the agent name a secret, not see it.** The tool types the value and replaces it in all output, files included.
7. **Remove terminal control codes from page text.** A page must not be able to fake the output of a command line.

**Avoid:**

1. **A fixed wait as the base of "settled".** The 500 ms is paid on every click, also when the page finished in 20 ms.
2. **A limit that ends in silence.** Playwright does not report that its 5 or 10 seconds ran out. chrome-control should print "settled" or "still changing after N seconds".
3. **`networkidle` as the test.** Playwright's own tools do not use it here. A page with a live connection may never be idle.
4. **A domain list that redirects can pass.** Check the address again after each action, and stop if it left the list.
5. **A token that skips approval without a limit on sites.** It turns one setup step into access to every signed-in account.
6. **An unlimited explicit snapshot.** Give each read a size limit and name the command that shows the rest.

## Not verified

- Who made the first measurement of 114,000 against 27,000 tokens, and how. Search results name different origins.
- The Checkly and Kumar numbers were read through a tool that summarises pages. They were not repeated.
- Whether the extension in the Chrome Web Store has the same rules as the source on the main branch. Only the source was read.
- Whether the extension works with sign-in through an identity provider. No source discusses it.
- Real latency of a command. The tools were not run, as the study requires.
- How `--allowed-origins` acts in extension mode. The documents do not say.

## Sources

All read on 2026-12-29. Source links are fixed to the commit that was read.

- [Playwright MCP README](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/README.md) and [security model](https://github.com/microsoft/playwright-mcp/blob/75f4181ec2bb2517c8483f28540f4d7805a589e8/SECURITY_MODEL.md)
- [Playwright CLI README](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/README.md) and its [session guide](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/skills/playwright-cli/references/session-management.md)
- [Playwright CLI introduction](https://playwright.dev/agent-cli/introduction)
- [Auto-waiting guide](https://playwright.dev/docs/actionability), read as [its source file](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/docs/src/actionability.md)
- [Extension README](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/README.md), [design](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/design.md) and [refused commands](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/extension/src/cdpPolicy.ts)
- Tool source: [utils.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/utils.ts), [response.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/response.ts), [snapshotDiff.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/snapshotDiff.ts), [find.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/find.ts), [tab.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/tab.ts), [context.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/backend/context.ts), [daemon.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/tools/cli-daemon/daemon.ts), [dom.ts](https://github.com/microsoft/playwright/blob/602ecb864aa7e1c362406cc23ed9820346c556d1/packages/playwright-core/src/server/dom.ts)
- npm package `playwright-core` 1.67.0-alpha-2026-12-17, unpacked and searched but not run. It holds the same 500 ms default, the 4,000 character limit and the retry pauses.
- MCP release notes [0.0.84](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.84), [0.0.87](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.87) and [0.0.88](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.88)
- [Aswani Kumar, CLI against MCP](https://dev.to/aswani25/playwright-cli-vs-playwright-mcp-which-should-you-use-with-claude-code-1olh), a third party
- [Checkly, MCP against CLI token use](https://www.checklyhq.com/blog/mcp-vs-cli-token-efficiency/), a third party
