# Lightpanda

## In short
Lightpanda is a new browser, written in the language Zig, for scripts and AI agents. It is not a version of Chrome. It loads a page and runs its JavaScript, but it does not draw the page on a screen. [README](https://github.com/lightpanda-io/browser) It is made by the company Lightpanda.

- Licence: AGPL-3.0. A commercial licence is also sold. Only behaviour is described here, and no code was copied. [Licensing](https://github.com/lightpanda-io/browser/blob/main/LICENSING.md), [pricing](https://lightpanda.io/pricing)
- Price: the program is free. The hosted service has a free plan with 10 browser hours a month, and a $19 plan with 300 hours, then $0.08 an hour. [Pricing](https://lightpanda.io/pricing)
- Version read: [1.0.11](https://github.com/lightpanda-io/browser/releases/tag/1.0.11) of 2026-12-25. The source was read at commit `0c81ef9` of 2026-12-29.
- Date read: 2026-12-29. Nothing was run.

It cannot replace the user's browser: it has no window and does not hold the user's sign-ins. It is useful to chrome-control for its published lessons on small outputs, on waiting, on pace, and on repeated runs without a model.

## How it works
**The parts.** One program has several ways in. [Best practices](https://lightpanda.io/blog/posts/best-practices-for-using-lightpanda)
- `fetch` prints one page as HTML, Markdown or a tree.
- `serve` accepts Puppeteer and Playwright over the Chrome DevTools Protocol (CDP), and also WebDriver. [README](https://github.com/lightpanda-io/browser)
- `mcp` is an MCP server.
- `agent` runs a language model inside the browser program.
- `run` repeats a saved script, called a PandaScript, without a model.

**What it leaves out.** It works out where the boxes of a page are, but it does not paint them. [What does Lightpanda see?](https://lightpanda.io/blog/posts/what-does-lightpanda-see) Its screenshot has no images, fonts or colours. [Browser tools](https://lightpanda.io/docs/reference/browser-tools) Frames and images are not loaded unless the user asks. [Common options](https://lightpanda.io/docs/reference/cli/common-options) WebGL is not provided. [MCP tools](https://lightpanda.io/docs/reference/mcp-tools)

**The path of one click over MCP:**
1. `tree` gives one line for each element, with its role, name, value and a number.
2. `click` takes a CSS selector or that number. A selector is preferred, because it still works in a later run.
3. The browser sends the event to the page directly. No screen position is needed.
4. The reply gives the address, the HTTP status and the title. [Browser tools](https://lightpanda.io/docs/reference/browser-tools)

**How page content is made smaller.** [Browser tools](https://lightpanda.io/docs/reference/browser-tools)
- `tree` is the first read of an unknown page. The tool text calls Markdown of the full page "the last resort".
- `maxBytes` limits the output. The tree does not simply cut the end. It keeps the important lines first: alerts, dialogs, invalid fields and the focused element, then controls, then text. Each gap says how many lines are missing and which number to ask for.
- `delta` returns only what changed since the last full tree. It returns the full tree when most of it changed.
- `extract` reads fields with CSS selectors. If no selector matches, it is an error, not an empty answer. [PandaScript](https://lightpanda.io/docs/usage/pandascript)
- Markdown can leave out menus, side columns and page footers. [Markdown and tree](https://lightpanda.io/docs/guides/markdown-axtree)

**How "ready" is decided.** `settled` is a wait that looks at who started each request. A request from a deeply nested timer, from an animation step or from a WebSocket message does not hold the page back. All other requests do. [waitUntil settled](https://lightpanda.io/blog/posts/wait-until-settled)

**Honest page status.** The answer starts with a note when the page is an error page or a bot check, or when frames were not loaded. It says "this is not the requested content". [MCP tools](https://lightpanda.io/docs/reference/mcp-tools)

**Saved scripts.** An agent session can be saved as a PandaScript, which is JavaScript with a few browser commands. It repeats without a model. Even a request in plain words, such as `/click the sign in button`, is saved as an exact selector. [Agent mode](https://lightpanda.io/docs/usage/agent)

## Sessions and sign-in
- Each CDP connection has one browser context and one page at a time. [Multi-client](https://lightpanda.io/blog/posts/how-we-built-multiclient) The limit is 16 connections by default. [serve](https://lightpanda.io/docs/reference/cli/serve)
- The MCP server over HTTP gives each client its own session. Two agents that send the same session id share a page. Over standard input there is one session. [README](https://github.com/lightpanda-io/browser)
- `--cookie` loads cookies from a file, and `--cookie-jar` saves them at the end. Without them, nothing is kept. [Common options](https://lightpanda.io/docs/reference/cli/common-options)
- `login` finds the fields and signs in. It types a password only into a password field, and only on an HTTPS page or on the same computer. The caller passes a name such as `$LP_PASSWORD`, and the browser puts in the value. The result does not contain it. `decideOnly` shows the chosen fields and types nothing. [Browser tools](https://lightpanda.io/docs/reference/browser-tools)
- No live view and no hand-over to a person were found. There is no window that a person could use.
- In the cloud, a CDP connection closes after 15 minutes, and an MCP session after 5 minutes without a request. [Limits](https://lightpanda.io/docs/run-on-lightpanda-cloud/limits-and-billing)

## Safety
**One browser for each task.** The vendor writes that an agent is at risk when it reads untrusted text, holds private data and can also act outside. Its answer is a new browser for each task with only the rights that the task needs. It also says that instructions to the model reduce the risk but cannot guarantee safety. [Browser security](https://lightpanda.io/blog/posts/browser-security-in-the-age-of-ai-agents)

**Limits.** Options can block address patterns, address ranges and private networks. [Common options](https://lightpanda.io/docs/reference/cli/common-options) These are block lists. A list of allowed sites was not found. `--tools` offers fewer tools, but the vendor says that it "is not a sandbox". [MCP](https://lightpanda.io/docs/usage/mcp)

**Secrets.** `$LP_` names are replaced inside the browser. When a session is saved, a value that came from such a name is turned back into the name. [PandaScript](https://lightpanda.io/docs/usage/pandascript) `getEnv` lists the names and never the values. [Browser tools](https://lightpanda.io/docs/reference/browser-tools)

**Site rules and pace.** This is the best advice of the three tools in this lane. [Best practices](https://lightpanda.io/blog/posts/best-practices-for-using-lightpanda)
- `--http-nav-delay` sets a pause between page loads on the same host. It is part of the browser, so that each script does not need its own. The vendor suggests to start with 1,000 ms. The default is 0, so it is off. `--http-nav-burst` lets a few loads pass first. [Common options](https://lightpanda.io/docs/reference/cli/common-options)
- Only page loads are slowed, not the files that a page needs.
- After status 429 or 503, the caller must wait. The pause does not cover this.
- `--obey-robots` follows `robots.txt`. It is off by default.
- The browser says who it is. It refuses a user agent text that contains "mozilla", so it cannot pretend to be Chrome or Safari.
- Use an API, a bulk download or a cache before you load pages.

**Records.** In agent mode, `--trace` writes one line for each step: the tool, its arguments, the time, the size of the result, the address and the status. Secret names are kept as names. The text of results is not written unless the user asks. [Agent options](https://lightpanda.io/docs/reference/cli/agent)

**Telemetry** is on by default. `LIGHTPANDA_DISABLE_TELEMETRY=true` turns it off. [README](https://github.com/lightpanda-io/browser)

## Speed and tokens
All numbers in this section come from Lightpanda itself. No independent measurement was found.

**Load and memory.** 933 pages of the vendor's own demo site, on an AWS m5.xlarge. [Benchmarks](https://lightpanda.io/docs/core-concepts/benchmarks)

| At the same time | Lightpanda | Headless Chrome |
|---|---|---|
| 1 | 51.7 s, 27 MB | 82.8 s, 1.3 GB |
| 25 | 4.8 s, 123 MB | 46.7 s, 2.0 GB |
| 100 | 5.2 s, 410 MB | 69.4 s, 4.2 GB |

The well-known "9x faster, 16x lighter" is the row for 25. With one page at a time, the difference in time is 1.6x. The README names another machine, m5.large, for the same headline numbers.

**One page, 100 times, from a local server:** 16 ms against 185 ms for Chrome 143. [Benchmarks](https://lightpanda.io/docs/core-concepts/benchmarks)

**Web standards.** It passes about 80% of the number of standard tests that Chrome passes. [Comparison of new browsers](https://lightpanda.io/blog/posts/benchmarking-ai-native-headless-browsers)

**When is a page ready?** 1,000 sites, each loaded once. "Complete" means that at least 95% of the final words were there. [waitUntil settled](https://lightpanda.io/blog/posts/wait-until-settled)

| Wait for | Complete | Median time |
|---|---|---|
| `load` | 63.5% | 1.3 s |
| `settled` | 85.8% | 1.9 s |
| `networkalmostidle` | 89.6% | 2.2 s |

**Which tools an agent gets matters more than the browser.** The vendor ran 33 tasks of AssistantBench and 53 of GAIA Level 1 with Claude Sonnet 4.6, once for each setup. It says that differences under 10 points are not reliable. [First benchmark](https://lightpanda.io/blog/posts/benchmarking-lightpanda-for-agents), [second benchmark](https://lightpanda.io/blog/posts/benchmarking-native-agent)

| Same Lightpanda browser | AssistantBench score | Tokens a turn | Time a turn |
|---|---|---|---|
| Lightpanda's first MCP tools, 34% of calls returned full Markdown | 0.424 | about 860 | 7.04 s |
| The tools of agent-browser, with small snapshots | 0.606 | about 660 | 4.82 s |
| Lightpanda's rebuilt tools, which read one part of a page | 0.697 | not published there | not published there |

With the rebuilt tools, the time for a GAIA task fell from 416 s to 219 s. The later results page gives other scores, for example 57.6% for agent-browser on AssistantBench with either browser. [Benchmarks](https://lightpanda.io/docs/core-concepts/benchmarks)

**A saved step against a model.** One sign-in on a local test page, five runs for each setup: 4.57 s with Claude Haiku 5.5, 0.36 s with a small decision model, and under 0.01 s as a saved script with no model. [Benchmarks](https://lightpanda.io/docs/core-concepts/benchmarks)

## What to take from it
**Build**
1. **A minimum time between page loads on the same host, inside the tool.** Reason: a rule in the tool holds for each agent and each step file. Agents that run at the same time must share one clock for each host, or several of them together are still too fast.
2. **Stop on 429 and 503.** Report it, and do not load that host again until the wait is over.
3. **A limit that keeps the important lines.** Alerts, dialogs, invalid fields and the focused element come first. Each gap says how much is missing and how to read it. Reason: a plain cut can hide the error message that the agent needs.
4. **Small reads as the normal case.** The vendor's own test shows that full-page Markdown on each turn made its agent slower and less successful.
5. **A settle rule that ignores background traffic.** Accessibility cannot see who started a request. The same idea still works on the text: ignore the parts that change all the time, such as clocks and adverts, and continue when the rest is still.
6. **Saved steps without a model.** Turn a label that a model chose into an exact step, and repeat it for no tokens. This supports the steps file that chrome-control already has.
7. **An error when nothing matches.** Do not return an empty result.
8. **Say that a page is an error page or a bot check** before the agent reads it as content.
9. **A log line with the size of each result.** It shows where the tokens go.
10. **A plain first step for public pages.** Tell the agent to use a light reader when no sign-in is needed, and to keep the user's browser for pages that need it.

**Avoid**
1. **Headline numbers from one good row.** Publish the row with one page too.
2. **Dialogs that close by themselves.** Lightpanda returns from `confirm` at once unless an answer was set before. [Source](https://github.com/lightpanda-io/browser/blob/0c81ef9/src/server/cdp/domains/lp.zig) In a signed-in browser the agent must see the question.
3. **Safe behaviour that is off by default.** The pause and `robots.txt` must be turned on by the user here.
4. **Cookie files on disk without encryption.** `--cookie-jar` writes JSON. Whoever reads the file has the sign-in.

**When it is the better choice than the user's own browser:** many public pages with text, no sign-in, and no need to see the design. When the page needs an account, exact layout, WebGL or a person, use a real browser. The vendor also says to use Chrome for a visual check. [What is Lightpanda](https://lightpanda.io/docs/core-concepts/what-is-lightpanda)

## Not verified
- All behaviour and all speed numbers. Nothing was run, and no measurement by an outside party was found.
- How many real sites work. The 80% is a share of standard tests, not of websites.
- Whether page text is marked as untrusted for the model. The pages read do not say it.
- Whether the MCP server keeps an audit log. `--trace` is documented for agent mode only.
- Whether the file from `--cookie-jar` has restricted access rights.
- Whether `--http-nav-delay` counts across several running copies of the program.

## Sources
All read on 2026-12-29.
- [Repository and README](https://github.com/lightpanda-io/browser), [release 1.0.11](https://github.com/lightpanda-io/browser/releases/tag/1.0.11), [licensing](https://github.com/lightpanda-io/browser/blob/main/LICENSING.md)
- [Source of the vendor's own CDP commands, for dialogs only](https://github.com/lightpanda-io/browser/blob/0c81ef9/src/server/cdp/domains/lp.zig)
- [What is Lightpanda](https://lightpanda.io/docs/core-concepts/what-is-lightpanda), [local or cloud](https://lightpanda.io/docs/core-concepts/local-vs-cloud), [benchmarks](https://lightpanda.io/docs/core-concepts/benchmarks)
- [Browser tools](https://lightpanda.io/docs/reference/browser-tools), [MCP tools](https://lightpanda.io/docs/reference/mcp-tools), [MCP](https://lightpanda.io/docs/usage/mcp)
- [Agent mode](https://lightpanda.io/docs/usage/agent), [agent options](https://lightpanda.io/docs/reference/cli/agent), [PandaScript](https://lightpanda.io/docs/usage/pandascript)
- [serve](https://lightpanda.io/docs/reference/cli/serve), [common options](https://lightpanda.io/docs/reference/cli/common-options), [system requirements](https://lightpanda.io/docs/run-locally/installation/system-requirements)
- [Markdown and tree](https://lightpanda.io/docs/guides/markdown-axtree)
- [Limits and billing](https://lightpanda.io/docs/run-on-lightpanda-cloud/limits-and-billing), [pricing](https://lightpanda.io/pricing)
- [What does Lightpanda see?](https://lightpanda.io/blog/posts/what-does-lightpanda-see), 2026-11-27
- [waitUntil settled](https://lightpanda.io/blog/posts/wait-until-settled)
- [Best practices](https://lightpanda.io/blog/posts/best-practices-for-using-lightpanda)
- [Comparison of new browsers](https://lightpanda.io/blog/posts/benchmarking-ai-native-headless-browsers), 2026-10-19
- [First agent benchmark](https://lightpanda.io/blog/posts/benchmarking-lightpanda-for-agents), 2026-06-03, and [second](https://lightpanda.io/blog/posts/benchmarking-native-agent), 2026-06-19
- [Browser security in the age of AI agents](https://lightpanda.io/blog/posts/browser-security-in-the-age-of-ai-agents), 2025-08-29
- [Multi-client](https://lightpanda.io/blog/posts/how-we-built-multiclient)
