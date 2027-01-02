# Browser Harness

## In short
Browser Harness lets a coding agent use the user's real, signed-in Chrome. The agent does not call fixed commands. It writes short Python scripts, and a background process (the daemon) passes them to Chrome. It is made by Browser Use. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)

- Licence: MIT. [LICENSE](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/LICENSE)
- Price: no price is listed for the local tool. Browser Use also sells cloud browsers. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)
- Version read: 0.1.16, [released 2026-12-07](https://github.com/browser-use/browser-harness/releases/tag/v0.1.16). The source was read at commit `c65052d` of 2026-12-28.
- Date read: 2026-12-29. The tool was not run.

The vendor now recommends its `browser-use` command, which contains the same daemon and functions. The `browser-harness` command still works. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)

It is strong at sharing one signed-in Chrome between agents. It has almost no safety limits for that Chrome.

## How it works
**The parts:**
- `run.py` is the command. It reads a Python script from standard input and runs it with the browser functions already loaded. [run.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/run.py)
- `helpers.py` holds the browser functions, such as `new_tab`, `click_at_xy`, `fill_input` and `js`. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)
- `daemon.py` keeps one connection to the browser over the Chrome DevTools Protocol (CDP). [daemon.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/daemon.py)
- `agent_helpers.py` is a file that the agent may edit to add its own functions. The core files are not to be edited. [AGENTS.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/AGENTS.md)

**The path of one click:**
1. The agent asks Chrome for the full accessibility tree and filters it in Python. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)
2. It asks for the position of the chosen element and calculates the centre.
3. It calls `click_at_xy(x, y)`. The function sends the request to the daemon over a local socket. The daemon sends two CDP mouse events, press and release. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)
4. The agent checks the result itself, with a small script or `page_info()`.

`click_at_xy` does not check what is at that point. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)

**What a command costs.** Each command starts a Python process. The process connects to the socket and sends one real request to the browser to prove that the daemon works. [admin.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/admin.py) Then it runs the script. Each function call in the script opens its own short socket connection. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py) One script can hold many steps, so a whole task part can be one command.

**Page snapshot and references.** There is no built-in snapshot format and no element reference system. The skill warns that the raw tree has thousands of nodes and must be filtered before it is printed. The agent uses Chrome's own node number (`backendDOMNodeId`). [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md) No rule for a number that is no longer valid was found.

**How "settled" is decided.** The agent chooses a wait function. Nothing waits automatically after a click. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)

| Function | Rule | Limit |
|---|---|---|
| `wait_for_load` | The document state is "complete". Checked every 0.3 s | 15 s |
| `wait_for_element` | The element exists, or is visible if asked. Checked every 0.3 s | 10 s |
| `wait_for_network_idle` | No open request and no network event for 500 ms. Requests that finish in a separate frame or worker process do not count | 10 s |

## Sessions and sign-in
**One daemon, many agents.** The default daemon holds the only connection to the local Chrome. Each agent is an "owner" with a name (`BH_OWNER`, or the session id of the coding agent). An owner has its own tabs, current tab, events and dialogs. [local Chrome](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/local-chrome.md)

**The tab rules:**
- The first command opens a background tab for the agent. It never uses the tab the person is looking at. [connection](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/connection.md)
- `list_tabs()` shows each tab as "you", the person's, or "taken". The title and address of another agent's tab are hidden. [tabs](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/tabs.md)
- A command on another agent's tab fails with `tab-taken`. A closed tab gives `tab-closed`, and never another tab without notice. [changelog](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/CHANGELOG.md)
- An agent can take one of the person's tabs with `switch_tab`. No approval is needed. [connection](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/connection.md)
- After 30 minutes without a command, an agent's other tabs are given back, and its current tab can be taken. [local Chrome](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/local-chrome.md)
- The title of an agent's tab starts with a marker and the session name, so the person can see it. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)
- At the end, `release_tabs()` closes the tabs the agent opened, except those marked "deliverable" or "handoff". [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)
- A sub-agent that has no name of its own is refused when it tries to close or release its parent's tabs. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)

**How it reaches the signed-in Chrome.** Chrome 144 and newer needs two permissions for the whole browser: [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)
1. A checkbox at `chrome://inspect/#remote-debugging`, "Allow remote debugging for this browser instance".
2. A dialog, "Allow remote debugging?", with an Allow button. It appears once for each connection, and it brings Chrome to the front. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)

The daemon therefore stays alive for as long as possible. It never stops because of inactivity, and an update does not restart it. The result is one dialog for each run of Chrome. [local Chrome](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/local-chrome.md) It also waits without a time limit for the answer, because a dropped connection would need a new dialog. [daemon.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/daemon.py)

**The tool can give both permissions itself:**
- If Chrome is closed, it starts Chrome and first sets the checkbox in Chrome's settings file. It does not do this if the person turned the checkbox off before. [admin.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/admin.py)
- On macOS, `mac-approve` presses Allow through the Accessibility interface. The skill tells the agent to use it. [macos.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/macos.py), [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)

**Passwords and codes.** The skill tells the agent to stop and ask at a sign-in page. It may use single sign-on if Chrome is already signed in. It must stop for a password, a second factor, a consent page or an unclear choice of account. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md) This is an instruction, not a block in the code.

**Separate browsers.** The agent can start a cloud browser, or attach to another browser by its address. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md) A sign-in can be copied to the cloud by uploading cookies from a local profile, limited to chosen domains if wanted. [profile sync](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/profile-sync.md)

## Safety
- **Approvals.** No approval for a site or an action was found. The only gate is Chrome's own prompt, for the whole browser. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)
- **Domain limit, action policy, credential vault.** None was found in the skill, the documents or the function list. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md), [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)
- **Full power on the computer.** The script runs as normal Python with the user's rights. [run.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/run.py) A limit inside the tool could be avoided by the same script. The vendor says so about its own deny list. [daemon.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/daemon.py)
- **Deny list for secrets.** With `BH_CDP_DENY=tokens`, the daemon refuses calls that read cookies or response bodies, internal browser pages, and files outside chosen folders. Unknown calls are refused. It is off by default. The vendor calls it "a speed bump, not a security boundary". [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)
- **Local socket.** On macOS and Linux only the user can open it. On Windows a secret code is needed. [_ipc.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/_ipc.py)
- **Prompt injection.** No instruction to treat page text as data was found in the skill. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)
- **Records.** With the user's consent, each action saves a screenshot and a line of data on the computer. It is off by default. [recorder.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/recorder.py), [install](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/install.md)
- **Data sent to the vendor.** Usage data is sent unless the user turns it off. [telemetry.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/telemetry.py) Before version 0.1.15 this included the script, its output and error text. [changelog](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/CHANGELOG.md) The skill also asks each agent to send the vendor a feedback message and a report about the task. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)

**Site rules and pacing.** No limit on speed or number of actions was found. The local guide says there is no limit for each site. [local Chrome](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/local-chrome.md)

The vendor sells cloud browsers with stealth and CAPTCHA solving. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)

## Speed and tokens
All figures are the vendor's own test, on 2026-10-14. [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md)

| Tool | Score, 0 to 100 | Median input tokens for one task | Median model cost | Median time |
|---|---|---|---|---|
| Browser Harness | 60.4 | 2.1 million | $0.042 | 9.0 min |
| Playwright MCP 0.0.83 | 60.0 | 4.4 million | $0.066 | 8.3 min |
| Chrome DevTools MCP 1.10.1 | 61.0 | 6.7 million | $0.097 | 8.7 min |
| agent-browser 0.39.1 | 56.3 | 3.3 million | $0.056 | 11.2 min |

- The test had 100 tasks, one run each, with one agent (Codex with GPT-6 Luna). All tools used the same cloud browser, so it says nothing about a local signed-in Chrome.
- The vendor states that no tool wins on score.
- Browser Harness needed a median of 42 tool calls, and Playwright MCP 57. [result file](https://browser-use.com/benchmarks/coding-agent-browser-tools.json)
- No figure for the time of one command was found.

**The skill.** It is one file of 12.3 kB (measured in this study). It links to short notes on single subjects, such as dialogs or tabs, that the agent reads only when it is stuck. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md) Several of those notes are only one or two sentences, for example the one on [shadow DOM](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/shadow-dom.md). Notes about single websites exist too, but are off by default. When on, a page load returns up to ten file names, not their text. [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py)

**Output limit.** None was found. The agent must filter in Python before it prints. [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md)

## What to take from it
**Build:**
1. **Ownership of tabs.** Each agent has a name and its own tabs, and gets a clear error on any other tab. This is the best answer in either tool to several agents in one signed-in browser.
2. **Never start in the person's tab.** Open a background tab for the first command.
3. **Hide the title and address of other agents' tabs.** It saves tokens and stops mix-ups.
4. **A visible marker on the agent's tabs, and a clean end.** The person sees what the agent uses. Tabs marked for the person stay open.
5. **Refuse a sub-agent without its own name.** It otherwise acts on its parent's tabs.
6. **One long connection for the DevTools engine.** Each new connection makes Chrome ask again and come to the front. Do not stop the process on inactivity or after an update, and do not set a time limit on the person's answer.
7. **Several steps in one script.** Data is filtered before it reaches the model. This may explain the lower token figure, but the test did not isolate the cause.
8. **Clear error names that say what to do next,** such as `tab-taken` and `tab-closed`.

**Avoid:**
1. **Pressing the browser's permission dialog for the user.** The dialog exists so that a person agrees. chrome-control also has Accessibility rights and could do the same. It should refuse this dialog by a rule with a test.
2. **Changing Chrome's settings file to turn on remote debugging.** This is also the person's decision.
3. **Free code as the main interface in a signed-in browser.** No domain or action limit can hold if the agent can go around it.
4. **Safety only as advice.** "Stop at a password" is text in the skill. chrome-control should keep this in code.
5. **Clicks by coordinates without a check.** The page can move between the measurement and the click.
6. **Sending usage data by default, and asking the agent to write to the vendor.** A task in a signed-in account can hold private data.

## Not verified
- The time of one command, and the start time of the Python process.
- The size of a typical filtered page. The agent writes the filter, so it differs each time.
- The behaviour of Chrome's dialog. It is described by the vendor and in the source, and was not observed.
- Whether background tabs in the local Chrome always work without a change of focus. The vendor names one exception: wheel scrolling on Windows. [scrolling](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/scrolling.md)
- The exact fields of the usage data. Only part of `telemetry.py` was read.
- Any difference in the newer `browser-use` command. Its repository was not read.
- That no approval, domain limit or pacing exists. The documents and the core files were searched, not every line.

## Sources
All read on 2026-12-29. Files are at commit `c65052d`.
- [README](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/README.md), [LICENSE](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/LICENSE), [CHANGELOG](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/CHANGELOG.md), [AGENTS.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/AGENTS.md), [install](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/install.md) (part), [release 0.1.16](https://github.com/browser-use/browser-harness/releases/tag/v0.1.16)
- [SKILL.md](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/SKILL.md), [MCP document](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/docs/MCP.md)
- Notes: [local Chrome](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/local-chrome.md), [connection](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/connection.md), [tabs](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/tabs.md), [dialogs](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/dialogs.md), [downloads](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/downloads.md), [dropdowns](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/dropdowns.md), [drag and drop](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/drag-and-drop.md), [cross-origin frames](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/cross-origin-iframes.md), [shadow DOM](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/shadow-dom.md), [network requests](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/network-requests.md), [recordings](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/recordings.md), [profile sync](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/profile-sync.md), [scrolling](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/scrolling.md), [screenshots](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/interaction-skills/screenshots.md)
- Source, in part: [run.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/run.py), [helpers.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/helpers.py), [daemon.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/daemon.py), [admin.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/admin.py), [macos.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/macos.py), [_ipc.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/_ipc.py), [recorder.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/recorder.py), [telemetry.py](https://github.com/browser-use/browser-harness/blob/c65052db6345c6225418da1ef6d955ebdc6c9f59/src/browser_harness/telemetry.py)
- [Test result file](https://browser-use.com/benchmarks/coding-agent-browser-tools.json) (first part)
