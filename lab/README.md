# lab

What the measurements in [docs/research/background-2026-11-14.md](../docs/research/background-2026-11-14.md) were made with. Everything here runs in a throwaway Chrome on an empty temp profile, never in your own.

| File | What it is |
|---|---|
| `site/` | The lab page. It writes its own state into its title every second: `visibilityState`, a timer, the last input events, the field values. So the title is the page's truth, and the tree can be checked against it. |
| `launch.mjs <name> [chrome flags]` | Starts a lab Chrome behind the front app and prints its pid and temp profile. |
| `lab.mjs <pid> state` | Prints each window's title beside what its tree says, the front app and the window order. |
| `step.mjs <pid> <steps>` | Runs presses, values, keys and window moves, and prints the state after each. The step forms are in its first line. |
| `e2e.mjs [--app chrome\|brave] [--part page\|places\|sessions\|files]` | Every command of the tool and a steps file, end to end, in a browser of its own. The parts can run side by side. Checks that no step keeps the browser in front, quits the browser with `quit`, deletes the profile, checks that a session's own tab stays on show until `close-tab`, and writes `docs/research/e2e-<date>-<app>.json`. A browser's row in the table gets its `measured` date only after this passes. `CHROME_CONTROL_E2E_PORT` serves the page on another port than 8799. |
| `serve.mjs [port]` | Serves `site/`. A path under `/slow/<ms>/` is sent late. |
| `bench.mjs [runs] [other chrome-control.mjs]` | How long each command takes (p50, p95) and how much it prints. |
| `verify.mjs [--browser [app]] [--proofs "<part of a name>"]` | All checks in order, and one line that says what was checked. |
| `differential.mjs [ref]` | The released version as the judge of this one, on made-up pages. Differences that are meant stand in it, each with its reason. |
| `chaos.mjs [--app chrome\|brave] [rounds]` | Kills and stops the tool's own driver, races three commands and kills one, on `site/count.html`, which counts the presses that reached it. |
| `review-items.mjs [base]` | The rules of `REVIEW.md` that a diff touches. |
| `checklist.py` | Writes `docs/landscape/CHECKLIST.md` from its sources. |
| `site/async.html`, `feed.html`, `signin.html`, `provider.html` | Late answers, a feed that loads as it scrolls, and a shop with a stand-in identity provider. |
| `steps/lab.json` | The lab page as a steps file, for `run`. |
| `site/fields.html` | The cases of the 2026-12-08 readings: a long paragraph with a quote, a help paragraph that names Touch ID, a password field that holds a value, a page dialog with a Close button. |
| `proofs.py` | Takes each guard out of `chrome-control.mjs` in turn, on a temp copy, several at once. `node --test` must fail every time, and the test that failed must fail again by itself, and pass with the guard in place. |

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory lab/site &   # launch.mjs opens this address
node lab/launch.mjs a                                    # case 1: note the front app before and after
node lab/lab.mjs <pid> state                             # cases 4 to 7: title against tree
node lab/step.mjs <pid> 'press|lab|AXButton|Sync view' 'wait|2' show
node lab/launch.mjs b --disable-backgrounding-occluded-windows   # case 7
node lab/step.mjs <pid> 'frame|New Tab|22,55,1200,1040' 'wait|3' 'raise|lab' 'wait|2'   # a covered window raised inside the browser (2026-12-08)
node lab/e2e.mjs [--app brave]                           # serves the page itself, on 8799
python3 lab/proofs.py                                    # run with a clean tree
```

When you are done, quit each lab Chrome and delete the temp profile `launch.mjs` printed.
