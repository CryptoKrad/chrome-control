# Nanobrowser

## In short

Nanobrowser is a free browser extension with one AI agent in a side panel. The agent works in the user's own Chrome or Edge, in tabs that the user can see ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)). The user supplies a model key or a local model. There is no Nanobrowser server and no account ([privacy policy](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/PRIVACY.md)).

- Licence: Apache-2.0 ([repository](https://github.com/nanobrowser/nanobrowser)).
- Version read: 0.3.0, released 2026-10-15 ([release notes](https://github.com/nanobrowser/nanobrowser/releases/tag/v0.3.0)). The source was read at commit `9d0e024` of 2026-12-29.
- Status: maintained. The last commit is from the day of reading ([commits](https://github.com/nanobrowser/nanobrowser/commits/master)).
- Version 0.3 is a complete rebuild. One agent replaced the earlier "planner" and "navigator" agents ([release notes](https://github.com/nanobrowser/nanobrowser/releases/tag/v0.3.0)). Older articles describe a different product.

An outside agent such as Claude Code cannot drive it: there is no command line and no MCP server ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)). Its value for chrome-control is its design.

## How it works

There are two parts ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)):

- **The browser control layer** observes a page, acts on it and reports what happened. It contains no AI model.
- **The extension** holds the side panel, the agent, the model providers and the permissions.

The layer reaches the page only through Chrome's `chrome.debugger` interface, which carries the DevTools protocol. Puppeteer only keeps track of frames ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)).

The path of one click:

1. The agent takes a snapshot. It gets an outline with roles, names and references such as `[e12]` ([tool list](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/protocol/catalogue.ts)).
2. The agent asks to click a reference. A reference works only for the document in which the agent saw it. Otherwise the call fails ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)).
3. The layer checks that the element is visible, stable, enabled and not covered ([tool list](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/protocol/catalogue.ts)).
4. A fixed rule set classifies the action as submit, pay, delete, access grant or none. A risky action waits for the user ([classifier](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/interaction/classify.ts), [gate](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/interaction/gate.ts)).
5. The layer sends the input once. It never repeats an input that was sent ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)).
6. The result is a receipt with three separate answers: was the input sent, did the page react, and was the expected state reached. It can include the changed lines of the page ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)).

**Saving a process.** There is no recorder. A user can save a prompt as a shortcut, with a start page and a model, and start it with `/` ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)). The model works out the steps again each time. The first release has no scheduled tasks ([design rules](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)). It connects to model providers, but no link to services such as Zapier or Google Sheets is documented.

## Sessions and sign-in

- **Existing sign-in.** The agent works in the user's own browser, so sites are already signed in. The vendor says that logins and cookies never leave the browser through Nanobrowser ([privacy policy](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/PRIVACY.md)). Page content does go to the chosen model provider.
- **Several tasks.** Each conversation has its own tab group and may use only the tabs in it. The extension keeps a map from tab to conversation ([tab scope](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/extension/bindings.ts)).
- **One action at a time per tab.** A lock orders the actions on one tab. Different tabs do not wait for each other. The code comment says that overlapping actions caused double clicks in the older version ([lock](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/lock.ts)).
- **What is shared.** All tasks use the same browser profile, so they share cookies and accounts. Tab groups separate tabs, not identities. This is our conclusion from the design.
- **Background work.** The extension never focuses a window when it selects a tab, but it does make that tab active in its window ([Chrome host](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/host/chrome-host.ts)). It also asks Chrome to let the page behave as if it had the focus ([connection](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/host/connection.ts)).
- **Passwords, codes and CAPTCHAs.** The agent hands these to the user and waits up to 15 minutes ([agent prompt](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent/prompt.ts), [session setup](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/extension/agent-session.ts)).

## Safety

**Approvals** ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)):

| What the agent does | Ask mode (default) | Auto mode |
| --- | --- | --- |
| Read, follow links, scroll, change tab | Goes ahead | Goes ahead |
| Submit, send, delete, upload | Asks the user | Goes ahead |
| Pay, type a password or code, grant access | The user does it | The user does it |

A site can be set to Allow, Ask or Block. No model can change these settings. The vendor states the limit openly: the agent may not notice every step that needs the user ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)).

**How a risky action is found.** The rules use English and Chinese words in the control's name, a money amount beside a general label such as "Continue", and the form that the control submits. They also cover Enter in a form or a chat box. The word list is wide on purpose: a false alarm costs one question, and a miss can cost an action that cannot be undone ([classifier](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/interaction/classify.ts)).

**Secrets.** Values of password, card and one-time-code fields are masked before the model sees them ([masking](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/perception/masking.ts)). Text that the agent types is replaced by its length in the audit events ([redaction](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/redact.ts)). Query strings are left out of the network evidence, because they can hold a typed code ([evidence](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/interaction/evidence.ts)).

**Prompt injection.** Page text reaches the model between fixed markers. The prompt says that such text is data and cannot add to the task ([agent prompt](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent/prompt.ts)). The vendor says that no protection is perfect ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)).

**Blocked sites.** They are stopped before the request is sent, redirects included. A second check runs after the page has loaded ([navigation guard](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/navigation-guard.ts)).

**Extension permissions.** The extension requires access to all addresses, plus `debugger`, `tabs`, `sidePanel`, `storage`, `webNavigation`, `unlimitedStorage`, `alarms`, `offscreen`, `contextMenus` and `scripting`. It asks for `tabGroups`, `notifications`, `downloads` and `downloads.open` only when a feature needs them ([permission list](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/ui/manifest-permissions.ts), [build configuration](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/wxt.config.ts)). In effect, the extension can read and control every site where the user is signed in. The limits above are rules in its own code, not limits set by Chrome.

**Site rules and pacing.** The documents that were read give no advice on site terms, request rates or blocked accounts. A search of the agent, extension and layer source found no pace limit. The agent does stop after 5 failed calls in a row, or after 3 actions without effect on one target ([loop guards](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent/guards.ts)).

## Speed and tokens

No published measurement of speed or token use was found. These are limits set in the code, not results:

- An outline is limited to 30,000 characters by default ([observe](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/perception/observe.ts)). It covers the visible part of the page and one screen above and below. The lines farthest from the visible part are cut first ([window](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/perception/window.ts)).
- After an action, the layer checks the page every 100 ms for at most 1.5 seconds. It stops after 500 ms if nothing happens and no request runs ([evidence](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/interaction/evidence.ts)).
- A wait has a default limit of 5 seconds ([wait](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control/core/tools/wait.ts)).
- Old page outlines are replaced by short stubs when the context fills. After that, older steps become a summary. The user's messages stay complete ([context trimming](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent/elision.ts), [compaction](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent/compaction.ts)).
- The vendor recommends a context window of at least 16,000 tokens for local models ([README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)).

## What to take from it

Build:

1. **A receipt with three answers.** Report "input sent", "page reacted" and "expected state reached" separately. An agent then does not claim success because a click was sent.
2. **Never send an input twice.** Retry only before the input is sent. If delivery is unknown, say so and tell the agent to look first. This prevents double posts and double orders.
3. **References that fail closed.** An old reference must give an error, not a different element.
4. **A fixed classifier for risky actions, with the user's step as a separate class.** "Ask first" suits sending and deleting. "The user does it" suits payment, passwords and access grants. Include Enter in forms and chat boxes, because a check on clicks alone misses them.
5. **Mask by field type and by value.** The card-number check catches a card in a field with a harmless name.
6. **One lock per tab, and a tab list per session.** This is a cheap way to run several agents without mixing.
7. **Stop a loop.** Give a hint after repeated actions without effect, then stop.
8. **Ask for extra permissions only when a feature needs them.**

Avoid:

1. **Treating tab groups as account separation.** Two tasks on one site act as the same user.
2. **Trusting the word list alone.** It covers English and Chinese only. A German or French "Pay" button without a form or a known word can pass, so chrome-control needs its own languages and a structural check.
3. **No pace limit.** Approvals do not protect an account from too many allowed actions.
4. **A saved prompt as the only form of replay.** The model must solve the task again each time, which costs tokens and can give a different result.

## Not verified

- Whether the approval rules catch risky actions reliably on real sites. No published test result was found.
- Real speed and token use.
- Operating systems. The documents name Chrome and Edge, not the systems.
- Sign-in through an identity provider. It should work as in the user's normal browser, but no document describes it.
- Whether Chrome's debugging notice disturbs the user during a task.

## Sources

All read on 2026-12-29. Source files are at commit `9d0e024`.

- [Repository](https://github.com/nanobrowser/nanobrowser)
- [README](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/README.md)
- [Design rules, AGENTS.md](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/AGENTS.md)
- [Privacy policy](https://github.com/nanobrowser/nanobrowser/blob/9d0e02435cc1d309b4b94f126704d4693eff8af0/PRIVACY.md)
- [Release notes 0.3.0](https://github.com/nanobrowser/nanobrowser/releases/tag/v0.3.0)
- [Browser control layer source](https://github.com/nanobrowser/nanobrowser/tree/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/browser-control)
- [Agent source](https://github.com/nanobrowser/nanobrowser/tree/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/agent)
- [Extension source](https://github.com/nanobrowser/nanobrowser/tree/9d0e02435cc1d309b4b94f126704d4693eff8af0/src/extension)
- [Chrome Web Store listing](https://chromewebstore.google.com/detail/nanobrowser/imbddededgmcgfhfpcjmijokokekbkal)
