# mcp-chrome (Chrome MCP Server)

## In short

mcp-chrome lets any AI client that speaks the Model Context Protocol (MCP) control the user's everyday Chrome. It has two parts: a Chrome extension and a small local server, `mcp-chrome-bridge` ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)). One developer, `hangwin`, publishes it.

- Licence: MIT. No price ([repository](https://github.com/hangwin/mcp-chrome)).
- Version read: extension 1.0.0, released 2025-12-29 ([releases](https://github.com/hangwin/mcp-chrome/releases)); npm package 1.0.31, published 2025-12-30 ([npm](https://registry.npmjs.org/mcp-chrome-bridge)). The source was read at commit `f48e717` of 2026-01-06.
- **Status: it appears unmaintained.** The last commit is from 2026-01-06 ([commits](https://github.com/hangwin/mcp-chrome/commits/master)). The maintainer's latest comment found is from 2025-12-30 ([issue 264](https://github.com/hangwin/mcp-chrome/issues/264#issuecomment-3698578977)). Users still send fixes, which stay open. The repository is not archived, and no notice of an end was found.

**Do not use it with a signed-in browser as it stands.** It has no approvals and no sign-in for clients, and a reported file-handling flaw is open. See [Safety](#safety).

## How it works

The parts ([architecture](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/docs/ARCHITECTURE.md)):

- The **local server** listens at `http://127.0.0.1:12306/mcp`. A client that supports only standard input and output uses a small adapter ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)).
- Chrome's **native messaging** carries each call from the server to the extension.
- The **extension** runs the call through Chrome's interfaces, a script in the page, or `chrome.debugger`.

The path of one click: client, local server, native messaging, extension, page. The server waits at most 120 seconds for the answer ([tool registration](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/mcp/register-tools.ts)).

The client finds elements with `chrome_read_page`, which returns an accessibility tree of the visible part with references. If that is not enough, it takes a screenshot and clicks by coordinates ([tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)). Two click routes exist. `chrome_computer` sends input through the debugger ([computer tool](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/tools/browser/computer.ts)). `chrome_click_element` uses a script that creates click events in the page ([click helper](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/inject-scripts/click-helper.js)).

### Recording and replay: in the source, but switched off for users

The README still lists "Recording and Playback" and "Workflow Automation" as future work ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)). In the popup, the record and workflow buttons only show a "coming soon" message ([popup](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/popup/App.vue)). Much of the engine is nevertheless in the source, and its design is useful:

- **Steps** include click, fill, key, scroll, drag, wait, assert, extract, script, HTTP request, tabs, conditions, loops and "run another flow" ([step handlers](https://github.com/hangwin/mcp-chrome/tree/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/record-replay/actions/handlers)).
- **Finding an element again.** Each step stores a main selector and other candidates. Replay tries the main selector, then attribute, accessible name and XPath, and text last ([selector engine](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/record-replay/selector-engine.ts)).
- **Secrets.** The recorder treats password fields as sensitive and stores a variable for them ([recorder](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/inject-scripts/recorder.js)). Sensitive variables are left out of the run's output ([replay scheduler](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/record-replay/engine/scheduler.ts)).
- **Starting a flow.** The trigger types are manual, address, cron, interval, once, keyboard command, context menu, and an element that appears ([triggers](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/record-replay-v3/domain/triggers.ts)).
- **A published flow becomes a tool.** The server lists it as `flow.<name>`, with the flow's variables as typed arguments ([tool registration](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/mcp/register-tools.ts)).

## Sessions and sign-in

- **Existing sign-in.** It uses the user's daily browser with its settings and sign-ins. The vendor presents this as the main advantage over Playwright ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)).
- **Several agents do not work reliably.** The server creates one MCP server object and shares it between all clients ([server object](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/mcp/mcp-server.ts)). Users report two results: the second client is refused ([issue 321](https://github.com/hangwin/mcp-chrome/issues/321)), or it cuts off the first ([issue 345](https://github.com/hangwin/mcp-chrome/issues/345)). A proposed fix is still open ([pull request 354](https://github.com/hangwin/mcp-chrome/pull/354)).
- **No tab ownership.** Many tools act on the active tab if the call has no tab number ([tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)). No rule that gives a tab to one client was found.
- **Several Chrome profiles** compete for one port. Support for them is an open request ([issue 347](https://github.com/hangwin/mcp-chrome/issues/347)).
- **Background work.** Some tools have a `background` option, which is off by default and described as best effort ([tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)).
- **Help from the user.** One tool asks the user to click the right element when the agent cannot find it after about three attempts ([tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)). No hand-over for passwords or codes was found.

## Safety

- **No approvals.** The tool-call path sends each call straight to the extension, with no question to the user ([tool registration](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/mcp/register-tools.ts)). A search of the server and extension background source found no list of allowed sites and no pace limit. Safety depends on the client.
- **No client sign-in.** The address is local, but any program on the computer can use it. "Authentication" is on the roadmap ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)), and a user has asked for it ([issue 363](https://github.com/hangwin/mcp-chrome/issues/363)).
- **An open flaw report.** A researcher reported that the file upload route fetches any address, does not check the file name, and can read any file ([issue 380](https://github.com/hangwin/mcp-chrome/issues/380)). The source that was read does fetch the given address and join the given name to a folder without a check ([file handler](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/file-handler.ts)). A proposed fix is open ([pull request 389](https://github.com/hangwin/mcp-chrome/pull/389)).
- **CERT/CC asked for a private contact** about a potential security issue on 2026-09-18, and the request is still open ([issue 388](https://github.com/hangwin/mcp-chrome/issues/388)). The subject is not public.
- **Prompt injection.** A user raised the risk for signed-in browsers ([issue 316](https://github.com/hangwin/mcp-chrome/issues/316)). No marking of page text as data was found in the source.
- **Partial protection.** Script output is cleaned of values that look like tokens or passwords, and is limited in size ([output cleaning](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/utils/output-sanitizer.ts)). A click by coordinates is checked against the site of the last screenshot ([computer tool](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/tools/browser/computer.ts)).
- **The built-in chat skips approvals.** The side panel can run Claude Code or Codex. The Claude route defaults to the mode that bypasses permissions ([Claude engine](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/agent/engines/claude.ts)). The Codex route passes the option that bypasses approvals and the sandbox ([Codex engine](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/native-server/src/agent/engines/codex.ts)).

**Extension permissions.** The extension requires all addresses, plus `nativeMessaging`, `tabs`, `activeTab`, `scripting`, `contextMenus`, `downloads`, `webRequest`, `webNavigation`, `debugger`, `history`, `bookmarks`, `offscreen`, `storage`, `declarativeNetRequest`, `alarms` and `sidePanel` ([manifest](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/wxt.config.ts)). A connected client can therefore read browsing history, delete bookmarks, capture network traffic, run scripts, and send requests with the user's cookies ([tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)).

**Site rules and pacing.** The README, architecture, tool and troubleshooting documents give no advice on site terms, pace or blocked accounts.

## Speed and tokens

No independent measurement was found. The vendor makes these claims:

- Its WebAssembly code makes vector operations 4 to 8 times faster ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)). This concerns search across tabs, not page actions.
- Playwright-based servers need 50 to 200 ms for communication between processes, and mcp-chrome is "faster" ([README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)). No method and no figure for mcp-chrome are given.

Limits in the code: script output stops at 50 KB by default ([output cleaning](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/utils/output-sanitizer.ts)), and a console read stops at 100 messages ([console tool](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/tools/browser/console.ts)). A network capture with bodies stops at 100 requests, 1 MB per body and 3 minutes ([network capture](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/app/chrome-extension/entrypoints/background/tools/browser/network-capture-debugger.ts)).

## What to take from it

Build:

1. **A saved process that appears as a named command with typed variables.** The agent then makes one call and does not repeat the steps. This saves tokens and gives the same result each time.
2. **Several ways to find each recorded element, in a fixed order.** Report which one worked, so that a weak step is seen before it fails.
3. **Password fields become variables during recording.** The secret never enters the saved file.
4. **Trigger types as a checklist** for later scheduling: time, interval, address and an element that appears.
5. **"Show me the element" as a fallback.** One click by the user can be cheaper than many failed attempts.
6. **A `doctor` command that finds and fixes installation faults, and a report with private data removed** ([troubleshooting](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/docs/TROUBLESHOOTING.md)).
7. **Check the site before a click by coordinates**, because the page can change after the screenshot.

Avoid:

1. **One shared connection object for all agents.** It breaks the main need of chrome-control: several sessions at once. Test with two real clients.
2. **"The active tab" as a default target.** The user or another agent can change it. Require a tab that belongs to the session.
3. **An open local port without a secret.** Use a socket that only the user can open, or a token.
4. **File names and addresses taken from the model without a check.** Page text can influence them.
5. **All permissions at installation.** History and bookmarks are not needed to press a button.

## Not verified

- Whether the project will continue. The maintainer made no statement that was found.
- The subject of the CERT/CC request. No public note was found under VU#670380.
- Whether the file flaw can be used in practice. The code was read, not run.
- Whether the published npm package equals the source that was read.
- Whether recording and replay work. The buttons are switched off, and nothing was run.
- Real speed and token use.

## Sources

All read on 2026-12-29. Source files are at commit `f48e717`.

- [Repository](https://github.com/hangwin/mcp-chrome)
- [README](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/README.md)
- [Architecture](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/docs/ARCHITECTURE.md)
- [Troubleshooting](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/docs/TROUBLESHOOTING.md)
- [Tool definitions](https://github.com/hangwin/mcp-chrome/blob/f48e71751e00bc09725c7e173423cff4f2ccd12a/packages/shared/src/tools.ts)
- [Releases](https://github.com/hangwin/mcp-chrome/releases)
- [npm package record](https://registry.npmjs.org/mcp-chrome-bridge)
- Issues [316](https://github.com/hangwin/mcp-chrome/issues/316), [321](https://github.com/hangwin/mcp-chrome/issues/321), [331](https://github.com/hangwin/mcp-chrome/issues/331), [345](https://github.com/hangwin/mcp-chrome/issues/345), [347](https://github.com/hangwin/mcp-chrome/issues/347), [363](https://github.com/hangwin/mcp-chrome/issues/363), [380](https://github.com/hangwin/mcp-chrome/issues/380), [388](https://github.com/hangwin/mcp-chrome/issues/388)
- Pull requests [354](https://github.com/hangwin/mcp-chrome/pull/354), [389](https://github.com/hangwin/mcp-chrome/pull/389)
