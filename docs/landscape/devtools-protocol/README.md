# Chrome DevTools Protocol

## In short
The Chrome DevTools Protocol (CDP) is the message protocol that Chrome's own developer tools use to inspect and control the browser. Google's Chrome team makes it ([protocol site](https://chromedevtools.github.io/devtools-protocol/)). It is free to use, and Chromium's source is under a BSD-style licence ([source header](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc)).

Google says that CDP is "not a public or supported API", can change without notice, and that direct use by other products is unsupported. It names Chrome DevTools for agents, Puppeteer and ChromeDriver as the supported ways in ([protocol site](https://chromedevtools.github.io/devtools-protocol/)).

There is no version number to pin: the site documents the newest state. Date read: 2026-12-29.

## How it works
**The parts.** A client connects to the browser and sends JSON commands. The browser answers and sends events. Commands are grouped in domains such as `Page`, `Input`, `Network`, `Accessibility` and `Target` ([protocol site](https://chromedevtools.github.io/devtools-protocol/)).

**Three ways to connect.**

| Way | How it starts | Which profile |
|---|---|---|
| Port | `--remote-debugging-port=<port>` opens a local HTTP and WebSocket server. Port 0 picks a free port and writes it to the file `DevToolsActivePort` in the profile folder ([protocol site](https://chromedevtools.github.io/devtools-protocol/)). | Since Chrome 136 not the default data folder. It needs `--user-data-dir` with another folder ([Chrome blog](https://developer.chrome.com/blog/remote-debugging-port)). |
| Pipe | `--remote-debugging-pipe` uses file descriptor 3 for input and 4 for output ([switch list](https://chromium.googlesource.com/chromium/src/+/HEAD/content/public/common/content_switches.cc)). No port is opened. | The same limit since Chrome 136 ([Chrome blog](https://developer.chrome.com/blog/remote-debugging-port)). |
| Switch in the browser | The user opens `chrome://inspect/#remote-debugging` and allows it. Chrome 144 or later ([Chrome blog](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)). | The running browser, with the user's own profile. |

An extension can also use CDP through `chrome.debugger`, with the `debugger` permission and with some commands blocked ([protocol site](https://chromedevtools.github.io/devtools-protocol/)).

**The path of one action.** The client attaches to a tab with `Target.attachToTarget`. It finds an element, for example with `Accessibility.queryAXTree`. It sends `Input.dispatchMouseEvent` or `Input.dispatchKeyEvent` to the tab. The page gets the event from the browser itself ([Input commands](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl), [Accessibility commands](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl)). The window does not have to be in front in Chrome on macOS, by cua-driver's own test table ([platform support](https://cua.ai/docs/cua-driver/concepts/platform-support)).

## Sessions and sign-in
- **Command-line port or pipe:** they cannot reach the user's normal profile in Google Chrome. Google made this change because programs that steal data used the port to read cookies. A separate folder has another encryption key ([Chrome blog](https://developer.chrome.com/blog/remote-debugging-port)). The check is compiled in for Google Chrome builds; in plain Chromium builds it is off by default ([source](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc)).
- **The switch in the browser:** it does reach the signed-in profile. The user approves in two steps: turn the switch on once, then press Allow in a dialog each time a client asks for a session. While a session is active Chrome shows the banner "Chrome is being controlled by automated test software" ([Chrome blog](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)).
- Chromium's newest source also has a token that lets an already approved client connect again without a new dialog, if the browser chooses to issue such tokens ([source](https://chromium.googlesource.com/chromium/src/+/HEAD/content/browser/devtools/devtools_http_handler.cc)). Whether stable Chrome does so is not verified.
- An administrator can forbid remote debugging by policy ([source](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc)).
- Several clients can be attached at the same time, since Chrome 63 ([protocol site](https://chromedevtools.github.io/devtools-protocol/)). `Target.createBrowserContext` makes a separate cookie store inside one browser ([Target commands](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Target.pdl)).

## Safety
**What an attached client can reach.** Everything in the profile: open tabs, cookies, local storage and page data ([auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect)). CDP has no list of allowed sites and no smaller permission. The protocol site says that clients "are assumed to be trusted".

**What other local programs could reach.**
- With `--remote-debugging-port`, the server listens on the local machine only. Requests without an `Origin` header, such as those of command-line tools, are allowed by default. Web pages are stopped by checks of the `Host` and `Origin` headers ([protocol site](https://chromedevtools.github.io/devtools-protocol/)). So any local program that finds the port can control that browser. cua-driver's guide says the same: "loopback is not authentication" ([browser guide](https://cua.ai/docs/cua-driver/guides/browsers)).
- With the switch in the browser, the port is open to local programs, but each new connection waits for the user's approval, and the pages that list tabs answer 404 ([source](https://chromium.googlesource.com/chromium/src/+/HEAD/content/browser/devtools/devtools_http_handler.cc)). The dialog is then the only guard, so a user who presses Allow without looking gives full access.
- With the pipe, only a process that holds the pipe's file descriptors can speak. That is normally the program that started the browser.

**Can page code tell?** The WebDriver standard defines `navigator.webdriver` so that a browser can tell a page that it is under remote control ([WebDriver](https://www.w3.org/TR/webdriver2/#interface)). Chromium's source sets it to true for `--enable-automation`, `--headless`, `--remote-debugging-pipe`, and `--remote-debugging-port=0`. A comment there says that a fixed port number is more likely a debugger, so the value stays unset ([source](https://chromium.googlesource.com/chromium/src/+/HEAD/content/child/runtime_features.cc)). That file has no line for the switch in the browser. Whether pages have other signs of an attached client is not covered by the documents read.

**Pacing and site rules.** The protocol has no pacing and the documents read say nothing on site terms.

## Speed and tokens
- No published time for one command was found.
- By design it can save waiting: the browser sends events, so a client need not poll. Examples are `Page` life-cycle events, `Network` events and `Accessibility.nodesUpdated` ([Page](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl), [Accessibility](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl)).
- One WebSocket or pipe stays open for the whole session.
- CDP itself has no notion of tokens. Raw answers such as `Accessibility.getFullAXTree` hold the whole tree, so a tool must cut them down.

## What to take from it
1. **For the user's own browser, use only the switch in the browser**, if the optional engine is used at all. It is the one route that Google documents for a signed-in profile, and the user sees it and approves it.
2. **Never tell a user to start the normal profile with a port.** Chrome 136 and later ignore it, and it would open the browser to every local program.
3. **For a browser of the tool's own, prefer the pipe to a port.** No other program can connect. The page is told of the automation through `navigator.webdriver`, which is honest and fits this project.
4. **Keep one connection for each work session.** The dialog comes with each connection, so a new process for every command would ask the user every time. This engine needs a kept process, unlike the accessibility engine.
5. **Wait for events, not for a clock.** This is the main speed gain over accessibility.
6. **Put the limits in the tool.** The protocol gives all or nothing, so a list of sites, a guard for risky actions and hidden secrets must be chrome-control's own.
7. **Expect changes.** The protocol can break without notice. Use few commands, and test them against each new Chrome.

## Not verified
- Whether stable Chrome issues the token that skips a repeated dialog.
- Whether `navigator.webdriver` is true while a client is attached through the switch in the browser. No measurement was made.
- Whether Brave and other Chromium browsers follow the Chrome 136 rule. cua-driver's guide says Edge does and that Brave has the switch ([browser guide](https://cua.ai/docs/cua-driver/guides/browsers)).
- The time of single commands, and whether an attached client makes pages slower.
- Whether input in a background tab always works without raising the window. cua-driver reports it for Chrome on macOS only.

## Sources
All read on 2026-12-29.
- [Protocol site](https://chromedevtools.github.io/devtools-protocol/) and the [protocol definitions](https://github.com/ChromeDevTools/devtools-protocol/tree/master/pdl/domains)
- [Chrome 136 change to the debugging switches](https://developer.chrome.com/blog/remote-debugging-port)
- [Chrome 144: debug your browser session](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)
- [Auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect)
- Chromium source, newest state: [remote_debugging_server.cc](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc), [devtools_http_handler.cc](https://chromium.googlesource.com/chromium/src/+/HEAD/content/browser/devtools/devtools_http_handler.cc), [runtime_features.cc](https://chromium.googlesource.com/chromium/src/+/HEAD/content/child/runtime_features.cc), [content_switches.cc](https://chromium.googlesource.com/chromium/src/+/HEAD/content/public/common/content_switches.cc)
- [WebDriver standard, working draft of 2026-12-23](https://www.w3.org/TR/webdriver2/)
- [cua-driver: drive a browser](https://cua.ai/docs/cua-driver/guides/browsers), [platform support](https://cua.ai/docs/cua-driver/concepts/platform-support)
