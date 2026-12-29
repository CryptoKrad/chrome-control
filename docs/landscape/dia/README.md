# Dia

## In short

- **Present status: active.** The newest release is 1.63.0 for Mac, of 22 December 2026 ([changelog](https://www.diabrowser.com/changelog)). It is made by The Browser Company. Atlassian agreed to buy that company ([Atlassian](https://www.atlassian.com/blog/announcements/atlassian-acquires-the-browser-company)), and Dia now uses Atlassian accounts and servers ([security page](https://www.diabrowser.com/security)).
- **What it is.** A web browser built on Chromium, the engine of Chrome, with a chat that can read open tabs and connected apps such as Slack and Gmail. It is available for macOS and Windows ([Dia](https://www.diabrowser.com/)).
- **Its browser agent is new and thinly documented.** The feature is called Autopilot. It came with version 1.62.0 for Mac in December 2026: "Dia can fill forms, click through pages, and navigate the web for you" ([changelog](https://www.diabrowser.com/changelog)). We found no guide for it, so this file is short.
- **Licence and price.** A closed product. Paid plans cost $10 and $100 a month, and start with new Mac users ([plans](https://www.diabrowser.com/plans)).
- **Date read:** 2026-12-29.

## How it works

The chat sends the user's request and the page content through Atlassian's servers to a model from a provider such as Anthropic, OpenAI or Google ([security page](https://www.diabrowser.com/security)). How Autopilot sends its clicks to the page is not published.

## Sessions and sign-in

Dia is the user's own browser, so the user is signed in as usual. Passkeys from iCloud work ([changelog](https://www.diabrowser.com/changelog)). What Autopilot does on a sign-in page is not published, but the security page says that password fields are invisible to the agent. Company sign-in through an identity provider is supported for Dia itself ([security page](https://www.diabrowser.com/security)).

## Safety

The [security page](https://www.diabrowser.com/security) is the useful part. It says to assume that prompt injection will happen, and to limit the harm. The rules it states:

- A chat starts with no access to other tabs and no right to write. The user grants each.
- Text for a form or an email is shown first in a view that Dia controls. The user then decides.
- Irreversible actions are left to the user. A calendar event stays a draft until the user presses "Create".
- The agent sees only what the user saw and approved.
- The agent cannot go to another website by itself.
- "Web form fields like passwords and irreversible action buttons are invisible to the agentic system."
- Dia does not open addresses that the model wrote, and does not pass addresses to the model word for word, because both can carry data or instructions.

**A conflict.** The page says that agent mode cannot navigate to other websites. The December changelog says that Autopilot can "navigate the web for you". We could not find out which rules apply to Autopilot.

**The vendor's own limits.** The page admits that an injection can still change the answer or start a search that nobody asked for.

**Administrators** can switch off all AI features on chosen websites. No statement on pacing or on the rules of other sites was found.

**Outside tests.** LayerX reported that Dia stopped 46% of malicious pages, close to Chrome's 47% ([The Hacker News](https://thehackernews.com/2025/10/new-chatgpt-atlas-browser-exploit-lets.html)). No published attack on Dia's agent was found.

## Speed and tokens

No numbers were found.

## What to take from it

1. **Hide dangerous controls from the agent.** Leave password fields, and buttons such as Pay or Delete, out of the page text that the agent gets, or show them as "needs a person". The agent cannot press what it cannot name. This is stronger than a question, and it also saves tokens. The tool must then refuse a click by coordinates on the same place.
2. **Show the exact text before it is sent,** in a window of the tool and not in the page. The page cannot change what the user reads there.
3. **Fill, but do not submit.** Drafts are a safe default for messages, events and posts.
4. **Lock a session to the current site,** and ask when it must leave it.
5. **Treat addresses as untrusted in both directions.** Shorten or mark a long query string in the output. Ask before the agent opens an address that it built itself.
6. **Avoid a safety page that falls behind the product.** Here the two texts disagree. In chrome-control a test should check each promise.

## Not verified

- How Autopilot asks for permission, how a person watches or stops it, and what it does at a sign-in or a CAPTCHA.
- Whether the rules on the security page apply to Autopilot.
- Whether Autopilot exists on Windows.
- How "irreversible" buttons are recognised.

## Sources

All read on 2026-12-29.

- [Dia](https://www.diabrowser.com/)
- [Dia changelog](https://www.diabrowser.com/changelog)
- [Dia security page](https://www.diabrowser.com/security)
- [Dia plans](https://www.diabrowser.com/plans)
- [The Hacker News on LayerX](https://thehackernews.com/2025/10/new-chatgpt-atlas-browser-exploit-lets.html)
- [Atlassian on the purchase](https://www.atlassian.com/blog/announcements/atlassian-acquires-the-browser-company)
