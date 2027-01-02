# Checklist: Chrome DevTools Protocol

All read on 2026-12-29. Each row says what the protocol itself offers, not what a tool on top of it can build.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | partial | No short text. A tool builds it from `Accessibility.getFullAXTree` or `Runtime.evaluate`. | [Accessibility domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl) |
| see.find | partial | `Accessibility.queryAXTree` finds nodes by role and name. No search in lines of text. | [Accessibility domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl) |
| see.diff | partial | Events tell of changed nodes (`Accessibility.nodesUpdated`). The client must build the difference. | [Accessibility domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl) |
| see.structured | yes | `Accessibility.getFullAXTree` and `DOMSnapshot.captureSnapshot`. | [DOMSnapshot domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/DOMSnapshot.pdl) |
| see.screenshot | yes | `Page.captureScreenshot`. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl) |
| see.article | no | No command for the main text of a page. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| see.collect | no | No command. A client scrolls and reads. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| see.console | yes | `Runtime.consoleAPICalled` and the `Log` domain send events. | [Log domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Log.pdl), [Runtime domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/js_protocol.pdl) |
| see.network | yes | The `Network` domain sends events and gives bodies. | [Network domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Network.pdl) |
| see.record | yes | `Page.startScreencast` for frames, `Tracing` for a trace. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl), [Tracing domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Tracing.pdl) |
| act.press | partial | A client finds the element, then sends a mouse event to its place. No press by label. | [Input domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl) |
| act.fill | yes | `Input.dispatchKeyEvent` for keys, `Input.insertText` for whole text. | [Input domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl) |
| act.select | partial | No own command. A client uses keys, the mouse or script. | [Input domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl) |
| act.pointer | yes | `Input.dispatchMouseEvent` and `Input.dispatchDragEvent`. | [Input domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl) |
| act.scroll | yes | Wheel events or `Input.synthesizeScrollGesture`. | [Input domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Input.pdl) |
| act.upload | yes | `DOM.setFileInputFiles`. | [DOM domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/DOM.pdl) |
| act.download | yes | `Browser.setDownloadBehavior` sets the folder; events give the progress. | [Browser domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Browser.pdl) |
| act.dialog | yes | `Page.handleJavaScriptDialog`. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl) |
| act.script | yes | `Runtime.evaluate`. | [Runtime domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/js_protocol.pdl) |
| nav.open | yes | `Page.navigate`, `Page.reload`, `Page.navigateToHistoryEntry`. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl) |
| nav.tabs | yes | `Target.getTargets`, `createTarget`, `activateTarget`, `closeTarget`. | [Target domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Target.pdl) |
| nav.frames | yes | `Page.getFrameTree`; frames in another process are attached with `Target.setAutoAttach`. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl), [Target domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Target.pdl) |
| nav.wait | partial | No wait command. Events for load and network let a client wait. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl) |
| run.batch | no | One command for each message. A script can do several things in the page. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| run.replay | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| run.heal | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| run.schedule | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| ses.parallel | partial | Several clients can attach at once. Nothing keeps them from using the same tab. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| ses.isolated | yes | `Target.createBrowserContext`, or a browser on its own `--user-data-dir`. | [Target domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Target.pdl) |
| ses.background | partial | cua-driver reports pointer input in background tabs of Chrome on macOS. Some commands bring the window forward. | [platform support](https://cua.ai/docs/cua-driver/concepts/platform-support) |
| ses.persist | yes | A browser on its own folder keeps its sign-in. | [Chrome 136](https://developer.chrome.com/blog/remote-debugging-port) |
| auth.existing | partial | Only through the switch in Chrome 144 or later, with the user's approval. The start flags do not work on the default profile. | [Chrome 136](https://developer.chrome.com/blog/remote-debugging-port), [Chrome 144](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session) |
| auth.sso | no | No own feature. An existing sign-in is used as it is. | [auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect) |
| auth.handoff | no | Not part of the protocol. A person can use the same window. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| auth.vault | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| safe.approve | partial | Chrome asks the user for each connection made through the switch. It does not ask for each site or action. | [Chrome 144](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session) |
| safe.domains | no | A client reaches the whole profile. | [auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect) |
| safe.actions | no | Clients are assumed to be trusted. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| safe.secrets | no | Cookies and storage are readable. | [auto-connect guide](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect) |
| safe.injection | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| safe.pace | no | Not part of the protocol. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| safe.audit | no | No record is kept. The Protocol Monitor in DevTools shows messages as they happen. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| perf.daemon | yes | One WebSocket or pipe stays open. A client must keep it itself. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| perf.budget | no | Answers are not cut. A depth can be given for the accessibility tree. | [Accessibility domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Accessibility.pdl) |
| perf.settle | partial | Load and network events allow it. The client decides when a page has settled. | [Page domain](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/Page.pdl) |
| int.cli | no | A protocol, not a program. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| int.mcp | no | Not itself. Google's Chrome DevTools for agents is an MCP server on top of it. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| int.skill | no | Not itself. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| plat.chromium | yes | Chromium, Chrome and other browsers on the Blink engine. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| plat.firefox | no | Removed. Firefox now has WebDriver BiDi only. | [Firefox preferences](https://firefox-source-docs.mozilla.org/remote/Prefs.html) |
| plat.safari | no | The protocol is for Blink-based browsers. | [protocol site](https://chromedevtools.github.io/devtools-protocol/) |
| plat.os | yes | The server source covers macOS, Windows and Linux. | [server source](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc) |
| new.pipe | yes | `--remote-debugging-pipe`: no port, so no other program can connect. | [switch list](https://chromium.googlesource.com/chromium/src/+/HEAD/content/public/common/content_switches.cc) |
| new.page_told | partial | `navigator.webdriver` is true for four start flags. The value with the Chrome 144 switch is not verified. | [feature source](https://chromium.googlesource.com/chromium/src/+/HEAD/content/child/runtime_features.cc) |
| new.user_sees | yes | Chrome shows a banner while a session from the Chrome 144 switch is active. | [Chrome 144](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session) |
| new.admin_policy | yes | An administrator can forbid remote debugging. | [server source](https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/devtools/remote_debugging_server.cc) |
