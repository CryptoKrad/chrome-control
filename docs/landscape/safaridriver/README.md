# safaridriver

## In short
safaridriver is Apple's own program to automate Safari. It comes with macOS and Safari at `/usr/bin/safaridriver`, at no extra price; it is closed software from Apple ([Apple: testing](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari)). It speaks classic WebDriver over HTTP. Since Safari 27 the same program is also an MCP server for AI agents, with `--mcp` ([WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/)).

- On this Mac: Safari 26.2, by `safaridriver --version`. It is older than the MCP server.
- Newest release notes read: [Safari 27.3](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes).
- Date read: 2026-12-29.

The main finding: its sessions cannot use the user's existing sign-in. Both modes work in a separate window that starts empty.

## How it works
**WebDriver mode.** `safaridriver -p <port>` starts a local web server. A client sends one HTTP request for each command. The driver checks it, passes it to Safari and returns the result ([Apple: testing](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari)). It can also drive Safari on a paired iPhone or iPad, or on a simulator (`man safaridriver`).

**MCP mode, Safari 27 and later.** The agent starts `/usr/bin/safaridriver --mcp`. It gets 17 tools, among them `navigate_to_url`, `get_page_content`, `page_interactions`, `screenshot`, `evaluate_javascript`, `list_network_requests` and `browser_dialogs` ([Apple: connecting an agent](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari)).

**The path of one action in MCP mode.** The agent first calls `navigate_to_url`, and Safari opens a new window with a banner that says an agent controls it. `get_page_content` gives the text. `page_interactions` does a list of clicks, typing and scrolls in one call. If the agent asks for tabs before the first page is open, the server may return an error (same page).

**WebDriver BiDi.** MDN lists one BiDi command in Safari, `browser.close`, in part ([data](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi)). Work goes on: Safari 27.3 lists a BiDi fix ([notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)), and Technology Preview 254 adds a first form of the BiDi screenshot command ([notes](https://developer.apple.com/documentation/safari-technology-preview-release-notes/stp-release-254)).

## Sessions and sign-in
- **No existing sign-in.** Apple says a session "always starts from a clean slate", like a private window, and cannot read history, AutoFill data or other private data of normal browsing ([Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari)). WebKit says that the MCP server has no access to personal information in Safari, such as AutoFill or other browser activity ([WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/)). WebKit's post on Safari 10 names cookies and local storage of earlier sessions as things a session does not get ([WebKit, 2016](https://webkit.org/blog/6900/webdriver-support-in-safari-10/)).
- **A person can sign in again inside the window.** One user reports that Touch ID sign-in worked there by hand, with trouble on Google's page ([Flavio Copes](https://flaviocopes.com/safari-mcp/)). This is not from Apple.
- **One session at a time.** Only one Safari and one WebDriver session can run ([Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari)). So several agents cannot share it.
- **The user's input is blocked.** In WebDriver mode a clear "glass pane" lies over the window. If the user breaks it, the session ends for good and the window stays open (same page).

## Safety
**What the user must approve.**
- WebDriver mode: run `safaridriver --enable` once. It asks for the user's password and turns on remote automation in Safari (`man safaridriver`).
- MCP mode: in Safari's settings, show the web developer features, then check "Allow remote automation and external agents" ([Apple: connecting an agent](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari)).
- No approval for each session is described.

**What other local programs could reach.** The web server accepts connections from the same machine only, and from several clients (`man safaridriver`). The manual names no password for a client. So once automation is on, a local program could start a session, but it would get an empty window and not the user's sign-ins.

**Can page code tell?** The WebDriver standard defines `navigator.webdriver` as true under remote control ([WebDriver](https://www.w3.org/TR/webdriver2/#interface)). No Apple page that was read says what Safari returns in either mode.

**Can the user tell?** Yes. The window has an orange address field in WebDriver mode ([Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari)) and a banner in MCP mode ([Apple: connecting an agent](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari)). One user shows the banner with a Stop button ([Flavio Copes](https://flaviocopes.com/safari-mcp/)).

**Data.** The MCP server runs on the Mac and makes no network calls of its own. Page text and images go to the agent. WebKit advises to use only agents you trust ([WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/)).

**Limits, prompt injection, pacing, site rules.** The pages read describe no list of allowed sites, no guard for risky actions and no pacing.

## Speed and tokens
- No published time for a command was found.
- One user reports that an answer of 32 kB or more goes to a temporary file and the agent gets only its path ([Flavio Copes](https://flaviocopes.com/safari-mcp/)). This was not found in Apple's pages.
- `page_interactions` takes several steps in one call, and `navigate_to_url` returns the page's text at once ([Apple: connecting an agent](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari)). Both save calls.
- Safari 27.2 fixed a fault where Safari took the keyboard focus when the agent made a tab or a screenshot ([notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes)).

## What to take from it
1. **Do not use it for the user's signed-in work.** It is built to keep that out. For signed-in Safari, only the accessibility route is left, and that needs its own test.
2. **It is a good engine for clean test windows in Safari** from version 27, with no extra program. chrome-control need not build that.
3. **Return the page's text with the navigation.** `navigate_to_url` does this and saves a call. chrome-control's `open` already prints the first lines of the page; keep that.
4. **Take several actions in one call**, as `page_interactions` does.
5. **Show the user which window an agent controls, with a way to stop it.** Safari's banner is a clear model.
6. **Put a large answer in a file and give the path.** It caps the tokens of one answer.
7. **Avoid the single session.** It would rule out several agents at once, which is a priority here.

## Not verified
- The value of `navigator.webdriver` in Safari, in both modes.
- Whether the MCP mode allows more than one agent window at a time. Apple's limit of one session is written for WebDriver.
- Whether the MCP window shares cookies with normal windows. WebKit says "personal information" without the word cookies; a third party says cookies are apart ([Flavio Copes](https://flaviocopes.com/safari-mcp/)).
- Whether WebDriver mode works with the window behind other apps.
- Nothing was run except `safaridriver --version`. The MCP mode cannot run on Safari 26.2.

## Sources
All read on 2026-12-29.
- [Apple: testing with WebDriver in Safari](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari)
- [Apple: about WebDriver for Safari](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari)
- [Apple: WebDriver commands for Safari 12 and later](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later)
- [Apple: connecting an AI agent to Safari](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari)
- [WebKit: Safari MCP server, 2026-07-01](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/)
- [WebKit: WebDriver support in Safari 10](https://webkit.org/blog/6900/webdriver-support-in-safari-10/)
- Release notes: [Safari 27](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes), [27.2](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes), [27.3](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes), [Technology Preview 254](https://developer.apple.com/documentation/safari-technology-preview-release-notes/stp-release-254)
- `man safaridriver` and `safaridriver --version` on this Mac (Safari 26.2)
- [MDN's compatibility data for BiDi](https://github.com/mdn/browser-compat-data/tree/main/webdriver/bidi)
- [WebDriver standard](https://www.w3.org/TR/webdriver2/)
- [Flavio Copes: Safari's MCP server](https://flaviocopes.com/safari-mcp/), a user's report, not Apple's
