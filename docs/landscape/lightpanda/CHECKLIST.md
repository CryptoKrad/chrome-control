# lightpanda checklist

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `tree` prints one line for each element. `markdown` reads the page or one part of it. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.find | partial | `findElement` finds elements by role and name, also with a pattern. It finds elements, not lines of text. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.diff | yes | `tree` with `delta` returns only what changed since the last full tree. It must be asked for; an action does not print it. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.structured | yes | `extract` with CSS selectors, and `structuredData` for the data that the site publishes itself. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.screenshot | partial | An image of the text or of the boxes of the page or one node. No images, fonts or colours. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.article | partial | Markdown can leave out menus, side columns and page footers. A special article reader was not found. | [Markdown and tree](https://lightpanda.io/docs/guides/markdown-axtree) |
| see.collect | not verified | Not found as a function. A saved script can repeat steps in a loop. | [PandaScript](https://lightpanda.io/docs/usage/pandascript) |
| see.console | yes | `consoleLogs` returns the messages since the last call. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| see.network | partial | A CDP client can follow and stop requests. A tool for the agent was not found. | [README](https://github.com/lightpanda-io/browser) |
| see.record | partial | `--trace` writes the steps of agent mode to a file. No video, because nothing is drawn. | [Agent options](https://lightpanda.io/docs/reference/cli/agent) |
| act.press | yes | `click` by CSS selector or node number. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.fill | partial | `fill` sets the text. `press` sends one key with key events. Typing a whole text key by key was not found. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.select | yes | `selectOption` and `setChecked`. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.pointer | partial | `hover`. Drag, double-click and a click by coordinates are not in the tool list. A CDP client can aim at coordinates. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.scroll | yes | `scroll` on the page or one element. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.upload | partial | The source of the CDP server holds a command to set files. A tool for the agent was not found. | [dom.zig](https://github.com/lightpanda-io/browser/blob/0c81ef9/src/server/cdp/domains/dom.zig) |
| act.download | yes | `download` saves an address to a relative path, with the cookies of the session. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| act.dialog | partial | Dialogs return at once. A CDP client can set the answer before the dialog opens. | [lp.zig](https://github.com/lightpanda-io/browser/blob/0c81ef9/src/server/cdp/domains/lp.zig) |
| act.script | yes | `evaluate`. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| nav.open | partial | `goto` with a wait condition. Commands for back and reload are not in the tool list. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| nav.tabs | partial | One page for each connection. `popups` lists windows that the page opened and switches between them. | [Multi-client](https://lightpanda.io/blog/posts/how-we-built-multiclient), [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| nav.frames | partial | Frames are not loaded unless `--load-resources iframe` is given. Shadow DOM is part of the browser; how the tools read it was not found. | [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| nav.wait | yes | `waitForSelector`, `waitForScript` and `waitForState`, each with a limit. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| run.batch | yes | The `run` tool runs a whole script in one call. | [README](https://github.com/lightpanda-io/browser) |
| run.replay | partial | A saved PandaScript repeats without a model. `$LP_` names act as variables; command-line arguments are not supported. | [PandaScript](https://lightpanda.io/docs/usage/pandascript) |
| run.heal | not verified | Not found in the pages read. | [Agent mode](https://lightpanda.io/docs/usage/agent) |
| run.schedule | not verified | Not found in the pages read. | [Agent mode](https://lightpanda.io/docs/usage/agent) |
| ses.parallel | yes | Up to 16 CDP connections by default, or one MCP session for each client over HTTP. | [serve](https://lightpanda.io/docs/reference/cli/serve), [README](https://github.com/lightpanda-io/browser) |
| ses.isolated | yes | Each connection or session has its own page, cookies and memory. | [README](https://github.com/lightpanda-io/browser) |
| ses.background | yes | There is no window. | [Agent mode](https://lightpanda.io/docs/usage/agent) |
| ses.persist | partial | A cookie file can be loaded and saved. Only cookies, and only the default session in the MCP server. | [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| auth.existing | no | It is a separate browser. A cookie file from another browser can be loaded. | [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| auth.sso | not verified | Not found in the pages read. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| auth.handoff | no | There is no window for a person. No live view was found. | [Agent mode](https://lightpanda.io/docs/usage/agent) |
| auth.vault | partial | `login` uses values from environment variables and never returns them. A password manager was not found. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| safe.approve | not verified | Not found in the pages read. | [MCP](https://lightpanda.io/docs/usage/mcp) |
| safe.domains | partial | Address patterns, address ranges and private networks can be blocked. A list of allowed sites was not found. | [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| safe.actions | partial | `--tools` offers fewer tools, but it is not a sandbox. A check for purchases was not found. | [MCP](https://lightpanda.io/docs/usage/mcp) |
| safe.secrets | yes | `$LP_` names are replaced inside the browser and put back as names in saved scripts. | [PandaScript](https://lightpanda.io/docs/usage/pandascript) |
| safe.injection | partial | The advice is one browser for each task with few rights. A mark around page text was not found. | [Browser security](https://lightpanda.io/blog/posts/browser-security-in-the-age-of-ai-agents) |
| safe.pace | yes | `--http-nav-delay` spaces page loads on one host. `--obey-robots` follows `robots.txt`. Both are off by default. | [Best practices](https://lightpanda.io/blog/posts/best-practices-for-using-lightpanda), [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| safe.audit | partial | `--trace` in agent mode writes each step with time, size and address. For the MCP server it was not found. | [Agent options](https://lightpanda.io/docs/reference/cli/agent) |
| perf.daemon | yes | `serve` or `mcp` stays running and keeps the page loaded between calls. | [MCP](https://lightpanda.io/docs/usage/mcp) |
| perf.budget | yes | `maxBytes` on `tree` and `markdown`. The tree keeps important lines first and counts what is missing. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| perf.settle | yes | `settled` ignores requests from background work. In the vendor test: 85.8% complete at 1.9 s. | [waitUntil settled](https://lightpanda.io/blog/posts/wait-until-settled) |
| int.cli | partial | `fetch`, `agent` and `run` from the shell. Single steps such as a click need the agent, a script or a server. | [Best practices](https://lightpanda.io/blog/posts/best-practices-for-using-lightpanda) |
| int.mcp | yes | Built in, over standard input or HTTP. The cloud has it too. | [MCP](https://lightpanda.io/docs/usage/mcp), [Local or cloud](https://lightpanda.io/docs/core-concepts/local-vs-cloud) |
| int.skill | yes | An agent skill, and a script guide that MCP clients can load. | [README](https://github.com/lightpanda-io/browser), [MCP](https://lightpanda.io/docs/usage/mcp) |
| plat.chromium | no | A new browser. It uses the JavaScript engine V8, but not Chrome. | [README](https://github.com/lightpanda-io/browser) |
| plat.firefox | no | A new browser. | [README](https://github.com/lightpanda-io/browser) |
| plat.safari | no | A new browser, not based on WebKit. | [README](https://github.com/lightpanda-io/browser) |
| plat.os | partial | macOS and Linux. Windows only through WSL. | [System requirements](https://lightpanda.io/docs/run-locally/installation/system-requirements) |
| new.host-delay | yes | A minimum time between page loads on one host, for each script and agent. | [Common options](https://lightpanda.io/docs/reference/cli/common-options) |
| new.page-status | yes | The reply says when a page is an error page, a bot check, or lacks frames or WebGL. | [MCP tools](https://lightpanda.io/docs/reference/mcp-tools) |
| new.priority-cut | yes | A limited tree keeps alerts, dialogs and invalid fields before plain text. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| new.fewer-tools | yes | `--tools` lists only the named tools, to save space in the context. | [MCP](https://lightpanda.io/docs/usage/mcp) |
| new.site-tools | yes | The agent can list and call tools that a page offers to agents (WebMCP). | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| new.login-preview | yes | `login` with `decideOnly` shows the chosen fields and types nothing. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
| new.page-classify | yes | `classify` asks a small model if the page is a sign-in wall, a CAPTCHA, a paywall and others. | [Browser tools](https://lightpanda.io/docs/reference/browser-tools) |
