# Skyvern: checklist

Read on 2026-12-29. The ids come from [capabilities.json](../capabilities.json).

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `observe` lists interactive elements, 50 by default and 200 at most | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| see.find | partial | `find` by role, text or label. No search that prints matching lines found | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.diff | no | No command found | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| see.structured | yes | `extract` with a JSON shape, and uses a model | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.screenshot | yes | The visible area or the full page | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.article | no | No command found | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.collect | partial | Loop blocks repeat steps over a list. No removal of repeats found | [blocks](https://www.skyvern.com/docs/reference/blocks.md) |
| see.console | partial | MCP tool only. The shell commands do not keep messages between calls | [inspection tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/inspection.py), [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.network | partial | MCP tools to list requests and record a file. The same shell commands do not work alone | [inspection tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/inspection.py), [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| see.record | yes | Each run has a video | [runs](https://www.skyvern.com/docs/cloud/runs.md) |
| act.press | yes | By selector without a model, or in words with a model | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| act.fill | yes | `type` with a selector or in words | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| act.select | yes | `select` by value | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| act.pointer | partial | Hover, drag and double-click by selector. No click by coordinates found | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| act.scroll | yes | By direction and amount | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| act.upload | yes | MCP tool and upload block | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| act.download | yes | Files are kept with the run or in a chosen folder | [browsers](https://www.skyvern.com/docs/browsers.md), [blocks](https://www.skyvern.com/docs/reference/blocks.md) |
| act.dialog | partial | MCP tool for a dialog. In runs a model decides, and an error means accept | [inspection tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/inspection.py), [dialog_handler.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/webeye/dialog_handler.py) |
| act.script | yes | `evaluate`. Not possible through the Chrome extension | [CLI](https://www.skyvern.com/docs/reference/cli.md), [browsers](https://www.skyvern.com/docs/browsers.md) |
| nav.open | partial | `navigate`. Back and reload were not verified | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| nav.tabs | yes | List, new, switch, close, and wait for a new tab | [tab tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/tabs.py) |
| nav.frames | yes | List and switch frames | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| nav.wait | yes | Waits for an element, or for one of two states | [CLI](https://www.skyvern.com/docs/reference/cli.md), [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| run.batch | yes | `execute` takes a list of steps and stops at the first error by default | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py) |
| run.replay | partial | Code blocks run without a model. Automatic script-making stopped in December 2026 | [blocks](https://www.skyvern.com/docs/reference/blocks.md), [changelog](https://www.skyvern.com/docs/changelog.md) |
| run.heal | partial | Hosted: a model takes over to reach the block's goal. Saved scripts are no longer repaired | [blocks](https://www.skyvern.com/docs/reference/blocks.md), [changelog](https://www.skyvern.com/docs/changelog.md) |
| run.schedule | yes | Repeating, fixed-interval and one-time schedules with fixed inputs | [runs](https://www.skyvern.com/docs/cloud/runs.md) |
| ses.parallel | yes | Hosted plans allow 10 or 25 at once | [account](https://www.skyvern.com/docs/cloud/account.md) |
| ses.isolated | yes | One browser per session | [browsers](https://www.skyvern.com/docs/browsers.md) |
| ses.background | partial | Runs on a server. Behaviour in the user's open Chrome was not verified | [browsers](https://www.skyvern.com/docs/browsers.md) |
| ses.persist | yes | Saved browser profiles | [browsers](https://www.skyvern.com/docs/browsers.md) |
| auth.existing | yes | A Chrome extension works in tabs that the user drags into a group | [browsers](https://www.skyvern.com/docs/browsers.md) |
| auth.sso | partial | A sign-in instruction in words. If it fails, sign in once by hand and reuse the profile | [credentials](https://www.skyvern.com/docs/credentials.md), [troubleshooting](https://www.skyvern.com/docs/developers/troubleshooting.md) |
| auth.handoff | yes | "Take control" in the live view, and a block that waits for a person | [runs](https://www.skyvern.com/docs/cloud/runs.md), [blocks](https://www.skyvern.com/docs/reference/blocks.md) |
| auth.vault | yes | Own store, Bitwarden, 1Password or Azure. The model gets placeholders | [credentials](https://www.skyvern.com/docs/credentials.md) |
| safe.approve | partial | An approve-or-reject block at a place that the author chose. No rule per site found | [blocks](https://www.skyvern.com/docs/reference/blocks.md) |
| safe.domains | partial | A server can refuse hosts and private addresses. An allow list per task was not found | [configuration](https://www.skyvern.com/docs/reference/configuration.md) |
| safe.actions | partial | The policy in the source only watches, and is off by default | [action policy](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/sdk/browser_action_policy.py), [config.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/config.py) |
| safe.secrets | yes | Known secrets of 8 or more characters are removed from stored text, prompts and logs | [credentials](https://www.skyvern.com/docs/credentials.md) |
| safe.injection | partial | Page data stands between "untrusted" markers in the prompt. This depends on the model | [prompt](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/prompts/skyvern/extract-action-dynamic.j2) |
| safe.pace | not verified | No pace limit for a site was found in the pages read | [configuration](https://www.skyvern.com/docs/reference/configuration.md) |
| safe.audit | yes | A timeline per run, and an audit log for the organization | [runs](https://www.skyvern.com/docs/cloud/runs.md), [account](https://www.skyvern.com/docs/cloud/account.md) |
| perf.daemon | yes | The session stays open between commands | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| perf.budget | partial | Element limit for `observe`. An MCP answer is cut only at 140,000 characters | [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py), [response.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/response.py) |
| perf.settle | partial | Waits for loading signs, a quiet network and a stable page. The times were not verified | [page.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/webeye/utils/page.py) |
| int.cli | yes | `skyvern browser ...`, with JSON output | [CLI](https://www.skyvern.com/docs/reference/cli.md) |
| int.mcp | yes | Hosted or local, with smaller tool sets by scope | [MCP](https://www.skyvern.com/docs/developers/getting-started/mcp.md) |
| int.skill | yes | A skill for agents. It still describes a removed feature | [skill file](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md) |
| plat.chromium | yes | Chrome, Edge and Chromium | [browsers](https://www.skyvern.com/docs/browsers.md) |
| plat.firefox | not verified | Not named in the pages read | [browsers](https://www.skyvern.com/docs/browsers.md) |
| plat.safari | not verified | Not named in the pages read | [browsers](https://www.skyvern.com/docs/browsers.md) |
| plat.os | yes | Setup notes for macOS, Windows and Linux | [configuration](https://www.skyvern.com/docs/reference/configuration.md) |
| new.goal_per_step | yes | Each code block has a goal in one sentence, used when the code fails | [blocks](https://www.skyvern.com/docs/reference/blocks.md) |
| new.tab_group_consent | yes | The user shares tabs by dragging them into a visible group, and ends it by dragging them out | [browsers](https://www.skyvern.com/docs/browsers.md) |
| new.login_lock | yes | A stored sign-in can be limited to one run at a time | [credentials](https://www.skyvern.com/docs/credentials.md) |
| new.totp | yes | Codes from an authenticator key, a mailbox or a text message | [credentials](https://www.skyvern.com/docs/credentials.md) |
| new.effect_approval | partial | Source only: an approval fits one exact action once. Its use in a normal run was not verified | [effect approval](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/sdk/browser_effect_approval.py) |
