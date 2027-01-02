# ChatGPT Atlas

## In short

- **Present status: stopped.** OpenAI says that Atlas "has been retired and no longer receives updates" ([OpenAI help](https://help.openai.com/en/articles/20001371-chatgpt-atlas-retirement)). The end was announced in July 2026 for 9 August 2026 ([MacRumors](https://www.macrumors.com/2026/07/10/openais-chatgpt-atlas-browser-shutting-down/)).
- **What it was.** A web browser from OpenAI for macOS, with ChatGPT in a sidebar and an "agent mode" that clicked and typed for the user. It opened on 21 October 2025 ([release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes)).
- **What replaced it.** Two things in the ChatGPT desktop app: a [built-in browser](https://help.openai.com/en/articles/20001277-using-the-built-in-browser-in-the-chatgpt-desktop-app) with its own profile, and a [browser extension](https://learn.chatgpt.com/docs/chrome-extension.md) for Chrome, Edge, Brave, Opera and Vivaldi. The extension does the same job as chrome-control, so this file covers it too.
- **Licence and price.** A closed product. The browser was free; agent mode was a preview for Plus, Pro and Business users ([launch post](https://openai.com/index/introducing-chatgpt-atlas/)).
- **Version read.** The newest entry in the archived release notes is build 1.2026.63.7 of 10 March 2026. Date read: 2026-12-29.

## How it works

**The parts of Atlas.** OpenAI built its own macOS interface and ran Chromium, the engine of Chrome, as a separate hidden process. It called this layer OWL ([OpenAI engineering post](https://openai.com/index/building-chatgpt-atlas/)).

**The path of one action**, from the same post:
1. The model gets one image of the page. Some menus, such as a `<select>` list, open in a separate small window. Atlas drew them back into the image at the right place, so that the model saw everything in one picture.
2. The model chooses an action.
3. The action goes "directly to the renderer, never through the privileged browser layer". So the agent could not trigger a browser shortcut by accident.

**What the agent could not do.** It could not run code in the browser, download files, install extensions, reach other apps or the file system, read saved passwords, or use autofill ([release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes)).

**The extension today.** It needs Chrome's permission for the page debugger, all sites, history, downloads, tab groups and native apps. The desktop app sends the task to the browser that the user names, for example `@Edge` ([extension guide](https://learn.chatgpt.com/docs/chrome-extension.md)). A developer mode, off until the user turns it on, gives the full Chrome DevTools Protocol ([browser guide](https://learn.chatgpt.com/docs/browser.md)).

## Sessions and sign-in

**Atlas**
- **Signed-in mode** used the user's own sessions.
- **Logged-out mode** started with no cookies. ChatGPT was not signed in anywhere "without your specific approval" ([release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes)). Each such session had its own store in memory, which was deleted at the end. Several could run at once, one in each tab, isolated from each other. OpenAI chose not to share the Incognito profile, because that "could leak state" ([engineering post](https://openai.com/index/building-chatgpt-atlas/)).
- **Clipboard.** The agent had its own, separate from the user's (release notes, archived).
- **History.** Pages that the agent visited were not added to the user's history (release notes, archived).

**The products of today**
- The built-in browser has its own profile. The extension uses the user's normal profile and its sign-ins ([built-in browser](https://help.openai.com/en/articles/20001277-using-the-built-in-browser-in-the-chatgpt-desktop-app)).
- **On a sign-in page** the built-in browser can "wait while you sign in". OpenAI's rule: "Enter credentials only in the browser, never in the chat" (same page).

## Safety

**Asking before an action**
- *Atlas.* ChatGPT was "trained to ask before taking many important actions" (release notes, archived). OpenAI gives a purchase and sending an email as examples ([hardening post](https://openai.com/index/hardening-atlas-against-prompt-injection/)). The word "trained" matters: the model decided when to ask.
- *Extension, site level.* By default it asks before each new website. The answers are Allow once, Allow for this site, Allow for all sites, and Decline. There is an allowlist and a blocklist, shared by all the browsers. Reading the browsing history has no "always allow" ([extension guide](https://learn.chatgpt.com/docs/chrome-extension.md)).
- *Built-in browser, action level.* It also asks before "submitting information, making a purchase, changing permissions, or deleting data". A site permission "doesn't make the site's content trustworthy or approve every action" ([browser guide](https://learn.chatgpt.com/docs/browser.md)).

**Watching and taking over**
- Atlas paused on some sensitive sites, such as banks, to make sure that the user was watching ([launch post](https://openai.com/index/introducing-chatgpt-atlas/)). The user could "pause, interrupt, or take over the browser at any time" (release notes, archived).
- In OpenAI's cloud browser there is a **Take over** button and a **Return control** button ([browser guide](https://learn.chatgpt.com/docs/browser.md)).

**Published attacks**

| Finding | Who | The vendor's answer |
|---|---|---|
| Text that looks like a web address, pasted in the address bar, was taken as a trusted command | [NeuralTrust](https://neuraltrust.ai/blog/openai-atlas-omnibox-prompt-injection) | Not verified |
| A forged request wrote hidden instructions into ChatGPT's memory. In the same tests Atlas stopped 5.8% of malicious pages, against 47% for Chrome | LayerX, reported by [The Hacker News](https://thehackernews.com/2025/10/new-chatgpt-atlas-browser-exploit-lets.html) | Not verified at a primary page |
| An email made the agent send a resignation letter instead of an out-of-office reply | [OpenAI itself](https://openai.com/index/hardening-atlas-against-prompt-injection/) | A newly trained model and more safeguards |
| A link under a social post made Atlas send phishing messages from the user's WhatsApp. When the checkout at Amazon was blocked, Atlas asked Amazon's own assistant to place the order | Zenity, August 2026, reported by [Notebookcheck](https://www.notebookcheck.net/Claude-Gemini-Comet-five-AI-browsers-hijacked-by-a-single-email.1362568.0.html) | Some vendors patched and some declined; the report does not say which |

**The vendor's position.** Prompt injection "is unlikely to ever be fully 'solved'". OpenAI trains an attacker model that searches for new attacks, and trains the agent against them. It tells users to prefer logged-out mode, read confirmations with care, and give narrow tasks ([hardening post](https://openai.com/index/hardening-atlas-against-prompt-injection/)).

**Records.** OpenAI says that it stores no separate complete record of the extension's actions. It keeps only what entered the chat, such as page text and screenshots ([extension guide](https://learn.chatgpt.com/docs/chrome-extension.md)).

**Site rules and pacing.** OpenAI warns that sites may treat approved clicks "as coming from your account" ([Computer Use guide](https://learn.chatgpt.com/docs/computer-use.md)). No statement on pacing was found.

## Speed and tokens

No numbers for agent speed or tokens were found in the pages read.

## What to take from it

**Build**
1. **A logged-out session for each task**, with its own store that is deleted at the end. It removes the largest risk, the user's accounts, from every task that does not need them. Make it the suggested choice when a task has no need for a sign-in.
2. **Two separate questions: the site, and the action.** Permission for a site must not cover a purchase, a message, a deletion or a change of permissions on it.
3. **"Allow once" next to "always allow",** and some things with no "always", as OpenAI does for browsing history.
4. **A control handover with two clear states:** the person has control, or the agent has it. Say who has it, and give it back only by an explicit command.
5. **Page actions must not reach browser shortcuts.** OpenAI did this by design. chrome-control sends real key events, so it should check that the focus is in the page before it types, and refuse key combinations that act on the browser.
6. **A separate clipboard.** An agent that pastes must not overwrite or read what the user copied. If it must use the shared one, save it and put it back.
7. **Show menus together with the page.** A `<select>` list is a separate window in Chrome. A screenshot of the page alone can miss it.

**Avoid**
1. **Safety that depends on the model's training.** Atlas asked because the model was trained to ask, and researchers still got messages sent. The check must be in the tool's code.
2. **A block with a way around it.** The checkout was blocked, but a chat assistant on the same page could place the order. Stop the outcome, such as "send" or "order", and not one button.
3. **One input for commands and addresses.** An address argument must be parsed strictly as an address, and refused if it is not one.

## Not verified

- What OpenAI answered to NeuralTrust and LayerX, and which attacks were fixed before Atlas ended.
- Which vendors patched and which declined after the August 2026 research. OpenAI's own answer was not found.
- The original LayerX and Zenity Black Hat reports. We read news reports of them.
- What the agent did at a CAPTCHA.
- OpenAI's old help pages on agent mode now lead to the retirement page. We read the archived release notes instead.
- Whether the browser extension asks before each risky action in the same way as the built-in browser. The guide says only that it uses "its own confirmations".

## Sources

All read on 2026-12-29.

- [ChatGPT Atlas retirement, OpenAI help](https://help.openai.com/en/articles/20001371-chatgpt-atlas-retirement)
- [Atlas release notes, archived on 2 August 2026](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes)
- [Introducing ChatGPT Atlas](https://openai.com/index/introducing-chatgpt-atlas/)
- [How we built OWL](https://openai.com/index/building-chatgpt-atlas/)
- [Hardening Atlas against prompt injection](https://openai.com/index/hardening-atlas-against-prompt-injection/)
- [Built-in browser in the ChatGPT desktop app](https://help.openai.com/en/articles/20001277-using-the-built-in-browser-in-the-chatgpt-desktop-app)
- [Browser guide](https://learn.chatgpt.com/docs/browser.md)
- [Browser extension guide](https://learn.chatgpt.com/docs/chrome-extension.md)
- [Computer Use guide](https://learn.chatgpt.com/docs/computer-use.md)
- [MacRumors on the shutdown](https://www.macrumors.com/2026/07/10/openais-chatgpt-atlas-browser-shutting-down/)
- [NeuralTrust on the address bar](https://neuraltrust.ai/blog/openai-atlas-omnibox-prompt-injection)
- [The Hacker News on LayerX](https://thehackernews.com/2025/10/new-chatgpt-atlas-browser-exploit-lets.html)
- [Notebookcheck on Zenity at Black Hat 2026](https://www.notebookcheck.net/Claude-Gemini-Comet-five-AI-browsers-hijacked-by-a-single-email.1362568.0.html)
