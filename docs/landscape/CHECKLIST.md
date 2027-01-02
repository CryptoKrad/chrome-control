# Master checklist

What a tool of this kind can do, whether chrome-control does it, and what proves it. It is made by `python3 lab/checklist.py` from `capabilities.json`, `ours.json` and the 22 folders here; edit those, not this page.

- **have** (26): built, with a test or an end-to-end step that fails without it.
- **part** (14): the note says what is missing.
- **build** (4): not there yet, and worth building.
- **declined** (8): left out on purpose, with the reason.

"Others" counts the 22 tools that were read on 2026-12-29: how many have it, and how many have a part of it.


## See

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `see.text` | Read a page as compact text for few tokens | **have** | 15, part 4 | `read`: one short line for each element. | read prints short lines |
| `see.find` | Search the page and print only the matching lines | **have** | 5, part 11 | `find`, over whole lines. | find searches whole lines: a word past character 300 |
| `see.diff` | Print only what an action changed | **have** | 5, part 5 | Each action prints only what it changed. | press prints what changed |
| `see.structured` | Read the page as structured data for a script | **have** | 13, part 5 | `read --json`. | read --json prints the elements whole |
| `see.screenshot` | Capture the page or one element as an image | **part** | 16, part 5 | `shot` takes the window. One element alone is not possible. | shot writes a picture |
| `see.article` | Extract the main text of a long page or article | **build** | 7, part 4 | `collect --out` saves the text of a page. A reader mode that leaves out menus is missing. |  |
| `see.collect` | Collect a long or endless feed without repeats | **have** | 0, part 3 | `collect`: each line once, until the page does not move any more. | collect goes to the end of the feed |
| `see.console` | Read console messages | **build** | 12, part 6 | Needs the DevTools engine, which is not built. It would be off unless asked for. |  |
| `see.network` | Read network requests | **build** | 12, part 6 | Needs the DevTools engine, which is not built. It would be off unless asked for. |  |
| `see.record` | Record a session as video, GIF or trace | **declined** | 11, part 6 | A recording of a signed-in browser holds private pages. `run --receipt` keeps the steps as text. |  |

## Act

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `act.press` | Press a control by its label or reference | **have** | 19, part 3 | `press` by exact label, one match or nothing. | press prints what changed |
| `act.fill` | Fill a field, and type with real key events | **have** | 20, part 2 | `fill` sets a value; `type` and `key` send real key events. | type sends real keys |
| `act.select` | Choose an option of a list, checkbox or radio button | **part** | 14, part 5 | A checkbox or a radio button is pressed by its label. Native lists were worked by hand only (docs/recipes.md). |  |
| `act.pointer` | Hover, drag, double-click, or click by coordinates | **part** | 12, part 8 | `click x y`. No hover, drag or double click. |  |
| `act.scroll` | Scroll the page or one element | **part** | 18, part 2 | `scroll` turns the wheel over the page. Not over one inner area. | scroll brings new lines |
| `act.upload` | Attach a file to a page | **have** | 16, part 2 | `attach`: a paste into a text box, or the file dialog behind the app in front. Files that hold keys are refused. | attach gives a text box a pasted file, and a button its file through the dialog |
| `act.download` | Save a download to a named folder | **have** | 8, part 9 | `download`: waits for the whole file, and never writes over another one. | download waits for the whole file and puts it where it was asked, never over another |
| `act.dialog` | Answer a page's alert, confirm or prompt | **part** | 10, part 6 | A dialog's text is read and its buttons are pressed by label. `alert` and `confirm` were not measured. |  |
| `act.script` | Run JavaScript in the page | **declined** | 17, part 1 | Script in a signed-in page can do anything that the account can. If the DevTools engine comes, this needs an approval of its own. |  |

## Navigate

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `nav.open` | Open an address, go back, reload | **have** | 16, part 6 | `open`, only for whole http and https addresses. Back and reload: `press "Reload" button --ui`. | open in the background |
| `nav.tabs` | List, open, switch and close tabs | **have** | 17, part 4 | `tab`, `close-tab`. | session t keeps a tab of its own and loads the page there |
| `nav.frames` | Work inside frames and shadow DOM | **part** | 8, part 8 | Accessibility gives frames as part of the page. It was not measured in the lab. |  |
| `nav.wait` | Wait for a text, address or idle page, with a limit | **part** | 5, part 12 | `wait` for a text, with a limit. Not for an address or a quiet network. | wait times out with exit 4 |

## Repeat

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `run.batch` | Do several steps in one call | **have** | 11, part 7 | `run <steps.json>`. | run runs the lab steps file in order |
| `run.replay` | Save a process and replay it with variables | **have** | 3, part 11 | The same file, with declared variables. | run runs the lab steps file in order |
| `run.heal` | Recover a saved step when the page has changed | **part** | 2, part 8 | A run stops at the step that failed, names it, and goes on with `--from`. The agent corrects the file; the tool never guesses. |  |
| `run.schedule` | Start a process on a schedule | **declined** | 4, part 4 | macOS (`launchd`) and Claude Code have schedules. A second one would be one more place to look. |  |

## Sessions

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `ses.parallel` | Several agents at once without mixing | **have** | 11, part 7 | One window, one tab or one browser for each session, and one lock for each browser. | a lock whose holder died is taken by one process at a time |
| `ses.isolated` | A separate browser or profile for each session | **have** | 14, part 4 | `launch <name>`: a browser on its own profile. | launch stays behind the front app |
| `ses.background` | Work without taking the screen or the focus | **have** | 10, part 8 | The app in front is put back within about a tenth of a second when a browser takes the front. | the front guard puts the app back that was in front, follows the person to another app, and ends by itself (2026-12-29) |
| `ses.persist` | Keep a sign-in between runs | **part** | 19, part 2 | The profile of a launched browser stays on disk. The lab deletes its own, so this is not in a test. |  |

## Sign-in

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `auth.existing` | Work in the browser where the user is already signed in | **part** | 13, part 7 | Your own window, by profile. It is in daily use, but the lab never touches your browser, so no test covers it end to end. |  |
| `auth.sso` | Sign in through an identity provider (SSO) | **have** | 0, part 10 | `signin`, after your `approve`. It was tried on the lab's stand-in provider, not yet on Google or Microsoft. | signin picks the one exact account |
| `auth.handoff` | Hand over to a person at a password, code or CAPTCHA | **have** | 7, part 10 | Exit 2 at a password, a passkey, a code or a permission. | signin stops at a password |
| `auth.vault` | Use stored credentials without showing them to the model | **declined** | 5, part 6 | The tool never types a secret. You sign in; the browser keeps it. |  |

## Safety

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `safe.approve` | Ask an administrator before a site or an action is allowed | **part** | 2, part 14 | For each SSO sign-in: site, provider, account, with an end date. Not for other actions. | an approval is one exact sign-in, for a time, typed by a person |
| `safe.domains` | Limit the session to a list of domains | **have** | 5, part 11 | `CHROME_CONTROL_PLACES` limits the tool to the hosts you name. | with a list of places, no other host is read, opened or acted in |
| `safe.actions` | Refuse or confirm risky actions such as a purchase | **declined** | 6, part 8 | The owner's decision of 2027-01-02: the tool blocks no button of a site. The person's task is the yes, and each such action is reported. |  |
| `safe.secrets` | Keep secrets out of output and logs | **have** | 4, part 15 | Every printed line goes through one mask; `key-to-env` moves a key without showing it. | no read prints it |
| `safe.injection` | Mark page text as data, against prompt injection | **part** | 5, part 9 | Codes that a terminal obeys and letters that nobody sees are removed. The text itself still reaches the agent, which must treat it as data. | text that a terminal would obey, or that no person can see, is not printed |
| `safe.pace` | Limit how fast and how often it acts on a site | **have** | 1, part 1 | A steady gap between actions on a listed site, shared by all sessions. | a listed site is warned about once a session, its actions keep a pace that all sessions share, and nothing is refused |
| `safe.audit` | Keep a record of what was done | **part** | 7, part 10 | `run --receipt` records a run. Single commands leave no record. |  |

## Speed

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `perf.daemon` | Keep a warm connection between commands | **have** | 14, part 4 | cua-driver stays on, on a socket of the tool's own. | stop ends the tool's own driver |
| `perf.budget` | Limit the size of an output | **have** | 6, part 11 | 60 lines a read, 25 lines a change, 160 characters a line; `collect --out` prints a size only. | an action prints what it changed, not the page again |
| `perf.settle` | Continue as soon as the page has settled, with no fixed wait | **have** | 7, part 8 | It goes on when two reads agree and the page is not loading. | a press waits for an answer that comes late with no sign |

## Integrate

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `int.cli` | Command line for any agent | **have** | 10, part 5 | One command, exit codes 0 to 6. | read prints short lines |
| `int.mcp` | MCP server | **build** | 14, part 2 | Any agent with a shell can use the command. An MCP server would serve those without one, at the cost of its tool list in every context. |  |
| `int.skill` | Skill or instructions that an agent loads on demand | **have** | 13, part 1 | `skills/chrome-control/SKILL.md`. | the skill names only commands that exist, and stays short |

## Platforms

| | Capability | Status | Others | How, or why not | Proof |
| --- | --- | --- | --- | --- | --- |
| `plat.chromium` | Chrome and other Chromium browsers | **part** | 17, part 3 | Google Chrome and Brave. Others need a lab run each. | launch stays behind the front app |
| `plat.firefox` | Firefox | **declined** | 3, part 1 | Firefox has another accessibility tree and no Apple Events for tabs. |  |
| `plat.safari` | Safari or WebKit | **declined** | 1, part 3 | Safari cannot start on a separate profile, so it cannot be measured without touching yours. |  |
| `plat.os` | macOS, Windows and Linux | **declined** | 13, part 7 | macOS only: Accessibility and Apple Events are what lets it work behind your app. |  |

## The tools

- [agent-browser](agent-browser/README.md) ([checklist](agent-browser/CHECKLIST.md))
- [axiom-ai](axiom-ai/README.md) ([checklist](axiom-ai/CHECKLIST.md))
- [browser-harness](browser-harness/README.md) ([checklist](browser-harness/CHECKLIST.md))
- [browser-use](browser-use/README.md) ([checklist](browser-use/CHECKLIST.md))
- [browserbase](browserbase/README.md) ([checklist](browserbase/CHECKLIST.md))
- [chatgpt-atlas](chatgpt-atlas/README.md) ([checklist](chatgpt-atlas/CHECKLIST.md))
- [chrome-devtools-mcp](chrome-devtools-mcp/README.md) ([checklist](chrome-devtools-mcp/CHECKLIST.md))
- [claude-computer-use](claude-computer-use/README.md) ([checklist](claude-computer-use/CHECKLIST.md))
- [claude-in-chrome](claude-in-chrome/README.md) ([checklist](claude-in-chrome/CHECKLIST.md))
- [comet](comet/README.md) ([checklist](comet/CHECKLIST.md))
- [cua-driver](cua-driver/README.md) ([checklist](cua-driver/CHECKLIST.md))
- [devtools-protocol](devtools-protocol/README.md) ([checklist](devtools-protocol/CHECKLIST.md))
- [dia](dia/README.md) ([checklist](dia/CHECKLIST.md))
- [lightpanda](lightpanda/README.md) ([checklist](lightpanda/CHECKLIST.md))
- [mcp-chrome](mcp-chrome/README.md) ([checklist](mcp-chrome/CHECKLIST.md))
- [nanobrowser](nanobrowser/README.md) ([checklist](nanobrowser/CHECKLIST.md))
- [playwright](playwright/README.md) ([checklist](playwright/CHECKLIST.md))
- [safaridriver](safaridriver/README.md) ([checklist](safaridriver/CHECKLIST.md))
- [skyvern](skyvern/README.md) ([checklist](skyvern/CHECKLIST.md))
- [stagehand](stagehand/README.md) ([checklist](stagehand/CHECKLIST.md))
- [steel](steel/README.md) ([checklist](steel/CHECKLIST.md))
- [webdriver-bidi](webdriver-bidi/README.md) ([checklist](webdriver-bidi/CHECKLIST.md))

The rules of the big sites are in [site-rules.md](site-rules.md). How the reading was done is in [METHODOLOGY.md](METHODOLOGY.md).
