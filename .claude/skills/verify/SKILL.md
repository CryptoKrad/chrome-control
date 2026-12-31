---
name: verify
description: Check a change to chrome-control for real, from the quick tests to a real browser. Use before a commit or a pull request here, and when somebody asks whether a version works.
---

# Verify chrome-control

`node lab/verify.mjs` runs what needs no browser, in about a minute on a calm Mac: the tests, made-up pages and driver faults with a new seed, the comparison with the released version, and the search for keys. Its last line, `Checked: …`, goes into the commit message as it is.

| The change touches | Run |
| --- | --- |
| Text and docs only | `node lab/verify.mjs` |
| A rule or its test | also `--proofs "<part of a proof's name>"` (they stand in `lab/proofs.py`): each guard is taken out, and a test must fail |
| What a command does to a page, the driver, the lock, the front app | also `--browser chrome` and `--browser brave` |
| Speed | also `node lab/bench.mjs 10` below a load of 25, then the README's table |

The change is good when nothing says FAILED, and every "not run" is a check that this change does not need, or is named in the pull request.

- **The browser runs behind your windows** in a browser of its own. It cannot work while an app fills the whole screen, and a load above 60 or a battery below 20 % gives false answers. All of these show as "not run", and the command ends with 3 when a quick check could not run.
- **A seed that fails** is a found bug. `CHROME_CONTROL_SEED=<seed> node --test property.test.mjs` shows it again. Fix the tool, or the rule when the rule was wrong, and say which.
- **A difference from the released version** is either a mistake or meant. A meant one goes into `APPROVED` in `lab/differential.mjs`, with its reason and a condition as narrow as you can make it.
- **A test that fails now and then** has a cause. Find it, in the tool first. More waiting or a second try only hides it. If the test itself is wrong, delete it and write down why.
- **After three rounds on the same failing check**, stop and show the person what you tried and what you saw.
- **Before you merge or release**, let a person decide. This check does not replace that.
