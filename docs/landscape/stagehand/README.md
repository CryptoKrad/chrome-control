# Stagehand

## In short
Stagehand is an open-source library for controlling a browser from a program. Its three main commands take a request in words: `act` does one action, `observe` finds possible actions, and `extract` reads data into a fixed shape ([README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/README.md)). The company Browserbase makes it and sells hosted browsers.

- **Licence:** MIT ([LICENSE](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/LICENSE)).
- **Price:** the library is free, and the user pays the model provider. Hosted browsers cost $0 per month for one hour, $20 for 100 hours, and $99 for 500 hours ([plans](https://docs.browserbase.com/account/billing/plans.md)).
- **Version read:** 4.5.0, released 2026-12-16. The older line 3 also still gets releases (3.7.5, 2026-12-11) ([releases](https://github.com/browserbase/stagehand/releases)). The source was read at commit `5ef2e6f` on 2026-12-29.
- **Disguise features:** the hosted browsers sell a stealth mode, residential proxies and CAPTCHA solving ([browser settings](https://docs.stagehand.dev/v4/configuration/browser.md)), and `browse type` has an option that types with mistakes ([CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md)).

**The most relevant fact for chrome-control:** version 4 removed Stagehand's own planning agent. The vendor says that `agent()` was built for models that could not drive a browser reliably on their own. The advice now is that an outside model plans, and that a model call is used only where the page needs judgement ([migration guide](https://docs.stagehand.dev/v4/migrations/v3.md)).

## How it works
Stagehand comes in three forms ([choosing your path](https://docs.stagehand.dev/v4/first-steps/choosing-your-path.md)):

1. **A library** for TypeScript, Python and Go.
2. **The `browse` command line** for coding agents such as Claude Code. It needs no model key for local use. It is the closest match to chrome-control.
3. **An MCP server** with three tools: `run`, `snapshot` and `screenshot` ([contract.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/integrations/core/src/facade/contract.ts)).

**The path of one action in the library.** The program calls `act`. A Chrome extension that Stagehand loads into the browser takes the request and reads the page. A model picks the element and the method. The extension then performs the action through Chrome's debugging interface ([extension](https://github.com/browserbase/stagehand/tree/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension), [actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts)).

**The path of one action in `browse`.** The first command starts a small background process for the session, and later commands use it again. `browse snapshot` prints the page with references such as `@0-5`, and `browse click @0-5` presses that element ([CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md)).

**How the page is reduced.** The page becomes an indented tree of its accessibility roles and names, one line per element, with all frames merged ([act](https://docs.stagehand.dev/v4/basics/act.md)). Three options make it smaller:

- The command line can keep only the lines that match a text, together with their parents. It can also cut the tree at a depth ([CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md)).
- The library can read one container, or leave out named parts ([speed guide](https://docs.stagehand.dev/v4/best-practices/speed-optimization.md)).
- After the first half of a two-step action, such as opening a menu, the model gets only the lines that are new ([actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts)).

**Replay without a model.** `observe` returns actions as data: a selector, a description, a method and its arguments. The program can save this record and give it to `act` later. `act` then skips the model, the page read and the wait ([act](https://docs.stagehand.dev/v4/basics/act.md)).

**Repair of a broken step.** With `selfHeal` on, a failed action starts this sequence: read the page again, ask the model for the element that fits the saved description, and try once more ([act](https://docs.stagehand.dev/v4/basics/act.md), [actService.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/services/actService.ts)). Version 3 also wrote the repaired step back to its saved file ([ActCache.ts](https://github.com/browserbase/stagehand/blob/%40browserbasehq/stagehand%403.7.5/packages/core/lib/v3/cache/ActCache.ts)).

**The automatic cache.** Version 3 kept a cache in a local folder. Version 4 removed it. The cache is now on Browserbase's servers, works only with its hosted browsers, and must be requested for each project ([caching](https://docs.stagehand.dev/v4/best-practices/caching.md), [migration guide](https://docs.stagehand.dev/v4/migrations/v3.md)). Its rules are useful:

- The key is made from the instruction, the address, the page content and the options. The model is not part of it.
- The cache can wait for several identical results before it serves one.
- Each result says `HIT`, `MISS` with a reason, or `DISABLED`.
- A replay from the cache has repair switched off. If the element is gone, the full process runs again.
- The vendor's rule is that "a wrong cached click is worse than a slow click" ([blog](https://www.browserbase.com/blog/stagehand-caching)).
- The vendor advises against the cache for pages that are personal to a signed-in user, and for calls with sensitive values.

## Sessions and sign-in
- **Own browser per session.** `browse --session <name>` separates tabs, cookies and references. Without a name, parallel tasks share one session and disturb each other ([skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md)).
- **The user's open Chrome.** `browse open --auto-connect` attaches to a Chrome that has remote debugging on. The skill file allows this only when the user asks for it ([skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md)).
- **Kept sign-in.** A local profile folder or a hosted "context" keeps cookies between runs. The docs say to treat both as a credential ([user data](https://docs.stagehand.dev/v4/best-practices/user-data.md)).
- **Check before sign-in.** The vendor's example opens a protected page first and looks for a mark that only a signed-in user sees. It signs in only if the mark is missing. It tries once, does not automate a second factor, and does not repeat failed credentials ([persisted login](https://docs.stagehand.dev/v4/cookbooks/persisted-login.md)).
- **Two-factor and SSO.** The hosted answer is that a person signs in through a live view, and the context keeps the session ([website authentication](https://docs.browserbase.com/platform/identity/authentication.md)). No local handover to a person was found, and no SSO procedure was found.

## Safety
- **Variables.** The instruction says `type %password% into the password field`. The model sees only the name, and Stagehand puts in the value locally. Results keep the name. One exception is stated: with the hosted cache on, values go to the cache service ([act](https://docs.stagehand.dev/v4/basics/act.md)).
- **Password manager.** The hosted browsers can take sign-ins from 1Password ([integration](https://docs.browserbase.com/integrations/1password/introduction.md)).
- **Logs.** The docs tell the user to turn logging off when handling secrets, because values can appear in logs ([logging](https://docs.stagehand.dev/v4/configuration/logging.md)). Network capture in `browse` writes cookies and authorization headers to a private folder, and the README warns about it ([CLI README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md)).
- **Domain limits.** The library has an allow list and a block list. The source builds blocking rules for Chrome from them ([context](https://docs.stagehand.dev/v4/reference/context.md), [domainPolicy.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/understudy/domainPolicy.ts)). No such option was found in the `browse` documents.
- **Approval before a submit.** This is an example, not a built-in feature. It fills the form, reads the real values back, and shows the exact action to a person. It checks the values again just before the submit, and a changed value cancels the approval. It submits at most once. If the result is unclear, it stops and does not try again ([approve a form submission](https://docs.stagehand.dev/v4/cookbooks/approve-form-submission.md)).
- **Prompt injection.** A search of the extension, the command line and the MCP package found no marking of page text as data, apart from a flag on tools that a page itself offers.
- **Dialogs.** Version 4 has no handler for page dialogs. The advice is to replace the dialog functions before the page loads ([Playwright migration](https://docs.stagehand.dev/v4/migrations/playwright.md)).
- **Site rules and pacing.** No advice was found in the pages read.

## Speed and tokens
All numbers come from the vendor. No independent measurement was found.

| Number | What it is | Who measured it |
|---|---|---|
| Up to about 80% faster | One action run twice: the first run fills the hosted cache, the second reads it. The vendor says this varies greatly | Browserbase ([blog](https://www.browserbase.com/blog/stagehand-caching)) |
| 20 to 30 s and about 50,000 tokens, then 2 to 3 s and 0 tokens | A whole process in version 3, first run against replay. These are example comments in the guide, not a described test | Browserbase ([version 3 guide](https://docs.stagehand.dev/v3/best-practices/deterministic-agent.md)) |
| 89% success, $0.51 and 326 s per task | Claude Opus 5.5 in Claude Code on Browserbase Benchmark v2, 2026-12-11 | Browserbase ([evals](https://www.stagehand.dev/evals.md)) |
| 74% success, $0.068 and 307 s per task | Claude Haiku 5.5 in Claude Code, same test | Browserbase ([evals](https://www.stagehand.dev/evals.md)) |
| Claude Opus 5: 78% at $2.44 in Claude Code, 66% at $16.84 in Mastra | Same model and same test in two agent programs. The program around the model changes the cost by about seven times | Browserbase ([evals](https://www.stagehand.dev/evals.md)) |

**The wait after an action.** The library waits until no network request has been open for 500 ms. It ignores requests that hang for more than 2 s and stops after 5 s at most by default ([actHandlerUtils.ts](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/extension/handlers/handlerUtils/actHandlerUtils.ts)).

## What to take from it
**Build:**
1. **Save an action as data with a description in words.** The record holds the target, the method, the arguments and a sentence such as "the Save button in the billing form". The sentence is what makes repair possible, because the calling agent can find the element again from it.
2. **Fail a replay openly, and give the reason.** Return "replayed", or "stopped" with the cause. Leave the repair to the calling agent.
3. **Write a repaired step back only after the whole step worked.** Show the change as a difference in the file, so that a person can review it.
4. **Copy the approval rules.** Bind an approval to the exact values, check them again right before the press, allow one attempt, and never repeat a submit whose result is unclear. This suits purchases and messages in the user's own accounts.
5. **Keep placeholders in saved processes.** A file with `%password%` can be stored and shared. A file with the value cannot.
6. **Check for a sign-in mark first.** It is quick, needs no model and avoids needless sign-ins, which can lock an account.
7. **Filter a page read by text and keep the parents of each match.** The parents tell the agent which "Edit" button it sees.
8. **Repeat the reading, never the action.** The cost guide tries again on `observe` and not on `act`, because a second `act` can repeat a click that already worked ([cost guide](https://docs.stagehand.dev/v4/best-practices/cost-optimization.md)).

**Avoid:**
1. **Do not hide a failed step in a replay.** In the version 3 agent cache, a step that returns a failure keeps its old record, the replay goes on, and the stored success of the first run is returned ([AgentCache.ts](https://github.com/browserbase/stagehand/blob/%40browserbasehq/stagehand%403.7.5/packages/core/lib/v3/cache/AgentCache.ts)). Each replayed step needs its own check.
2. **Do not use the full page content as the key of a saved step** on signed-in pages. Such pages change on every visit, so the key would almost never match.
3. **Do not repair a step after an unclear failure.** A press that timed out may have worked. Read the page before a second press.
4. **Do not depend on logging being off.** Remove secrets from the output in code.

## Not verified
- Whether the hosted cache and the local repair work as described. They were read, not run.
- Whether the version 3 replay hides failures in practice. This comes from reading the code only.
- How the benchmark judged success, and whether its tasks are public.
- Whether Browserbase publishes advice on site rules or on the pace of actions.
- Whether the domain limits also stop requests that a page makes in the background.

## Sources
All read on 2026-12-29.
- [Stagehand repository, commit 5ef2e6f](https://github.com/browserbase/stagehand/tree/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef)
- [`browse` README](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/README.md) and [skill file](https://github.com/browserbase/stagehand/blob/5ef2e6f9e0c6c75802906b54dc4941282f53a3ef/packages/cli/skills/browse/SKILL.md)
- [Version 3.7.5 cache source](https://github.com/browserbase/stagehand/tree/%40browserbasehq/stagehand%403.7.5/packages/core/lib/v3/cache)
- [Act](https://docs.stagehand.dev/v4/basics/act.md), [Observe](https://docs.stagehand.dev/v4/basics/observe.md), [Extract](https://docs.stagehand.dev/v4/basics/extract.md)
- [Caching](https://docs.stagehand.dev/v4/best-practices/caching.md)
- [Migration from version 3](https://docs.stagehand.dev/v4/migrations/v3.md) and [from Playwright](https://docs.stagehand.dev/v4/migrations/playwright.md)
- [Speed](https://docs.stagehand.dev/v4/best-practices/speed-optimization.md) and [cost](https://docs.stagehand.dev/v4/best-practices/cost-optimization.md) guides
- [Browser settings](https://docs.stagehand.dev/v4/configuration/browser.md), [context](https://docs.stagehand.dev/v4/reference/context.md), [page](https://docs.stagehand.dev/v4/reference/page.md), [logging](https://docs.stagehand.dev/v4/configuration/logging.md), [observability](https://docs.stagehand.dev/v4/configuration/observability.md)
- [User data](https://docs.stagehand.dev/v4/best-practices/user-data.md), [persisted login](https://docs.stagehand.dev/v4/cookbooks/persisted-login.md), [approve a form submission](https://docs.stagehand.dev/v4/cookbooks/approve-form-submission.md)
- [Version 3 guide to replay](https://docs.stagehand.dev/v3/best-practices/deterministic-agent.md)
- [Browserbase blog on caching](https://www.browserbase.com/blog/stagehand-caching)
- [Browser agent evals](https://www.stagehand.dev/evals.md)
- [Browserbase plans](https://docs.browserbase.com/account/billing/plans.md) and [website authentication](https://docs.browserbase.com/platform/identity/authentication.md)
