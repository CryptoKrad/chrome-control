# Comet

## In short

- **Present status: active.** Perplexity still offers Comet for download on Mac, Windows, iOS and Android, with no notice of an end or a new name ([Comet page](https://www.perplexity.ai/comet)). The agent in Comet for iOS is reported as switched off during a lawsuit ([The Fashion Law](https://www.thefashionlaw.com/amazon-v-perplexity-a-court-weighs-retailers-right-to-restrict-ai-agents/)).
- **What it is.** A web browser from Perplexity, built on Chromium, the engine of Chrome. An assistant in a sidebar reads pages and acts on them ([Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md)).
- **Another product of the same company.** Perplexity's changelog for late 2026 does not mention Comet. It speaks of "Computer", and on 24 November 2026 of bringing Computer into Chrome with an extension ([changelog](https://www.perplexity.ai/changelog)). What this means for Comet's future is not stated.
- **Licence and price.** A closed product. The browser is free. Comet Enterprise is a separate offer ([Comet page](https://www.perplexity.ai/comet)).
- **Version read.** Not verified: no page that we read gives a current version number. Date read: 2026-12-29.

Perplexity's pages do not load as plain text, so we read them through a summarising reader. We describe them and quote little.

## How it works

**The parts.** Trail of Bits, a security company that Perplexity hired, describes two zones: the user's computer, with the browser profile and cookies, and Perplexity's servers, which run the chat and the agent sessions. The assistant's tools fetch addresses, control the browser, and search the history ([Trail of Bits](https://blog.trailofbits.com/2026/02/20/using-threat-modeling-and-prompt-injection-to-audit-comet/)).

**The path of one action.** The model runs on Perplexity's servers and asks for a tool. On a desktop computer, the browser carries it out on the user's own machine. A court found that on the desktop Perplexity's servers "do not communicate directly with Amazon's servers". On iOS, Amazon alleges, Perplexity's servers connect to Amazon directly ([The Fashion Law](https://www.thefashionlaw.com/amazon-v-perplexity-a-court-weighs-retailers-right-to-restrict-ai-agents/)).

**Which protocol** connects the servers and the browser was not verified.

## Sessions and sign-in

- The assistant works in the user's own browser session, with the user's sign-ins. That is why the attacks below could reach Gmail.
- **On a sign-in page** the assistant pauses and asks for permission, because signing in counts as an important action ([control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control), 14 November 2025).
- No logged-out mode for the agent was found.
- How several agents share the browser was not verified.

## Safety

**Asking before an action**
- At the start of a task, the user chooses: browse it myself, allow the assistant once, or let it browse whenever it can help ([control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control)).
- It asks before it sends an email or a message, changes the calendar, completes a purchase, or gives personal details that it was not given. It does so "regardless of whether our systems detect suspicious activity" ([safety post](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet), 22 October 2025).
- An independent index from MIT is less positive. Its reviewer did not meet a single request for approval ([AI Agent Index 2025](https://aiagentindex.mit.edu/2025/comet)). Its sources were saved in February 2026.

**Limits by an administrator.** For companies, each domain gets one of three levels: *Browser Control*, *Read Only*, or *No Access*. A domain's level wins over the general setting. An administrator can also remove the "Always Allow" choice from the users ([assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions)).

**Watching and stopping.** The sidebar shows each step and where the assistant clicks, with buttons to stop it or guide it ([control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control)). The MIT index says that a user can stop it, but cannot take over while it works.

**Defence against prompt injection.** The [safety post](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet) names four layers:
1. A classifier checks all new content before the assistant acts.
2. The prompt marks outside content as untrusted, and the user's request is checked again when a tool is chosen.
3. The user confirms sensitive actions.
4. A notice says what was blocked, and why.

**Published attacks**

| Date | Finding | The vendor's answer |
|---|---|---|
| April 2025, published February 2026 | Four techniques, each used to send the user's Gmail to an attacker when the user asked for a page summary. One used a fake CAPTCHA page ([Trail of Bits](https://blog.trailofbits.com/2026/02/20/using-threat-modeling-and-prompt-injection-to-audit-comet/)) | Closed before launch, says Perplexity in the same article |
| July 2025 | Hidden text in a page was followed as a command ([Brave](https://brave.com/blog/comet-prompt-injection/)) | A first fix was incomplete. Brave later wrote that the problem was still not fully solved |
| October 2025 | Nearly invisible text in a screenshot was followed ([Brave](https://brave.com/blog/unseeable-prompt-injections/)) | Not verified |
| Reported October 2025, published March 2026 | A calendar invitation made the agent read local files and send them out ([Zenity](https://labs.zenity.io/post/perplexedbrowser-perplexity-s-agent-browser-can-leak-your-personal-pc-local-files)) | The agent can no longer open `file://` addresses. The first fix was avoided with `view-source:file://`; the second was confirmed on 13 February 2026 |
| March 2026 | The agent was led into the user's open 1Password session ([SiliconANGLE](https://siliconangle.com/2026/03/03/zenity-warns-inherent-security-risks-agentic-browsers-perplexity-comet-findings/)) | Stricter confirmation, and a control to switch the agent off on chosen sites |

**The lawsuit with Amazon.** This is the most useful case on agents in a user's browser.
- In August 2026 a United States appeals court cancelled an order against Comet. It said that the assistant "is a tool, not a person", and that the users operate it, not Perplexity ([EFF](https://www.eff.org/deeplinks/2026/08/appeals-court-agrees-eff-building-web-browser-doesnt-violate-cfaa)).
- On 30 November 2026 the lower court dismissed the federal claim for the desktop browser and let it continue for iOS, where the company's own servers are said to connect. A claim about interference with Amazon's customer contracts also continues ([The Fashion Law](https://www.thefashionlaw.com/amazon-v-perplexity-a-court-weighs-retailers-right-to-restrict-ai-agents/)).
- The appeals court did not decide whether Amazon's own rules bind its customers ([The Fashion Law, second article](https://www.thefashionlaw.com/amazons-ai-shopping-battle-puts-website-terms-to-the-test/)). So a user can still lose an account.

**Site rules and pacing.** No statement by Perplexity on pacing was found. Amazon says that Comet's agent appeared as a normal Chrome browser ([Engadget](https://www.engadget.com/2230471/perplexity-has-successfully-overturned-amazons-injunction-on-its-ai-shopping-bot/)).

**Records.** Companies above a certain size get audit logs ([Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md)). The separate telemetry lists devices and versions, not the agent's actions ([telemetry](https://www.perplexity.ai/help-center/en/articles/13617928-comet-telemetry.md)).

## Speed and tokens

No numbers for agent speed or tokens were found in the pages read.

## What to take from it

**Build**
1. **Three levels for each domain: control, read only, no access.** One list then covers "may read but not click", which a simple allowlist cannot say. A domain's level must win over the general setting.
2. **An administrator can remove "always allow".** The person at the keyboard should not be able to switch off the question for the whole team.
3. **Hard limits in code for whole kinds of address.** Refuse `file:`, `view-source:`, `chrome:` and similar for the agent. Allow only `http` and `https`, and do not list the bad ones: the first fix of Comet failed because a prefix was missed. Check again after each redirect, because the attack used one. Treat `localhost` as a site that needs its own permission.
4. **Password managers are a no-access zone by default,** both the web page and the extension window.
5. **Confirm risky actions always,** not only when something looks suspicious.
6. **Say what was blocked and why.**
7. **Run on the user's own computer.** The court's reasoning turned on this. It is a point in favour of chrome-control's design. It does not remove the site's own rules.

**Avoid**
1. **Reading a page with the power to act.** A page summary needed no access to Gmail, but the agent had it. Give a reading task read-only rights.
2. **Open movement between sites.** Most attacks in the table took data from one place and sent it to another address. A limit to the domains of the task stops most of them.
3. **Text in an image is not safer than text in a page.** Mark both as untrusted.
4. **Calling a fix finished after one test.** Two of these fixes were avoided or found incomplete soon after.

## Not verified

- The current version, and Comet's plans for 2027.
- What changed in Comet's agent in the second half of 2026.
- Whether a normal user can block single sites for the assistant.
- Whether Comet can hand over at a CAPTCHA or a code.
- The court documents. We read reports about them.
- What the audit logs record about each action of the agent.

## Sources

All read on 2026-12-29.

- [Comet page](https://www.perplexity.ai/comet)
- [Perplexity changelog](https://www.perplexity.ai/changelog)
- [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md)
- [Managing Comet Assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions)
- [Comet policies and controls](https://www.perplexity.ai/help-center/en/articles/13529668-comet-policies-and-controls.md), first part only
- [Comet telemetry](https://www.perplexity.ai/help-center/en/articles/13617928-comet-telemetry.md)
- [Comet Assistant puts you in control](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control)
- [Mitigating prompt injection in Comet](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet)
- [Trail of Bits audit](https://blog.trailofbits.com/2026/02/20/using-threat-modeling-and-prompt-injection-to-audit-comet/)
- [Brave, first finding](https://brave.com/blog/comet-prompt-injection/) and [second finding](https://brave.com/blog/unseeable-prompt-injections/)
- [Zenity on local files](https://labs.zenity.io/post/perplexedbrowser-perplexity-s-agent-browser-can-leak-your-personal-pc-local-files)
- [SiliconANGLE on Zenity](https://siliconangle.com/2026/03/03/zenity-warns-inherent-security-risks-agentic-browsers-perplexity-comet-findings/)
- [Notebookcheck on Zenity at Black Hat 2026](https://www.notebookcheck.net/Claude-Gemini-Comet-five-AI-browsers-hijacked-by-a-single-email.1362568.0.html)
- [AI Agent Index 2025, MIT](https://aiagentindex.mit.edu/2025/comet)
- [EFF on the appeal](https://www.eff.org/deeplinks/2026/08/appeals-court-agrees-eff-building-web-browser-doesnt-violate-cfaa)
- [Engadget on the appeal](https://www.engadget.com/2230471/perplexity-has-successfully-overturned-amazons-injunction-on-its-ai-shopping-bot/)
- [The Fashion Law on the November order](https://www.thefashionlaw.com/amazon-v-perplexity-a-court-weighs-retailers-right-to-restrict-ai-agents/) and [on Amazon's terms](https://www.thefashionlaw.com/amazons-ai-shopping-battle-puts-website-terms-to-the-test/)
