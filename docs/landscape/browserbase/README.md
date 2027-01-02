# Browserbase

## In short
Browserbase is a paid service that runs Chromium browsers in its own cloud. An agent or a script connects to one over the internet. It is made by Browserbase, which also publishes the open-source Stagehand library and the Browse command-line tool. [What is Browserbase](https://docs.browserbase.com/welcome/what-is-browserbase), [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli)

- Licence: the service is commercial and closed. The `browse` command-line package is MIT. [npm](https://registry.npmjs.org/browse)
- Price for each month: Free $0 with 1 browser hour, Developer $20 with 100 hours, Startup $99 with 500 hours, Scale on request. More hours cost $0.12 on Developer and $0.10 on Startup. [Plans](https://docs.browserbase.com/account/billing/plans)
- Version: the service has no version number. The npm version of `browse` was 0.12.0.
- Date read: 2026-12-29. Only published documents were read. Nothing was run and no account was made.

It is the clearest published example of three parts that chrome-control also needs: a saved sign-in, a live hand-over to a person, and rules for where a session may go.

## How it works
**The parts**
- **Session:** one browser in the cloud. A call to the Sessions API returns a connection address. Playwright, Puppeteer, Selenium or Stagehand connects to it. [Create a session](https://docs.browserbase.com/platform/browser/getting-started/create-browser-session)
- **Context:** a stored browser data folder that later sessions can load. [Contexts](https://docs.browserbase.com/platform/browser/core-features/contexts)
- **Browse CLI:** a command-line tool with a background process (a daemon). It drives a cloud browser (`--remote`), a local browser that it starts (`--local`), or an existing browser that has a debugging address (`--cdp`, `--auto-connect`). [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli)
- **MCP server:** hosted, and built on Stagehand. It takes instructions in plain English. [MCP server](https://docs.browserbase.com/integrations/mcp/introduction)
- **Agents:** the vendor runs the whole model loop from one written task. [Agents](https://docs.browserbase.com/platform/agents/how-it-works)
- **Functions:** the vendor runs the customer's own code next to the browser. [Functions](https://docs.browserbase.com/platform/functions/overview)
- **Fetch:** returns one page as raw text, Markdown or JSON without a browser. It does not run JavaScript, and it stops at 5 MB. [Fetch](https://docs.browserbase.com/platform/fetch/overview)

**The protocol** is the Chrome DevTools Protocol (CDP). One action that looks simple can need several CDP messages, and each one crosses the network. [Speed](https://docs.browserbase.com/optimizations/latency/speed-optimization)

**The path of one click with the Browse CLI:**
1. `browse open` starts the daemon if it is not running, and opens the page.
2. `browse snapshot` prints the accessibility tree and stores a reference for each element, such as `@0-4`.
3. `browse click @0-4` sends the click through the daemon to the browser. The reply is JSON. [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli)

**How page content is made smaller.** The vendor recommends an order: Search first, then Fetch, and a browser only when the page needs interaction, a sign-in or JavaScript. [Create a session](https://docs.browserbase.com/platform/browser/getting-started/create-browser-session) Fetch can return Markdown, or JSON that follows a schema. A language model makes the JSON. [Fetch](https://docs.browserbase.com/platform/fetch/overview) In the Browse CLI, `snapshot` leaves out the address and path tables unless `--full` is given. [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli)

## Sessions and sign-in
**Life of a session.** A session ends when the client disconnects or when its time is over. With `keepAlive`, it stays after a disconnect until its time limit or an explicit release. [Long sessions](https://docs.browserbase.com/platform/browser/long-sessions/overview) The longest time is 15 minutes on the free plan and 6 hours on Developer and Startup. [Plans](https://docs.browserbase.com/account/billing/plans)

**Stored sign-in.** [Contexts](https://docs.browserbase.com/platform/browser/core-features/contexts)
- A new session starts empty. A session that names a context gets its cookies, local storage and IndexedDB.
- Changes are saved only with `persist: true`, and only when the session closes. Without it, the context is read-only. The next session should start a few seconds later.
- Session storage is not saved.
- A context stays until someone deletes it. The website can still end the sign-in.
- The vendor advises one context for each site and each login, and no two sessions on one context at the same time, because sites may force a sign-out.

**First sign-in.** The recommended way is a person: open the live view, sign in once by hand, close the session, and reuse the context. [Authentication](https://docs.browserbase.com/platform/identity/authentication)

**Copy of a local sign-in.** The `cookie-sync` skill copies cookies from the user's own Chrome into a cloud context. The local Chrome must have remote debugging on. A domain filter is available but optional. The vendor says that a site may still ask for a new sign-in. [Cookie sync](https://docs.browserbase.com/integrations/skills/cookie-sync)

**Live view.** Each running session has a web address where a person can watch, click, type and scroll. Each tab has its own address. The view can be put inside another web page. When the session ends, the page receives a `browserbase-disconnected` message. [Live view](https://docs.browserbase.com/platform/browser/observability/session-live-view)

**Hand-over to a person.** In an Agents run, `pauseWhen` says in plain words when the agent may stop. The run then has the status `PAUSED`, the last message says what the agent needs and in what form, and the browser stays on the same page. A reply resumes the run. The session's time limit continues to count during the pause. [Pausing](https://docs.browserbase.com/platform/agents/pausing-runs)

**Password manager.** With 1Password, the user sees which logins the agent asks for and approves them in the 1Password desktop app. One request covers one to five logins, and the prompt closes after two minutes. The extension fills and submits the form, then removes the values, and returns no password to the caller. Page reads must stop during the fill. After it, the example checks that the browser reached an address that only a signed-in user can see. [Agentic Autofill](https://docs.browserbase.com/integrations/1password/agentic-autofill)

## Safety
**Where a session may go.** There are two levels.
- `allowedDomains` is a simple list. It blocks top-level page loads to any other domain. [Allowed domains](https://docs.browserbase.com/platform/browser/security/allowed-domains)
- A **navigation policy** is a stored rule set. Exact domains win over categories, the most specific domain wins, and the strictest category wins. The default is to block, also when no decision comes in time. It checks links, forms, redirects, frames, pop-ups and new tabs. It does not check the requests that a page makes by itself, such as `fetch`. A session keeps the policy that it started with. [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies)

**Secrets.** Values are encrypted on the user's machine before upload, and a list shows only names. A Function reads only the secrets that are attached to it. [Secrets](https://docs.browserbase.com/platform/secrets/overview) An Agents task holds a placeholder such as `%code%`. The real value is put in while typing, so it does not enter the transcript. [Pausing](https://docs.browserbase.com/platform/agents/pausing-runs)

**Records.**
- Each session is recorded as video and logged by default, up to 10 tabs. [Observability](https://docs.browserbase.com/platform/browser/observability/observability)
- A recording stays for up to 30 days. [Session replay](https://docs.browserbase.com/platform/browser/observability/session-replay)
- For sessions with passwords, the vendor says to set `recordSession` and `logSession` to `false`. This cannot be changed after the session starts. [Zero data retention](https://docs.browserbase.com/account/enterprise/zero-data-retention)
- A policy can send one event for each allowed or blocked page load. It holds the host, the rule that decided and the time, but not the path or the query. [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies)

**Isolation.** Each browser has its own virtual machine, which is destroyed after the session. [Enterprise security](https://docs.browserbase.com/account/enterprise/security) The vendor names prompt injection as a reason for this isolation. [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) The pages read do not describe a mark around page text.

**Site rules and pace.** The vendor tells users to read a site's terms, check `robots.txt` and cache answers. [Identity](https://docs.browserbase.com/platform/identity/overview) Its own limits concern the service, not the visited site: for example 25 new sessions a minute on Developer. [Concurrency](https://docs.browserbase.com/optimizations/concurrency/overview)

It also sells proxies, CAPTCHA solving and browser fingerprints that bot-protection companies recognise. [Identity](https://docs.browserbase.com/platform/identity/overview)

## Speed and tokens
| Number | Who measured it |
|---|---|
| Create, connect, open one page and release: 2,967 ms on average, 2,888 ms median, 3,886 ms at the 95th percentile. Of this, the connection took 1,794 ms. 5,000 runs from AWS `us-east-1`. | Steel, a competitor, in its [browserbench](https://github.com/steel-dev/browserbench) repository. The results were last changed on 2026-01-15. |
| "8-9x" faster when the browser runs in a region near the code | The vendor's own claim, without a published method. [Speed](https://docs.browserbase.com/optimizations/latency/speed-optimization) |

The vendor says that a local browser has "near-IPC latency", and that a remote one adds a network round trip. It also says that recording and proxies add work. [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser) No token numbers were found in the pages read.

**When the hosted browser is the better choice, in the vendor's own table:** many sessions at once, recovery from crashes, shared debugging, separation of each session, and managed updates. The same table gives local Chromium the advantage for development without network delay and for closed networks. [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser)

For chrome-control this means: use a hosted browser for public pages in large numbers, for work while the Mac is off, or for pages that nobody trusts. Use the user's own browser when the task needs an account that is already signed in there. This last point is a judgement of this study, not a vendor statement.

## What to take from it
**Build**
1. **A pause with a stated need.** When a person must act, end the command with a clear state, and say what is needed and in what form. Keep the page as it is. Reason: the agent can stop without guessing, and the person sees one exact request.
2. **Check the result of a sign-in by its destination.** Continue only when the browser reaches an address or a text that needs a signed-in user. Reason: a filled form, or a person who says "done", proves nothing.
3. **A site policy with an order of rules.** The most specific domain wins, the default is to block, and a missing decision also blocks. Fix the policy at the start of the session, so that the agent cannot loosen it while it works.
4. **Check the address after each navigation.** Links, forms, redirects, pop-ups and new tabs can all leave the permitted site. A check on the `open` command alone misses them.
5. **A small audit line for each page load:** time, session, host, decision and the rule that decided. Leave out the path and the query, because they can hold private data.
6. **Placeholders for secrets.** The agent writes a name, and the tool puts in the value while it types.
7. **One writer for each stored sign-in.** Refuse a second session that wants to save to the same profile.
8. **The cheapest reader first.** Tell the agent to use a plain fetch for a public page and the browser only when it must.

**Avoid**
1. **Copying cookies out of the user's browser.** `cookie-sync` puts live sign-ins on another company's servers, and it needs an open debugging port. This works against the first priority of chrome-control.
2. **Recording by default without a filter.** Here the user must remember to turn it off before a password appears. A tool for signed-in accounts should do the opposite.
3. **An open-ended pause.** The time limit runs on while the person is away, and a paused run cannot be stopped directly. Show the time that is left.
4. **Replacing `alert` and `confirm` with fixed answers.** The vendor suggests this for scripts. [Dialogs](https://docs.browserbase.com/platform/browser/techniques/dialogues) A real confirmation can guard a purchase or a deletion, so the agent must see it.

## Not verified
- All behaviour. No account was made and no session was run.
- Whether stored contexts are protected by a key for each customer. One page says that they are "uniquely encrypted at rest" and gives no detail.
- Whether the numbers in browserbench still hold. They are almost a year old and come from a competitor.
- Whether page text is marked as untrusted for the model. The pages read do not say it.
- How frames and shadow DOM are handled by the Browse CLI.
- Whether the Browse CLI hides password values in a snapshot.

## Sources
All read on 2026-12-29. The documentation pages were read in their Markdown form, which is the same address with `.md` at the end.
- [What is Browserbase](https://docs.browserbase.com/welcome/what-is-browserbase)
- [Create a session](https://docs.browserbase.com/platform/browser/getting-started/create-browser-session)
- [Managed or self-hosted](https://docs.browserbase.com/platform/browser/getting-started/remote-browser-versus-local-browser)
- [Contexts](https://docs.browserbase.com/platform/browser/core-features/contexts)
- [Live view](https://docs.browserbase.com/platform/browser/observability/session-live-view)
- [Session replay](https://docs.browserbase.com/platform/browser/observability/session-replay)
- [Observability](https://docs.browserbase.com/platform/browser/observability/observability)
- [Long sessions](https://docs.browserbase.com/platform/browser/long-sessions/overview), [keep alive](https://docs.browserbase.com/platform/browser/long-sessions/keep-alive), [timeouts](https://docs.browserbase.com/platform/browser/long-sessions/timeouts)
- [Allowed domains](https://docs.browserbase.com/platform/browser/security/allowed-domains)
- [Navigation policies](https://docs.browserbase.com/platform/browser/security/navigation-policies)
- [Identity](https://docs.browserbase.com/platform/identity/overview), [Authentication](https://docs.browserbase.com/platform/identity/authentication)
- [1Password Agentic Autofill](https://docs.browserbase.com/integrations/1password/agentic-autofill)
- [Secrets](https://docs.browserbase.com/platform/secrets/overview), [first steps with Secrets](https://docs.browserbase.com/platform/secrets/getting-started)
- [Agents](https://docs.browserbase.com/platform/agents/how-it-works), [pausing runs](https://docs.browserbase.com/platform/agents/pausing-runs), [generating scripts](https://docs.browserbase.com/platform/agents/generating-scripts), [examples](https://docs.browserbase.com/platform/agents/examples)
- [Functions](https://docs.browserbase.com/platform/functions/overview), [Fetch](https://docs.browserbase.com/platform/fetch/overview)
- [Dialogs](https://docs.browserbase.com/platform/browser/techniques/dialogues), [downloads](https://docs.browserbase.com/platform/browser/files/downloads), [uploads](https://docs.browserbase.com/platform/browser/files/uploads), [screenshots](https://docs.browserbase.com/platform/browser/files/screenshots)
- [Browse CLI](https://docs.browserbase.com/integrations/skills/browse-cli), [cookie sync](https://docs.browserbase.com/integrations/skills/cookie-sync), [browser trace](https://docs.browserbase.com/integrations/skills/browser-trace), [browser to API](https://docs.browserbase.com/integrations/skills/browser-to-api)
- [MCP server](https://docs.browserbase.com/integrations/mcp/introduction), [MCP setup](https://docs.browserbase.com/integrations/mcp/setup)
- [Plans](https://docs.browserbase.com/account/billing/plans), [concurrency](https://docs.browserbase.com/optimizations/concurrency/overview), [speed](https://docs.browserbase.com/optimizations/latency/speed-optimization)
- [Enterprise security](https://docs.browserbase.com/account/enterprise/security), [zero data retention](https://docs.browserbase.com/account/enterprise/zero-data-retention)
- [browserbench, by Steel](https://github.com/steel-dev/browserbench)
- [`browse` on npm](https://registry.npmjs.org/browse)
