# Chrome DevTools MCP

## In short

Chrome DevTools MCP is Google's tool that lets a coding agent control and inspect Chrome. It is made for debugging, so it also records performance traces, reads network and console data and inspects memory. It has an MCP server and a command line, `chrome-devtools`, in one package ([README](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/README.md)).

- **Licence and price:** BSD-3-Clause, free ([LICENSE](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/LICENSE)).
- **Version read:** 1.17.0, released 2026-12-17 ([release](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases/tag/chrome-devtools-mcp-v1.17.0)). Source and documents read on 2026-12-29 at commit `b8737d3` of the main branch, which is newer than the release. Where the two differ, this file says so.
- **Most useful for chrome-control:** after an action it waits until the page has been quiet for 100 ms, with a limit. This is the best replacement for a fixed wait in this pair of tools.
- **Main warning:** auto-connect gives the agent the whole signed-in profile. There is no choice of tabs.

## How it works

**The parts.** The MCP server uses Puppeteer, Google's automation library, to control Chrome through the DevTools protocol ([README](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/README.md)). The command line talks to a background copy of the same server over a local socket. The first command starts that process, and later commands use it again ([CLI guide](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/cli.md)).

**What the agent sees.** `take_snapshot` gives the accessibility tree as text, with a `uid` for each element. The agent passes the `uid` to `click` or `fill` ([tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/tool-reference.md)). If the element is gone, the error says to take a new snapshot ([McpPage.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/McpPage.ts)).

**One click, step by step:**

1. The server finds the element by its `uid` and gives it to a Puppeteer locator ([input.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/input.ts)).
2. The locator checks that the element is in the view, visible, enabled and has the same box for two animation frames in a row. It tries again if another element covers the point ([Puppeteer guide](https://pptr.dev/guides/page-interactions)).
3. It clicks.
4. The server waits for the result of the click, as described next.
5. The reply says that the click worked, and names a new address or a new tab if there is one. It holds no snapshot unless the agent asked for one.

**How it decides that the page has settled.** The rule is in [`WaitForHelper.ts`](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/utils/WaitForHelper.ts):

1. Listen for a navigation before the action starts, so that a fast one is not missed.
2. After the action, wait at most 100 ms for a navigation to start.
3. If one started, wait for its end, at most 3 seconds.
4. Then watch the page's elements. Each change restarts a timer of 100 ms. When 100 ms pass with no change, the page is settled. The limit is 3 seconds.
5. If a dialog opens, stop at once, because the page is paused.

On a quiet page this takes about 200 ms, calculated from these limits. When the agent simulates a slow processor or network, the limits grow with it.

The rule has three gaps:

- It does not look at network requests. A page that waits 400 ms for data looks settled too early.
- It watches added and removed elements and attributes, but not a change of text inside an existing text node.
- When the limit ends the wait, the server writes a log line only. The agent is not told.

**A script that only reads** can skip this wait with `waitForStableDom: false` ([script.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/script.ts)).

**How output is limited:**

- An action returns no snapshot by default ([tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/tool-reference.md)).
- `take_snapshot` has only two options: `verbose`, and `filePath` to save the text to a file. It has no size limit, no depth and no search ([snapshot.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/snapshot.ts)).
- The normal snapshot leaves out text that repeats the name of its parent, and shortens `data:` addresses ([SnapshotFormatter.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/formatters/SnapshotFormatter.ts)).
- Lists of requests and messages have pages, but return everything when no page size is given ([tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/tool-reference.md)).
- A request or response body is cut at 10,000 characters ([NetworkFormatter.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/formatters/NetworkFormatter.ts)).
- `--slim` offers only three tools: navigate, run a script, take a screenshot ([slim reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/slim-tool-reference.md)).

The project's rule is "Reference over Value": large results go to a file, and the reply holds the path ([design principles](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/design-principles.md)).

## Sessions and sign-in

**Own browser (default).** The MCP server starts Chrome with its own profile on disk, which only one browser can use at a time. `--isolated` uses a temporary profile instead ([advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/advanced-usage.md)). The command line starts headless and isolated by default ([CLI guide](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/cli.md)).

**The user's own browser: auto-connect.** The steps are ([auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect.md.txt)):

1. The user has Chrome 144 or later open, and turns on remote debugging at `chrome://inspect/#remote-debugging`.
2. The server starts with `--autoConnect`.
3. Chrome asks for permission, and the user clicks **Allow**.

Google says that Chrome asks every time the server requests a session, and shows the banner "Chrome is being controlled by automated test software" while the session is active ([Chrome blog, December 2025](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)).

**This is about to change.** The main branch can store a token from Chrome in a file that only the user can read. Its commit message says that the user then no longer sees the question at each restart of the server while Chrome stays open ([commit 2b0e9ed](https://github.com/ChromeDevTools/chrome-devtools-mcp/commit/2b0e9ed621)). Release 1.17.0 does not have it. REA, a static analysis tool, showed this: it refused the file `AuthTokenFile.js` because the package does not contain it. A search of the unpacked package found no use of the token header.

**What is exposed.** The agent gets "all data in your browser profile, including open tabs, session storage, local storage, cookies" ([auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect.md.txt)). It reaches all open windows of the default profile ([advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/advanced-usage.md)). The user cannot pick tabs.

**The older way, a debugging port.** Chrome accepts a port only with a profile folder that is not the default one. Any program on the computer can use an open port ([advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/advanced-usage.md)).

**On macOS**, auto-connect can fail because the system blocks the terminal from Chrome's profile folder. The user must then give the terminal access in System Settings ([troubleshooting](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/troubleshooting.md)).

**Several sessions:**

- Each tool for a page needs a `pageId`, so agents that share a server can name their own tab ([advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/advanced-usage.md)).
- Calls for one page run in order. Calls for different pages use separate queues. Opening, closing and selecting tabs run alone ([ToolHandler.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/ToolHandler.ts), [pages.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/pages.ts)).
- `isolatedContext` opens a tab with its own cookies ([pages.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/pages.ts)).
- The command line has `--sessionId`, which gives each session its own process and browser ([CLI guide](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/cli.md)).
- `--backgroundNewPages` opens new tabs without taking the focus ([configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md)).

A `pageId` is an address and not a right. The sources describe no owner of a tab, so one agent can name the tab of another.

## Safety

The [security policy](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/SECURITY.md) puts the duty on the client: it must check each call before it sends it. There is no approval for a site or an action.

| Option | What it does | Its limit |
| --- | --- | --- |
| `--allowedUrlPattern`, `--blockedUrlPattern` | Chrome refuses navigations and requests outside the list, or on the block list. Patterns that could not be enforced on redirects are refused at the start. The allow list needs Chrome 149. | It applies only to pages that the server is attached to. A page that was open before the list changed stays attached ([configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md), [security policy](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/SECURITY.md)). |
| `--redactNetworkHeaders` | Hides sensitive headers from the agent. | **Off by default** ([configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md)). |
| `--no-javascript-evaluation` | Turns off the script tools and `javascript:` addresses. | Not a sandbox. Scripts of the page still run ([security policy](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/SECURITY.md)). |
| File limit | Tools read and write only in the client's folders and the temporary folder. | The command line has no file limit by default ([CLI guide](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/cli.md)). |
| Settings file | Holds the options above. | Google warns that the agent must not be able to write it, or it can remove its own limits ([configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md)). |

**Prompt injection.** Page content is returned "as-is". Google advises trusted pages, or a client that takes precautions ([security policy](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/SECURITY.md)).

**Data sent to Google.** Usage statistics are on by default. Addresses from performance traces go to a Google service. Both can be turned off with `--no-usage-statistics` and `--no-performance-crux` ([README](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/README.md)).

**Site rules and pacing.** The documents that were read give no advice on site rules and no option for pace.

## Speed and tokens

| Number | Who measured it |
| --- | --- |
| Full tool reference: about 6,949 tokens. Slim reference: about 359 tokens. | The vendor's own estimate for version 0.21.0, April 2026 ([full](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/chrome-devtools-mcp-v0.21.0/docs/tool-reference.md), [slim](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/chrome-devtools-mcp-v0.21.0/docs/slim-tool-reference.md)) |
| Slim mode: about 368 tokens | The vendor's own number ([pull request 958](https://github.com/ChromeDevTools/chrome-devtools-mcp/pull/958)) |
| JPEG and WebP images are 3 to 5 times smaller than PNG | The vendor's own claim ([configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md)). It adds that the token cost of an image follows its width and height, not its file size. |
| The skill for the command line is 2,879 bytes | Measured for this study in package 1.17.0, without its reference files |

The estimates are old. The project removed them in May 2026, because the number depends on which tools are on ([pull request 2003](https://github.com/ChromeDevTools/chrome-devtools-mcp/pull/2003)). No published latency was found.

## What to take from it

**Build:**

1. **Settle by quiet, not by time.** Wait until nothing has changed for a short time, and set a limit. chrome-control has no page script in its main engine, so it can compare the accessibility tree instead: read it at short pauses, and stop when two reads are equal. The right pause needs a measurement, because each read has a cost.
2. **Add the network rule from Playwright where the DevTools engine is on.** Quiet elements plus finished requests cover the gap of each tool. In the Accessibility engine, a loading sign in the tree, or a text that the agent waits for, must do this work.
3. **Start to listen before the action.** A fast navigation can begin during the press. With the tree, read the address before the press and compare it after.
4. **Do not wait after a read.** Only actions need a settle step.
5. **Stop at once when a dialog opens.** A paused page never becomes quiet.
6. **Return no page by default.** Say what happened, and name a new address or tab.
7. **Refuse a rule that cannot be enforced.** The server rejects a pattern that redirects could pass. An error at the start is safer than a limit that does not hold.
8. **Keep the settings out of the agent's reach.** An agent that can edit the domain list has no domain list.

**Avoid:**

1. **Approval for the whole browser.** One click on **Allow** opens every tab and cookie. Approve a site or a tab instead.
2. **An identifier without an owner.** Check that the tab belongs to the session that names it.
3. **A limit that ends in silence.** Tell the agent when the page was still changing.
4. **Protection that is off by default.** Sensitive headers should be hidden unless someone asks for them.
5. **A snapshot without a limit.** One long page can fill the context.
6. **A connection to all tabs.** Google says that up to Chrome 149 the server forces all tabs to load, and advises against use with hundreds of tabs ([troubleshooting](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/troubleshooting.md)).

## Not verified

- How long Chrome honours the stored approval token, and which Chrome version sends it. Only the server's side was read.
- Whether Chrome 144 to today still shows the question and the banner exactly as the 2025 blog post says. The tool was not run.
- Whether the snapshot covers shadow DOM. The source asks for frames, and says nothing about shadow DOM in the parts that were read.
- Whether a download can go to a folder that the agent names. The tool reference has no such tool.
- Real latency of a command, and the present token cost of the tool list.
- REA read three files of the package in full and listed the rest. It reported many unresolved relations, so it proves what the package lacks by name, not how the code behaves.

## Sources

All read on 2026-12-29. Source links are fixed to the commit that was read.

- [README](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/README.md), [security policy](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/SECURITY.md), [design principles](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/design-principles.md)
- [Configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/configuration.md), [advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/advanced-usage.md), [CLI guide](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/cli.md), [troubleshooting](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/troubleshooting.md)
- [Tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/tool-reference.md) and [slim tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/docs/slim-tool-reference.md)
- [Skill for the MCP server](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/skills/chrome-devtools/SKILL.md)
- Source: [WaitForHelper.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/utils/WaitForHelper.ts), [input.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/input.ts), [snapshot.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/snapshot.ts), [pages.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/tools/pages.ts), [ToolHandler.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/ToolHandler.ts), [BrowserManager.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/BrowserManager.ts), [AuthTokenStore.ts](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/b8737d39021c7d4274a86cf20b5fd8d693d587a0/src/AuthTokenStore.ts)
- [Auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect.md.txt) and [Chrome configuration guide](https://developer.chrome.com/docs/devtools/agents/get-started/configuration.md.txt)
- [Chrome blog: debug your browser session](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)
- [Puppeteer guide: page interactions](https://pptr.dev/guides/page-interactions)
- Pull requests [958](https://github.com/ChromeDevTools/chrome-devtools-mcp/pull/958) and [2003](https://github.com/ChromeDevTools/chrome-devtools-mcp/pull/2003)
- npm package [chrome-devtools-mcp 1.17.0](https://registry.npmjs.org/chrome-devtools-mcp/1.17.0), unpacked and read with REA 7.2.0, not run
