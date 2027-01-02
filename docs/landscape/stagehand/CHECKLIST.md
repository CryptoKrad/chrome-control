# Stagehand: checklist

Read on 2026-12-29. The ids come from [capabilities.json](../capabilities.json).

| id | status | how it does it | source |
|---|---|---|---|
| see.text | yes | `browse snapshot` prints an indented accessibility tree with references | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| see.find | yes | `browse snapshot --filter` keeps matching lines and their parents | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| see.diff | partial | Used inside `act` for the second half of a two-step action. No command for it found | [actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts) |
| see.structured | yes | `extract` returns data in a given shape, and uses a model. `snapshot --full` adds maps for scripts | [extract](https://docs.stagehand.dev/v4/basics/extract.md), [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| see.screenshot | yes | Saves a file and prints only its path | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| see.article | partial | `browse get markdown` turns the page or one element into Markdown. No article detection found | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| see.collect | no | No command found. A cookbook shows a loop over pages | [extract](https://docs.stagehand.dev/v4/basics/extract.md) |
| see.console | partial | The library can listen to console messages. The command line shows them in its event stream | [page](https://docs.stagehand.dev/v4/reference/page.md), [cdp-tail.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/src/lib/driver/cdp-tail.ts) |
| see.network | yes | `browse network on` writes requests and answers to a private folder | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| see.record | partial | Hosted browsers only: session recordings | [observability](https://docs.stagehand.dev/v4/configuration/observability.md) |
| act.press | yes | By reference, XPath or CSS. `act` takes words and uses a model | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md), [act](https://docs.stagehand.dev/v4/basics/act.md) |
| act.fill | yes | `fill` for a field, `type` for the focused element | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| act.select | yes | `browse select` for lists | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| act.pointer | yes | Click, hover, drag and scroll by coordinates. Double-click in the library | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md), [act](https://docs.stagehand.dev/v4/basics/act.md) |
| act.scroll | yes | By coordinates in the command line, by position or screen in the library | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md), [act](https://docs.stagehand.dev/v4/basics/act.md) |
| act.upload | yes | `browse upload` with a reference and a file | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| act.download | partial | A folder is set when the browser starts. There are no download events | [Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md) |
| act.dialog | no | Version 4 has no handler. The advice is to replace the dialog functions in the page | [Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md) |
| act.script | yes | `browse eval` | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| nav.open | yes | `open`, `reload`, `back`, `forward` | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| nav.tabs | yes | List, new, switch, close. It refuses to close the last tab | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| nav.frames | yes | All frames and shadow DOM are merged into one tree | [act](https://docs.stagehand.dev/v4/basics/act.md) |
| nav.wait | partial | Waits for load, quiet network or an element, with a limit. A text needs a function in the library | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md), [page](https://docs.stagehand.dev/v4/reference/page.md) |
| run.batch | yes | The MCP `run` tool takes a list of actions or code. The library has an experimental batch | [contract.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/integrations/core/src/facade/contract.ts), [Stagehand reference](https://docs.stagehand.dev/v4/reference/stagehand.md) |
| run.replay | partial | One saved action can be replayed without a model. A whole process is the user's own program | [act](https://docs.stagehand.dev/v4/basics/act.md) |
| run.heal | yes | `selfHeal` reads the page again, asks a model by the saved description, and tries once more | [act](https://docs.stagehand.dev/v4/basics/act.md), [actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts) |
| run.schedule | not verified | No schedule was found in the pages read | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| ses.parallel | yes | `--session <name>` for each task | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| ses.isolated | yes | Each session has its own browser, cookies and references | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| ses.background | partial | Can run without a window. Behaviour in the user's open Chrome was not verified | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| ses.persist | yes | A kept profile folder, or a hosted context | [user data](https://docs.stagehand.dev/v4/best-practices/user-data.md) |
| auth.existing | partial | `--auto-connect` attaches to a Chrome that has remote debugging on | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| auth.sso | not verified | No procedure was found | [website authentication](https://docs.browserbase.com/platform/identity/authentication.md) |
| auth.handoff | partial | Hosted only: a person signs in through the live view | [website authentication](https://docs.browserbase.com/platform/identity/authentication.md) |
| auth.vault | partial | Values come from the program through `%name%`. The hosted product has a 1Password integration | [act](https://docs.stagehand.dev/v4/basics/act.md), [1Password integration](https://docs.browserbase.com/integrations/1password/introduction.md) |
| safe.approve | partial | An example shows an approval before a submit. It is not a built-in feature | [approve a form](https://docs.stagehand.dev/v4/cookbooks/approve-form-submission.md) |
| safe.domains | partial | Allow and block lists in the library. Not found in the command line | [context](https://docs.stagehand.dev/v4/reference/context.md) |
| safe.actions | partial | Only the example above | [approve a form](https://docs.stagehand.dev/v4/cookbooks/approve-form-submission.md) |
| safe.secrets | partial | Results keep the placeholder. Logs can hold values, and the advice is to turn them off | [act](https://docs.stagehand.dev/v4/basics/act.md), [logging](https://docs.stagehand.dev/v4/configuration/logging.md) |
| safe.injection | no | No marking of page text was found in the source that was searched | [actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts) |
| safe.pace | not verified | No pace limit was found in the pages read | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| safe.audit | partial | Hosted session logs and recordings. Local logs only | [observability](https://docs.stagehand.dev/v4/configuration/observability.md) |
| perf.daemon | yes | One small background process per session, with an idle limit | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| perf.budget | partial | Filter and depth limit. No size limit for the output found | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| perf.settle | yes | Waits for 500 ms without open requests, 5 s at most by default | [actHandlerUtils.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/handlers/handlerUtils/actHandlerUtils.ts) |
| int.cli | yes | `browse`, with no model key for local use | [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| int.mcp | yes | Three tools: `run`, `snapshot`, `screenshot` | [contract.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/integrations/core/src/facade/contract.ts) |
| int.skill | yes | `browse skills install`, and a catalogue of skills per site | [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md) |
| plat.chromium | yes | Chrome and Chromium | [Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md) |
| plat.firefox | no | The vendor says Chromium only | [Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md) |
| plat.safari | no | The vendor says no WebKit support | [Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md) |
| plat.os | yes | The source looks for Chrome on macOS, Windows and Linux. The README names tests on Linux and Windows | [local-cdp-discovery.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/src/lib/driver/local-cdp-discovery.ts), [CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) |
| new.cache_status | yes | Each result says if it came from the cache, and why not | [act](https://docs.stagehand.dev/v4/basics/act.md) |
| new.page_tools | yes | Lists and calls tools that the page itself offers | [WebMCP](https://docs.stagehand.dev/v4/basics/webmcp.md) |
| new.approval_binding | partial | Example: a changed value cancels the approval, and a submit is tried at most once | [approve a form](https://docs.stagehand.dev/v4/cookbooks/approve-form-submission.md) |
