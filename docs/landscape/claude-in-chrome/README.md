# Claude in Chrome

## In short

- **What it is.** A Chrome extension from Anthropic. Claude reads, clicks, types and opens pages in the user's own browser, with the user's own sign-ins. It is used from three places: the Chrome side panel, Claude Cowork and Claude Code ([get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome)).
- **Status.** Generally available since the post of 26 August 2026 ([announcement](https://claude.com/resources/articles/claude-in-chrome-generally-available)). The Claude Code release notes already said so for version 2.1.198 of 1 July 2026 ([changelog](https://code.claude.com/docs/en/changelog)).
- **Licence.** A closed product. Claude Code is under Anthropic's commercial or consumer terms ([legal](https://code.claude.com/docs/en/legal-and-compliance)).
- **Price.** Included in paid plans: Pro, Max, Ultra, Team and Enterprise ([permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions)). Pro is $20 a month, or $17 when billed yearly ([pricing](https://claude.com/pricing)). Browser work counts against the same plan limits and uses more of them than chat ([troubleshooting](https://support.claude.com/en/articles/12902405-claude-in-chrome-troubleshooting)).
- **Version read.** Extension 1.0.125, updated 28 December 2026 ([Chrome Web Store](https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn)). Claude Code 2.1.358 of 24 December 2026 ([changelog](https://code.claude.com/docs/en/changelog)). Date read: 2026-12-29.

## How it works

**The parts**

1. **The extension** runs in the browser. It asks for the `debugger` permission, which "allows Claude to actually control your browser" (click, type, take screenshots). It uses `scripting` to read page text, `tabGroups` to keep Claude's tabs apart, and `nativeMessaging` to connect to Claude Desktop and Claude Code ([get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome)).
2. **A native messaging host** on the computer. Claude Code writes a small configuration file, `com.anthropic.claude_code_browser_extension.json`, into the folder of each browser. Chrome reads it when it starts ([Chrome page](https://code.claude.com/docs/en/chrome)).
3. **A bridge on Anthropic's servers**, `wss://bridge.claudeusercontent.com`. Anthropic calls it the "extension WebSocket bridge" ([network settings](https://code.claude.com/docs/en/network-config)). Claude Desktop uses the same one ([admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls)).
4. **A built-in MCP server** in Claude Code, named `claude-in-chrome`. MCP is the protocol through which an agent gets tools. The user sees the tool list with `/mcp` ([Chrome page](https://code.claude.com/docs/en/chrome)).

**The path of one action**

1. The model calls a tool whose name starts with `mcp__claude-in-chrome__`.
2. Claude Code checks its own permission rules. Since version 2.1.251 every browser action goes through them ([changelog](https://code.claude.com/docs/en/changelog)). In auto mode a safety classifier also decides ([Chrome page](https://code.claude.com/docs/en/chrome)).
3. The call goes to the extension. If Claude Code cannot reach the bridge, the tools answer "No browsers are connected", even with Chrome open ([Chrome page](https://code.claude.com/docs/en/chrome)). So the documented path depends on Anthropic's server. The extension and Claude Code must also be signed in to the same account and organization.
4. The extension acts on a tab in the tab group of that session, and the result goes back the same way.

Which messages use the local host and which use the bridge is not stated.

**What it can do.** Read pages, console messages and network requests; fill forms; upload files up to 10 MB in total; record a GIF; save a screenshot to disk; run several steps in one `browser_batch` call ([Chrome page](https://code.claude.com/docs/en/chrome), [changelog](https://code.claude.com/docs/en/changelog)).

**Browsers.** The two sets of pages disagree. The Claude Code page lists Chrome, Edge, Brave, Arc, Vivaldi and Opera ([Chrome page](https://code.claude.com/docs/en/chrome)). The help center says that other Chromium browsers are not supported ([get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome)).

## Sessions and sign-in

**One session.** Claude opens new tabs in a visible window and puts them in a tab group tied to the session. `/clear` closes the group. Leaving Claude Code closes it only if it holds nothing but empty tabs ([Chrome page](https://code.claude.com/docs/en/chrome)).

**Several browsers.** If more than one is connected, Claude asks the user to pick one. The user can change it with `/chrome` ([Chrome page](https://code.claude.com/docs/en/chrome)).

**Several sessions: the weak point.** Tab groups separate sessions inside one browser. The choice of browser is reported as shared by the whole account:

- One session that selects a browser silently moves every other session to it. The report is open and has steps to reproduce it ([issue 88057](https://github.com/anthropics/claude-code/issues/88057)).
- One user measured 244 of 5,561 page actions (4.4%) that ran while another session had moved the browser to the wrong profile. The same user says that after a failed selection the next call runs in another browser without a warning ([issue 88057](https://github.com/anthropics/claude-code/issues/88057)). This is a user's own measurement, not Anthropic's.
- Anthropic shipped a related fix in version 2.1.341 of 9 December 2026: "Fixed Claude in Chrome switching to another session's browser" ([changelog](https://code.claude.com/docs/en/changelog)). The issue was still open on 29 December. The measurement above was posted on 16 December without a Claude Code version, so it does not show whether the fix is complete.
- Users also report that parallel subagents of one session share one tab group and type into each other's tabs ([issue 15193](https://github.com/anthropics/claude-code/issues/15193)).
- After a short disconnect, Claude Code waits up to 6 seconds for the session's own browser before it picks another (2.1.319, [changelog](https://code.claude.com/docs/en/changelog)).

**Sign-in**

- Claude uses the sign-ins that the browser already has. In Claude Code it pauses at a login page or a CAPTCHA and asks the user to handle it ([Chrome page](https://code.claude.com/docs/en/chrome)).
- In chat and Cowork, Claude Desktop can show a secure sign-in form. The user types the password there and the browser fills it in, so it stays out of the chat. This does not work in Claude Code ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)).
- 1Password can fill a login after a biometric approval, so Claude never sees it. This is a beta on macOS ([get started](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome)).
- In chat and Cowork the user may let Claude try a CAPTCHA. The permission is limited in time and is off by default for organizations ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)).

## Safety

**Approval modes** in the extension and Claude Desktop ([permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions)):

| Mode | What happens |
| --- | --- |
| Manually approve | Claude asks before each action: allow all for this site, allow once, or deny |
| Automatically approve | A safety check reviews each action, blocks unsafe ones, and returns to asking after repeated blocks. Default in the Cowork side panel |
| Skip all approvals | No question and no automatic check |

**In Claude Code**, a question names the site and offers to allow it for the session. In auto mode, when the classifier approves a call, the extension can skip its own site check, unless a rule denies any site. In bypass mode most actions run without a question ([Chrome page](https://code.claude.com/docs/en/chrome)). By default auto mode blocks browser actions that could send page content, cookies or credentials to another site, and allows navigation to an address that the user named ([permission modes](https://code.claude.com/docs/en/permission-modes)).

**Always ask, in every mode:** permission settings, granting authorizations, sensitive input, permanent deletion. **Never:** purchases, new accounts, card or ID data, trades, downloads from untrusted sources, and instructions that come from emails or web content ([permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions)). The guide does not say which of these are enforced in code and which rest on the model.

**Administrator controls**

- An owner can turn the extension off, and can set an allowlist and a blocklist for the whole organization. "Block all sites" leaves only the allowlist. The list limits where Claude goes and acts, but a link or script on an allowed page can still reach a blocked site ([admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls)).
- `example.com` and `*.example.com` are separate entries. A wildcard for a whole ending such as `*.com` is ignored ([admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls)).
- A managed MCP file blocks Claude in Chrome in the terminal until an administrator sets `allowClaudeInChromeWithManagedMcp` on the device ([managed MCP](https://code.claude.com/docs/en/managed-mcp)).
- A project's own settings cannot turn the browser on, because a repository that you check out "must not be able to connect Claude to your browser" ([Chrome page](https://code.claude.com/docs/en/chrome)).

**Secrets.** Claude is designed not to see password fields, card data and one-time codes that the user types, but "detection won't catch everything" ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)). Uploads refuse files with credential names such as `.env`, `.pem` or anything under `.ssh`, files with several hard links, and files that the session may not read ([Chrome page](https://code.claude.com/docs/en/chrome)).

**Prompt injection.** There are three layers: model training, probes that scan what a page returns, and a classifier that compares each action with the user's request ([announcement](https://claude.com/resources/articles/claude-in-chrome-generally-available)). All results below are Anthropic's own. The tests differ, so the rows cannot be compared with each other.

| When | Test | Result |
| --- | --- | --- |
| Pilot, 2025 | 123 cases, 29 scenarios | 23.6% without mitigations, 11.2% with them ([pilot](https://claude.com/resources/articles/claude-for-chrome)) |
| November 2025 | Adaptive attacker, 100 attempts per environment | About 1% for Opus 4.5 with safeguards ([research post](https://www.anthropic.com/research/prompt-injection-defenses)) |
| August 2026 | Stronger attacks by professional red-teamers | Opus 5: 3.8% without safeguards, 0% with probes and classifier. Fable 5: 0.3% with both ([announcement](https://claude.com/resources/articles/claude-in-chrome-generally-available)) |
| Opus 5.5 system card | 110 environments, 10 attempts each, run in Cowork | Opus 5.5: 0.09% without safeguards. Every tested model: 0% with auto mode ([system card, section 5.2.2.3](https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf)) |

Anthropic says that the risk "is not zero". It advises a separate browser profile without sensitive accounts, and advises against use for finance, health and legal matters ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)).

**Site rules and pacing.** The user is responsible for "respecting third-party website terms of service, including any restrictions on automated access" ([safety guide](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)). No page read describes a limit on the rate of actions.

## Speed and tokens

Anthropic publishes no token count and no latency for this extension in the pages read. What it does say:

- Keeping Chrome on by default "increases context usage since the browser tools and their instructions stay loaded". The advice is to leave it off and use `--chrome` when needed ([Chrome page](https://code.claude.com/docs/en/chrome)).
- Tool search, on by default, loads only tool names and server instructions at the start. The full definitions load when Claude needs them ([MCP page](https://code.claude.com/docs/en/mcp)).
- Since 2.1.172 the browser tools load in one call instead of one call for each tool. Since 2.1.302 the Chrome instructions sit where new conversations can read them from the shared prompt cache ([changelog](https://code.claude.com/docs/en/changelog)).
- For console messages, ask for a pattern and not for everything ([Chrome page](https://code.claude.com/docs/en/chrome)).
- `browser_batch` has 150 seconds to answer, up from 60 and then 90, "so fewer finished results are lost" ([changelog](https://code.claude.com/docs/en/changelog)).

Measured by users, not by Anthropic:

- The server instructions of Claude in Chrome and computer use together cost 1.7k tokens in a session that used neither ([issue 102333](https://github.com/anthropics/claude-code/issues/102333)).
- Screenshots stay in the conversation and are sent again on each turn. A user resumed a session with 18 screenshots, and five calls used 17% of a five-hour Max limit ([issue 27869](https://github.com/anthropics/claude-code/issues/27869), February 2026, closed).

As a comparison, the default definition of Anthropic's separate browser tool for the API costs about 6,600 tokens. See [claude-computer-use](../claude-computer-use/README.md).

## What to take from it

**Build**

1. **Bind the browser, profile and tab to the session, and send them with every command.** If the target is gone, fail. Never fall back to another browser. The reports above show what a shared "current browser" does: actions land in the wrong account.
2. **Return the target in every answer.** A session cannot see that it was moved if the answer does not name the browser and the profile.
3. **Give each subagent its own tab.** One tab group for each session is not enough when a session runs agents in parallel.
4. **After a lost connection, read the page before repeating an action.** Claude Code added this in 2.1.319. A repeated "send" or "pay" is worse than a stopped task.
5. **Do not let a repository turn the browser on.** Accept that setting only from the user or an administrator.
6. **Keep a short list that always asks and a list that is always refused,** whatever the mode. Enforce both in code.
7. **Refuse uploads by path:** credential names, hard links, and files that the agent may not read.
8. **Hand over at a login or CAPTCHA,** and continue when the user says so.
9. **Stay local.** chrome-control needs no server between the agent and the browser. That removes one cause of failure, and page content does not pass through a relay.
10. **Load little at the start.** A command-line tool with one short skill avoids tool definitions in each session.

**Avoid**

- Names such as "Browser 1" and "Browser 2". Anthropic had to add the computer's name later (2.1.285).
- Trusting an address list alone. A click or a redirect can leave the list, so check the address again after each action.
- Keeping screenshots in the conversation. Prefer text, and write images to a file.
- A mode that drops both the question and the automatic check.

## Not verified

- Which messages use the local native host and which use the bridge, and whether a purely local path exists.
- Whether 2.1.341 fully solves the mixing of sessions between browsers.
- The complete tool list with parameters. The docs name only some tools and point to `/mcp`.
- The current token cost of the tool definitions, and the latency of one action.
- Whether each forbidden action is blocked by code or only by the model's training.
- How the tools handle frames and shadow DOM.
- Whether Brave, Arc, Vivaldi and Opera are officially supported, because Anthropic's pages disagree.
- Injection results for Opus 5.6. No system card for it was found.
- The user reports on GitHub were read but not reproduced.

**Changes since the notes of 2026-11-14:** the side panel now runs as a Cowork session on most plans. Recording a workflow and shortcuts remain only in the older side panel. Claude Code no longer has the shortcut tools. A user may now let Claude try a CAPTCHA outside Claude Code.

## Sources

All read on 2026-12-29.

- [Use Claude Code with Chrome](https://code.claude.com/docs/en/chrome)
- [Claude Code changelog](https://code.claude.com/docs/en/changelog)
- [Network settings](https://code.claude.com/docs/en/network-config)
- [Permission modes](https://code.claude.com/docs/en/permission-modes)
- [Managed MCP](https://code.claude.com/docs/en/managed-mcp)
- [MCP and tool search](https://code.claude.com/docs/en/mcp)
- [Monitoring](https://code.claude.com/docs/en/monitoring-usage)
- [Environment variables](https://code.claude.com/docs/en/env-vars)
- [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)
- [Permissions guide](https://support.claude.com/en/articles/12902446-manage-claude-in-chrome-permissions)
- [Use Claude in Chrome safely](https://support.claude.com/en/articles/12902428-use-claude-in-chrome-safely)
- [Admin controls](https://support.claude.com/en/articles/13065128-claude-in-chrome-admin-controls)
- [Get started with Claude in Chrome](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome)
- [Troubleshooting](https://support.claude.com/en/articles/12902405-claude-in-chrome-troubleshooting)
- [Schedule recurring tasks](https://claude.com/docs/cowork/scheduled-tasks)
- [Announcement of general availability](https://claude.com/resources/articles/claude-in-chrome-generally-available)
- [Pilot announcement](https://claude.com/resources/articles/claude-for-chrome)
- [Prompt injection defenses](https://www.anthropic.com/research/prompt-injection-defenses)
- [Claude Opus 5.5 system card](https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf)
- [Chrome Web Store listing](https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn)
- [Pricing](https://claude.com/pricing)
- GitHub issues [88057](https://github.com/anthropics/claude-code/issues/88057), [15193](https://github.com/anthropics/claude-code/issues/15193), [102333](https://github.com/anthropics/claude-code/issues/102333), [27869](https://github.com/anthropics/claude-code/issues/27869)
