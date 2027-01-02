# axiom.ai

The project owner first called this tool "Axion Browser". They confirmed that axiom.ai is the one they mean.

## In short

axiom.ai is a commercial tool for building web automations without code. A person builds a list of steps in a Chrome extension, and axiom.ai repeats the steps on a schedule, on a call from another service, or on request. It also has a code library and a Claude skill ([vendor index](https://www.axiom.ai/llms.txt)). The maker is Axiom AI Limited in London ([Chrome Web Store](https://chromewebstore.google.com/detail/axiom-browser-automation/cpgamigjcbffkaiciiepndmonbfdimbb)).

- Licence: a commercial service under its own [terms of use](https://axiom.ai/terms-of-use). No public source for the extension was found.
- Version read: extension 5.5.0 of 2026-12-16 ([Chrome Web Store](https://chromewebstore.google.com/detail/axiom-browser-automation/cpgamigjcbffkaiciiepndmonbfdimbb)). Pages read on 2026-12-29.

**One assumption of this study needs a correction.** axiom.ai does not normally run in the user's signed-in browser. The extension is the building tool. Runs happen in a separate Chromium window on the user's computer, or in the vendor's cloud ([Chromium page](https://axiom.ai/docs/developer-hub/deep-dives/chromium)). The sign-in is carried over by copying cookies. Attaching to an open Chrome is possible, but it is a special mode that needs Chrome's remote-debugging flag ([FAQ](https://axiom.ai/docs/faq/runtime-and-scheduling)).

### Prices and limits

From the [pricing page](https://axiom.ai/pricing), per month:

| | Starter | Pro | Pro Max | Ultimate |
| --- | --- | --- | --- | --- |
| Price | $15 | $50 | $150 | $250 |
| Runtime | 5 hours | 30 hours | 100 hours | 250 hours |
| Longest cloud run | 1 hour | 2 hours | 3 hours | 12 hours |
| Cloud runs at once | 1 | 1 | 2 | 20 |
| Cloud schedule | none | daily | hourly | see below |
| Desktop schedule | none | every minute | every minute | every minute |
| Webhooks, API triggers, MCP | no | yes | yes | yes |
| Recording of cloud runs | no | yes | yes | yes |

- A new account gets 2 free hours, without a card ([pricing](https://axiom.ai/pricing)). This is a trial, not a free plan ([FAQ](https://axiom.ai/docs/faq/subscriptions-and-accounts)).
- Desktop runs have no limit on length or number at once ([pricing](https://axiom.ai/pricing)).
- Only successful runs use runtime, on the desktop and in the cloud ([FAQ](https://axiom.ai/docs/faq/runtime-and-scheduling)).
- The API accepts 100 calls per minute for each key ([rate limits](https://axiom.ai/docs/developer-hub/api/usage-and-limits/rate-limits)).
- The pricing page contradicts itself for Ultimate. It gives both "every 15 minutes" and "Minute" for the cloud schedule, and both 20 and "up to 30" for runs at once ([pricing](https://axiom.ai/pricing)).

## How it works

### Building a process

There is no recorder that watches a whole task. A person builds the list of steps in one of these ways:

1. **By hand.** The person adds a step, then clicks the element on the page or describes it. AI writes the selector and a fallback for it ([single selector](https://axiom.ai/docs/no-code-tool/how-it-works/selector-tool/single)). Key presses can be recorded within a step ([press keys](https://axiom.ai/docs/no-code-tool/reference/steps/press-key)).
2. **From a description.** The "Browser Agent" opens the site in its own browser, writes the steps, runs them and fixes failures. It stops and asks when it needs a sign-in or a choice ([get started](https://axiom.ai/docs/no-code-tool/get-started)).
3. **With Claude.** A Claude Code plugin writes either a step list or a Node script ([Claude skill](https://axiom.ai/docs/claude-skill)).

The key idea is in the vendor's own words about the agent: after the build, "the agent is out of the loop". Each run is only the saved steps, so it costs the same and does the same every time. When a run fails, the user can give the failed run back to the agent for repair ([get started](https://axiom.ai/docs/no-code-tool/get-started)).

### The path of one action

The saved steps go to the desktop app or the cloud. It opens Chromium and controls it with Puppeteer, which speaks the DevTools protocol ([Chromium page](https://axiom.ai/docs/developer-hub/deep-dives/chromium)). Before each next step, axiom.ai waits until the page stops changing ([page monitoring](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/page-monitoring)). By default, the run stops at the first error ([continue on error](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/continue-on-error)).

### Step types

The vendor's [step index](https://axiom.ai/docs/no-code-tool/reference/steps) is a good checklist for a replay format:

| Group | Steps |
| --- | --- |
| Read | links, page data with paging and scrolling, page metadata, clipboard |
| Navigate | go to page, back, open tab, switch tab, close tab |
| Interact | click, click several, click only if not already liked, type, press keys, hover, drag, select, pick a date, restart the browser |
| Sign in | saved credentials, authenticator code, wait for a code from SMS or email, clear cookies |
| Data | Google Sheets, Excel, Airtable, CSV: read, write, find, edit and delete rows |
| Files | download, upload, save page, save screenshot, read a local file, Google Drive |
| Loop and logic | loop over rows, end loop, if, if-else, continue only if, jump, group, run another automation, end run |
| Errors | try and catch, add error details, show a message |
| Connect | receive data, call a webhook, send an email, call an AI model |
| Change data | merge, split, replace, filter, count, remove duplicates |
| Code | JavaScript, with Puppeteer on the desktop only |

Values move between steps as named tokens, for example `[totp-code]` ([sign-in with 2FA](https://axiom.ai/docs/no-code-tool/how-it-works/login/2fa)). An automation can be saved as a JSON file and imported again ([import and export](https://axiom.ai/docs/no-code-tool/reference/settings/import-export)).

### Schedule and connections

- **Schedule.** The user sets a start date, a time and a frequency. Finer rules, such as weekdays only, need a condition as the first step ([schedule](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/schedule)).
- **Webhook and API.** A call starts a cloud run ([trigger](https://axiom.ai/docs/developer-hub/api/run-automations/trigger-an-automation)). It can also start a run on the user's desktop. If the desktop app is off, the request waits up to 24 hours, then it is dropped ([desktop trigger](https://axiom.ai/docs/developer-hub/api/run-automations/trigger-a-desktop-run)).
- **Other services.** Zapier, Make, Google Sheets, Google Drive, Excel, 1Password and AI models are among the documented integrations ([vendor index](https://www.axiom.ai/llms.txt), [pricing](https://axiom.ai/pricing)).
- **MCP server.** It comes with the desktop app and uses standard input and output, so it opens no port. An agent can list automations, start a cloud run, read its status, stop it, list the step types and compile a new automation. Saving a compiled automation, reading full reports and driving a live browser step by step are not ready ([MCP server](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server)).
- **Notifications.** Email or webhook after a failure, a warning or a success ([notifications](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/notifications)).

## Sessions and sign-in

How the existing sign-in is used depends on how the run starts ([store cookies](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/store-cookies)):

| Start of the run | Sign-in used |
| --- | --- |
| The user starts a desktop run | The cookies of the user's browser at that moment |
| The user starts a cloud run | Only cookies that were stored before |
| Schedule, webhook or API, desktop or cloud | Only cookies that were stored before |

- **Stored cookies** are an encrypted copy in the vendor's database, one copy for each automation ([cookies](https://axiom.ai/docs/developer-hub/deep-dives/cookies)). They can last up to 100 days, then the user must copy them again ([sessions](https://axiom.ai/docs/no-code-tool/how-it-works/login/sessions)). Sign-out on the site makes the copy invalid ([cookies](https://axiom.ai/docs/developer-hub/deep-dives/cookies)).
- **Saved credentials.** A step types a stored user name and password. The automation holds only a reference. The secret stays encrypted at axiom.ai, or in the user's 1Password vault ([credentials](https://axiom.ai/docs/no-code-tool/how-it-works/login/credentials)).
- **Two-factor codes.** axiom.ai can store the authenticator secret and create the code itself. Codes from SMS or email can be sent to a waiting run through the API ([sign-in with 2FA](https://axiom.ai/docs/no-code-tool/how-it-works/login/2fa)).
- **A person at the keyboard.** For other methods, the user watches a desktop run and enters the code ([sign-in with 2FA](https://axiom.ai/docs/no-code-tool/how-it-works/login/2fa)).

**Keeping sessions apart.** Each cloud run gets its own browser container, which is deleted at the end ([data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling)). On the desktop, two runs of the same automation at once are off by default. The vendor warns that they often need the screen and one browser session, and can clash ([concurrency](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/concurrency)). A custom Chromium profile can be set, but Chromium must be closed first, and the vendor documents a fault that can delete the profile ([profile](https://axiom.ai/docs/no-code-tool/reference/settings/chrome/profile)).

## Safety

**Approvals.** The pages that were read describe no approval before a purchase, a message or a deletion, and no list of allowed sites. The person who builds the steps is the control. The Browser Agent asks for a sign-in or a choice ([get started](https://axiom.ai/docs/no-code-tool/get-started)), but no rule for risky actions is documented.

**Permissions.** The store page publishes the extension's manifest in its data. It lists `activeTab`, `notifications`, `cookies`, `storage`, `unlimitedStorage`, `tabs`, `identity`, `scripting` and `alarms`, access to all `http` and `https` addresses, and a script that is loaded into every page ([Chrome Web Store](https://chromewebstore.google.com/detail/axiom-browser-automation/cpgamigjcbffkaiciiepndmonbfdimbb)). The extension itself was not unpacked. In effect, it can read the content and the sign-in cookies of every site. Whoever holds a sign-in cookie can often act as the user without a password. The vendor says that it uses only the cookies that it needs ([privacy policy](https://axiom.ai/privacy-policy)).

**Data.**

- The vendor says that it does not keep the data that runs process. It keeps the account, the steps and the run records ([data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling)).
- Text typed into a step is stored with the automation, so secrets do not belong there ([data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling)).
- Desktop data and cookies stay on the computer, apart from run records ([local sign-in](https://axiom.ai/docs/no-code-tool/how-it-works/login/secure)). Stored cookies are the exception, because they go to the vendor's database ([cookies](https://axiom.ai/docs/developer-hub/deep-dives/cookies)).
- axiom.ai has no SOC 2 certificate ([data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling)).

**Prompt injection.** No statement was found.

**Site rules, pacing and blocked accounts.**

- The terms of use place the use of the service at the user's sole risk, and the user carries the responsibility for the content they build ([terms of use](https://axiom.ai/terms-of-use)). No clause on the rules of target sites was found in a keyword search of that page.
- No built-in limit per site or per day was found. The user adds waits and loop limits.
- One vendor guide, about a site that trades likes, calls pacing the biggest factor in whether an account is banned. It advises a pause of 5 to 10 seconds between tasks, about 50 tasks per session as a start, and a stop at the daily cap. It also advises against many accounts and against anything that breaks the site's terms ([Like4Like guide](https://axiom.ai/automate/like4like/)). These numbers are advice for one site, without a stated measurement.
- axiom.ai sells features for avoiding bot detection and solving CAPTCHAs ([pricing](https://axiom.ai/pricing)). chrome-control excludes them.

**Records.** Each run has a report with its result, its start, its length and the failed step ([run reports](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/run-reports)). On Pro and above, a cloud run can keep a video of its last minute with console and action logs. Desktop runs cannot ([recording](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/record-runs)).

## Speed and tokens

No measured speed was found. The vendor says that it prefers accuracy to speed by default ([speed](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/speed-up-run)).

- A saved run uses no model, apart from any AI steps that the user adds. This follows from the vendor's statement that the agent is "out of the loop" ([get started](https://axiom.ai/docs/no-code-tool/get-started)). No token figures are published.
- An optional click waits up to 10 seconds for its element by default ([click element](https://axiom.ai/docs/no-code-tool/reference/steps/click-element)).
- The vendor's ways to speed up a run are: turn off page monitoring, shorten the waits between scrolls, limit the number of results ([speed](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/speed-up-run)), and block images and fonts ([block resources](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/block-resources)).

## What to take from it

Build:

1. **The agent builds once, and plain steps repeat.** The model works out the process, chrome-control saves it, and later runs need no model. This serves low latency and few tokens at once.
2. **Repair on failure only.** Try a stored fallback first. If it also fails, give the agent the failed step and the page. Save the repair only after a successful run.
3. **A small step format with variables.** Start with open, press, fill, select, wait, read, loop over rows, if, and stop. The step table above shows what to add later.
4. **"Press only if not already pressed".** Check the state before a toggle such as a like or a follow. A second run then does not undo the first.
5. **Optional steps with a time limit** for cookie banners and pop-ups that do not always appear.
6. **Loops that can continue after a stop.** The vendor saves each result and removes the finished row inside the loop, so a new run continues where the last one ended ([long runs](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/long-bot-runs)).
7. **Credentials by reference.** The step names a vault entry, and the secret never enters the saved process or the model's text.
8. **A run report that names the failed step**, with the last moments of the run.
9. **A real pace limit for each site**, set in chrome-control and not left to the user. Its purpose is to respect the site and protect the account, not to look human.

Avoid:

1. **Copying cookies out of the browser.** It creates a second copy of the sign-in, which expires and can leak. chrome-control already works in the real browser and needs no copy.
2. **Different sign-in behaviour for manual and scheduled runs.** An automation works by hand and then fails at night. The vendor's FAQ has two entries on this ([FAQ](https://axiom.ai/docs/faq/runtime-and-scheduling)). Check the sign-in at the start of a run and stop with a clear message.
3. **"Continue on error" that reports success.** In axiom.ai, such a run always ends as successful ([continue on error](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/continue-on-error)). Report "finished with errors".
4. **One status for several states.** The API shows "Running" for a run that still waits ([queue](https://axiom.ai/docs/developer-hub/api/usage-and-limits/queue-and-concurrency)). The MCP server shows "Finished" for success, failure and stop ([MCP server](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server)). Use separate words.
5. **Ignoring frames without a message.** Frames are off by default ([frames](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/iframes)). Say when content in a frame was skipped.

## Not verified

- Nothing was installed or run. All behaviour is the vendor's description.
- Real speed, reliability and token use of the Browser Agent.
- How the Browser Agent treats page text that contains instructions.
- Which cookies the extension reads in practice.
- How often accounts are blocked. The vendor gives no numbers.
- Handling of a page's alert, confirm and prompt boxes, and of shadow DOM.
- The correct Ultimate limits, because the pricing page contradicts itself.
- Whether the desktop MCP server can already read page elements. The [desktop app page](https://axiom.ai/docs/no-code-tool/desktop-app) says that it can, but the [server page](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server) lists no such tool.
- Whether several runs of one automation can overlap on the desktop. The [concurrency page](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/concurrency) says yes, and the [advanced page](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/advanced-running-methods) says no.

## Sources

All read on 2026-12-29.

- [Vendor index, llms.txt](https://www.axiom.ai/llms.txt)
- [Pricing](https://axiom.ai/pricing)
- [Chrome Web Store listing](https://chromewebstore.google.com/detail/axiom-browser-automation/cpgamigjcbffkaiciiepndmonbfdimbb)
- [Terms of use](https://axiom.ai/terms-of-use) and [privacy policy](https://axiom.ai/privacy-policy)
- Build: [get started](https://axiom.ai/docs/no-code-tool/get-started), [step index](https://axiom.ai/docs/no-code-tool/reference/steps), [single selector](https://axiom.ai/docs/no-code-tool/how-it-works/selector-tool/single), [Claude skill](https://axiom.ai/docs/claude-skill)
- Run: [desktop app](https://axiom.ai/docs/no-code-tool/desktop-app), [schedule](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/schedule), [concurrency](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/concurrency), [run reports](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/run-reports), [recording](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/record-runs), [speed](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/speed-up-run), [long runs](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/long-bot-runs)
- Sign-in: [sessions](https://axiom.ai/docs/no-code-tool/how-it-works/login/sessions), [store cookies](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/store-cookies), [cookies](https://axiom.ai/docs/developer-hub/deep-dives/cookies), [credentials](https://axiom.ai/docs/no-code-tool/how-it-works/login/credentials), [2FA](https://axiom.ai/docs/no-code-tool/how-it-works/login/2fa), [1Password](https://axiom.ai/docs/no-code-tool/integrations/1password)
- Connect: [MCP server](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server), [Chrome API](https://axiom.ai/docs/developer-hub/api/cdp), [rate limits](https://axiom.ai/docs/developer-hub/api/usage-and-limits/rate-limits), [queue](https://axiom.ai/docs/developer-hub/api/usage-and-limits/queue-and-concurrency)
- Background: [Chromium](https://axiom.ai/docs/developer-hub/deep-dives/chromium), [data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling)
- FAQ: [runtime and scheduling](https://axiom.ai/docs/faq/runtime-and-scheduling), [subscriptions](https://axiom.ai/docs/faq/subscriptions-and-accounts), [general](https://axiom.ai/docs/faq/general)
- [Like4Like guide](https://axiom.ai/automate/like4like/)
