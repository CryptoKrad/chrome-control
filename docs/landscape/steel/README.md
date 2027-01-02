# Steel

## In short
Steel runs Chrome for AI agents behind a web API. There are two products with the same basic API: the hosted service **Steel Cloud**, and the open-source server **Steel Browser**, which a user can run alone. They are separate code bases. [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser) The maker is Nen Labs, Inc. [Security and compliance](https://steel.dev/docs/platform/security-and-compliance)

- Licence: Steel Browser is Apache-2.0. [Repository](https://github.com/steel-dev/steel-browser) Steel Cloud is a commercial service.
- Price: Steel Browser is free. On Steel Cloud, Launch is $0 a month with $30 of credit once, and Scale is $250 a month with $100 of credit each month. A browser hour costs $0.10 on Launch and $0.08 on Scale, billed by the second. [Pricing](https://steel.dev/pricing.md)
- Version: Steel Browser [v0.5.7-beta](https://github.com/steel-dev/steel-browser/releases/tag/v0.5.7-beta) of 2026-12-04. The source was read at commit `bd457d0` of 2026-12-22.
- Date read: 2026-12-29. Nothing was run and no account was made.

Its Commands API is the part that is closest to chrome-control: a short text snapshot, stable references, a printed difference after each action, and a retry that can never press twice.

## How it works
**The parts**
- **Session:** one browser with its own cookies and storage. [Security and compliance](https://steel.dev/docs/platform/security-and-compliance)
- **Commands:** web requests that act on a session, up to 50 commands in one request. Steel runs them next to the browser. The command-line tool and the MCP server both use them. [Control interfaces](https://steel.dev/docs/control)
- **CDP:** Playwright and Puppeteer connect to the session with the Chrome DevTools Protocol. [Control interfaces](https://steel.dev/docs/control)
- **Computer actions:** mouse and keyboard at screen positions, for models that work from screenshots. [Control interfaces](https://steel.dev/docs/control)
- **Quick actions:** one request that returns one page as Markdown, HTML, image or PDF. [Control interfaces](https://steel.dev/docs/control)

Steel Browser is a Node.js server that controls Chrome through Puppeteer. It has one session at a time and no sign-in check on its ports. Commands are experimental there and off by default. [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser)

**The path of one click:**
1. `steel browser snapshot -i` prints one line for each element that can be used, with a reference such as `e3`. [Commands](https://steel.dev/docs/control/commands)
2. `steel browser click e3 --diff` sends one web request. The command-line tool keeps no process running. [CLI](https://steel.dev/docs/control/cli)
3. Steel scrolls the element into view. It refuses with `not_actionable` if something covers the element. Then it clicks with the mouse. [Commands reference](https://steel.dev/docs/reference/commands)
4. The reply says what happened to the page: `none`, `applied` or `unknown`. It also holds the changed lines and any dialog that is open. [Commands reference](https://steel.dev/docs/reference/commands)

**How page content is made smaller.** [Snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs)
- The snapshot is the accessibility tree as text. `interactive` keeps only lines with references, `compact` also keeps their parents, and `depth` limits the levels.
- A difference prints only the lines that are gone or new, with a few unchanged lines around them. If there is no earlier snapshot, the full one is returned. The source uses three lines of context and gives up the comparison after 1,000 edits. [diff.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/diff.ts)
- `get` with `markdown` returns the main content of the page. [Commands reference](https://steel.dev/docs/reference/commands)
- The MCP server cuts page text at 30,000 characters. After an action it returns the difference, or the whole page if most of it changed. [MCP tools](https://steel.dev/docs/reference/mcp-tools)

**References.** A reference stays the same across snapshots while its element is on the page. It fails with `stale_ref` when the element leaves, or when the page uses the same element for other content. `expect` makes a command fail if the element no longer has the given role or name. For a later session, `get locator` returns lasting descriptions of the element, with the best one first. [Snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs), [Commands reference](https://steel.dev/docs/reference/commands)

**Safe retry.** The caller sends a random key, or the `next` value of the last reply. A second request with the same key returns the stored result and does nothing. If another command changed the page in between, the reply says `epochChanged`. [Commands reference](https://steel.dev/docs/reference/commands)

**Dialogs.** Steel never answers an alert, confirm or prompt by itself. Other commands on that tab fail with `dialog_pending`. The answer names the dialog by its id, so that it cannot reach the page by mistake. [Commands reference](https://steel.dev/docs/reference/commands)

## Sessions and sign-in
**Life of a session.** It ends on release, at its `timeout`, after no activity for `inactivityTimeout`, or when the browser stops. The reason is stored as `releaseReason`, for example `browser_crashed`. [Session lifecycle](https://steel.dev/docs/sessions/lifecycle) The longest time is 1 hour on Launch, 6 hours on Scale and 24 hours on Enterprise. [Limits](https://steel.dev/docs/platform/limits)

**Three ways to keep a sign-in:** [Browser state](https://steel.dev/docs/logins/browser-state)

| | What it holds | Who stores it |
|---|---|---|
| Profile | The whole browser folder: cookies, storage, extensions, settings | Steel |
| Session context | Cookies, local storage, session storage, IndexedDB | The user |
| Credentials | A user name, a password and a one-time code secret for one site | Steel, encrypted |

- A profile is saved only when the session is released with `persistProfile`. Two sessions that save the same profile overwrite each other. A profile that is not used for 30 days is deleted. The API cannot delete one. [Profiles](https://steel.dev/docs/logins/profiles)
- The command-line tool can import a profile from a local Chrome, Edge, Brave, Arc, Opera or Vivaldi. [CLI reference](https://steel.dev/docs/reference/cli)

**Credentials.** Steel watches the page for a sign-in form and fills it. The rules are strict: the scheme, host and port must match exactly, a subdomain does not match, and a form that sends to another origin is skipped. If two stored logins match, Steel fills nothing. The API never returns a stored password. [Credentials](https://steel.dev/docs/logins/credentials) Logins can also stay in 1Password or HashiCorp Vault, and Steel reads them only when it fills. [Security and compliance](https://steel.dev/docs/platform/security-and-compliance)

**Live view and hand-over.** [Hand control to a human](https://steel.dev/docs/observability/hand-control-to-a-human)
1. The agent stops all its actions, because two drivers at once can send a form twice.
2. The person opens the `debugUrl` and acts in the same browser.
3. The agent waits for an address or an element that appears only after the step is done. This proves that the step worked. A "Done" button proves only that the person thinks so.
4. The wait always has a limit.
5. The agent reads the page again before it acts.

Anyone who has the `debugUrl` can watch and control the session, unless it is set to view-only. [Live view](https://steel.dev/docs/observability/live-view)

## Safety
**Approvals.** Steel has no approval step of its own in the pages read. It tells users to keep the approval of their MCP client on for tools that change a page, such as `click`, `fill` and `eval`. `read_only` in the server address removes all tools that act. [MCP server](https://steel.dev/docs/control/mcp-server)

**Site limits.** A list of allowed sites for a session was not found. Steel Browser refuses addresses that are not `http`, `https` or `about:blank` in its commands. [policy.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/policy.ts)

**Prompt injection.** The MCP server puts page text inside `<untrusted-page-content>` tags and tells the agent never to follow instructions in it. The vendor says that this lowers the risk and does not remove it. [MCP server](https://steel.dev/docs/control/mcp-server)

**Secrets in output.**
- A snapshot shows dots for a password field, and also for any field that the page itself shows as dots. A read of the value leaves it out and says `masked: true`. [Snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs)
- The source also collects the values of the secret fields and hides those values in other text of the page. By default it skips values with fewer than four characters. [secrets.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/secrets.ts)
- A script that reads the page can still read a filled field. [Credentials](https://steel.dev/docs/logins/credentials)

**Records.** [Agent traces](https://steel.dev/docs/observability/agent-traces)
- An agent trace is a list of clicks, inputs, page loads and errors, with the page, the element and the time.
- It is built from what happened in the browser, not from what the agent says. It includes the actions of a person in the live view.
- It can be exported as numbered steps in Markdown. An agent can turn that into a script.
- The export hides passwords and card numbers. Other typed text can appear. The MCP tool gives only the length of typed text.
- A video is recorded by default. `recording: false` turns it off. [Security and compliance](https://steel.dev/docs/platform/security-and-compliance)
- After a session ends, Steel adds labels such as `captcha_encountered` or `bot_detection_triggered`. [Signals](https://steel.dev/docs/observability/signals)
- Each use of a stored login writes an audit record, but users cannot see these records yet. [Credentials](https://steel.dev/docs/logins/credentials)

**Site rules and pace.** The pages read give no advice on the rules of visited sites or on pace. The published limits concern Steel's own service. [Limits](https://steel.dev/docs/platform/limits) For orders and payments, the vendor says to check the result on the site before a step is repeated. [Production checklist](https://steel.dev/docs/production/checklist)

Steel also sells CAPTCHA solving, proxies and a browser that is made to avoid bot detection. [Pricing](https://steel.dev/pricing.md)

## Speed and tokens
Steel measured five hosted services itself, and it is one of the five. Each run created a session, connected, opened `google.com` and released the session. There were 5,000 runs for each service from AWS `us-east-1`. The repository was last changed on 2026-01-15. [browserbench](https://github.com/steel-dev/browserbench)

| Service | Average | Median | 95th percentile |
|---|---|---|---|
| Kernel | 794 ms | 776 ms | 1,006 ms |
| Steel | 894 ms | 867 ms | 1,090 ms |
| Browserbase | 2,967 ms | 2,888 ms | 3,886 ms |
| Hyperbrowser | 3,657 ms | 3,666 ms | 5,338 ms |
| Anchorbrowser | 8,001 ms | 7,919 ms | 11,561 ms |

For Steel, creation took 182 ms, connection 175 ms, page load 490 ms and release 48 ms on average. These numbers do not include any work on the page.

Steel Browser in Docker needs at least 4 GB of memory and 10 GB of disk. This is the vendor's requirement, not a measurement. [Docker](https://steel.dev/docs/self-hosting/docker) No token numbers were found.

**Hosted or own machine, by the vendor:** run it yourself when the browser must reach a private network, or for development. Use the hosted service for many sessions at once, stored logins and proxies. [Steel Browser](https://steel.dev/docs/self-hosting/steel-browser)

## What to take from it
**Build**
1. **A retry that cannot act twice.** Give each action a key, store its result for a time, and return the stored result for the same key. Reason: when an answer is lost, an agent repeats the command, and a second press on "Pay" or "Send" does real damage. This is the most useful idea of the three tools in this lane.
2. **Say what happened to the page: `none`, `applied` or `unknown`.** Reason: after `none` a retry is safe, and after `unknown` the agent must look first.
3. **`expect` on an action.** The caller states the role and name that it believes it presses. The tool refuses if they differ.
4. **Notice that somebody else changed the page.** Count the changes, and tell the agent when its picture is old. In the user's own browser this matters more, because the user also clicks. Steel does not count actions from the live view, so chrome-control should do better here.
5. **Hide secrets by value, not only by field.** Hide any field that shows dots, and also the same value where it appears elsewhere in the output.
6. **An action log from the browser's side, with the length of typed text and never the text.** The same log can become a file of steps that runs again.
7. **A hand-over in five steps,** as listed above, with a proof of success and a new read before the agent goes on.
8. **Exact origin for each stored login,** and no fill when two logins match.
9. **A read-only mode** that removes every tool that acts, and a way to offer fewer tools.
10. **Name an open dialog and never answer it without a command.**

**Avoid**
1. **A server without a sign-in check.** Steel Browser lets anyone who reaches its port control the browser. A local control channel needs a private socket or a token.
2. **A live address that gives full control to its holder.** On the user's Mac the browser window is already the live view, so no such address is needed.
3. **Import of the user's whole browser profile to a cloud service.** It moves every sign-in, not only the one that the task needs.
4. **Automatic filling as soon as a form appears.** It is convenient in a disposable browser. In the user's own browser, a person should approve it.

## Not verified
- All behaviour. Nothing was run.
- Whether the hosted service uses the same code as the open-source commands. The vendor says that the two code bases are separate, so source facts here hold only for Steel Browser.
- Whether the browserbench numbers still hold. The vendor measured itself.
- Whether an allowed-sites list exists under another name.
- How many tokens a snapshot or a difference uses.
- What happens at a closed shadow root in a snapshot. Only for stored logins do the pages say that it cannot be reached.

## Sources
All read on 2026-12-29. The documentation was read through the vendor's full-text files, such as [sessions](https://steel.dev/docs/llms-full/sessions.txt), which contain the pages below.
- [Repository](https://github.com/steel-dev/steel-browser), read at commit `bd457d0`: [diff.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/diff.ts), [policy.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/policy.ts), [secrets.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/secrets.ts), [refs.ts](https://github.com/steel-dev/steel-browser/blob/bd457d0/api/src/services/commands/refs.ts)
- [Release v0.5.7-beta](https://github.com/steel-dev/steel-browser/releases/tag/v0.5.7-beta)
- [Steel Browser compared with Steel Cloud](https://steel.dev/docs/self-hosting/steel-browser), [Docker](https://steel.dev/docs/self-hosting/docker)
- [Control interfaces](https://steel.dev/docs/control), [snapshots and refs](https://steel.dev/docs/control/snapshots-and-refs), [Commands](https://steel.dev/docs/control/commands), [Commands reference](https://steel.dev/docs/reference/commands)
- [CLI](https://steel.dev/docs/control/cli), [CLI reference](https://steel.dev/docs/reference/cli), [MCP server](https://steel.dev/docs/control/mcp-server), [MCP tools](https://steel.dev/docs/reference/mcp-tools), [skills](https://steel.dev/docs/control/skills)
- [Session lifecycle](https://steel.dev/docs/sessions/lifecycle), [timeouts](https://steel.dev/docs/sessions/timeouts), [files](https://steel.dev/docs/llms-full/sessions.txt)
- [Browser state](https://steel.dev/docs/logins/browser-state), [profiles](https://steel.dev/docs/logins/profiles), [credentials](https://steel.dev/docs/logins/credentials)
- [Live view](https://steel.dev/docs/observability/live-view), [hand control to a human](https://steel.dev/docs/observability/hand-control-to-a-human), [recordings](https://steel.dev/docs/observability/recordings), [logs](https://steel.dev/docs/observability/logs), [agent traces](https://steel.dev/docs/observability/agent-traces), [signals](https://steel.dev/docs/observability/signals)
- [Production checklist](https://steel.dev/docs/production/checklist), [limits](https://steel.dev/docs/platform/limits), [security and compliance](https://steel.dev/docs/platform/security-and-compliance), [pricing](https://steel.dev/pricing.md)
- [browserbench](https://github.com/steel-dev/browserbench), read at commit `847e4ed`
