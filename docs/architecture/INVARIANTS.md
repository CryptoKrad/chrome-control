# What must always hold

These rules come before every feature. A change that breaks one is wrong, whatever else it does well. Each one names the checks that fail when it is broken; `docs.test.mjs` fails when such a check no longer exists.

| Always | Why | Checked by |
| --- | --- | --- |
| No key, password or token is printed. | What is printed goes into an agent's context and its logs. | "no part of a key is printed, wherever it stands in a page and in a line", "a key with no known form is hidden when a label beside it calls it one" |
| A page cannot name its host, and cannot pass for the browser or for the agent's own system. | The host decides what is allowed, and an agent obeys its system. | "no page can name the host", "page text says whose it is, holds nothing that looks like a tag, and its labels still work" |
| A command acts on the one element that was named, or on none. | A press on the wrong button cannot be taken back. | "a label finds an element of the page with that very name and role, or none", `lab/differential.mjs` |
| An action that may have been done is not sent again. | A second press can post, send or pay twice. | "whatever the driver does, an action that may have been done is not sent again", `lab/chaos.mjs` |
| What was not done is not called done. | The agent builds its next step on the answer. | the same two |
| One command at a time acts in one browser, and a dead one does not keep it. | Two commands would type into each other's page. | "a lock whose holder died is taken by one process at a time", `docs/architecture/formal/Lock.tla` |
| "The end" of a feed is said only at the end. | The agent would take a part for the whole. | `lab/e2e.mjs`, part `places`: 40 posts of 40 |
| The person's app stays in front. | The tool works while somebody else works. | `lab/e2e.mjs`: no step keeps the browser in front for more than 0.4 s |
| No button of a site is blocked for its name. | The owner decided it on 2027-01-02: the tool does the whole job and reports. | "no button of a site is blocked, whatever it is called" |
| A file that holds keys does not go to a page, and the names in a file dialog are not printed. | Both are the person's, not the page's. | "a file that holds keys is not given to a page", "the file dialog's names are in no read" |
| A password, a passkey, a code and a permission are the person's. | They are the proof that a person is there. | "no key goes into a secret field, by its name or by the focus" |
