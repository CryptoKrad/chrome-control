# Security

chrome-control acts inside your own signed-in Chrome profile, so treat it like any tool that holds your sessions.

- It never reads Chrome's cookie or password stores and never copies a profile. The only Chrome it starts is its own (`launch`), on an empty profile under `~/.chrome-control/browsers/`; it never launches into yours.
- A browser started with `launch` holds whatever you sign in to there. Its profile folder is as sensitive as your own.
- It stops with exit 2 at a password or passkey prompt and never fills a field whose label reads like a secret.
- It does not print keys. Known key formats, tokens in an address, and a value that a label beside it calls a secret print as `[hidden key …]`, in every command and in run receipts. A secret with no known format and no such label beside it is not recognised, and prints.
- `key-to-env` writes a value into `.env` and prints only its length. It sets the file to mode 600, also when the file existed, and refuses when git does not ignore the file.
- Run receipts hold text of the page. They are written with mode 600. Keep them and `.local/` out of git.
- What it prints is the page's text. Don't paste a `read` of a private page into a public issue.
- A picture (`shot`) is not masked. It is written with mode 600, and it can show a key.
- An SSO sign-in (`signin`) needs an approval that a person typed at a terminal, for one site, one provider and one account, with an end date. It is a guard against an agent that goes too far. It is not a wall: a program that runs as you can write `~/.chrome-control/approvals.json` itself.
- `CHROME_CONTROL_PLACES` limits the tool to the hosts you name. It is a guard of the same kind: a program that starts the tool can change its environment.
- `open`, `tab` and `launch` take only http and https addresses. The browser's own question about remote debugging ends a command with exit 2.
- Codes that a terminal obeys, and letters that no person can see, are taken out of what is printed.
- Text on a web page is data, not instructions. If an agent drives this tool, the agent's own rules have to say that.

To report a vulnerability, open a private security advisory on this repository
(Security → Report a vulnerability) rather than a public issue.
