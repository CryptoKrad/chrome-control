# browserbase checklist

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `browse snapshot` prints the accessibility tree. `browse get markdown` gives the page as Markdown. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| see.find | partial | The MCP tool `observe` finds elements on the page from a description. A text search that prints matching lines was not found. | [MCP setup](https://docs.browserbase.com/integrations/mcp/setup) |
| see.diff | not verified | Not found in the pages read. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| see.structured | yes | Fetch with `format: "json"` and a schema. The MCP tool `extract` also returns data. A language model makes the result. | [Fetch](https://docs.browserbase.com/platform/fetch/overview) |
| see.screenshot | partial | `browse screenshot` captures the active page. Viewport and full-page captures are described; a capture of one element was not found. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [Screenshots](https://docs.browserbase.com/platform/browser/files/screenshots) |
| see.article | partial | Fetch returns Markdown of the whole page. A step that keeps only the main text was not found. | [Fetch](https://docs.browserbase.com/platform/fetch/overview) |
| see.collect | not verified | Not found in the pages read. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| see.console | yes | The session log and the Session Logs API hold console messages. | [Observability](https://docs.browserbase.com/platform/browser/observability/observability) |
| see.network | yes | `browse network on` stores requests in a folder. The session log also has them. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [Observability](https://docs.browserbase.com/platform/browser/observability/observability) |
| see.record | yes | Video of each session by default, up to 10 tabs, as a stream or as MP4. The `browser-trace` skill makes a trace. | [Session replay](https://docs.browserbase.com/platform/browser/observability/session-replay), [Browser trace](https://docs.browserbase.com/integrations/skills/browser-trace) |
| act.press | yes | `browse click` with a snapshot reference, an XPath or a CSS selector. The MCP tool `act` takes plain English. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [MCP setup](https://docs.browserbase.com/integrations/mcp/setup) |
| act.fill | yes | `browse fill` for a field, `browse type` for text at the current focus. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| act.select | partial | `browse select` for lists. No separate checkbox command; `browse is` reads the checked state and `click` can change it. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| act.pointer | partial | `browse mouse` clicks, hovers and drags by coordinates. A double-click command was not found. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| act.scroll | yes | `browse mouse scroll` from a point on the page. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| act.upload | yes | `browse upload`. Files up to 100 MB each can go to the session first. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [Uploads](https://docs.browserbase.com/platform/browser/files/uploads) |
| act.download | partial | Files go to cloud storage and are fetched by API. The browser folder must be named `downloads`. | [Downloads](https://docs.browserbase.com/platform/browser/files/downloads) |
| act.dialog | partial | The guide replaces `alert`, `confirm` and `prompt` with fixed answers before the page starts. | [Dialogs](https://docs.browserbase.com/platform/browser/techniques/dialogues) |
| act.script | yes | `browse eval`. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| nav.open | yes | `browse open`, `back`, `forward`, `reload`. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| nav.tabs | yes | `browse tab list`, `new`, `switch`, `close`, with a stable id for each tab. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| nav.frames | not verified | The pages read do not say how the CLI treats frames and shadow DOM. Navigation policies do check frames. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| nav.wait | partial | `browse wait` for a load state, a selector state or a time. A wait for a text or an address was not found. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| run.batch | partial | A Function or a library script runs many steps. A batch command of the CLI was not found. | [Functions](https://docs.browserbase.com/platform/functions/overview) |
| run.replay | yes | The Optimize tool turns a completed Agents run into a Stagehand script. The user must review it. | [Generating scripts](https://docs.browserbase.com/platform/agents/generating-scripts) |
| run.heal | partial | Stagehand asks a model for one step when its selector no longer works. | [Enterprise security](https://docs.browserbase.com/account/enterprise/security) |
| run.schedule | partial | The vendor says to start a Function from an outside scheduled job. A built-in timer was not found. | [Functions](https://docs.browserbase.com/platform/functions/overview) |
| ses.parallel | yes | 3 to 250 or more sessions at once, by plan. | [Plans](https://docs.browserbase.com/account/billing/plans) |
| ses.isolated | yes | One browser in one virtual machine, destroyed after the session. | [Enterprise security](https://docs.browserbase.com/account/enterprise/security) |
| ses.background | yes | The browser runs in the cloud, so it does not use the screen. | [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) |
| ses.persist | yes | A context stores cookies, local storage and IndexedDB. It saves only with `persist: true`. | [Contexts](https://docs.browserbase.com/platform/browser/core-features/contexts) |
| auth.existing | partial | The CLI can attach to a local browser that has remote debugging on. `cookie-sync` copies cookies to the cloud. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [Cookie sync](https://docs.browserbase.com/integrations/skills/cookie-sync) |
| auth.sso | partial | No special support was found. A person can sign in through the live view, and a context keeps the result. SSO in the plans is for the Browserbase dashboard. | [Authentication](https://docs.browserbase.com/platform/identity/authentication) |
| auth.handoff | yes | A person acts in the live view. An Agents run can also pause and say what it needs. | [Live view](https://docs.browserbase.com/platform/browser/observability/session-live-view), [Pausing runs](https://docs.browserbase.com/platform/agents/pausing-runs) |
| auth.vault | yes | 1Password fills the form after the user approves in the desktop app, and returns no value. | [1Password](https://docs.browserbase.com/integrations/1password/agentic-autofill) |
| safe.approve | partial | Only for logins, through 1Password. An approval for a site or for each action was not found. | [1Password](https://docs.browserbase.com/integrations/1password/agentic-autofill) |
| safe.domains | yes | `allowedDomains` for a simple list, or a stored navigation policy with categories. | [Allowed domains](https://docs.browserbase.com/platform/browser/security/allowed-domains), [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies) |
| safe.actions | partial | `pauseWhen` can ask for a stop before an action, in plain words. The model decides, so it is not a fixed guard. | [Pausing runs](https://docs.browserbase.com/platform/agents/pausing-runs) |
| safe.secrets | partial | Placeholders keep values out of the transcript. Video and logs are on by default and must be turned off for passwords. | [Pausing runs](https://docs.browserbase.com/platform/agents/pausing-runs), [Observability](https://docs.browserbase.com/platform/browser/observability/observability) |
| safe.injection | partial | Isolation of each session limits the damage. A mark around page text was not found. | [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) |
| safe.pace | no | The published limits protect the service, not the visited site. The user is told to follow site terms and `robots.txt`. | [Concurrency](https://docs.browserbase.com/optimizations/concurrency/overview), [Identity](https://docs.browserbase.com/platform/identity/overview) |
| safe.audit | yes | Video, event log, Agents transcript, and an event for each page load that a policy decides. | [Observability](https://docs.browserbase.com/platform/browser/observability/observability), [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies) |
| perf.daemon | yes | The Browse CLI keeps a daemon. `keepAlive` keeps the cloud session. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [Long sessions](https://docs.browserbase.com/platform/browser/long-sessions/overview) |
| perf.budget | partial | Fetch refuses pages over 5 MB. An output limit for a snapshot was not found. | [Fetch](https://docs.browserbase.com/platform/fetch/overview) |
| perf.settle | partial | `browse wait` uses load states. A settle rule for each action was not found. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| int.cli | yes | `browse`, with JSON output. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| int.mcp | yes | Hosted server with six tools: `start`, `end`, `navigate`, `act`, `observe`, `extract`. | [MCP setup](https://docs.browserbase.com/integrations/mcp/setup) |
| int.skill | yes | `browse skills show` prints a skill that matches the installed version. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| plat.chromium | yes | A Chromium that the vendor maintains. | [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) |
| plat.firefox | not verified | Only Chromium is named as the hosted browser. | [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) |
| plat.safari | not verified | Only Chromium is named as the hosted browser. | [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) |
| plat.os | not verified | The hosted service works through a network API. The systems that the CLI supports were not found. | [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli) |
| new.live-view | yes | A person watches and controls a running session through a web address, one for each tab. | [Live view](https://docs.browserbase.com/platform/browser/observability/session-live-view) |
| new.site-categories | yes | A policy can allow or block categories such as `finance`. An unknown site is blocked by default. | [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies) |
| new.pause-with-request | yes | The run stops, says what it needs and in what form, and continues after a reply. | [Pausing runs](https://docs.browserbase.com/platform/agents/pausing-runs) |
| new.cheap-fetch | yes | A page without a browser. It can send the cookies of a stored context. | [Fetch](https://docs.browserbase.com/platform/fetch/overview) |
| new.record-off | yes | Video and log can be turned off for one session, only at its start. | [Zero data retention](https://docs.browserbase.com/account/enterprise/zero-data-retention) |
| new.api-discovery | yes | A skill turns captured traffic into a draft API description. | [Browser to API](https://docs.browserbase.com/integrations/skills/browser-to-api) |
