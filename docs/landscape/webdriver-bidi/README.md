# WebDriver BiDi

## In short
WebDriver BiDi is a standard protocol to control a browser from another program. "BiDi" is short for bidirectional: the browser can also send events to the client. The W3C, the web standards body, publishes it; the editors work at Mozilla and Google ([editor's draft](https://w3c.github.io/webdriver-bidi/)). It is an open standard with no price. Firefox is the main case here; the page read is the editor's draft of 2026-12-29.

Support, counted on 2026-12-29 from [MDN's data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi): of 102 commands and events, Chrome has 100, Firefox 85, and Safari one, in part (`browser.close`).

## How it works
**The parts.** The browser (the "remote end") listens for a WebSocket connection. The client sends commands as JSON and gets answers and events on the same connection ([editor's draft](https://w3c.github.io/webdriver-bidi/)).

**Two ways to start** ([MDN](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection)):
- Start Firefox with `--remote-debugging-port`. The address is `ws://127.0.0.1:<port>/session`, by default port 9222. Then send `session.new`.
- Start a classic WebDriver session through a driver such as geckodriver, and ask for `webSocketUrl: true`.

Firefox speaks BiDi itself. Chromium browsers need an extra layer, the Chromium BiDi wrapper (same page).

**The path of one action.** `browsingContext.locateNodes` finds an element by CSS, XPath, text or accessibility role and name. `input.performActions` sends pointer, key or wheel input to it ([editor's draft](https://w3c.github.io/webdriver-bidi/)). The classic standard requires that such input makes events with `isTrusted` true ([WebDriver](https://www.w3.org/TR/webdriver2/#actions)).

**How it differs from classic WebDriver.**

| Point | Classic WebDriver | WebDriver BiDi |
|---|---|---|
| Connection | One HTTP request for each command, to a driver program | One WebSocket that stays open |
| Events | None; the client polls | Page loads, dialogs, network, console and more ([editor's draft](https://w3c.github.io/webdriver-bidi/)) |
| Work in several tabs | One current tab, and the client switches | Each command names its tab |
| Network and console | Not in the standard's command set | Built in |

**CDP in Firefox** is gone. Mozilla deprecated it from Firefox 129 ([Mozilla](https://fxdx.dev/deprecating-cdp-support-in-firefox-embracing-the-future-with-webdriver-bidi/)), and since Firefox 141 BiDi is the only protocol ([preferences](https://firefox-source-docs.mozilla.org/remote/Prefs.html)).

## Sessions and sign-in
- **A signed-in profile.** The protocol works on the browser that was started with the flag, whatever profile that is. The Firefox pages read name no limit such as the one of Chrome 136. The standard advises a new profile for each session, to keep private data out ([WebDriver, Privacy](https://www.w3.org/TR/webdriver2/#privacy)).
- **What the user must approve.** Nothing is asked in the documents read: the start flag is the consent ([Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html)). The user must close Firefox and start it again with the flag, unless it already runs with it.
- **Start without a restart.** Firefox's newest source has a way to start the server at run time. It is behind a preference, `remote.experimental.dynamicstart.enabled`, which is off by default ([RemoteAgent](https://github.com/mozilla-firefox/firefox/blob/main/remote/components/RemoteAgent.sys.mjs)). No user document was found.
- **Separate sessions in one browser.** `browser.createUserContext` makes a separate store for cookies and other site data ([editor's draft](https://w3c.github.io/webdriver-bidi/)). Firefox has it since version 124 ([MDN's data](https://github.com/mdn/browser-compat-data/blob/main/webdriver/bidi/browser.json)).
- **Several clients.** Firefox does not support several BiDi sessions at once; Chrome does since 126 ([MDN's data](https://github.com/mdn/browser-compat-data/blob/main/webdriver/bidi/session.json)).

## Safety
- **What an attached client can reach.** Mozilla says it gets "access to all browser internals", which includes cookies ([Firefox security page](https://firefox-source-docs.mozilla.org/remote/Security.html)).
- **What other local programs could reach.** Firefox accepts connections from the same machine only. The security page describes no password, so a local program that finds the port can try to connect. Firefox checks the host and origin of a request, with the flags `--remote-allow-hosts` and `--remote-allow-origins` to widen this ([RemoteAgent](https://github.com/mozilla-firefox/firefox/blob/main/remote/components/RemoteAgent.sys.mjs)). Mozilla's view is that it can do little against someone who can already run programs as the user (security page).
- **Can page code tell?** Yes, by the standard. `navigator.webdriver` is true while the browser is under remote control ([WebDriver](https://www.w3.org/TR/webdriver2/#interface)). BiDi sets the same flag, and clears it when the last session ends ([editor's draft](https://w3c.github.io/webdriver-bidi/)). Firefox returns true while its automation server runs, for Marionette (its older protocol) and for BiDi ([Navigator.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/base/Navigator.cpp)). In the newest source, a server started at run time can be marked as "not browser automation"; the comment gives tools and assisted browsing as examples, and the value then stays false ([RemoteAgent](https://github.com/mozilla-firefox/firefox/blob/main/remote/components/RemoteAgent.sys.mjs)).
- **Changed settings.** When the server starts, Firefox also changes preferences to suit tests, such as no automatic updates. A value the user set stays ([preferences](https://firefox-source-docs.mozilla.org/remote/Prefs.html)). This matters for a user's own profile: updates would be off during such use.
- **Pacing and site rules.** Not part of the protocol.

## Speed and tokens
- No published time for one command was found.
- By design it saves waiting: one open connection, and events in place of polling. `browsingContext.navigate` can itself wait until the page is interactive or complete ([editor's draft](https://w3c.github.io/webdriver-bidi/)).
- The protocol has no text snapshot of a page and no notion of tokens. A tool must build its own short text.

## What to take from it
1. **Take the shape, not the engine, for now.** Three ideas fit chrome-control: name the tab in each command, subscribe to events, and find elements by role and name.
2. **If Firefox becomes a goal, use BiDi.** It is the only DevTools-style protocol left in Firefox. The accessibility engine could work too, with no flag, but that needs its own test.
3. **Do not start the user's own Firefox profile with the flag without telling them.** It opens the browser to local programs and changes preferences. A Firefox of the tool's own on its own folder has neither problem for the user's data.
4. **Do not plan parallel agents on one Firefox.** It takes one session at a time. One kept process would have to share it.
5. **Do not wait for Safari.** MDN lists one command there, in part; see [safaridriver](../safaridriver/README.md).
6. **Leave `navigator.webdriver` as the browser sets it.** The standard wants browsers to tell pages, and this project does not disguise itself.

## Not verified
- Whether a signed-in Firefox profile works well with the flag. The documents name no limit, but no test was made.
- When Firefox's run-time start will be usable, and for whom.
- Whether BiDi input leaves the window in the background on macOS.
- The time of single commands.
- Chrome's own rules for a BiDi connection to a user's profile. The Chrome 136 limit applies to its debugging switches ([Chrome blog](https://developer.chrome.com/blog/remote-debugging-port)).

## Sources
All read on 2026-12-29.
- [WebDriver BiDi, editor's draft of 2026-12-29](https://w3c.github.io/webdriver-bidi/)
- [WebDriver, working draft of 2026-12-23](https://www.w3.org/TR/webdriver2/)
- [MDN: create a BiDi connection](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection)
- [MDN's compatibility data for BiDi](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi)
- [Firefox: security of the Remote Agent](https://firefox-source-docs.mozilla.org/remote/Security.html), [preferences](https://firefox-source-docs.mozilla.org/remote/Prefs.html)
- Firefox source, newest state: [RemoteAgent.sys.mjs](https://github.com/mozilla-firefox/firefox/blob/main/remote/components/RemoteAgent.sys.mjs), [Navigator.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/base/Navigator.cpp)
- [Mozilla: end of CDP in Firefox](https://fxdx.dev/deprecating-cdp-support-in-firefox-embracing-the-future-with-webdriver-bidi/)
- [Chrome 136 change to the debugging switches](https://developer.chrome.com/blog/remote-debugging-port)
