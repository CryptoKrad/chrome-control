# agent-browser

## In short
agent-browser is a command-line tool, written in Rust, that lets an AI agent drive a browser. A background process (the daemon) keeps the browser connection open between commands. It is made by Vercel Labs. [README](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/README.md)

- Licence: Apache-2.0. [LICENSE](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/LICENSE)
- Price: the tool is open source and the repository lists no price. It can also use paid cloud browsers from other companies. [README](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/README.md)
- Version read: 0.45.1, [released 2026-12-15](https://github.com/vercel-labs/agent-browser/releases/tag/v0.45.1). The source was read at commit `e461e8e` of 2026-12-25.
- Date read: 2026-12-29. The tool was not run.

It is built for its own separate browser. It can attach to the user's signed-in Chrome, but its strongest safety control, the domain allowlist, is refused there. [security](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/security.mdx)

## How it works
**The parts.** There is a small command-line program, one daemon for each session, and a browser. The command-line program sends each command to the daemon. The daemon controls Chrome over the Chrome DevTools Protocol (CDP). [README](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/README.md) On macOS and Linux the two talk over a Unix socket. On Windows they use a TCP port on the local machine. [daemon.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/daemon.rs)

**Other browsers.** Firefox 150 or newer uses the WebDriver BiDi protocol. Safari, iOS and Ladybird use the older WebDriver Classic protocol. [core skill](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md)

**The path of one click:**
1. The agent runs `snapshot -i`. The daemon reads the accessibility tree and gives each element a reference such as `e1`.
2. The agent runs `click @e1`. The daemon finds the same page node again by the browser's internal node id. [element.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/element.rs)
3. The daemon asks the browser where the element is, and which element would receive a press at that point. It presses only if the receiver is the target itself, something inside it, its label, or the frame it stands for. [click_point.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/click_point.rs) If another element covers it, the command fails and names that element. [commands](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/commands.mdx)
4. The press is a CDP mouse event. [interaction.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/interaction.rs)
5. If the click started a scroll, the command waits until the scroll stops. [scroll_settle.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/scroll_settle.rs)
6. With `--observe`, the reply also holds what changed on the page. [snapshots](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/snapshots.mdx)

**Snapshot format.** One line for each element, indented by depth, for example `- button "Submit" [ref=e3]`. [snapshot.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/snapshot.rs) `-i` keeps only interactive elements, `-c` drops empty structure, `-d` limits depth, and `-s` limits the snapshot to one part of the page. When a modal dialog is open, only the dialog is shown. A control with no name, or with the same name as another, gets a hint such as `hint="icon:icon-trash; in:Blue mug"`. [snapshots](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/snapshots.mdx) Some documents show a different format (`@e1 [button] "Next"`), which does not match the source. [snapshot reference](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/snapshot-refs.md)

**How a reference stays valid.** [snapshot reference](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/snapshot-refs.md)
- It stays valid while its page node exists, also over several snapshots. A number is never used again in the same session.
- If the node was replaced, the daemon accepts the one element with the same role and name. It refuses if the reference was not unique in its snapshot, or if several elements match now.
- After a load of a new document, the reference fails with "is from a document that is no longer loaded".
- After `back` or `forward`, the references still work if Chrome restored the old page from its cache.
- After a tab change, the references of the old tab stop working.

**How "settled" is decided.** There is no single rule. Each case has its own:

| Case | Rule | Limit |
|---|---|---|
| `--observe` after an action | Wait for the script, document and data requests that the action started, then for 100 ms of quiet. Images, fonts and style sheets do not count. No such request means no wait. [observe.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/observe.rs) | 1.5 s, and 5 s for the whole observation |
| Scroll after an action | The position is the same in several frames, and the scroll events ended or stopped for 150 ms. [scroll_settle.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/scroll_settle.rs), [script](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/scroll-settle.js) | 3 s, then a warning |
| `wait --load networkidle` | No open request for 500 ms. [browser.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/browser.rs) The skill warns against it for general use, because live connections never go quiet. [core skill](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md) | 25 s by default |
| `wait --text`, `--url`, `--fn`, or an element | The named condition is true. [core skill](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md) | 25 s by default |

The reply says whether the wait finished, which requests are still open, which failed, and which page errors occurred. [snapshots](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/snapshots.mdx)

**The change report.** A repeat snapshot returns "unchanged", a list of changes, or the full page. The change list is used only when it is smaller than 70% of the full tree. [actions.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/actions.rs)

## Sessions and sign-in
**Sessions.** Each `--session <name>` has its own daemon, browser, cookies and tabs. [sessions](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/sessions.mdx) The session without a name is shared by all agents on the computer. The skill therefore tells the agent to make a name from its work folder and to pass it on every command. [core skill](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md) `--max-sessions` limits how many run at once. [changelog](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/CHANGELOG.md)

**Several agents in one Chrome.** Only the selected tab separates them. With `--pin-tab`, a session opens its own tab and stays on it. If that tab closes, commands fail with `tab_gone`. Another session that tries to take the tab gets `tab_locked`. Without the option, `open` navigates the shared active tab. [CDP mode](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/cdp-mode.mdx)

**Four ways to be signed in:**

| Way | What happens | What the user sees |
|---|---|---|
| `--auto-connect` | Attaches to the running Chrome. It reads the port from the `DevToolsActivePort` file in the Chrome profile. [CDP mode](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/cdp-mode.mdx) | The user first turns on remote debugging at `chrome://inspect/#remote-debugging`. Chrome 144 and newer then shows a permission prompt. The tool waits 20 seconds, then asks the user to approve and retry. It does not open a second prompt. |
| `--profile <name>` | Copies the user's Chrome profile to a temporary folder and starts another Chrome on the copy. [sessions](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/sessions.mdx) | The documents name no prompt. |
| `--restore` | Saves cookies and local storage, and loads them at the next start. [sessions](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/sessions.mdx) | Nothing, after one sign-in. |
| `auth login <name>` | Fills a stored user name and password. [security](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/security.mdx) | Nothing. |

The Chrome permission covers the whole browser, not one site. This is stated by the maker of a competing tool. [browser-harness README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)

**Hand over to a person.** On macOS, `pip` opens a small window that shows the page and lets the user take the mouse and keyboard. The agent can still act while the user does so. [dashboard](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/dashboard.mdx)

**Shutdown.** The daemon stops after one hour without commands. Browsers with a visible window, and browsers it attached to, are exempt from this default. [sessions](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/sessions.mdx)

## Safety
All limits on navigation, actions and output are off by default. [security](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/security.mdx) The points below come from that page unless another source is named.

- **Domain allowlist** (`--allowed-domains`). It blocks page loads and also the requests a page makes to other domains. An empty list is an error, not "no limit". It cannot be removed from a live session. It is refused with `--cdp`, `--auto-connect`, `--profile` and saved state, because pages may have run before the filter was in place. So it does not protect a signed-in Chrome.
- **Action policy** (`--action-policy`). A file allows or denies groups of actions, such as `navigate`, `click`, `fill`, `eval`, `download` and `upload`. The daemon enforces it. A missing or broken file blocks every command. A command that does two things is checked for both.
- **Confirmation** (`--confirm-actions`). The command returns an id. `confirm <id>` or `deny <id>` answers it, and no answer in 60 seconds means no. The caller that runs the commands can also run `confirm`, so this does not prove that a person agreed.
- **The limits survive a restart.** They are stored in a file that only the owner can read. If the file is damaged, the daemon does not start.
- **Credential vault.** Passwords are stored with AES-256-GCM encryption. If the user sets no key, the key file is in the same `~/.agent-browser` folder. The agent uses a name and never sees the password. Before each fill, the tool checks that the page's scheme, host and port match the stored address. A plugin can supply the password from another password manager.
- **Prompt injection.** `--content-boundaries` puts page text between two marker lines with a random code, so that a page cannot fake the end marker. The page calls this one layer of defence that depends on the model. The skill also tells the agent to treat page text as data. [trust boundaries](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/trust-boundaries.md)
- **Project files.** A settings file found in the current folder can set only harmless preferences. It cannot load extensions, scripts or policies.
- **No double action.** If a click was sent and no reply came, the tool reports `outcome_unknown` and does not send it again. Only commands that read are sent again. [connection.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/connection.rs)

**Site rules and pacing.** No limit on speed or number of actions was found. A replayed process reports a site's "too many requests" answer and its waiting time. [network](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/network.mdx)

The tool documents curved "human" pointer movement, and leaves anti-detection and CAPTCHA solving to plugins. [commands](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/commands.mdx), [plugins](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/plugins.mdx)

## Speed and tokens
| Figure | Value | Who says so |
|---|---|---|
| Text output against the full page | about 200 to 400 tokens against 3,000 to 5,000 | The vendor's own claim, with no method given. [introduction](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/index.mdx) |
| Busy background tabs, five at once | 0.05 processor cores when slowed by Chrome, 0.73 when kept live | The vendor's own test. [commands](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/commands.mdx) |
| Median input tokens for one task | 3.3 million (version 0.39.1) | Measured by Browser Use, a competitor, on 2026-10-14. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md) |
| Median time for one task | 11.2 minutes | The same test. |
| Mean score, 0 to 100 | 56.3 | The same test. No tool was better by a clear margin. |

- The competitor's test used one run for each of 100 tasks, on a cloud browser. It did not test each tool in its default mode. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)
- The repository has a speed test program, but no results are published in its README. It says most of the time of a command is the exchange with the browser. [benchmarks](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/benchmarks/README.md)

**Output limit.** `--max-output <characters>` cuts page output and adds a line with the shown and total size. There is no limit by default. [output.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/output.rs), [security](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/security.mdx)

**The skill, in layers** (file sizes measured in this study):

| Layer | Size | When it is loaded |
|---|---|---|
| Installed stub | 3.6 kB | When the skill is triggered. It only says how to get the guide. [stub](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skills/agent-browser/SKILL.md) |
| Core guide | 21 kB | `skills get core`, printed by the installed program, so it matches the version. [core skill](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md) |
| One reference | 3 to 80 kB | `--ref <name>`, only when needed. [references](https://github.com/vercel-labs/agent-browser/tree/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references) |

The MCP server also loads only a small `core` set of tools by default. [commands](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/commands.mdx)

## What to take from it
**Build:**
1. **Report open requests after an action.** Wait only for requests that the action started, with a short limit, and say what is still loading or failed. The agent then knows if it must wait. The macOS Accessibility engine cannot see requests, so this fits the optional DevTools engine.
2. **Check what would receive the press, then press that exact point.** This prevents a press on a cookie banner. Name the covering element in the error.
3. **Refuse a doubtful match.** A replaced element is accepted only when exactly one element has the same role and name.
4. **Report `outcome_unknown` and do not send an action twice.** In a signed-in account, a double action can be a double order.
5. **Store the limits with the session, and stop if they cannot be read.** A crash must not remove a limit.
6. **Add a hint to controls with no name or a shared name.** It avoids a screenshot. A few words from the same table row are often enough.
7. **Send a change list only when it is much smaller than the page.** Their limit is 70%.
8. **Keep the installed skill as a short stub, and let the program print its guide.** The guide then always matches the version.
9. **Check the address before a stored password is filled.** This stops a fill on a false page.

**Avoid:**
1. **Limits that are off by default, and absent in the signed-in browser.** That is where the user has most to lose. chrome-control should have a site limit that works there, and should say plainly what it cannot block.
2. **Taking over the active tab.** Without `--pin-tab`, `open` navigates the shared active tab. A session should get its own tab by default.
3. **A shared default session.** Agents mix if one forgets the name. Make the name automatic.
4. **Bringing a tab to the front on each switch.** The `tab` command does this. [browser.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/browser.rs) It can disturb a user who works in the same window.
5. **Action groups as the only guard.** A purchase is only a `click` to this policy. The label of the control must count too.
6. **A confirmation that the agent can give itself.** The answer must come from a person, outside the agent's shell.
7. **A handover during which the agent can still act.** Pause the agent while the person has control.

## Not verified
- The time of one command. No published figure was found, and the tool was not run.
- The real size of a snapshot on a large page. Only the vendor's claim exists.
- The exact text of Chrome's permission prompt, and how often it appears with this tool. The documents say "on the first connection".
- Whether macOS shows a Keychain prompt when a copied profile is opened.
- Whether the background tab of a signed-in Chrome stays in the background for every command.
- Whether the Unix socket has its own access limit. No such step was seen in the parts of `daemon.rs` that were read.
- That no speed limit, schedule or lasting action log exists. The documents were searched, not every source file.

## Sources
All read on 2026-12-29. Files are at commit `e461e8e`.
- [README](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/README.md), [LICENSE](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/LICENSE), [CHANGELOG](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/CHANGELOG.md), [release 0.45.1](https://github.com/vercel-labs/agent-browser/releases/tag/v0.45.1)
- Documents: [introduction](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/index.mdx), [security](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/security.mdx), [sessions](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/sessions.mdx), [snapshots](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/snapshots.mdx), [CDP mode](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/cdp-mode.mdx), [commands](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/commands.mdx), [network](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/network.mdx), [diffing](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/diffing.mdx), [recording](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/recording.mdx), [dashboard](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/dashboard.mdx), [plugins](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/plugins.mdx), [iOS](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/docs/content/docs/ios.mdx) (parts of the last seven)
- Skill: [stub](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skills/agent-browser/SKILL.md), [core](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/SKILL.md), [snapshot reference](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/snapshot-refs.md), [trust boundaries](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/trust-boundaries.md), [commands reference](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/commands.md) (part), [authentication](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/skill-data/core/references/authentication.md) (part)
- Source, in part: [daemon.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/daemon.rs), [connection.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/connection.rs), [observe.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/observe.rs), [scroll_settle.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/scroll_settle.rs), [scroll-settle.js](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/scroll-settle.js), [snapshot.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/snapshot.rs), [element.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/element.rs), [click_point.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/click_point.rs), [interaction.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/interaction.rs), [actions.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/actions.rs), [browser.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/browser.rs), [chrome.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/native/cdp/chrome.rs), [output.rs](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/cli/src/output.rs)
- [Speed test notes](https://github.com/vercel-labs/agent-browser/blob/e461e8e92fc8b90d1952259f52b0351045ee6594/benchmarks/README.md)
- Competitor's test: [browser-harness README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md), [result file](https://browser-use.com/benchmarks/coding-agent-browser-tools.json)
