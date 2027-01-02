# Checklist: safaridriver

All read on 2026-12-29. "MCP" is the mode of Safari 27 and later. "WebDriver" is the older mode.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | MCP: `get_page_content`, as Markdown, HTML or JSON. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.find | partial | WebDriver finds elements by selector; MCP can run a script. No line search. | [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later), [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.diff | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.structured | yes | MCP: `get_page_content` as JSON. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.screenshot | yes | The page in both modes; one element in WebDriver. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| see.article | not verified | `get_page_content` gives page text. Whether it picks out the main text is not said. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.collect | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.console | yes | MCP: `browser_console_messages`. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| see.network | yes | MCP: `list_network_requests` and `get_network_request`. One user got an empty list. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [a user's report](https://flaviocopes.com/safari-mcp/) |
| see.record | partial | WebDriver can start a timeline recording in Web Inspector. No video. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari) |
| act.press | yes | MCP: `page_interactions`. WebDriver: click on a found element. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.fill | yes | Typing in both modes. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.select | partial | By click or script. No own command. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.pointer | yes | MCP names hover. WebDriver has pointer actions. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.scroll | yes | MCP: `page_interactions`. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| act.upload | not verified | No upload tool in MCP. For WebDriver the pages read do not say. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.download | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.dialog | yes | MCP: `browser_dialogs`. WebDriver: alert commands. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| act.script | yes | MCP: `evaluate_javascript`. WebDriver: script commands. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| nav.open | yes | MCP: `navigate_to_url`. WebDriver also has back, forward and reload. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| nav.tabs | yes | MCP: `list_tabs`, `create_tab`, `switch_tab`, `close_tab`. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| nav.frames | partial | WebDriver can switch to a frame. For MCP nothing is said. | [Apple: commands](https://developer.apple.com/documentation/webkit/macos-webdriver-commands-for-safari-12-and-later) |
| nav.wait | partial | MCP: `wait_for_navigation`. No wait for a text. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| run.batch | partial | MCP: `page_interactions` does a list of actions in one call. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| run.replay | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| run.heal | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| run.schedule | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| ses.parallel | no | One Safari and one WebDriver session at a time. For MCP the pages do not say. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari) |
| ses.isolated | yes | Each session is a separate window that starts empty. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari), [WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/) |
| ses.background | partial | Safari 27.2 fixed a loss of focus in MCP mode. For WebDriver nothing is said. | [Safari 27.2](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes) |
| ses.persist | no | WebDriver sessions keep nothing from earlier ones. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari) |
| auth.existing | no | Kept apart from the user's browsing by design. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari), [WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/) |
| auth.sso | no | No own feature. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| auth.handoff | partial | A person can use the window in MCP mode, by one user's report. WebDriver blocks the user's input. | [a user's report](https://flaviocopes.com/safari-mcp/), [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari) |
| auth.vault | no | No access to AutoFill. | [WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/) |
| safe.approve | partial | One setting turns automation on for all. No approval by site or action. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari), `man safaridriver` |
| safe.domains | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| safe.actions | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| safe.secrets | partial | The user's own data is out of reach. What is typed in the window is not hidden. | [WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/) |
| safe.injection | no | Only the advice to use agents you trust. | [WebKit](https://webkit.org/blog/18136/introducing-the-safari-mcp-server-for-web-developers/) |
| safe.pace | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| safe.audit | partial | `--diagnose` writes logs of WebDriver sessions. | `man safaridriver` |
| perf.daemon | yes | The program stays running and serves one session. | `man safaridriver`, [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| perf.budget | partial | A large answer goes to a file, by one user's report. | [a user's report](https://flaviocopes.com/safari-mcp/) |
| perf.settle | partial | Navigation waits for the page to load. No wait after other actions is described. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| int.cli | no | The command only starts a server. | `man safaridriver` |
| int.mcp | yes | `safaridriver --mcp`, Safari 27 or later. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| int.skill | no | None found in the pages read. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| plat.chromium | no | Safari only. | `man safaridriver` |
| plat.firefox | no | Safari only. | `man safaridriver` |
| plat.safari | yes | The Safari that belongs to it, or Technology Preview with its own copy. | [Apple: testing](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari) |
| plat.os | partial | Runs on macOS. WebDriver can also drive an iPhone, an iPad or a simulator. | `man safaridriver` |
| new.user_sees | yes | An orange address field or a banner marks the window. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari), [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
| new.input_lock | yes | WebDriver blocks stray input with a glass pane; the user can break it to stop. | [Apple: about](https://developer.apple.com/documentation/webkit/about-webdriver-for-safari) |
| new.media | yes | MCP can set the window size and media, such as print. | [Apple: agent guide](https://developer.apple.com/documentation/safari-developer-tools/connecting-an-ai-agent-to-safari) |
