# steel checklist

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `snapshot` prints the accessibility tree as short lines with references. `interactive`, `compact` and `depth` make it shorter. | [Snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs) |
| see.find | partial | `find` returns up to 50 matching elements by role, text, label or selector. It finds elements, not lines of text. | [Commands reference](https://steel.dev/docs/reference/commands) |
| see.diff | yes | `--diff`, or `observe` with `mode: "diff"`, returns only the changed lines after an action. | [Commands](https://steel.dev/docs/control/commands) |
| see.structured | partial | `get` returns one value as JSON, and `eval` returns the result of a script. A schema for a whole page was not found. | [Commands reference](https://steel.dev/docs/reference/commands) |
| see.screenshot | yes | The visible part, the full page, or one element. PNG, JPEG or WebP. | [Commands reference](https://steel.dev/docs/reference/commands) |
| see.article | yes | `get` with `markdown` returns the main content of the page. | [Commands reference](https://steel.dev/docs/reference/commands) |
| see.collect | not verified | Not found in the pages read. | [Commands reference](https://steel.dev/docs/reference/commands) |
| see.console | yes | `sessions.logs` holds console messages and page errors. | [Logs](https://steel.dev/docs/observability/logs) |
| see.network | yes | `sessions.logs` holds requests, answers and failed requests. A HAR file is also described. | [Logs](https://steel.dev/docs/observability/logs), [HAR file](https://steel.dev/docs/llms-full/watch-and-debug.txt) |
| see.record | yes | Video of each headful session by default, and an agent trace of its actions. | [Recordings](https://steel.dev/docs/observability/recordings), [Agent traces](https://steel.dev/docs/observability/agent-traces) |
| act.press | yes | `click` by reference, selector or locator. It refuses when something covers the element. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.fill | yes | `fill` sets the value in one step. `type` sends one key press at a time. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.select | yes | `select` by value or label, `check` and `uncheck`. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.pointer | yes | `hover`, `drag`, `click` with a count, and `mouse` by coordinates. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.scroll | yes | `scroll` on the page or one element. The reply says if anything moved. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.upload | yes | `upload` sets files that were first sent to the session. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.download | partial | Downloads go to the `/files` folder of the session, and the user fetches them by API. `wait` can wait for one. | [Files](https://steel.dev/docs/llms-full/sessions.txt), [Commands reference](https://steel.dev/docs/reference/commands) |
| act.dialog | yes | `dialog` accepts or dismisses one dialog by its id, with text for a prompt. Never automatic. | [Commands reference](https://steel.dev/docs/reference/commands) |
| act.script | yes | `eval` returns JSON. | [Commands reference](https://steel.dev/docs/reference/commands) |
| nav.open | yes | `navigate`, `back`, `forward`, `reload`, with a wait of up to 15 seconds. | [Commands reference](https://steel.dev/docs/reference/commands) |
| nav.tabs | yes | `tab` lists, opens and closes. With several tabs open, a command must name one. | [Commands reference](https://steel.dev/docs/reference/commands) |
| nav.frames | partial | A reference knows its frame, and `frame` goes up to 8 levels deep. Stored logins cannot reach a closed shadow root. Other shadow DOM behaviour was not found. | [Commands reference](https://steel.dev/docs/reference/commands), [Credentials](https://steel.dev/docs/logins/credentials) |
| nav.wait | yes | `wait` for one of: element, text, address, load state, download, or time. At most 50 seconds. | [Commands reference](https://steel.dev/docs/reference/commands) |
| run.batch | yes | Up to 50 commands in one request. It stops at the first failure and does not undo. | [Commands reference](https://steel.dev/docs/reference/commands) |
| run.replay | partial | A trace is exported as numbered steps, and an agent writes a script from it. A replay with variables was not found. | [Agent traces](https://steel.dev/docs/observability/agent-traces) |
| run.heal | partial | `get` with `locator` returns several ways to find an element again. An automatic repair was not found. | [Commands reference](https://steel.dev/docs/reference/commands) |
| run.schedule | not verified | Not found in the pages read. | [Production checklist](https://steel.dev/docs/production/checklist) |
| ses.parallel | yes | 10 on Launch, 100 on Scale. Steel Browser has only one session at a time. | [Limits](https://steel.dev/docs/platform/limits), [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| ses.isolated | yes | Each session is its own browser with its own cookies, storage and proxy. | [Security and compliance](https://steel.dev/docs/platform/security-and-compliance) |
| ses.background | yes | The browser runs in the cloud or in a container. | [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| ses.persist | yes | A profile, or a session context that the user stores. Steel Browser keeps one data folder with `persist: true`. | [Browser state](https://steel.dev/docs/logins/browser-state), [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| auth.existing | partial | `steel profile import` copies a local browser profile to the cloud. It does not work in the live local browser. | [CLI reference](https://steel.dev/docs/reference/cli) |
| auth.sso | partial | A person can sign in through the live view. A stored login can name up to 20 more origins, for a sign-in page on another site. | [Hand control to a human](https://steel.dev/docs/observability/hand-control-to-a-human), [Credentials](https://steel.dev/docs/logins/credentials) |
| auth.handoff | yes | The person acts in the live view. The agent waits for a proof of success, with a limit. | [Hand control to a human](https://steel.dev/docs/observability/hand-control-to-a-human) |
| auth.vault | yes | Steel fills the form on an exact origin and never returns the password. 1Password and HashiCorp Vault can be the store. | [Credentials](https://steel.dev/docs/logins/credentials) |
| safe.approve | no | The vendor tells users to use the approval of their MCP client for tools that act. | [MCP server](https://steel.dev/docs/control/mcp-server) |
| safe.domains | partial | Stored logins fill only on their own origins. A list of allowed sites for navigation was not found. Commands of Steel Browser accept only web addresses. | [Credentials](https://steel.dev/docs/logins/credentials), [policy.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/policy.ts) |
| safe.actions | partial | `read_only` removes the tools that act. A check for purchases was not found, only advice. | [MCP server](https://steel.dev/docs/control/mcp-server), [Production checklist](https://steel.dev/docs/production/checklist) |
| safe.secrets | yes | Secret fields show dots, and a read leaves the value out. The source also hides the same value in other text. `eval` can still read it. | [Snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs), [secrets.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/secrets.ts) |
| safe.injection | yes | Page text comes inside `<untrusted-page-content>` tags, with an instruction to the agent. MCP server only. | [MCP server](https://steel.dev/docs/control/mcp-server) |
| safe.pace | no | `type` has an optional delay between keys. The limits protect the service, not the visited site. | [Commands reference](https://steel.dev/docs/reference/commands), [Limits](https://steel.dev/docs/platform/limits) |
| safe.audit | yes | The agent trace is built from browser events and includes actions of a person. It is kept for 7 or 14 days by plan. | [Agent traces](https://steel.dev/docs/observability/agent-traces), [Limits](https://steel.dev/docs/platform/limits) |
| perf.daemon | partial | The browser session stays between commands. The CLI keeps no process and sends one request for each command. | [CLI](https://steel.dev/docs/control/cli) |
| perf.budget | partial | The MCP server cuts page text at 30,000 characters. The CLI has only the options that make a snapshot shorter. | [MCP tools](https://steel.dev/docs/reference/mcp-tools) |
| perf.settle | partial | An input command waits for the new page when it starts a navigation. A settle rule for other changes was not found. | [Commands reference](https://steel.dev/docs/reference/commands) |
| int.cli | yes | `steel`, with exit codes and named sessions. | [CLI](https://steel.dev/docs/control/cli) |
| int.mcp | yes | Hosted server with selectable groups of tools. Not in Steel Browser. | [MCP tools](https://steel.dev/docs/reference/mcp-tools), [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| int.skill | yes | The `steel-browser` skill and others. | [Skills](https://steel.dev/docs/control/skills) |
| plat.chromium | yes | Chrome or Chromium. | [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| plat.firefox | not verified | Only Chrome and Chromium are named. | [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| plat.safari | not verified | Only Chrome and Chromium are named. | [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) |
| plat.os | partial | The agent setup needs macOS or Linux, and WSL on Windows. Steel Browser runs in Docker. | [Agent setup](https://steel.dev/docs/get-started/agent-setup), [Docker](https://steel.dev/docs/self-hosting/docker) |
| new.safe-retry | yes | The same key, or the same `after` value, returns the stored result and runs nothing. | [Commands reference](https://steel.dev/docs/reference/commands) |
| new.effect | yes | Each reply says `none`, `applied` or `unknown` for the effect on the page. | [Commands reference](https://steel.dev/docs/reference/commands) |
| new.changed-by-other | partial | `epochChanged` reports a change by another request. Input from the live view or CDP does not count. | [Commands reference](https://steel.dev/docs/reference/commands) |
| new.expect | yes | An action fails if the element does not have the given role or name. | [Commands reference](https://steel.dev/docs/reference/commands) |
| new.live-view | yes | Watch and control through an address that holds a token. Can be view-only. | [Live view](https://steel.dev/docs/observability/live-view) |
| new.read-only | yes | A server option that offers only tools that read. | [MCP server](https://steel.dev/docs/control/mcp-server) |
| new.release-reason | yes | Each ended session stores why it ended. | [Session lifecycle](https://steel.dev/docs/sessions/lifecycle) |
| new.signals | yes | Labels such as `captcha_encountered` after a session. | [Signals](https://steel.dev/docs/observability/signals) |
