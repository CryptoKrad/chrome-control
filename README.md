# chrome-control

Eyes, ears and hands for Claude, or any other agent, in the places outside the command line that you allow. It works in a real Google Chrome or Brave on macOS, with the accounts you are signed in to, while you keep working in another app.

- **It reads** a page as short lines, so a look costs few tokens. It collects a long feed without repeats.
- **It acts** by exact label: press, fill, type, scroll, open. After each action it prints only what changed.
- **It moves files.** It attaches a file to a page, and it saves a download where you want it.
- **It repeats** a process of many steps as one command (`run`).
- **It keeps sessions apart.** Several Claude sessions work at once, each in its own window, tab or browser.
- **It stops for you** at a password, a passkey, a code or a permission. An SSO sign-in runs only when you approved that site and that account.
- **It hides keys.** An API key on a page is not printed.

It works through macOS Accessibility, on the browser you have: no extension, no debugging port, no copied cookies, no changed browser identity.

## Is it safe for my accounts?

It is your real browser and your real session, with real key and wheel events, and it changes nothing about how the browser presents itself. It does not pretend to be a person: no false identity, no random pauses, no CAPTCHA solving. **No tool can promise that a site will not restrict an account.** Some sites forbid automation however it is done; X, for example, names permanent suspension. On such a site the tool prints the rule once a session, names the official API, and keeps a steady gap between its actions. The choice stays yours. What each site says is in [site-rules.md](docs/landscape/site-rules.md).

It is an open alternative to [Claude in Chrome](https://code.claude.com/docs/en/chrome), Anthropic's browser extension, for browser steps that any agent or script should run as plain, repeatable commands. It is not affiliated with Anthropic, Google or Cua.

```sh
$ chrome-control read
page: Overview (window 1201), text from search.google.com
combobox "Inspect any URL in example.com"
button "Search"
$ chrome-control fill "Inspect any URL in example.com" https://example.com/pricing
changed: 1 new lines, 1 gone
combobox "Inspect any URL in example.com" = "https://example.com/pricing"
$ chrome-control press "Search" button
$ chrome-control wait "URL is on Google" 60
```

## Two places it can work
| | Your own window | A browser of its own |
|---|---|---|
| What | A window of your signed-in Chrome, kept by its id (`use <id>`). | A second Chrome the tool starts in the background on an empty profile (`launch <name>`, then `--browser <name>`). |
| Signed in | Already, as you. | You sign in there yourself, once. Nothing is copied over. |
| Read, press, fill | In the background. | In the background. |
| Type and keys | Only when your Chrome has one window. | Yes. It starts with one window and keeps to it unless a page opens another. |
| Open a page | In the background (see [the front app](#rules-it-keeps)). With several windows it goes through the new tab page's search box, also in the background. Only when that box is missing does it use an Apple Event, which brings the browser forward, and it says so. | In the background. |
| A window under another Chrome window | Chrome pauses its page, and the tool refuses to act (exit 3) unless Chrome runs with one flag. See `doctor`. | Does not happen: one window, started with the flag. |
| Several agents | One window each, or one tab each in a shared window (`tab <id>`). | One browser each. |

Every line of that table was measured. The readings are in [docs/research/background-2026-11-14.md](docs/research/background-2026-11-14.md).

## chrome-control or Claude in Chrome?

| | chrome-control | Claude in Chrome |
|---|---|---|
| What it is | A Node script. Any agent or script calls it as a shell command. | A Chrome extension, used from Chrome's side panel, Claude Code (`claude --chrome`) and Claude Cowork. |
| Account | None. MIT licensed. | A paid Claude plan: Pro, Max, Ultra, Team or Enterprise. |
| Browser | Google Chrome and Brave on macOS (see [Browsers](#browsers)). | Chrome and Edge. From Claude Code it also connects to Brave, Arc, Vivaldi and Opera. Not WSL. |
| Window | A window you already have open, or a browser the tool starts behind your work. | New tabs that Claude opens, collected in a tab group. |
| Your screen | It works behind the app in front. One case brings Chrome forward: `open` in your own Chrome with several windows, when the new tab page's search box is not there. | Actions "run in a visible Chrome window in real time". |
| What it sees | The page's accessibility tree, as short text lines. | The page, its DOM, the console, screenshots and GIF recordings. |
| Who decides each step | You or your agent, by exact label. A label it can't find once is refused, never guessed. | The model, on the page as it sees it. |
| Guard rails | It stops at password and passkey prompts, won't fill secret fields, won't act in a page Chrome has paused, and never presses the browser's own window controls by a page command. It blocks no button of a site: Post, Send, Buy and Delete are pressed when you or your agent name them. | Per-site permissions. Some actions, such as purchases and account creation, are refused in every mode. |

The Claude in Chrome column quotes Anthropic's own pages, read on 2026-11-14. The quotes are in [docs/research](docs/research/claude-in-chrome-2026-11-14.md).

**Choose chrome-control when:**
- a step repeats and you want it to run the same way each time, cheaply;
- you don't want an extension, a debugging port or a copied profile;
- you want to keep working in your editor while the browser step runs;
- your agent isn't Claude, or you run several agents at once.

**Choose Claude in Chrome when:**
- you need the DOM, JavaScript, the console, file uploads or recordings;
- you're on Windows or Linux, or you use a browser other than Chrome or Brave;
- you want Claude to work out the steps on a page nobody has scripted.

## Cheap to read
- **A page prints as short lines.** Roles lose their `AX`, and action lists, repeated labels, unnamed groups and the column copy of every table are left out. One Search Console page measured 38,321 characters as the raw tree and 2,261 as `read` prints it.
- **An action prints what it changed**, not the page again. If the address changed, it prints the first 25 lines of the new page.
- **`find "<text>"`** prints only the lines that hold the text. **`wait "<text>"`** polls for you, so the agent does not loop. Both search the whole lines, so a word at character 300 is found.
- A printed line is cut at 160 characters with `…`. `press` accepts a label that ends in `…` as the label's opening.
- **`read --json`** prints the page's elements for a script: index, depth, role, label and value, whole, with any quote kept. `read --raw` prints the tree as cua-driver gives it, with no cut.
- When cua-driver stops its walk of a very long page, `read`, `find` and `wait` say that the end of the page is missing.

## How it works
1. **It finds the browser to work in.** Your own is the browser's main process started without `--user-data-dir`; Playwright, Puppeteer and agent browsers start with one. A browser of its own is the process on exactly its folder under `~/.chrome-control/browsers/`. It never addresses a browser by name or bundle id, which reached the wrong Chrome when measured. Which browser, Google Chrome or Brave, comes from `--app` (see [Browsers](#browsers)).
2. **It finds the window.** In your own Chrome it takes windows of one profile, by the name Chrome shows at the end of the window's accessibility title: `… - Google Chrome - Sam (Work)`, or `Work` alone when no one is signed in or the given name is the profile's name. The tool works that name out by Chrome's own rule and takes only an exact match, because two profiles may share a name. When two profiles show the same name, it refuses: give one of them another name in Chrome. You keep one window with `use <id>`.
3. **It reads** the window's accessibility tree through [cua-driver](https://github.com/trycua/cua) and prints the page as short lines. The page is the web area and its dialogs. The menu bar, the toolbar, the tab strip and the window buttons are not the page; `--ui` asks for them.
4. **It acts on one element of the page.** `press`, `fill` and `type` find the single element with that exact label. A role, or the text of a table row, narrows the search. cua-driver performs the action on that element without raising the window, and the tool says what cua-driver answered when that answer is more than "done".
5. **It checks the page is live.** Chrome pauses a page whose window sits fully under another window of the same Chrome: the tree stops and animations wait, while presses still land unseen. The tool works that out from the windows' frames and order. Once paused, the page stays paused while another app's window lies over it, even after the cover or the window moves (measured 2026-11-17). Raising the window above Chrome's other windows does wake it, and leaves the front app alone (measured 2026-12-08). So the tool first raises such a window by an Apple Event, and refuses to act only when the page stays paused. The other cures are `open`, the start flag that `doctor` names, or a browser of the tool's own (`launch`).

## Rules it keeps
- **Your app stays in front.** Chrome 159 and Brave come forward by themselves when a browser starts, or when their New Tab button is pressed. The tool watches for that during `launch`, `open`, `tab`, `close-tab` and `signin`, and puts your app back. In the lab the browser was in front for less than 0.5 s each time, and mostly for less than 0.1 s; on a very busy Mac it was up to 2 s. After three times it stops, because then it is you who wants the browser. When `open` must use its last resort, an Apple Event, it says so.
- **Only the places you name**, if you name any: `CHROME_CONTROL_PLACES="x.com ads.google.com"`. On any other host nothing is read, opened or pressed (exit 2).
- **Only whole http and https addresses** are opened. The browser's own question about remote debugging is yours (exit 2).
- **An action is sent once.** When its result is not clear, the tool says so and does not send it again.
- **Passwords and passkeys are yours.** A prompt on the page or in a dialog that asks for one ends the command with exit 2: a heading, a field, a button, a dialog's text or a short text that reads "Enter your password", "Verify it's you", "Use Touch ID" and the like, in English or French. A long paragraph that names Touch ID (a help page) is not a prompt. The browser's menus and tab strip are not read for this, because they list the titles of tabs in every window.
- **A secret field is never filled or typed into** (exit 2). A field is secret by the label you gave, by its own label (password, passcode, PIN, one-time or verification code, API key, client secret, recovery code, mot de passe, and more), by a secure role, or by a value of bullets, which is how Chrome shows a password field that holds a value. cua-driver 0.24.0 gives no subrole, so an empty password field with a plain label such as "Key" cannot be told from a text field (measured 2026-12-08). A steps file that fills a secret field is refused before its first step.
- **A page command never touches the browser's own controls.** `press "Close" button` presses the page's one Close, not the tab's or the window's. `--ui` is the way to press a toolbar button, a tab or an extension's button.
- **One match or nothing.** If a label is on the page twice, or a title is on two tabs, the command is refused, not guessed.
- **No acting in a paused page or on an old tree.** Both end `press`, `fill`, `type`, `key`, `click`, `wait` and `key-to-env` with exit 3. `read` still prints, with a warning.
- **A refused key is never sent another way.** When cua-driver refuses a background key, the tool says why. It does not fall back to a foreground key.
- **One window or one tab, one session.** A second session is refused a window or a tab another one keeps.
- **Keys stay unprinted.** `key-to-env` writes the one text on the page that matches your pattern into `.env`, and prints only its length.
- **Nothing is copied from your profile.** A copied profile shows a site the same session from two browsers. When that was tried once, outside this tool, the sites ended the session in the real browser. So the tool works in the real window, or in an empty profile you sign in to.

## Install
You need macOS 14 or later, Google Chrome or Brave, and Node 22 or later.

1. Install cua-driver and grant its permissions. The command below runs Cua's installer script; read it first if you like.
   ```sh
   /bin/bash -c "$(curl -fsSL https://cua.ai/driver/install.sh)"
   cua-driver permissions grant      # switch on Accessibility and Screen & System Audio Recording
   ```
2. Get the tool and check it:
   ```sh
   git clone https://github.com/CryptoKrad/chrome-control
   cd chrome-control && node --test && node chrome-control.mjs doctor
   ```
3. In your own browser with several windows, `open` types the address into the new tab page's own search box and presses its suggestion, in the background. Only when that box is missing does it use an Apple Event; `tab` uses Apple Events too. The first one makes macOS ask whether your terminal may control the browser. Allow it. With one window, and with no kept tab, the tool sends no Apple Event.

`chrome-control` in this page stands for `node /path/to/chrome-control/chrome-control.mjs`. Run `npm link` in the folder to get the short name.

## Set up
**Your own Chrome:**
- **Pick a profile.** With one profile there is nothing to set. Otherwise set `OWNER_CHROME_PROFILE` to the profile's folder name, in your environment or in a `.env` file in the folder you run the tool from (`OWNER_CHROME_PROFILE="Profile 1"`). `chrome-control profiles` lists every folder with the account signed in to it and the name its windows show; choose by the account that holds the sign-in you need.
- **Keep one window.** `windows` lists the profile's windows, and `use <id>` keeps one. The choice is saved in `.local/chrome-control.json`. Keep `.env` and `.local/` out of git.
- **Keep covered windows live (optional, once).** Quit Chrome, then start it with `open -a "Google Chrome" --args --disable-backgrounding-occluded-windows`. `doctor` shows whether the flag is on.

**A browser of its own:**
```sh
chrome-control launch work https://example.com     # starts behind your front app
chrome-control read --browser work                 # or set CHROME_CONTROL_BROWSER=work
```
Its profile lives in `~/.chrome-control/browsers/work`. Sign in to what the agent needs there yourself. `browsers` lists the tool's own browsers with the account signed in to each, and `quit work` ends that one and no other. `launch work --app brave` starts a Brave of its own.

## Commands
| Command | What it does |
|---|---|
| `windows` | List the windows: id, title, and which session keeps each. |
| `use <id> [--take]` | Keep that window for this session. `release` gives it back. |
| `tab <id> [url]` | Open a new tab in that window and keep it for this session. Every later command works in that tab, which stays on show until the session closes it. Other sessions can keep their own tabs in the same window. `release` lets go and leaves the tab open; `close-tab` with no title closes it and shows the window's earlier tab again. |
| `read [lines] [--ui] [--raw] [--json]` | Print the page as short lines. The default is 60. `--ui` prints the browser's own toolbar, tabs and extension buttons. `--raw` prints the tree, whole. `--json` prints the elements, whole, for a script. |
| `find "<text>" [--ui]` | Print the lines that hold the text. |
| `wait "<text>" [seconds]` | Poll until the page holds the text. The default is 20 seconds, the most 300. |
| `press "<label>" [role] ["<row text>"] [--ui]` | Press the one element of the page with that label. A role (`button`, `link`) and a table row's text narrow it. `--ui` presses in the toolbar and tabs instead. |
| `fill "<label>" <text> [role]` | Set a field's value. The page gets `input` and `change` events. |
| `type "<label>" <text> [role]` | Type with real key events. |
| `key <name> ["<label>"]` | Press `return`, `tab`, `escape`, an arrow, or a chord such as `cmd+a`. |
| `attach "<label>" <file> [more files]` | Give files to the page. A text box gets them as a paste, and your clipboard goes back as it was. A button opens the file dialog, and the tool chooses the files there, behind your app. Files that hold keys are refused. `attach --cancel` closes a dialog that was left open. |
| `download "<label>" <folder/ or file> [role]` | Press that link or button, wait until the file is whole, and put it there, never over another file. |
| `click <x> <y>` | Click a pixel of the window's capture, for something with no label. |
| `open <url>` | Open the address in a new tab of the kept window, in the background. With a kept tab, load it in that tab. |
| `close-tab ["<title>"]` | Close the one tab with that title. With a kept tab, take no title: close that tab, then show the tab the window showed before it. |
| `scroll [down\|up] [screens]` | Scroll the page and print the lines that came. |
| `collect [screens] [--out <file>]` | Scroll a list or a feed to its end, at most that many screens (10), and print each line once. With `--out` the lines go into a file and only the size is printed. |
| `shot [file]` | Save a picture of the window as a PNG. It is not masked. |
| `signin <site> --with <google\|microsoft> --account <email>` | On the site's sign-in page: press its one button for that provider, then pick exactly that account. It types nothing. Exit 2 at a password, a passkey, a code or a permission. |
| `approve signin <site> --with … --account … [--days n]` | Allow that one sign-in for 30 days. You type it yourself in a terminal. `approvals` lists them, `revoke "<line>"` or `revoke all` takes them back. |
| `key-to-env <NAME> '<regex>'` | Write the one text on the page that matches into `.env` as `NAME`, without printing it. |
| `run <steps.json> [--var name=value] [--check] [--from <id>] [--receipt <file>]` | Run the steps of a file in order. See [Run steps](#run-steps). |
| `launch <name> [url]` | Start a browser of the tool's own in the background. |
| `browsers` | List the browsers that run: yours, the tool's own with the account signed in to each, and how many other automation browsers run, which the tool never touches. |
| `quit <name>` | Quit a browser of the tool's own, found by its exact folder. Never yours, never another one. |
| `profiles` | List Chrome's profile folders, their names, the account signed in to each and the name its windows show. Pick `OWNER_CHROME_PROFILE` from it by the account, not by the name. |
| `doctor [--json]` | Run every check of what works right now, each pass, fail or skip with its fix: Node, cua-driver and its version against the one measured, the driver's own health report, the browser, the claims folder, the last end-to-end run, the window, the flag, keys, Apple Events and the kept window. It exits 5 when a core check fails. |
| `stop` | Stop cua-driver. |

Add `--session <name>` (or `CHROME_CONTROL_SESSION`), `--browser <name>` (or `CHROME_CONTROL_BROWSER`) and `--app chrome|brave` (or `CHROME_CONTROL_APP`) to any command. From a `.env` file the tool reads only `OWNER_CHROME_PROFILE` and the `CHROME_CONTROL_*` names, so no other key of that file reaches the programs it starts.

**Exit codes.** Exit 1 is always a rule; exit 5 is always the machine or the tool. A runner can act on the code alone.

| Code | Means | Examples of the message, and what to do |
|---|---|---|
| 0 | Done. | |
| 1 | Refused by a rule. Nothing was done. | "no single element labelled …": `read`, then use a label you saw, a role, or a row's text. "window … is kept by session …": `windows`, then `use` another. "refused by cua-driver: …": the driver would not act; read its code. A steps file that breaks a rule of its format. |
| 2 | Your step: a sign-in, an approval, or a place that is not allowed. | "The page asks for your password or passkey": sign in yourself, then go on (`run … --from <step>`). "… is a secret field, your step". |
| 3 | The page is paused, or its tree is old. | `open` brings the window forward; `doctor` names the start flag. |
| 4 | `wait` timed out. | The text did not come within the time you gave. |
| 5 | The tool cannot run here. | "cannot run here: cua-driver is not installed", "… is not running: start it", "… has several profiles: set OWNER_CHROME_PROFILE", "macOS does not let this terminal control …: allow it in System Settings, Privacy & Security, Automation", "Brave Browser is not measured yet". "the tool failed: …" is a fault of the tool or the machine. Run `doctor`. |
| 6 | A check of `run` failed. | "stopped at step "…" (exit 6)": the page does not hold the text that step asserts. |

## Run steps
A process of several steps is a JSON file. `run` checks the whole file first, then runs each step as one command of the tool, in order, with the same session, browser and guards, in the kept window or tab. It stops at the first step that does not end with 0, names the step, and exits with that step's code.

```json
{
  "format": 1,
  "name": "lab",
  "vars": { "site": "http://127\\.0\\.0\\.1:\\d+/" },
  "steps": [
    { "id": "open", "do": ["open", "{site}index.html"] },
    { "id": "fill", "do": ["fill", "Plain field", "steps"] },
    { "id": "filled", "do": ["assert", "value=steps"] },
    { "id": "sync", "do": ["press", "Sync view", "button"] },
    { "id": "synced", "do": ["assert", "view sync"] }
  ]
}
```

```sh
chrome-control run lab/steps/lab.json --var site=http://127.0.0.1:8799/ --check     # checks the file, acts on nothing
chrome-control run lab/steps/lab.json --var site=http://127.0.0.1:8799/ --receipt .local/runs/lab.json
```

- The verbs are `open`, `wait`, `press`, `fill`, `type`, `key`, `attach`, `download`, `scroll`, `collect`, `shot`, `read` and `assert`. `assert "<text>"` is a `find` that must hold: when the page does not hold the text, the run stops with exit 6. The flags `--ui`, `--json` and `--raw` may follow a step's arguments; no other flag can.
- `{name}` puts in a variable. Each variable is declared in `vars` with a pattern, and its value comes from `--var name=value`. A value that does not match its pattern, a variable that is not declared, and a variable named like a secret (password, token, key, secret, PIN) refuse the file before any step runs.
- `fill` or `type` into a field labelled like a secret refuses the file with exit 2. `open` takes only an http or https address. A `wait` is at most 300 seconds.
- At a password or passkey prompt the run stops with exit 2 and prints `run <file> --from <step>`, for when you have signed in. It never waits for you and never retries.
- `--receipt <file>` writes the file's sha256, the variables, and one row for each step taken (its exit code, its time and the first lines it printed), after every step.

## Browsers
| Browser | Status |
|---|---|
| Google Chrome | Driven. Its lab run passed on 2026-12-29 with version 159 (`lab/e2e.mjs`), and it is in daily use since 2026-11-14. |
| Brave | Driven. Its lab run passed on 2026-12-29 (`node lab/e2e.mjs --app brave`). Brave prints many names (toolbar buttons, tabs, the address bar, links) only as a description; the tool takes them from cua-driver's structured elements. The first press after a Brave launch did nothing, and cua-driver said so; the tool prints that, and does not press again. Your own Brave's profile names in window titles, and Apple Events to Brave, were not measured; a Brave of the tool's own, with one window, was. |
| Edge, Vivaldi, other Chromium browsers | Not yet. They are the same kind of browser, so a row in `APPS` and a passed lab run (`node lab/e2e.mjs --app <name>`) should be enough. Edge and Vivaldi were tried once, freshly installed: they started and showed no window. The likely cause is that macOS wants a person to open a new app once; that is not confirmed. |
| Safari | Not driven yet. It has no `--user-data-dir`, so the tool cannot start a Safari of its own on an empty profile to measure it, and measuring in your own Safari is not allowed. Its tree and its Apple Events dictionary are also not Chrome's. |

The table of browsers in `chrome-control.mjs` (`APPS`) is the only place that names a browser's process, bundle id, data folder and window-title ending; a test holds that.

## Use it from an AI agent
**Claude Code:** copy or link `skills/chrome-control` into `~/.claude/skills/`. The skill is short and loads only when a task needs a browser.

Any agent that can run a shell command can use the tool. You can paste this into `CLAUDE.md` or `AGENTS.md`:

```text
Browser steps go through chrome-control (/path/to/chrome-control/chrome-control.mjs).
- `read` first, then act only on labels you saw: `press "<label>" button`, `fill "<label>" <text>`.
- An action prints what changed. Use `find "<text>"` and `wait "<text>" 30`; do not re-read the page in a loop.
- Exit 2 is a password or passkey: stop and ask me. Exit 3 or 5: run `doctor` and tell me what it says. Exit 1 is a rule: read the page again.
- A process of several steps goes in a steps file: `run <file> --check`, then `run <file>`.
- Never type a secret into a page. `key-to-env` moves a key into .env without printing it.
```

In Claude Code you can allow reads without a prompt and keep a prompt for actions. Add this to `.claude/settings.json`, using absolute paths:

```json
{ "permissions": { "allow": ["Bash(node /path/to/chrome-control/chrome-control.mjs read *)", "Bash(node /path/to/chrome-control/chrome-control.mjs find *)", "Bash(node /path/to/chrome-control/chrome-control.mjs doctor)"] } }
```

**Several agents at once:**
- Give each agent its own session: `CHROME_CONTROL_SESSION=agent-2`. A wrapper script must set it too; with no name, a command runs as the session `default`.
- To share one window, each session runs `tab <window id> [url]`. Chrome's accessibility tree holds only a window's active tab, so one command at a time puts its session's tab on show when it is not, checks that the tree holds that tab's page, and acts. The tab stays on show after the command: nothing switches back, and Chrome does not unload a tab on show. The tab is tracked by its id in every window, so a raised window or a dragged tab does not lose it. `close-tab` closes it and shows the tab the window showed before it. Commands from different sessions wait for each other (at most 60 s), and a `wait` lets others run between its polls.
- A window kept whole with `use` and a window with tabs of other sessions exclude each other, because `use` works in whatever tab is active.
- To keep a whole window instead, use `use <id>`: it refuses a window another session keeps.
- Or give each agent its own browser: `launch agent-2`, then `CHROME_CONTROL_BROWSER=agent-2`. This is the route where typing and background page opens work, since each browser has one window.
- Acting commands in one Chrome run one at a time. A command waits up to 30 seconds for the one before it.

## Speed

A command ends when the page has changed and come to rest. It does not wait for a fixed time. Middle values on the lab's pages in Chrome 159, in seconds:

| Command | 0.5.2 | 0.6.0 |
|---|---|---|
| `read`, `find` | 0.3 | 0.4 |
| `press` | 7.0 | 1.9 |
| `fill` | 5.1 | 1.8 |
| `type` | 5.1 | 1.8 |
| `open` | 16.5 | 5.0 |

About 1 second of each action is cua-driver's own wait. The tool waits for that answer, so it never calls an action done that the driver refused. [The method and the slow ends](docs/research/speed-2026-12-31.md).

## Limits
- **macOS, and Google Chrome or Brave only.** It needs cua-driver with its two permissions.
- **Keys need a Chrome with one window.** With several, cua-driver refuses a background key, because it could land in another window. `fill` and the page's own buttons cover most forms. A browser of the tool's own starts with one window, so keys work there until a page opens a second one.
- **A window under another Chrome window is paused by Chrome**, unless Chrome was started with `--disable-backgrounding-occluded-windows`. A window behind another app stayed live for the minute it was watched.
- **Only labelled elements.** Something with no label, or a label that repeats with no role or row to tell the copies apart, cannot be pressed by label. Use `click x y`.
- **Extensions: buttons only.** `read --ui` lists a pinned extension's toolbar button and `press "<its label>" --ui` presses it. What opens next, a popup or a bubble, did not show in the window's tree when measured, so the tool cannot work inside it.
- **An empty password field with a plain label** cannot be told from a text field on cua-driver 0.24.0. Labels that read like a secret, and a field that holds bullets, are refused.
- **It never opens a window in your own Chrome.** Every way measured brought Chrome to the front. Open the window yourself, once, or use `launch`.
- **No page internals.** It has no access to the DOM, JavaScript, the console or the network.
- **Files.** The file dialog needs the Accessibility permission for your terminal too, and it has to show its files as a list. It lists no hidden folder, so a file from one, such as `/tmp`, gets a copy in `~/chrome-control-files` for a day. In your own Chrome, the browser asks once per site whether it may download several files: that answer is yours (exit 2). Your own Brave also asks where to save each file, until you switch that off in its settings. In the tool's own browsers it does not ask.
- **SSO sign-in was tried only on the lab's stand-in provider**, not yet on Google's or Microsoft's own pages.
- **A window on a desktop that is not on show cannot be read**, for example while another app is in full screen. macOS gives no content for it. The tool stops with exit 3 and says so.
- **cua-driver 0.24.0 can end by itself**, rarely, with "Too many open files" (once in about 45 page openings on a busy Mac, 2026-12-29). The tool starts it again and carries on: nothing had been sent at that moment, and the element is looked up anew.
- **Not measured:** a minimized window and a second display. The tool warns about the first.

## Test
```sh
node lab/verify.mjs [--browser] # all of it in order, the quick checks first; its last line says what was checked and what was not
node --test                     # the rules and the command paths, on a fake machine: no browser, no cua-driver; CI runs this on every push
node lab/differential.mjs       # this version and the released one read the same made-up pages; a difference that nobody approved fails
python3 lab/proofs.py           # removes each guard in turn, on temp copies; the tests must fail every time
node lab/e2e.mjs [--app brave]  # every command and a steps file end to end, in a throwaway background browser; writes docs/research/e2e-<date>-<app>.json
node lab/chaos.mjs              # kills and stops the driver, and races three commands, in the same kind of browser; the page counts what reached it
```
[What must always hold](docs/architecture/INVARIANTS.md), and [what a review looks at](REVIEW.md). In Claude Code, the `verify` skill of this repo picks the right checks for a change.

## How it compares, and how to build it again
22 tools were read for this project, each with a page and a checklist: [docs/landscape/CHECKLIST.md](docs/landscape/CHECKLIST.md) shows what this tool has, what is missing and what was left out on purpose. [docs/REBUILD.md](docs/REBUILD.md) gives the parts, the rules and the order of work.

## License
MIT. See [LICENSE](LICENSE). "Chrome" is Google's trademark and "Claude" is Anthropic's. They are named here only to say what this tool works with and what it compares with.

Step-by-step recipes for jobs this tool has done (dropdowns, buttons with no label, a dashboard's add-a-domain flow) are in [docs/recipes.md](docs/recipes.md).
