# Skyvern

## In short
Skyvern is a server that runs saved browser processes. A process is a chain of blocks, for example "sign in", "extract" and "ask a person". Inside most blocks a model reads the page and chooses the actions ([README](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/README.md), [blocks](https://www.skyvern.com/docs/reference/blocks.md)). The company Skyvern makes it and sells a hosted version.

- **Licence:** AGPL-3.0 ([LICENSE](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/LICENSE)). This file describes behaviour only. No code was copied, and none may be copied into chrome-control.
- **Price:** running your own server is free, and you pay the model provider. The hosted version costs $29 per month (Hobby) or $149 (Pro). An action costs $0.015, and an open cloud browser session costs $0.18 per hour ([billing](https://www.skyvern.com/docs/cloud/account.md)).
- **Version read:** 1.0.60, released 2026-12-29 ([releases](https://github.com/Skyvern-AI/skyvern/releases)). The source was read at commit `3bafbce` on the same day.
- **Disguise features:** the hosted version sells bot-detection avoidance, a proxy network and CAPTCHA solving ([README](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/README.md)).

## How it works
The parts are a server with a database, a web editor, a Playwright browser, and a command line and an MCP server for agents ([README](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/README.md), [CLI](https://www.skyvern.com/docs/reference/cli.md)).

**The path of one action.** Skyvern reads the page into a list of elements and takes screenshots. A model returns actions that name elements of the list. Skyvern performs each one through Playwright. An outside agent can skip Skyvern's model: the command line has `click`, `type` and `select` with a selector, and these make no model call ([skill file](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md)).

**How the page is reduced** ([scraper.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/webeye/scraper/scraper.py), [MCP browser tools](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/browser.py)):

- Only a fixed list of useful attributes stays, such as label, placeholder and state. Embedded image data and empty fields go.
- An element keeps its number only if the model may need to act on it.
- The MCP tool `observe` returns 50 interactive elements by default and 200 at most.
- `observe` leaves the values of fields out unless the agent asks for them, and it never returns a password.
- The copy of the element list that Skyvern stores replaces each typed value with a mark that gives only its length.

**Replay without a model.** Skyvern had an automatic form of this and stopped it in the week of 2026-12-21:

| Time | Behaviour |
|---|---|
| Before | A successful run was turned into a script. Later runs used the script, and the model took over if it failed ([changelog](https://www.skyvern.com/docs/changelog.md)) |
| Now | No run makes, updates or repairs a script. A self-hosted server can still run old scripts, with the model as fallback. The hosted version does not replay them at all ([changelog](https://www.skyvern.com/docs/changelog.md), [browser automation](https://www.skyvern.com/docs/developers/browser-automation.md)) |

The changelog gives no reason. Skyvern's own skill file for agents still promises replay that is "10-100x faster" ([skill file](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md)).

**What replaced it: a code block with a goal.** The block holds Python code and one sentence that says what the code must achieve. An AI assistant writes the code from the goal, and the user accepts it. The code runs without a model. The rules for a failure are clear ([code block](https://www.skyvern.com/docs/reference/blocks.md)):

- On the hosted version, if a browser action fails and the code does not catch the error, the model takes over the open page and tries to reach the goal.
- If the code itself raises an error on purpose, for example "account locked", the model never takes over.
- Without a goal there is no takeover.
- If a person changes the code, the editor warns that the goal may be out of date, and the reverse.

## Sessions and sign-in
- **Session and profile.** A session is a live browser that stays open between runs. A profile is a saved sign-in state that many runs can start from ([browsers](https://www.skyvern.com/docs/browsers.md)).
- **The user's own Chrome, by tab group.** A Chrome extension lets a local MCP server work in the everyday browser. The user drags tabs into a group named "Skyvern Controlled". Skyvern sees only these tabs, and dragging a tab out ends the access at once. It never attaches again by itself. In this mode it cannot run page scripts or handle downloads ([browsers](https://www.skyvern.com/docs/browsers.md)).
- **Sign-in once.** "Stay signed in between runs" signs in, checks that it worked, and saves the browser state ([credentials](https://www.skyvern.com/docs/credentials.md)).
- **Two-factor codes** ([credentials](https://www.skyvern.com/docs/credentials.md)):
  - From an authenticator key that is stored with the password.
  - From a connected mailbox. Only mail that arrives after the run began to wait is read.
  - From a text message that a person or a program passes on.
  - Passkeys need the Enterprise plan.
- **SSO.** There is no special step. A sign-in can carry an instruction such as "Click the SSO button first". If a sign-in with Google or Microsoft fails, the advice is to sign in once by hand and reuse that profile ([credentials](https://www.skyvern.com/docs/credentials.md), [troubleshooting](https://www.skyvern.com/docs/developers/troubleshooting.md)).
- **Handover to a person.** A person can press "Take control" in the live view and later give the browser back ([runs](https://www.skyvern.com/docs/cloud/runs.md)). A Human Interaction block pauses the process, can send an email, and waits two hours by default for approve or reject ([blocks](https://www.skyvern.com/docs/reference/blocks.md)).
- **One run at a time.** A stored sign-in can be limited to one run at a time ([credentials](https://www.skyvern.com/docs/credentials.md)).

## Safety
- **Placeholders for secrets.** The model gets a placeholder. The real value is put in only when it is typed ([credentials](https://www.skyvern.com/docs/credentials.md)).
- **Removal of secrets.** Stored page text, model prompts, logs and network logs are cleaned of known secrets of 8 characters or more. A typed value can still show in a screenshot unless "Mask Secrets" is on, which is the default for new agents ([credentials](https://www.skyvern.com/docs/credentials.md)).
- **A secret goes only to its site.** The source of the code block refuses a stored secret on a page outside the site of that sign-in. For keystrokes it checks the frame that has the focus. If a frame of another site cannot be read, it treats the target as unknown ([credential_release.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/sdk/workflow/models/credential_release.py)).
- **Page text as data.** The prompts put page content, dialog messages and tab titles between markers that say "untrusted web page data" ([prompt](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/prompts/skyvern/extract-action-dynamic.j2)).
- **An action policy that only watches.** The source has a set of fixed rules that sort each action as reading, changing, navigating or sending data out, and judge it by the sites the task may use. A model's opinion counts as evidence and never as permission. The settings are only `disabled`, the default, and `observe`. It does not block anything yet ([policy](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/sdk/browser_action_policy.py), [config.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/config.py)).
- **One approval for one effect.** Another part of the source ties an approval to one exact action: run, tab, frame, target, method and arguments. A second use of the approval, or any difference, is refused ([browser_effect_approval.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/forge/sdk/browser_effect_approval.py)). Whether a normal run uses it was not established.
- **Dialogs.** A model decides on a confirmation when a task is running. Without a task the dialog is accepted. If the decision fails, it is also accepted ([dialog_handler.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/webeye/dialog_handler.py)).
- **Limits.** A run has a step limit, and the reference gives 10 as the default for one's own server ([configuration](https://www.skyvern.com/docs/reference/configuration.md)). A server can refuse private network addresses and named hosts ([configuration](https://www.skyvern.com/docs/reference/configuration.md)).
- **Site rules and pacing.** No advice on pace was found in the pages read.

## Speed and tokens
All numbers come from the vendor. No independent measurement was found.

| Number | What it is | Who measured it |
|---|---|---|
| 85.85% success | Skyvern 2.0 on the WebVoyager test, with GPT-4o and GPT-4o-mini. Skyvern removed 8 tasks as out of date. This is an old result for an old version | Skyvern ([blog](https://www.skyvern.com/blog/skyvern-2-0-state-of-the-art-web-navigation-with-85-8-on-webvoyager-eval/)) |
| About 45%, then about 68.7%, then 85.85% | The same test for three designs: one loop, then a planner added, then a check after each action added | Skyvern ([same](https://www.skyvern.com/blog/skyvern-2-0-state-of-the-art-web-navigation-with-85-8-on-webvoyager-eval/)) |
| 10 to 100 times faster | Claim for script replay in the skill file. No test is given, and the feature no longer makes scripts | Skyvern, claim only ([skill file](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md)) |
| 0, 1, or 2 to 3 model calls | Per command: a click with a selector, a yes-or-no check, an action in words | Skyvern ([skill file](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md)) |

The MCP server cuts an answer at 140,000 characters ([response.py](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/mcp_tools/response.py)). That is far too large as a budget for chrome-control.

## What to take from it
**Build:**
1. **Give each saved step a goal in one sentence.** The code or the command does the work. The goal tells the agent what to reach when the step breaks, and lets a check decide whether it was reached.
2. **Separate "the page changed" from "stop here".** A missing button may be repaired. A result such as "account locked" or "payment refused" must end the process, and no repair may start.
3. **Check the result after each action.** In the vendor's own test, this check gave the last large gain, from about 69% to about 86%.
4. **Let the user hand over tabs by a visible group.** It is consent that a person can see and take back with one movement. chrome-control works through Accessibility and may not be able to read tab groups, so test this first.
5. **Hide typed values in page output by default,** and show only their length. The agent rarely needs the value, and it may be private.
6. **Tie a stored secret to its site and check the frame that has the focus.** If the frame cannot be read, refuse.
7. **Use one approval for one exact action.** A changed target or value needs a new approval.
8. **Lock a sign-in to one session at a time** where a site ends the first session when a second one starts.
9. **Read only codes that arrive after the wait began.** An old code fails and can lock the account.

**Avoid:**
1. **Do not build silent automatic script-making first.** Skyvern stopped it, browser-use removed its replay, and Stagehand removed its local cache. A file that the agent writes on purpose, tests and can read is the form that remains.
2. **Do not accept a dialog when the decision fails.** The safe default is to stop and report.
3. **Do not call a rule a protection while it only watches.** Say in the output whether a rule blocks or only records.
4. **Do not let instructions for agents grow old.** The skill file still teaches a removed feature. A test should compare each command and promise in chrome-control's skill with the program.
5. **Do not record all tabs of the user's browser.** With the user's own Chrome shared to the hosted version, each run stores the network traffic of every tab ([browsers](https://www.skyvern.com/docs/browsers.md)). Record only the session's own tab.

## Not verified
- Why Skyvern stopped making scripts.
- Whether the approval part and the action policy are used in the hosted version.
- How often the takeover by the model succeeds, and whether it can repeat an action that already worked.
- Current speed, cost and success numbers. The only published test found is for version 2.0.
- Whether Skyvern publishes advice on site rules or on the pace of actions.
- Support for Firefox or Safari. The documents name only Chrome, Edge and Chromium.

## Sources
All read on 2026-12-29.
- [Skyvern repository, commit 3bafbce](https://github.com/Skyvern-AI/skyvern/tree/3bafbce934110f6bc41f556f10656a2a4d04673d)
- [Skill file for agents](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/cli/skills/skyvern/SKILL.md)
- [Notes on script generation](https://github.com/Skyvern-AI/skyvern/blob/3bafbce934110f6bc41f556f10656a2a4d04673d/skyvern/core/script_generations/CLAUDE.md)
- [Changelog](https://www.skyvern.com/docs/changelog.md)
- [Blocks](https://www.skyvern.com/docs/reference/blocks.md)
- [Browser automation](https://www.skyvern.com/docs/developers/browser-automation.md)
- [Credentials, logins and 2FA](https://www.skyvern.com/docs/credentials.md)
- [Browsers: sessions and profiles](https://www.skyvern.com/docs/browsers.md)
- [Runs and schedules](https://www.skyvern.com/docs/cloud/runs.md)
- [MCP and coding agents](https://www.skyvern.com/docs/developers/getting-started/mcp.md)
- [CLI and skills](https://www.skyvern.com/docs/reference/cli.md)
- [Configuration](https://www.skyvern.com/docs/reference/configuration.md)
- [Going to production](https://www.skyvern.com/docs/developers/production.md)
- [Troubleshooting](https://www.skyvern.com/docs/developers/troubleshooting.md)
- [Account and billing](https://www.skyvern.com/docs/cloud/account.md)
- [Blog on Skyvern 2.0 and WebVoyager](https://www.skyvern.com/blog/skyvern-2-0-state-of-the-art-web-navigation-with-85-8-on-webvoyager-eval/)
