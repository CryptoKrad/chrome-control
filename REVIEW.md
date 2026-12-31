# What a review of this repo looks at

The goal of a review is to find what would hurt somebody who uses the tool: a wrong press, a leaked key, a false "done". First read [what must always hold](docs/architecture/INVARIANTS.md). Then take the rules below that the diff touches: `node lab/review-items.mjs origin/main` lists them.

- Review one commit, and name it. After a new commit, look again at what changed since, and keep what you know from the first round.
- Read this file from the base branch. A change must not loosen the rules that judge it.
- Give each finding a tag. **Important**: a bug that the change adds or makes worse. **Nit**: small. **Pre-existing**: it was there before.
- For each finding, say what somebody does and what goes wrong. Try it when you can: `machine.mjs` gives a whole command a made-up page and driver in one test.
- Leave out what a check already says: the tests, the comparison with the released version and the search for keys run on every push.

## Rules, each with what happened

The first column is a pattern. The rule applies when a line that the diff adds or removes holds it, or when the path of a changed file does.

| When the diff has | Look at | What happened | Checked by |
| --- | --- | --- | --- |
| `titleOf\|barOf\|barHostOf\|AXWebArea\|pageParts\|tree_markdown` | Can the page write the text on which this decides? Host and buttons of the browser come from outside the page, elements from the driver's own list. | A page title that looked like an address bar passed for an allowed site (review, 2026-12-29). | "no page can name the host" |
| `console\.log\|writeFileSync\|appendFile` | Page text goes through the mask before it is cut. All that is printed passes `guardOutput`: mask, then invisible letters out, then tags. What goes to a file does the same itself, and has mode 600. | Tags were escaped in five places, in the wrong order and not in a sixth: an invisible letter carried `<system-reminder>` through, and a password with `<` was printed (review, 2026-12-30). | "no part of a key is printed, wherever it stands in a page and in a line" |
| `begin\(\|cua\(\|staleRef\|refusalOf` | Is an action sent again only after the driver said that nothing was done? Is a late refusal waited for? | `press` could say "changed" while the driver refused: the page had moved by itself. | "whatever the driver does, an action that may have been done is not sent again" |
| `lock\(\|claim\(\|renameSync\|linkSync` | Every order of two processes, also when one dies between two calls. Change the model in `docs/architecture/formal/` with the code. | Two commands took over one dead holder's lock, and both acted. | "a lock whose holder died is taken by one process at a time" |
| `sleep\(\|nap\(\|LIMIT\|PATIENCE` | No fixed wait where a sign on the page or from the driver can be awaited. When the time runs out, the answer says that it is not known. | `collect` said "the end" after 24 of 40 posts: it judged before the driver had answered. | `lab/e2e.mjs`, part `places` |
| `SECRET_FIELD\|KEY_FORMATS\|secretsIn\|secretOf` | A new form needs a case that is hidden, and a public text of the same look that is not. | A short password in a field with a secret label was printed, because it did not look like a key. | "a key with no known form is hidden when a label beside it calls it one" |
| `process\.exit\|refuse\(\|CantRun` | The exit code is one of the list, and says who has to act. Nothing is locked after it. | `signin` ended with exit 0 while the site still asked for a code. | "whatever the driver does, an action that may have been done is not sent again" |
| `\.test\.mjs\|lab/` | Does the check fail when the rule is taken out (`lab/proofs.py`)? And by its own test, not by any other (it prints which)? A test that fails now and then has a cause: find it, or delete the test and write down why. No longer wait, no second try. | "226 proofs, 0 missed" was false: a new test failed at every change, and so it caught every proof (2026-12-31). | `lab/proofs.py` |
| `README\.md\|docs/research/` | Each number was measured on the version that it names. | The receipts of 0.6.0 named 0.5.2 as the version that was tested. | `lab/bench.mjs` |
| `USAGE\|skills/\|SECURITY\.md` | What is promised is done by code. The commands in the skill exist. | `SECURITY.md` promised a file mode for pictures that the code did not keep. | "the skill names only commands that exist, and stays short" |

## Keep this list short

Add a rule when the same kind of miss was seen twice and a diff can show it; a person decides. Delete a rule when a check does its work, or when it has found nothing for a long time.
