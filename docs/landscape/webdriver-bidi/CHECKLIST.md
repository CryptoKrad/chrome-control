# Checklist: WebDriver BiDi

All read on 2026-12-29. Each row says what the protocol itself offers. A Firefox version is the first one with support, by MDN's data.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | partial | No short text. A tool builds it with `script.evaluate`. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.find | partial | `browsingContext.locateNodes` finds elements by text, role and name, CSS or XPath. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.diff | no | No command. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.structured | partial | `locateNodes` and `script.evaluate` return nodes as JSON. No command for the whole page. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.screenshot | yes | `browsingContext.captureScreenshot`, with a clip for one element. | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| see.article | no | No command. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.collect | no | No command. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.console | yes | The event `log.entryAdded`. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| see.network | yes | Events for requests and answers; `network.getData` for bodies (Firefox 143). | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| see.record | partial | `browsingContext.startScreencast`: Firefox 154 has it, Chrome does not. | [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| act.press | partial | Find the element, then `input.performActions` on it. No press by label. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| act.fill | yes | `input.performActions` with key input. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| act.select | partial | No own command. Use input or script. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| act.pointer | yes | `input.performActions` with pointer input. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| act.scroll | yes | `input.performActions` with wheel input. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| act.upload | yes | `input.setFiles` (Firefox 125). | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| act.download | yes | `browser.setDownloadBehavior` (Firefox 149) and download events. | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| act.dialog | yes | `browsingContext.handleUserPrompt` (Firefox 129). | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| act.script | yes | `script.evaluate` and `script.callFunction`. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| nav.open | yes | `browsingContext.navigate`, `reload`, `traverseHistory`. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| nav.tabs | yes | `browsingContext.getTree`, `create`, `activate`, `close`. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| nav.frames | yes | Frames are contexts of their own in `getTree`. Shadow DOM is reached by script or a start node. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| nav.wait | partial | `navigate` can wait until the page is interactive or complete. No wait for a text. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| run.batch | partial | One list of input actions in one command. No mix of commands. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| run.replay | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| run.heal | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| run.schedule | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| ses.parallel | partial | Chrome allows several sessions since 126. Firefox does not. | [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| ses.isolated | yes | `browser.createUserContext` (Firefox 124). | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| ses.background | not verified | The documents do not say if the window stays behind other apps. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| ses.persist | partial | The browser's profile decides. The standard advises a new profile for each session. | [WebDriver](https://www.w3.org/TR/webdriver2/) |
| auth.existing | partial | Firefox must be started with the flag. No limit on the profile was found, and no test was made. | [MDN guide](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection), [Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html) |
| auth.sso | no | No own feature. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| auth.handoff | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| auth.vault | no | Not for stored passwords. `network.continueWithAuth` answers an HTTP sign-in only. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| safe.approve | no | The start flag is the only consent described. | [Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html) |
| safe.domains | no | A client reaches all of the browser. | [Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html) |
| safe.actions | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| safe.secrets | no | Cookies are readable. | [Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html) |
| safe.injection | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| safe.pace | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| safe.audit | no | Not part of the protocol. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| perf.daemon | yes | One WebSocket stays open. A client must keep it itself. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| perf.budget | partial | `locateNodes` takes a highest number of nodes. Other answers are not cut. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| perf.settle | partial | Load and network events allow it. The client decides. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| int.cli | no | A protocol, not a program. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| int.mcp | no | Not itself. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| int.skill | no | Not itself. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| plat.chromium | partial | Has most commands, but needs the Chromium BiDi wrapper. | [MDN guide](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| plat.firefox | yes | Built in. MDN lists support for most commands. | [MDN guide](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| plat.safari | no | Not usable yet: MDN lists one command, in part. Apple is working on it. | [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
| plat.os | yes | The standard names no system. MDN gives a start command for macOS too. | [MDN guide](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection) |
| new.page_told | yes | `navigator.webdriver` is true while a session is active, by the standard. | [WebDriver](https://www.w3.org/TR/webdriver2/), [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| new.events | yes | The client subscribes to events by name and by tab. | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| new.intercept | yes | Requests can be held, changed or refused (`network.addIntercept`). | [editor's draft](https://w3c.github.io/webdriver-bidi/) |
| new.extensions | yes | `webExtension.install` (Firefox 137). | [editor's draft](https://w3c.github.io/webdriver-bidi/), [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi) |
