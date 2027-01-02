# cua-driver

## In short
cua-driver is a program that lets an AI agent read and operate desktop apps. The company Cua makes it. It is the engine under chrome-control on macOS, and it also runs on Windows and Linux ([platform support](https://cua.ai/docs/cua-driver/concepts/platform-support)). The licence is MIT ([repository](https://github.com/trycua/cua)). An optional screen-parsing extension contains a part under AGPL-3.0 and is not needed here ([how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)). No price is given for the driver in the pages read.

- Installed on this Mac: 0.24.0, released 2026-09-07 ([release](https://github.com/trycua/cua/releases/tag/cua-driver-rs-v0.24.0)).
- Newest stable: 0.88.0, released 2026-12-29 ([release](https://github.com/trycua/cua/releases/tag/cua-driver-rs-v0.88.0)).
- Date read: 2026-12-29.

The main finding: in 0.24.0 the slow part of an action is not the start of a process. It is a fixed wait of about one second after each action, plus the wait for a drawn cursor to arrive. Later releases removed the first wait.

## How it works
**The parts.** A background process, `CuaDriver.app`, holds the macOS permissions for Accessibility and Screen Recording. A caller reaches it by the command line (`cua-driver call`), by MCP (`cua-driver mcp`, which on macOS passes calls on to that process), or by an SDK ([how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)).

**The protocol.** The process listens on a local socket, `~/Library/Caches/cua-driver/cua-driver.sock`. Each message is one line of JSON: `{"method":"call","name":"<tool>","args":{…}}`, answered by `{"ok":true,"result":…}`. One connection can carry many calls in turn: the server reads lines until the caller closes ([serve.rs in 0.24.0](https://github.com/trycua/cua/blob/cua-driver-rs-v0.24.0/libs/cua-driver/rust/crates/cua-driver/src/serve.rs)). Version 0.88.0 still accepts these lines from released clients ([serve.rs in 0.88.0](https://github.com/trycua/cua/blob/cua-driver-rs-v0.88.0/libs/cua-driver/rust/crates/cua-driver/src/serve.rs)). The form is described in source comments; the public pages read do not describe it, so it can change. The documented ways to hold a connection are `cua-driver mcp` and the SDK's `connect(socketPath)` ([SDK guide](https://cua.ai/docs/cua-driver/guides/use-the-sdk)).

**The path of one action.**
1. `get_window_state` walks the window's accessibility tree and numbers the elements that can be used.
2. The caller picks an element and calls `click`, `set_value`, `type_text` or `press_key`.
3. The driver performs the action on that element, or sends key and pointer events to the process, without raising the window.
4. It answers with `effect`: `confirmed`, `unverifiable`, `suspected_noop`, `partial` or `refused` ([how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)).

**Which input gives trusted events in the background.** A trusted event is one that the browser itself created, not page script; the page sees `isTrusted: true`.

| Route | Trusted? | Who found it |
|---|---|---|
| `set_value` on a web field | `input` and `change` were trusted. No key events are sent. | chrome-control, 0.24.0 ([background](../../research/background-2026-11-14.md)) |
| `type_text`, `press_key` | Key events arrive for each character. The lab page marks untrusted events, and the note records no such mark. | the same |
| `click` on an element (`AXPress`) | The page's click handler ran. The note does not say if the event was trusted. | the same |
| `Input.*` commands of the DevTools route | Trusted, by the vendor's own page | [browser guide](https://cua.ai/docs/cua-driver/guides/browsers) |

**Several windows of one process.** In 0.24.0 a key is sent to the process, not to a window. With a second window open, the driver cannot prove which one gets the key, so it refuses with `same_pid_keyboard_ambiguity` ([background](../../research/background-2026-11-14.md)). Since 0.36.0 it first makes the exact window the app's key window, without raising it, then sends the key. A sibling window is then no reason to refuse ([pull request 5306](https://github.com/trycua/cua/pull/5306)). The refusal still exists where that route is not available ([source of 0.88.0](https://github.com/trycua/cua/blob/cua-driver-rs-v0.88.0/libs/cua-driver/rust/crates/cua-driver-core/src/background_input.rs)). The pull request says its live check was still to come and names LibreOffice, not Chrome.

**DevTools route.** The driver can also bind one browser window and send DevTools commands to a tab. chrome-control does not use this.

## Sessions and sign-in
- By default the driver works in the app that is already open, so a signed-in browser stays signed in. It reads and acts through accessibility and copies nothing.
- Each connection gets its own session. It ends when the connection closes or after five idle minutes. A one-shot `cua-driver call` gets a session that is thrown away, unless the call names one ([how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)).
- All sessions share one screen, keyboard and focus. Native input is let in one action at a time (same page).
- For DevTools access to a signed-in profile, a person at the machine must grant it (at start or in a terminal), switch on remote debugging in the browser, and answer the browser's prompt. A tool call cannot grant it. The driver never answers the prompt ([browser guide](https://cua.ai/docs/cua-driver/guides/browsers)).
- It can also start a separate browser on a throwaway or a named profile (same page).

## Safety
- **Modes.** `standard` runs observation and input without prompts. `bounded` needs a written list of allowed apps, tools and web origins, and denies the rest. `unrestricted` turns the checks off ([permissions](https://cua.ai/docs/cua-driver/guides/permissions)).
- **Who can reach it.** The socket accepts only processes of the same user. The driver opens no network port ([how it works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)). So any program that runs as the user can ask the driver to act with the driver's macOS permissions.
- **Origins** can be limited only on the DevTools route. A bounded list for the accessibility route names apps and windows, not web sites ([browser guide](https://cua.ai/docs/cua-driver/guides/browsers), [permissions](https://cua.ai/docs/cua-driver/guides/permissions)).
- **Prompt injection.** The guide says to treat page text as untrusted. `unrestricted` gives "no protection against prompt injection" (same pages).
- **Usage data.** Usage events are on by default and go to PostHog in the EU. The vendor says they hold no typed text, window titles, URLs or screenshots. `cua-driver telemetry disable` or `DO_NOT_TRACK=1` stops them ([operate](https://cua.ai/docs/cua-driver/guides/operate#telemetry)).
- **Site rules and pacing.** Nothing about site terms or a limit on speed was found in the pages read.

## Speed and tokens
**The cost of a process per call is small.** Measured for this study on this Mac, 0.24.0, 20 runs each, after one warm-up run: `cua-driver --version` took 5.7 ms (median), `list-tools` 39.3 ms and `describe click` 39.8 ms. `call` itself was not timed, because this study may not run it. The vendor reports 14.5 ms before and 9.4 ms after a change in 0.86.0 for a command start plus one read, against a stand-in socket with a fixed answer ([pull request 10263](https://github.com/trycua/cua/pull/10263)). So a kept connection would probably save some tens of milliseconds per call at most.

**The waits inside an action are large in 0.24.0.** These come from its source:

| Wait | Length | Source |
|---|---|---|
| After the action, look every 50 ms for a new window or a change of front app. End early only if one appears. | 1,000 ms | [window_change_detector.rs](https://github.com/trycua/cua/blob/cua-driver-rs-v0.24.0/libs/cua-driver/rust/crates/platform-macos/src/window_change_detector.rs), called by `click`, `set_value`, `type_text`, `press_key`, `scroll` |
| Before the action, wait until the drawn agent cursor arrives. | 550 to 880 ms with default timing, by the vendor's measurement | [overlay.rs](https://github.com/trycua/cua/blob/cua-driver-rs-v0.24.0/libs/cua-driver/rust/crates/platform-macos/src/cursor/overlay.rs), [pull request 5487](https://github.com/trycua/cua/pull/5487) |
| After a press on a text input, wait for the page to take the focus. | 800 ms | [click.rs](https://github.com/trycua/cua/blob/cua-driver-rs-v0.24.0/libs/cua-driver/rust/crates/platform-macos/src/tools/click.rs) |

The vendor's figures for 0.36, from 63 recorded agent runs, per call inside its script tool: `click` 1.35 s, `set_value` 1.57 s, `type_text` 1.18 s, `press_key` 0.47 s, `get_window_state` 0.2 s. A press with the window watch off took 78 ms in an earlier vendor measurement ([pull request 5487](https://github.com/trycua/cua/pull/5487)).

**How to avoid them.**

| Version | Means |
|---|---|
| 0.24.0 | `serve --no-overlay` starts the driver with no drawn cursor ([cli.rs](https://github.com/trycua/cua/blob/cua-driver-rs-v0.24.0/libs/cua-driver/rust/crates/cua-driver/src/cli.rs)). To hide the cursor by a call does not help before 0.52.1: the driver still waited ([pull request 7860](https://github.com/trycua/cua/pull/7860)). No public argument stops the one-second wait. |
| 0.39.0 and later | `post_action_wait: "none"` on each action skips the wait ([pull request 6033](https://github.com/trycua/cua/pull/6033)). |
| 0.86.0 and later | One comparison at once and no wait. The vendor's quiet case fell from 104 ms to 0.001 ms; real windows were not measured ([pull request 10263](https://github.com/trycua/cua/pull/10263)). |

**Reads.**
- 0.24.0 walks at most 2,000 elements and 25 levels; `max_elements` and `max_depth` change this. `include_screenshot: false` skips the image. `query` returns only matching lines and their parents, but the walk stays whole (`cua-driver describe get_window_state`). The walk itself can take up to 20 seconds (same text).
- From 0.35 a read walks 250 elements unless told otherwise, and leaves out closed menus ([operate](https://cua.ai/docs/cua-driver/guides/operate)).
- Newer releases take `since: "latest"` and return only the changed lines. In one synthetic case of 2,500 rows with two changes the answer fell from 332,348 to 1,197 bytes ([pull request 10374](https://github.com/trycua/cua/pull/10374)). The driver still walks the whole tree, so this saves tokens, not much time.
- `timeout_ms` limits the walk (1,000 ms by default) and marks a cut answer ([window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen#get_window_state)).

**Several actions in one call.** `run_steps` takes up to 64 actions, stops at the first failure and can end with one read of the changes ([batch tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/batch-recording-and-settings#run_steps)). 0.24.0 does not have it (`cua-driver list-tools`).

**Waiting for a change.** No tool in 0.88.0 waits until a page changes. `verify_state` waited up to 10 seconds in 0.24.0 but did not accept web content ([elements](../../research/elements-2026-12-08.md)), and it was removed later ([operate](https://cua.ai/docs/cua-driver/guides/operate)). The newer source uses macOS change notices (`AXObserver`) for its own caches ([events.rs](https://github.com/trycua/cua/blob/cua-driver-rs-v0.88.0/libs/cua-driver/rust/crates/platform-macos/src/events.rs)), but offers them to no caller. So the caller must poll.

**Success rate.** In a benchmark that Cua published and Scale ran, the driver finished 23 of 40 background tasks on macOS without disturbing the user ([bench](https://github.com/trycua/cua/blob/main/blog/cua-driver-bench.md)).

## What to take from it
1. **Remove fixed waits first.** chrome-control sleeps 4 seconds after `press` and 7 after `open` (its own source, read on 2026-12-29), on top of the driver's second. Read the tree again after a short time, stop when two reads agree, and keep a limit. This is the largest gain and needs no new driver.
2. **Start the driver with `--no-overlay`.** It should save the cursor's travel on every action in 0.24.0. Measure it first.
3. **Plan the move to a newer driver as its own piece of work.** The gains are keys with several windows, no one-second wait, `run_steps` and `since`. But these things break:
   - Actions take only `element_token`. `element_index` and `snapshot_id` are refused (since 0.31.0, [pull request 3873](https://github.com/trycua/cua/pull/3873)).
   - One-shot calls must name the same `session` for the read and the action.
   - `elements` comes back only with `tree_format: "both"` or `"elements"`, and the default walk is 250 elements.
   - A line break in `type_text` now presses Return in a web field, so it can submit a form ([operate](https://cua.ai/docs/cua-driver/guides/operate)).
   - `get_accessibility_tree` and `get_screen_size`, which chrome-control calls, are not in the current [tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools). `list_windows` gives the window order as `z_index`; `get_desktop_state` gives the screen size.
   - Version 0.88.0 itself lacks `check-update` and other commands. The vendor says to skip it if you use them, and that 0.88.1 has them again ([operate](https://cua.ai/docs/cua-driver/guides/operate)). Only a nightly 0.88.1 was seen.
4. **Do not write a socket client for speed alone.** It saves some milliseconds per call and ties the tool to a line format that only source comments describe. A kept `cua-driver mcp` connection is the supported form; its other gain is one session, so snapshots stay valid between calls.
5. **Say what is not proven.** The driver's `effect` field separates "sent" from "seen to work". chrome-control should keep to that.
6. **Refuse instead of guessing.** The refusal for an ambiguous window is the right model for any action that could reach the wrong window.
7. **Keep checking for covered windows.** The release that refuses `set_value` in a covered Chromium window does so on Windows only ([pull request 9853](https://github.com/trycua/cua/pull/9853)). On macOS chrome-control's own check is still needed.

## Not verified
- The time of a real `cua-driver call` in 0.24.0, and the gain from `--no-overlay`. The waits above come from the source and from vendor figures.
- Whether keys reach the right window of a Chrome with several windows in 0.36.0 or later.
- Whether the click event of `AXPress` is trusted in Chrome.
- Whether a newer driver can raise a window inside its own app without bringing the app forward. No such tool was found in the list.
- The exact releases that removed `verify_state` and added `since` and `run_steps`. The documents give no number.

## Sources
All read on 2026-12-29. The documentation was read as its source files in the repository, under `docs/content/docs/cua-driver/`.
- [Repository and licence](https://github.com/trycua/cua)
- [How Cua Driver works](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)
- [Platform support](https://cua.ai/docs/cua-driver/concepts/platform-support)
- [Drive a browser](https://cua.ai/docs/cua-driver/guides/browsers)
- [Operate: updates, telemetry](https://cua.ai/docs/cua-driver/guides/operate)
- [Set permissions](https://cua.ai/docs/cua-driver/guides/permissions)
- [Use the SDK](https://cua.ai/docs/cua-driver/guides/use-the-sdk)
- [Tool list](https://cua.ai/docs/cua-driver/reference/mcp-tools), [window tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen), [input tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/click-and-type), [batch tools](https://cua.ai/docs/cua-driver/reference/mcp-tools/batch-recording-and-settings)
- [Release notes](https://github.com/trycua/cua/releases), searched by keyword from 0.24.0 to 0.88.0
- Source of [0.24.0](https://github.com/trycua/cua/tree/cua-driver-rs-v0.24.0/libs/cua-driver) and [0.88.0](https://github.com/trycua/cua/tree/cua-driver-rs-v0.88.0/libs/cua-driver)
- Pull requests [3873](https://github.com/trycua/cua/pull/3873) (release note only), [5306](https://github.com/trycua/cua/pull/5306), [5487](https://github.com/trycua/cua/pull/5487), [6033](https://github.com/trycua/cua/pull/6033), [7860](https://github.com/trycua/cua/pull/7860), [9853](https://github.com/trycua/cua/pull/9853), [10263](https://github.com/trycua/cua/pull/10263), [10374](https://github.com/trycua/cua/pull/10374)
- [Cua Driver Bench](https://github.com/trycua/cua/blob/main/blog/cua-driver-bench.md)
- The installed program: `--version`, `check-update --json`, `list-tools`, `describe`
- chrome-control's own notes: [background](../../research/background-2026-11-14.md), [elements](../../research/elements-2026-12-08.md)
