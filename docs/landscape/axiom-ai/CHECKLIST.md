# Checklist: axiom.ai

| id | status | how it does it | source |
| --- | --- | --- | --- |
| see.text | partial | Scraping steps return chosen text. No compact page view for a model is described. | [data step](https://axiom.ai/docs/no-code-tool/reference/steps/get-data-from-website) |
| see.find | partial | A person describes or clicks an element and AI finds it. No text search for an agent. | [single selector](https://axiom.ai/docs/no-code-tool/how-it-works/selector-tool/single) |
| see.diff | not verified | Not found in the pages that were read. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| see.structured | yes | Returns rows and columns, with paging. | [scrape function](https://axiom.ai/docs/developer-hub/api/step-functions/scrape) |
| see.screenshot | yes | Full page or one element, saved to disk or Google Drive. | [screenshot step](https://axiom.ai/docs/no-code-tool/reference/steps/save-screenshot-locally) |
| see.article | not verified | No step for the main text of an article was found. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| see.collect | partial | Scrolls or pages through a long list up to a set number. Repeats are removed by a separate step. | [data step](https://axiom.ai/docs/no-code-tool/reference/steps/get-data-from-website) |
| see.console | partial | Console log is kept with a recorded cloud run. Pro and above. | [recording](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/record-runs) |
| see.network | partial | No step for it. A script can log requests through Puppeteer, on the desktop only. | [network snippets](https://axiom.ai/docs/developer-hub/snippets/puppeteer/network) |
| see.record | partial | Video of the last minute of a cloud run. No desktop recording. | [recording](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/record-runs) |
| act.press | yes | Click by selector, by visible text, or by a selector taken from data. | [click element](https://axiom.ai/docs/no-code-tool/reference/steps/click-element) |
| act.fill | yes | Types text with an optional delay between keys. A separate step presses recorded keys. | [enter text](https://axiom.ai/docs/no-code-tool/reference/steps/enter-text) |
| act.select | yes | Steps for lists and dates. Checkboxes and radio buttons use the click step. | [select lists](https://axiom.ai/docs/no-code-tool/how-it-works/browser-actions/select-lists) |
| act.pointer | yes | Hover, double-click, right-click, and drag between coordinates. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| act.scroll | partial | The data step scrolls by itself. Elsewhere, recorded arrow keys can scroll. | [press keys](https://axiom.ai/docs/no-code-tool/reference/steps/press-key) |
| act.upload | yes | From disk with the desktop app, or from Google Drive. | [upload](https://axiom.ai/docs/no-code-tool/how-it-works/browser-actions/upload-local) |
| act.download | yes | Named folder and file name, with the desktop app. Google Drive in the cloud. | [download](https://axiom.ai/docs/no-code-tool/how-it-works/browser-actions/download-local) |
| act.dialog | not verified | No step for alert, confirm or prompt was found. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| act.script | yes | JavaScript step. Puppeteer in that step works on the desktop only. | [Puppeteer snippets](https://axiom.ai/docs/developer-hub/snippets/puppeteer) |
| nav.open | partial | Go to page is a step. The "back" step is described as going to the previous tab. No reload step was found. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| nav.tabs | partial | Open, switch and close tabs. No step that lists tabs was found. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| nav.frames | partial | Frames are ignored until a setting is turned on. Shadow DOM: not found. | [frames](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/iframes) |
| nav.wait | partial | Waits for the page to stop changing, or for a fixed or random time. An optional click waits for its element with a limit. | [page monitoring](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/page-monitoring) |
| run.batch | yes | An automation is a list of steps that runs as one unit. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| run.replay | yes | Saved steps run again with data from sheets, webhooks or earlier steps. | [get started](https://axiom.ai/docs/no-code-tool/get-started) |
| run.heal | yes | Each AI selector has a fallback. After a failed run, the user can ask the agent to repair the steps. | [single selector](https://axiom.ai/docs/no-code-tool/how-it-works/selector-tool/single) |
| run.schedule | yes | Desktop: up to every minute. Cloud: frequency depends on the plan. Not on Starter. | [schedule](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/schedule) |
| ses.parallel | partial | Cloud: 1 to 20 runs at once by plan. Desktop runs can clash, says the vendor. | [concurrency](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/concurrency) |
| ses.isolated | partial | A new container for each cloud run. The desktop uses one Chromium, with an optional profile or incognito mode. | [data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling) |
| ses.background | yes | Cloud runs, or desktop runs without a window. | [headless](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/headless) |
| ses.persist | yes | Stores a copy of cookies for up to 100 days. | [sessions](https://axiom.ai/docs/no-code-tool/how-it-works/login/sessions) |
| auth.existing | partial | Copies the cookies of the user's browser to a separate Chromium. A special mode attaches to an open Chrome. | [store cookies](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/store-cookies) |
| auth.sso | not verified | Not found in the pages that were read. | [sign-in](https://axiom.ai/docs/no-code-tool/how-it-works/login) |
| auth.handoff | yes | The build agent stops and asks. In a desktop run, a wait step lets the user type. | [wait step](https://axiom.ai/docs/no-code-tool/reference/steps/wait) |
| auth.vault | yes | Built-in encrypted store or 1Password. The step holds only a reference. | [credentials](https://axiom.ai/docs/no-code-tool/how-it-works/login/credentials) |
| safe.approve | not verified | No approval before a site or an action was found. | [settings](https://axiom.ai/docs/no-code-tool/reference/settings) |
| safe.domains | not verified | No list of allowed sites was found. The setting that blocks resources is for speed. | [block resources](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/block-resources) |
| safe.actions | not verified | No rule for risky actions was found. The like and follow step only avoids a second click. | [social step](https://axiom.ai/docs/no-code-tool/reference/steps/click-social-media-buttons) |
| safe.secrets | partial | Saved credentials are hidden. Text typed into a step is stored with the automation. | [data handling](https://axiom.ai/docs/developer-hub/deep-dives/data-handling) |
| safe.injection | not verified | Not found in the pages that were read. | [get started](https://axiom.ai/docs/no-code-tool/get-started) |
| safe.pace | partial | The user adds waits. No limit per site was found. | [wait step](https://axiom.ai/docs/no-code-tool/reference/steps/wait) |
| safe.audit | yes | A report for every run. Action logs with a recorded cloud run. | [run reports](https://axiom.ai/docs/no-code-tool/how-it-works/schedule-and-run/run-reports) |
| perf.daemon | partial | Code can keep a cloud browser session open between calls. For saved automations: not found. | [start a session](https://axiom.ai/docs/developer-hub/api/step-functions/start-a-session) |
| perf.budget | partial | A maximum number of results. No limit on text size was found. | [scrape function](https://axiom.ai/docs/developer-hub/api/step-functions/scrape) |
| perf.settle | yes | Continues when the page stops changing. On by default. | [page monitoring](https://axiom.ai/docs/no-code-tool/reference/settings/error-handling/page-monitoring) |
| int.cli | partial | The command line only sets up the MCP server. Scripts run through a Node library. | [MCP server](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server) |
| int.mcp | yes | Comes with the desktop app, over standard input and output. Pro and above. | [MCP server](https://axiom.ai/docs/developer-hub/mcp/desktop-app-server) |
| int.skill | yes | A Claude Code plugin that builds automations. | [Claude skill](https://axiom.ai/docs/claude-skill) |
| plat.chromium | yes | Extension for Chrome. Runs use a bundled Chromium, or local Chrome by a setting. | [executable path](https://axiom.ai/docs/no-code-tool/reference/settings/chrome/executable-path) |
| plat.firefox | not verified | Only Chrome and Chromium are named. | [Chromium](https://axiom.ai/docs/developer-hub/deep-dives/chromium) |
| plat.safari | not verified | Only Chrome and Chromium are named. | [Chromium](https://axiom.ai/docs/developer-hub/deep-dives/chromium) |
| plat.os | yes | The desktop app is available for macOS, Windows and Linux. | [FAQ](https://axiom.ai/docs/faq/general) |
| new.build-by-agent | yes | An agent turns a description into plain saved steps, then takes no part in later runs. | [get started](https://axiom.ai/docs/no-code-tool/get-started) |
| new.loop-data | yes | Repeats steps for each row of a sheet or list. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| new.logic | yes | If, if-else, jump, try and catch, end run. | [logic](https://axiom.ai/docs/no-code-tool/how-it-works/logic) |
| new.idempotent-press | yes | Presses a like or follow button only if it is not pressed already. | [social step](https://axiom.ai/docs/no-code-tool/reference/steps/click-social-media-buttons) |
| new.optional-step | yes | Skips a missing element after a time limit, without an error. | [click element](https://axiom.ai/docs/no-code-tool/reference/steps/click-element) |
| new.trigger-webhook | yes | Another service starts a cloud or desktop run. Pro and above. | [desktop trigger](https://axiom.ai/docs/developer-hub/api/run-automations/trigger-a-desktop-run) |
| new.notify | yes | Email or webhook after failure, warning or success. | [notifications](https://axiom.ai/docs/no-code-tool/reference/settings/run-options/notifications) |
| new.connect-services | yes | Google Sheets, Excel, Airtable, Zapier, Make and others. | [step index](https://axiom.ai/docs/no-code-tool/reference/steps) |
| new.process-file | yes | An automation can be exported and imported as JSON. | [import and export](https://axiom.ai/docs/no-code-tool/reference/settings/import-export) |
| new.totp | yes | Creates authenticator codes from a stored secret. | [2FA](https://axiom.ai/docs/no-code-tool/how-it-works/login/2fa) |
| new.detection-avoidance | yes | Sold by the vendor, with CAPTCHA solving. Excluded from chrome-control. | [pricing](https://axiom.ai/pricing) |
