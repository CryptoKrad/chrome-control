# Checklist: Claude in Chrome

Read on 2026-12-29. The ids come from [capabilities.json](../capabilities.json). "Not verified" means that no page read settles the point.

| id | status | how it does it | source |
| --- | --- | --- | --- |
| see.text | yes | Page reads return text into the conversation; long reads stay inline since 2.1.268 | [changelog](https://code.claude.com/docs/en/changelog) |
| see.find | not verified | The pages read do not describe a page search. Console messages can be filtered by pattern | [Chrome page](https://code.claude.com/docs/en/chrome) |
| see.diff | not verified | The pages read do not say | - |
| see.structured | partial | Claude reads the page and writes a CSV or similar itself. No separate structured output is described | [Chrome page](https://code.claude.com/docs/en/chrome) |
| see.screenshot | yes | Screenshots of the tab; `save_to_disk` writes the image and returns its path | [Chrome page](https://code.claude.com/docs/en/chrome), [changelog](https://code.claude.com/docs/en/changelog) |
| see.article | not verified | The pages read do not say | - |
| see.collect | not verified | The pages read do not say | - |
| see.console | yes | Reads console messages and can filter by pattern or error type | [Chrome page](https://code.claude.com/docs/en/chrome) |
| see.network | yes | Claude can read network requests while it debugs | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| see.record | yes | Records the interaction as a GIF. Video and trace are not mentioned | [Chrome page](https://code.claude.com/docs/en/chrome) |
| act.press | yes | Clicks page controls through the extension's `debugger` permission. How a control is addressed is not stated | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| act.fill | yes | Types into fields and fills forms. Whether each key is a real key event is not stated | [Chrome page](https://code.claude.com/docs/en/chrome) |
| act.select | not verified | Form filling is documented; lists, checkboxes and radio buttons are not named | [Chrome page](https://code.claude.com/docs/en/chrome) |
| act.pointer | partial | Clicks at screen positions (`system.display` is used to click accurately). Hover, drag and double-click are not named | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| act.scroll | not verified | The pages read do not say | - |
| act.upload | yes | Claude Code reads the file and sends it to the page; 10 MB in total; credential files are refused | [Chrome page](https://code.claude.com/docs/en/chrome) |
| act.download | partial | The extension can download files, and asks first. A named folder is not mentioned | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome), [permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions) |
| act.dialog | no | A JavaScript dialog blocks the page, and the user must dismiss it | [Chrome page](https://code.claude.com/docs/en/chrome) |
| act.script | yes | `javascript_tool`; results of up to 60,000 characters stay in the conversation | [changelog](https://code.claude.com/docs/en/changelog) |
| nav.open | yes | Opens addresses. Back and reload are not named | [Chrome page](https://code.claude.com/docs/en/chrome) |
| nav.tabs | yes | Opens, switches and closes tabs in the session's tab group | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| nav.frames | not verified | The pages read do not say | - |
| nav.wait | not verified | The pages read do not say | - |
| run.batch | yes | `browser_batch` runs several steps in one call, with 150 seconds to answer | [changelog](https://code.claude.com/docs/en/changelog) |
| run.replay | partial | Recording a workflow and shortcuts exist only in the older side panel. Elsewhere a saved skill repeats the instructions, not the exact steps | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| run.heal | not verified | The model reads the page again on each run; no repair of saved steps is described | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| run.schedule | yes | Scheduled tasks in Claude Desktop with "Require this computer"; the computer must be awake | [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome), [scheduled tasks](https://claude.com/docs/cowork/scheduled-tasks) |
| ses.parallel | partial | A tab group for each session, but users report that the browser selection is shared by all sessions of the account | [Chrome page](https://code.claude.com/docs/en/chrome), [issue 88057](https://github.com/anthropics/claude-code/issues/88057) |
| ses.isolated | partial | The user can install the extension in several profiles and pick one. It does not create a profile for each session | [Chrome page](https://code.claude.com/docs/en/chrome), [issue 88057](https://github.com/anthropics/claude-code/issues/88057) |
| ses.background | partial | Works in a visible window and continues when the user switches tabs. Work without taking the focus is not promised | [Chrome page](https://code.claude.com/docs/en/chrome), [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| ses.persist | yes | Uses the browser's own profile, so sign-ins stay | [Chrome page](https://code.claude.com/docs/en/chrome) |
| auth.existing | yes | Works in the browser where the user is signed in | [Chrome page](https://code.claude.com/docs/en/chrome) |
| auth.sso | partial | Uses an SSO session that exists in the browser. No own SSO function is described | [Chrome page](https://code.claude.com/docs/en/chrome) |
| auth.handoff | yes | Pauses at a login page or CAPTCHA and asks the user | [Chrome page](https://code.claude.com/docs/en/chrome) |
| auth.vault | partial | 1Password fills logins (beta, macOS), and Claude Desktop has a secure sign-in form. The form does not work in Claude Code | [safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely), [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| safe.approve | partial | The user approves sites and actions. An administrator sets lists in advance, but is not asked during a task | [permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions), [admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls) |
| safe.domains | yes | Allowlist and blocklist for the organization; site rules for the user. Links and scripts on an allowed page can still reach a blocked site | [admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls) |
| safe.actions | yes | Purchases, new accounts and trades are prohibited; deletion, authorizations and sensitive input always ask | [permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions) |
| safe.secrets | partial | Designed to hide passwords, card data and one-time codes that the user types; detection is not complete | [safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely) |
| safe.injection | yes | Trained model, probes on page content, and a classifier on each action | [safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely) |
| safe.pace | not verified | No rate limit is described; the user must respect the site's terms | [safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely) |
| safe.audit | partial | Permission history in the extension and saved side panel sessions. Claude Code can export tool events | [permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions), [monitoring](https://code.claude.com/docs/en/monitoring-usage) |
| perf.daemon | partial | A connection stays open through the bridge, but it can drop when idle and then needs a reconnect | [Chrome page](https://code.claude.com/docs/en/chrome) |
| perf.budget | partial | Claude Code limits MCP output with `MAX_MCP_OUTPUT_TOKENS`. No limit specific to the browser is described | [MCP page](https://code.claude.com/docs/en/mcp) |
| perf.settle | not verified | The pages read do not say | - |
| int.cli | partial | `claude --chrome` starts it, but only for Claude Code | [Chrome page](https://code.claude.com/docs/en/chrome) |
| int.mcp | partial | A built-in MCP server named `claude-in-chrome`, for Claude products only | [Chrome page](https://code.claude.com/docs/en/chrome), [MCP page](https://code.claude.com/docs/en/mcp) |
| int.skill | yes | A bundled `/claude-in-chrome` skill | [environment variables](https://code.claude.com/docs/en/env-vars) |
| plat.chromium | yes | Chrome and Edge; also Brave, Arc, Vivaldi and Opera by the Claude Code page. The help center says other Chromium browsers are not supported | [Chrome page](https://code.claude.com/docs/en/chrome), [get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) |
| plat.firefox | no | Needs a Chromium-based browser | [Chrome page](https://code.claude.com/docs/en/chrome) |
| plat.safari | no | Needs a Chromium-based browser | [Chrome page](https://code.claude.com/docs/en/chrome) |
| plat.os | yes | Setup paths are documented for macOS, Windows and Linux. WSL is not supported | [Chrome page](https://code.claude.com/docs/en/chrome) |
| new.reconnect | yes | Waits up to 6 seconds for the session's own browser, and checks the page before it repeats an action that may have run | [changelog](https://code.claude.com/docs/en/changelog) |
| new.project-lock | yes | A project's settings cannot turn the browser on | [Chrome page](https://code.claude.com/docs/en/chrome) |
| new.upload-guard | yes | Refuses credential names, hard links and files that the session may not read | [Chrome page](https://code.claude.com/docs/en/chrome) |
| new.tab-cleanup | yes | `/clear` closes the session's tab group; leaving closes it only if it holds empty tabs | [Chrome page](https://code.claude.com/docs/en/chrome) |
