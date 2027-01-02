# Claude computer use, the browser use tool and the built-in browser

## In short

This folder covers four related things from Anthropic. They are easy to confuse:

| Name here | What it is | Who runs the actions |
| --- | --- | --- |
| **Computer tool** (API) | `computer_toolset_20260801`: 17 tools for screenshots, mouse and keyboard ([docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)) | The developer's own program |
| **Browser tool** (API) | `browser_toolset_20260801`: 31 tools for web pages, 27 of them on by default ([docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)) | The developer's own program |
| **Desktop control** | Claude uses the apps on the user's own computer, from the Claude app or Claude Code ([help center](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork)) | Claude Desktop or Claude Code |
| **Built-in browser** | A browser pane in the Claude desktop app, with its own profile ([Desktop page](https://code.claude.com/docs/en/desktop)) | Claude Desktop |

- **Licence.** Closed products. Anthropic's small example browser driver is public, under the MIT licence, and "isn't production code" ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool), [repository](https://github.com/anthropics/claude-quickstarts/tree/main/browser-toolset)).
- **Price.** The API tools cost normal tokens ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)). Desktop control is part of Pro, Max and Ultra, and in beta for Team and Enterprise ([CLI page](https://code.claude.com/docs/en/computer-use)).
- **Version read.** The two toolsets dated 2026-08-01, Claude Code 2.1.358 ([changelog](https://code.claude.com/docs/en/changelog)). Date read: 2026-12-29.

## How it works

**The API tools.** Nothing runs on Anthropic's side. One action takes this path ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)):

1. The program sends the task and one `tools` entry to the API.
2. Claude answers with one or more calls, for example `left_click`, `type`, `key`.
3. The program runs them in order against its own browser. At the first failure it stops, and answers every later call with "Not executed: an earlier action in this turn failed."
4. The program returns the results, and Claude continues.

**How the browser tool sees a page.** `read_page` returns the accessibility tree as text, with a reference such as `[ref_2]` on each element. A filter gives only the interactive elements. A depth limit or a reference narrows the read to one part. The documented output limit is 50,000 characters. `find` returns up to 20 matches for a description. `get_page_text` returns the visible text ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).

**How it acts.** By reference or by a point on the page. A reference is valid until the tab navigates or the page changes much. An old reference must give an error that tells Claude to read the page again. Points are for content that the tree does not describe, such as a canvas or some frames ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).

**How it tracks tabs.** The program reports the full list of tabs in a `browser_state` block when something changed. The API turns it into a short text and does not repeat an unchanged state. Downloads are reported as started, completed or failed ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).

**The SDK.** The Python and TypeScript SDKs (beta) run this loop. The developer supplies the browser and the driver. Browser Use, Browserbase, Daytona and E2B publish drivers ([SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)).

**Desktop control.** In Claude Code it is a built-in MCP server named `computer-use`, off until the user turns it on. On macOS it needs the Accessibility and Screen Recording permissions. Claude uses it last: first a connector, then the shell, then a browser tool, then the screen ([CLI page](https://code.claude.com/docs/en/computer-use)). **Browsers are view only:** Claude can see them but cannot click or type in them. This steers web work to the browser tools ([Desktop page](https://code.claude.com/docs/en/desktop)).

**The built-in browser** opens pages in tabs beside the conversation. Claude reads and acts on them with the same tools that it uses to check the user's own app ([Desktop page](https://code.claude.com/docs/en/desktop)).

## Sessions and sign-in

- **API tools.** The program owns the sessions. Anthropic advises one container or virtual machine for each session, with a fresh profile that is not signed in to anything sensitive ([SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)).
- **Desktop control: one session at a time.** A session takes a lock at its first action and keeps it until it exits, not until the task ends. A second session gets an error that names the holder. The lock is released if the holder crashed ([CLI page](https://code.claude.com/docs/en/computer-use)).
- **Background work.** On macOS 15 or later, with Claude Code 2.1.340 or later, Claude works in background windows and the user keeps the Mac. It asks before it takes the full screen ([CLI page](https://code.claude.com/docs/en/computer-use)). It does not take the pointer or keyboard, and it generally waits while the user types ([help center](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork)).
- **Built-in browser.** Its profile is separate from the user's browser. Sign-ins stay between sessions. The user can import cookies site by site from Chrome, Edge, Brave, Chromium or Firefox. Bank, email and sign-in provider sites are labelled, but every site starts selected ([built-in browser](https://claude.com/docs/cowork/built-in-browser)).
- **Sign-in help.** In chat and Cowork, a secure form takes the password and is designed to keep it out of the chat. A one-time code that Claude finds in a connected app needs the user's approval, but it stays in the chat ([built-in browser](https://claude.com/docs/cowork/built-in-browser)). The form does not work in Claude Code ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)).
- **CAPTCHA.** The user can finish the check, dismiss it, or let Claude try for a limited time ([built-in browser](https://claude.com/docs/cowork/built-in-browser)).

## Safety

**API tools: the developer must build the limits.** The API does not filter the addresses that Claude opens. Anthropic lists six steps ([SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)):

1. An address policy for each `navigate` call. Without one, the SDK checks nothing.
2. The same rules on each request of the page. A click, a form or a redirect does not pass through `navigate`.
3. Network rules outside the browser.
4. Separate folders for uploads and downloads. Otherwise each file that a page downloads could be uploaded again.
5. A `confirm` function that approves or refuses a call.
6. An isolated machine for each session.

JavaScript, file upload, console and network reading are off by default. The first two let a hostile page do more. The other two bring text into the conversation that the page controls, often with secrets in it ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)). The driver must refuse `javascript:` and `file:` addresses, because a `javascript:` address runs code even when the JavaScript tool is off ([SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)).

**A known gap in approvals.** For a click on the desktop, `confirm` gets the point but not the screen, so it cannot tell what the click does. In the browser, the page can change between the last report and the call ([SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)).

**Desktop control.** The user approves each app. Three levels are fixed by the kind of app: view only (browsers, trading), click only (terminals, code editors), full (most others) ([Desktop page](https://code.claude.com/docs/en/desktop)). An approval ends after 2 hours without use and after 24 hours at most ([help center](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork)). The terminal is left out of screenshots, and `Esc` stops Claude ([CLI page](https://code.claude.com/docs/en/computer-use)).

**Built-in browser.** A card asks before a new external site: allow once, for this session (24 hours at most), or always. On financial, high-risk and internal company sites Claude may ask even in auto and bypass modes. Claude does not buy, create accounts or pass a CAPTCHA without the user's input. It follows the same organization site lists as Claude in Chrome. An administrator can turn off Claude's tools on external pages, or all external browsing ([Desktop page](https://code.claude.com/docs/en/desktop)).

**Prompt injection.** Classifiers scan what both API tools return and steer Claude to check whether an instruction really came from the user. They are on by default ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)). Page reads should come from what the page shows, not from its raw source, so that hidden text does not reach Claude ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)). Anthropic's own results for computer use, with 14 scenarios and 200 attempts each ([Opus 5.5 system card, section 5.2.2.2](https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf)):

| Model, with thinking | Attacks that worked, no safeguards | With probes |
| --- | --- | --- |
| Opus 5.5 | 0.07% | 0.04% |
| Opus 5 | 0.29% | 0.18% |
| Sonnet 5 | 2.25% | 1.46% |

The results for browser use are in [claude-in-chrome](../claude-in-chrome/README.md).

**Site rules and pacing.** The user must follow each site's terms, "including any limits on automated access" ([built-in browser](https://claude.com/docs/cowork/built-in-browser)). No limit on the rate of actions is described.

## Speed and tokens

All numbers are Anthropic's own.

| Item | Tokens | Source |
| --- | --- | --- |
| Browser tool, default definition | about 6,600 per request | [browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) |
| Its four optional tools | about 880 more | [browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) |
| Computer tool, default definition | about 4,500 per request | [computer tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) |
| One screenshot | roughly 1,000 to 1,800 | [computer tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) |
| 1920x1080 image, newer models at full size | 2,691 | [vision](https://platform.claude.com/docs/en/build-with-claude/vision) |
| 1000x1000 image | 1,296 | [vision](https://platform.claude.com/docs/en/build-with-claude/vision) |

**How to reduce it**

- Read the tree before a screenshot. A tree read of a typical page "often costs fewer input tokens than a screenshot", and gives references to act on ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).
- Turn off tools that are not needed, or load them on demand ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).
- Put several actions in one turn, and look only at the end ([browser tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)).
- Remove old screenshots in groups, not one by one, because each removal breaks the prompt cache. A suggested start is to keep three and remove every 25 turns. On newer models that keep their thinking, use compaction instead ([computer tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)).

**Speed.** No time for one action is published. Anthropic calls desktop control "the broadest and slowest" way to work ([CLI page](https://code.claude.com/docs/en/computer-use)). It says that the injection classifiers run in parallel and add "approximately zero additional latency" ([best practices](https://claude.com/resources/articles/best-practices-for-computer-and-browser-use-with-claude)).

## What to take from it

**Build**

1. **References from the accessibility tree.** This is Anthropic's preferred way to act, and it fits chrome-control's main engine. Never renumber a reference before the page navigates. For an old one, answer with an error that says "read the page again".
2. **Narrow reads:** interactive elements only, one part of the page, a depth limit, a hard size limit, and a line that says when the output was cut.
3. **Steps in one call that stop at the first failure,** with a clear "not executed" for each later step. This saves round trips and does not hide what ran.
4. **Report side effects with the result:** new tab, changed address, download. Report them once and only when they changed. The agent then needs no extra call.
5. **Check the address after each action, not only on open.** A click or a redirect goes around a check on `navigate`.
6. **Show the approver what will happen:** the control's label, the page address and the input, with odd characters escaped. Read the control again just before the press, because the page can change after the approval.
7. **Keep risky functions off by default:** scripts, uploads, console and network. Mask secrets in network output.
8. **Keep upload and download folders apart.**
9. **Let approvals expire:** after a time without use, and after a day at most.
10. **A lock that names its holder and ends when the process dies.** Use it for one window or tab, not for the whole computer.

**Avoid**

- One lock for the whole machine that is held until the session exits. It rules out several sessions, which is a priority of chrome-control.
- Screenshots as the main way to read. They cost more and give no references.
- Cookie import with every site selected. If chrome-control copies sign-ins, start with none selected.
- Fixed waits. Anthropic's example waits half a second after a click ([computer tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)). Waiting until the page is quiet is faster and safer.

**A point for the design.** Anthropic's own desktop control uses macOS Accessibility and works in the background, but refuses to act in browsers. chrome-control does act in browsers in this way. So it cannot rely on the limits that Anthropic puts in its browser tools, and must bring its own site list, approvals and refusals.

## Not verified

- The names and the token cost of the tools in desktop control and the built-in browser. The pages read do not list them.
- Whether several sessions share one profile in the Code tab's browser pane, and how their tabs are kept apart.
- How desktop control sends input in the background, and whether it reads the accessibility tree or only screenshots.
- The time of one action, for any of the four.
- How Claude could accept or answer a page's alert or confirm. The SDK only reports a dialog that the driver dismissed.
- Injection results for Opus 5.6. No system card for it was found.
- The partner drivers were not read.

## Sources

All read on 2026-12-29.

- [Browser use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)
- [Computer use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)
- [Browser and computer use with the SDK toolsets](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)
- [Vision: image size and tokens](https://platform.claude.com/docs/en/build-with-claude/vision)
- [Computer use from the CLI](https://code.claude.com/docs/en/computer-use)
- [Claude Code Desktop](https://code.claude.com/docs/en/desktop)
- [Claude Code changelog](https://code.claude.com/docs/en/changelog)
- [Let Claude use your computer](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork)
- [Use the built-in browser](https://claude.com/docs/cowork/built-in-browser)
- [Use the built-in browser, help center](https://support.claude.com/en/articles/16607400-use-the-built-in-browser-in-claude-cowork)
- [Set up browser use for Team and Enterprise](https://support.claude.com/en/articles/16635803-set-up-browser-use-in-claude-cowork-for-team-and-enterprise-plans)
- [Use Claude in Chrome safely](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)
- [Schedule recurring tasks](https://claude.com/docs/cowork/scheduled-tasks)
- [Best practices for computer and browser use](https://claude.com/resources/articles/best-practices-for-computer-and-browser-use-with-claude)
- [Claude Opus 5.5 system card](https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf)
- [Example browser driver](https://github.com/anthropics/claude-quickstarts/tree/main/browser-toolset) (licence and file list only)
