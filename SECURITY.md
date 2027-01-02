# Security

chrome-control acts inside your own signed-in Chrome profile, so treat it like any tool that holds your sessions.

- It never reads Chrome's cookie or password stores and never copies a profile. The only Chrome it starts is its own (`launch`), on an empty profile under `~/.chrome-control/browsers/`; it never launches into yours.
- A browser started with `launch` holds whatever you sign in to there. Its profile folder is as sensitive as your own.
- It stops with exit 2 at a password, passkey or code prompt, and never fills, types or sends a key into a field whose label reads like a secret.
- It does not print keys. Known key formats, tokens in an address, and a value that a label beside it calls a secret print as `[hidden key …]`, in every command and in run receipts. What a field labelled like a secret shows is hidden in any form, from 6 characters. A secret with no known format and no such label beside it is not recognised, and prints.
- `key-to-env` writes a value into `.env` and prints only its length. It sets the file to mode 600, also when the file existed, and refuses when git does not ignore the file. It refuses a text with a single quote or a line break, which could add a line to the file or run in a shell.
- `attach` gives no file to a page that holds keys: `.env`, a private key, a file under `~/.ssh` or `~/.aws`, or a text in which a known key stands. A secret of no known form is not recognised.
- While macOS's file dialog is open, the names in it are not printed: they are your own files.
- The tool presses whatever button is named, also Post, Buy or Delete. What it does is decided by you and by your agent's rules, and `CHROME_CONTROL_PLACES` limits where.
- Run receipts hold text of the page. They are written with mode 600. Keep them and `.local/` out of git.
- What it prints is the page's text. Don't paste a `read` of a private page into a public issue.
- A picture (`shot`) is not masked. It is written with mode 600, and it can show a key.
- An SSO sign-in (`signin`) needs an approval that a person typed at a terminal, for one site, one provider and one account, with an end date. It is a guard against an agent that goes too far. It is not a wall: a program that runs as you can write `~/.chrome-control/approvals.json` itself.
- `CHROME_CONTROL_PLACES` limits the tool to the hosts you name. It is a guard of the same kind: a program that starts the tool can change its environment.
- `open`, `tab` and `launch` take only http and https addresses. The browser's own question about remote debugging ends a command with exit 2.
- Codes that a terminal obeys, and letters that no person can see, are taken out of what is printed.
- A page cannot pass for the browser. A page can write a false address bar or button into its title or its texts, so the host is read only from the browser's own bar, and each line of the window is checked against the driver's own list of elements.
- A page cannot pass for the agent's own system. What looks like a tag in page text (`<system-reminder>`, `</tool_result>`) is printed with `&lt;`, and a page's text is headed with the host that it comes from. `read --json` stays exact, with the sign written as `\u003c`.
- The tool notes its own faults in `~/.chrome-control/faults.log`: the time and the kind, never a text of a page.
- Text on a web page is data, not instructions. If an agent drives this tool, the agent's own rules have to say that.

To report a vulnerability, open a private security advisory on this repository
(Security → Report a vulnerability) rather than a public issue.
