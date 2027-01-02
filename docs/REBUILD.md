# How to build this again

This page is for a person or an agent who wants to make the tool from nothing. It gives the parts, the rules and the order of work. What to build is in [the master checklist](landscape/CHECKLIST.md); how 22 other tools do it is in the [folders beside it](landscape/).

## The idea in five sentences

A real browser, with the person's own sign-ins, is the best place for an agent to work. macOS Accessibility can read and press in that browser while another app is in front, and it needs no debugging connection and no extension. The page is printed as short lines, and an action prints only what it changed, so an agent pays for few tokens. Every rule that matters (secrets, sign-ins, one match or nothing) is in the code and in a test, not in a prompt. What the person must decide, the tool leaves to the person, with an exit code.

## The parts

| File | What it holds |
| --- | --- |
| `chrome-control.mjs` | The commands. From the bottom up: process list, window list, tree of a window, short lines, one element by label, action, settling, report. |
| `secrets.mjs` | The mask that every printed line goes through. |
| `sites.mjs`, `sites.json` | What the big sites say about automation, and the time between two actions there. |
| `approvals.mjs`, `signin.mjs` | What the person allowed, and the rules of an SSO sign-in. |
| `files.mjs` | A file into a page, by a paste or through the file dialog, and a download out of it. |
| `machine.mjs` | A fake machine (driver, process list, front app) so that tests run whole commands with no browser. |
| `pages.mjs` | Makes up pages, hostile ones too, for tests that hold a rule on thousands of them. |
| `lab/` | Pages that behave badly on purpose, the end-to-end run, the benchmark, and `proofs.py`, which removes each rule in turn and expects a test to fail. |
| `docs/architecture/formal/` | A model of the lock. |

Outside the repo: `cua-driver`, which talks to macOS Accessibility, and `~/.chrome-control/`, which holds the tool's own browsers, claims, approvals and its driver's socket.

## The order of work

Each step is of use alone. Do not start the next one before the lab proves the present one.

1. **Read.** List processes, find the browser's main process, list its windows, take the tree of one window. Print one line for each element, and leave out what repeats. Goal: a page of 40,000 characters prints as about 2,000.
2. **Mask.** Put the one mask where output leaves, before any other command exists. Then no later command can forget it.
3. **Act.** Find one element by its exact label, or refuse. Press, fill, type, key. Print the difference.
4. **Settle.** Never sleep for a fixed time. Read again until two reads agree, something real has changed, and the page does not say that it is loading. Numbers that count do not count as a change. Say so when the limit ran out.
5. **Stop for the person.** Password, passkey, code, secret field, permission, the browser's own debugging question: exit 2.
6. **Sessions.** One claim for each window or tab, one lock for each browser. Take over a dead holder's lock in one step and check whose it was.
7. **The front app.** Watch it beside each command that touches the browser's toolbar, and put it back.
8. **Open.** Put the address in the address bar, press the suggestion that is exactly that address. Return is refused when the suggestion list counts as a second window.
9. **Steps files.** Check the whole file first. Stop at the first step that fails and name it.
10. **Places and approvals.** Limits by host, notices, pace, SSO.
11. **Feeds and pictures.** Scroll, collect, shot.
12. **Files.** Paste into a text box by the browser's own Apple Event "paste selection". The driver refuses every element inside the file dialog, so work that one through Accessibility directly, and know a row by its path, not by its name.

## Rules that cost a bug to learn

- **A read makes older element numbers stale.** Start the action first, read after it. When the driver says "stale", nothing was done, so name the element again and send it. After any other answer, never send an action twice.
- **Ask the driver to skip its drawn cursor** (`--no-overlay`). It costs 1.4 s for each action. But that same part put the front app back, so you must then do that yourself.
- **Start your own browsers with `--force-renderer-accessibility`.** The driver asks a browser for its page tree once. If the browser was not ready, the tree stays empty for good.
- **A bubble of Chrome is a window too.** After a download one stays up, and then the driver refuses every key. In your own browsers, switch it off before the start. In any browser, a real window's title ends in the browser's name.
- **A closed pop-up stays in the window list** with its title. Count only windows on the screen when there are any.
- **An element out of sight is reported at the window's edge.** To know whether a page scrolled, compare all positions. Turn the wheel at the middle of the window, not of the page.
- **Read the driver's tree in its own order**, element by element. A search for a text finds the end of another one, and then a button is missing.
- **Read the address from the browser's toolbar, never from the page.** A page can hold a field of the same name.
- **Start by the real path.** `npm link` starts the program through a link, and a comparison of paths then fails without a word.
- **A page can hold letters that no person sees.** Take them out before an agent reads them.

## What was left out on purpose

False browser identities, random pauses made to look human, CAPTCHA solving, copied cookies, stored passwords and page script. The reasons are in the master checklist and in [site-rules.md](landscape/site-rules.md).
