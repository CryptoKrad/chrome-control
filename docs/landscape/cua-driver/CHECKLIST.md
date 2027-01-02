# Checklist: cua-driver

All read on 2026-12-29. 0.24.0 is the installed version; "newer" is a later release, up to 0.88.0. DevTools here means the driver's own DevTools route, which chrome-control does not use.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `get_window_state` gives the window as indented text lines. The caller must cut it down. | [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen) |
| see.find | yes | `query` returns matching lines and their parents. | `cua-driver describe`, 0.24.0 |
| see.diff | partial | Not in 0.24.0. Newer releases: `since: "latest"` returns added, changed and removed lines. | [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen), [pull request 10374](https://github.com/trycua/cua/pull/10374) |
| see.structured | yes | An `elements` list with role, label, value, frame and depth. From 0.35 ask for it with `tree_format`. | [elements](../../research/elements-2026-12-08.md), [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| see.screenshot | yes | An image of one window; `zoom` (0.24.0) or `region` (newer) cuts out a part. No capture by element. | `cua-driver list-tools`, 0.24.0, [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen) |
| see.article | no | No text extraction for articles. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| see.collect | no | No tool for long feeds. The caller scrolls and reads. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| see.console | partial | No own tool. The DevTools route sends permitted commands; which console commands are permitted is not verified. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| see.network | partial | As for the console: only through the DevTools route, and not verified. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| see.record | yes | `start_recording` saves each action with images before and after, and video on request. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| act.press | yes | `click` on an element of the last read. Newer releases accept only its `element_token`. | [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type), [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| act.fill | yes | `set_value` sets a field; `type_text` and `press_key` send keys. | [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type), [background](../../research/background-2026-11-14.md) |
| act.select | yes | `set_value` picks an option of a list; checkboxes and radio buttons are pressed. | [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type) |
| act.pointer | yes | Hover, drag, double-click and clicks by screenshot pixel. `hover` is its own tool in newer releases. | [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type) |
| act.scroll | yes | `scroll` for the page or at an element or point. | `cua-driver describe`, 0.24.0 |
| act.upload | partial | `browser_set_input_files` in 0.24.0, over DevTools only. Not in the current tool list. | `cua-driver list-tools`, 0.24.0, [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| act.download | partial | `browser_download` in 0.24.0, over DevTools only, into an approved folder. Not in the current tool list. | `cua-driver describe`, 0.24.0, [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| act.dialog | partial | `browser_dialog` in 0.24.0 or `Page.handleJavaScriptDialog` now, over DevTools. By accessibility, press the dialog's button. | `cua-driver describe`, 0.24.0, [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| act.script | partial | Only over DevTools, with `Runtime.evaluate`. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| nav.open | partial | A tool only over DevTools (`Page.navigate`). By accessibility, set the address bar and press Return. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers), [background](../../research/background-2026-11-14.md) |
| nav.tabs | partial | `get_browser_state` lists tabs over DevTools. By accessibility, tabs are elements to press. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| nav.frames | not verified | The pages read do not say how frames and shadow DOM appear in the tree. | [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen) |
| nav.wait | no | No wait for text or address in web content. `verify_state` could not see pages and was removed later. | [elements](../../research/elements-2026-12-08.md), [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| run.batch | partial | `run_steps` takes up to 64 actions. Not in 0.24.0. | [batch tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/batch-recording-and-settings), `cua-driver list-tools`, 0.24.0 |
| run.replay | partial | `replay_trajectory` in 0.24.0 repeats recorded calls, with no variables described. Not in the current list. | `cua-driver list-tools`, 0.24.0, [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| run.heal | no | A lost element is refused with `stale_element_token`. It is not matched to a similar one. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| run.schedule | no | None found in the pages read. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| ses.parallel | partial | Each connection has its own session and snapshots. Input goes one action at a time, on one screen and focus. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works) |
| ses.isolated | yes | `browser_prepare` starts a browser on a throwaway or a named profile. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| ses.background | yes | Background is the default: no raise, no real pointer, no change of front app. Some targets refuse. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works), [platform support](https://cua.ai/docs/cua-driver/concepts/platform-support) |
| ses.persist | yes | A named profile keeps its files. The user's own app keeps its state in any case. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| auth.existing | yes | Works in the open app by accessibility. DevTools access needs a person's grant and the browser's prompt. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works), [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| auth.sso | no | No own feature. An existing sign-in is used as it is. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| auth.handoff | no | No pause for a person at a password or code page. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| auth.vault | no | None found in the pages read. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| safe.approve | partial | A person must grant DevTools access to a signed-in profile. Other actions run without a prompt in standard mode. | [permissions](https://cua.ai/docs/cua-driver/guides/permissions) |
| safe.domains | partial | A list of web origins, on the DevTools route only. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| safe.actions | partial | A policy can deny tools or limit their arguments. It does not know what a button means. | [permissions](https://cua.ai/docs/cua-driver/guides/permissions) |
| safe.secrets | partial | Recording has `redact_values`. No masking of a read was found. | [batch tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/batch-recording-and-settings) |
| safe.injection | partial | The guide says to treat page text as untrusted. No marking in the output was found. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| safe.pace | no | No limit on speed. A delay between keys and steps can be set. | [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type), [batch tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/batch-recording-and-settings) |
| safe.audit | yes | Recording keeps each action with its arguments and images. It is off until started. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| perf.daemon | yes | A process stays running, with a local socket. `mcp` keeps one connection. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works) |
| perf.budget | yes | `max_elements`, `max_depth` and `query`; newer releases add `timeout_ms`. | `cua-driver describe`, 0.24.0, [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen) |
| perf.settle | no | 0.24.0 waits a fixed second after an action. Newer releases do not wait. Neither waits for the page. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works) |
| int.cli | yes | `cua-driver call <tool> <json>`. | [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools) |
| int.mcp | yes | `cua-driver mcp`. In 0.88 over standard input and output only. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| int.skill | yes | A skill is an MCP resource, and setup can install a skill pack. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
| plat.chromium | yes | By accessibility and over DevTools. Arc refuses DevTools connections. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| plat.firefox | partial | Accessibility and pixels only. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| plat.safari | partial | Accessibility and pixels only. | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |
| plat.os | yes | macOS, Windows and Linux, with limits by desktop on Linux. | [platform support](https://cua.ai/docs/cua-driver/concepts/platform-support) |
| new.window_order | yes | `list_windows` gives the stacking order as `z_index`, so a caller can work out which window is covered. | [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen) |
| new.effect | yes | Each action says if its effect was confirmed, not provable, or probably nothing. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works) |
| new.agent_cursor | yes | Draws an own cursor for the agent. `--no-overlay` turns it off. | [how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works) |
| new.telemetry | yes | Sends usage counts by default; can be turned off. | [operate](https://cua.ai/docs/cua-driver/guides/operate) |
