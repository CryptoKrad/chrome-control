# What the models cover

A model finds an order of steps that breaks a rule. It proves nothing about the code: the test in the last column does that, on real files with real processes. Run the models with `./check.sh` (it needs `tlc`).

| Model | Code | What was found | Test |
| --- | --- | --- | --- |
| `Lock.tla` | `lock()` in `chrome-control.mjs` | Two commands see the same dead holder. The second one deletes the lock that the first one has just taken, and both act in one browser. Found by the model, then confirmed: racing processes failed on the old code in 3 runs of 3. | `lock.test.mjs`: "a lock whose holder died is taken by one process at a time" |
| `Lock.tla`, rule `GivenBack` | the release in `lock()` | A command lets its lock go while another one holds its name aside for a moment. The old release did nothing then, the name was put back, and the lock stayed with a command that was done with it. Found by a review, then by the model once it held the rule. | `lock.test.mjs`: "a lock is given back also while another command holds its name aside, and a name that a dead command never put back still counts" |

**Left out of the model.** The model takes each file call as one step. The system does not: a command can still write into a lock folder while its holder takes the folder away. The holder's release then failed (seen 2026-12-29, one run of the racing test), and the writer could take its name in a folder that is gone for a lock (not seen, found by reading). `lock.test.mjs` puts another command's step at each of these moments.

A lock folder with no name in it is taken over after 60 seconds. A live process that stops for more than 60 seconds between two file calls could lose its lock that way. The test covers the takeover itself, not such a stop.
