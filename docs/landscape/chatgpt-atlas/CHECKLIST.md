# ChatGPT Atlas: checklist

Read on 2026-12-29. See [README.md](README.md).

Atlas has ended. The rows describe its last published state. Where a row says "of today" or "successor", it means the ChatGPT browser extension or built-in browser.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | not verified | No source found |  |
| see.find | not verified | No source found |  |
| see.diff | not verified | No source found |  |
| see.structured | not verified | No source found |  |
| see.screenshot | yes | The model gets one image of the page, with open menus drawn into it | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| see.article | yes | The sidebar summarises the open page | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| see.collect | not verified | No source found |  |
| see.console | not verified | No source found |  |
| see.network | not verified | No source found |  |
| see.record | not verified | No source found |  |
| act.press | yes | The agent clicks in the page. Site owners are told that ARIA labels help it | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| act.fill | yes | Typed events go straight to the page, not to the browser | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| act.select | yes | The separate window of a `<select>` list is drawn into the image, so that the model can use it | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| act.pointer | partial | The model works from an image, so it clicks by position. Hover and drag are not described | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| act.scroll | yes | The agent scrolls, with a visible animation | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| act.upload | not verified | No source found |  |
| act.download | no | The agent could not download files. The built-in browser of today can | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| act.dialog | not verified | No source found |  |
| act.script | no | The agent could not run code in the browser | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| nav.open | yes | The agent opens and navigates pages | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| nav.tabs | yes | The agent opens tabs | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| nav.frames | not verified | No source found |  |
| nav.wait | not verified | No source found |  |
| run.batch | not verified | No source found |  |
| run.replay | not verified | No source found |  |
| run.heal | not verified | No source found |  |
| run.schedule | not verified | No source found |  |
| ses.parallel | yes | Several logged-out sessions at once, one in each tab, isolated from each other | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| ses.isolated | yes | Logged-out mode: a new store in memory for each session, deleted at the end | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| ses.background | not verified | No source found |  |
| ses.persist | yes | Signed-in mode uses the profile of the user | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| auth.existing | yes | The agent can act on sites where the user is signed in | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| auth.sso | not verified | No source found |  |
| auth.handoff | partial | The user can take over at any time. The built-in browser of today waits while the user signs in. A CAPTCHA is not described | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes), [built-in browser](https://help.openai.com/en/articles/20001277-using-the-built-in-browser-in-the-chatgpt-desktop-app) |
| auth.vault | no | The agent could not read saved passwords or use autofill | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| safe.approve | partial | The user, not an administrator, is asked. The extension of today asks for each new site | [hardening post](https://openai.com/index/hardening-atlas-against-prompt-injection/), [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
| safe.domains | partial | In Atlas the user could hide a site from ChatGPT. The extension of today has an allowlist and a blocklist | [launch post](https://openai.com/index/introducing-chatgpt-atlas/), [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
| safe.actions | yes | Trained to ask before a purchase or an email. Pauses on some sensitive sites until the user watches | [hardening post](https://openai.com/index/hardening-atlas-against-prompt-injection/), [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| safe.secrets | partial | No access to saved passwords, autofill or the clipboard of the user. No masking of page text is described | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| safe.injection | partial | A model trained against attacks, and other safeguards. OpenAI says that the problem is unlikely to be fully solved | [hardening post](https://openai.com/index/hardening-atlas-against-prompt-injection/) |
| safe.pace | not verified | No source found |  |
| safe.audit | not verified | No source found |  |
| perf.daemon | not verified | No source found |  |
| perf.budget | not verified | No source found |  |
| perf.settle | not verified | No source found |  |
| int.cli | not verified | No source found |  |
| int.mcp | not verified | No source found |  |
| int.skill | not verified | No source found for Atlas |  |
| plat.chromium | yes | Atlas was itself built on Chromium. The extension of today works in Chrome, Edge, Brave, Opera and Vivaldi | [engineering post](https://openai.com/index/building-chatgpt-atlas/), [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
| plat.firefox | no | Not in the list of supported browsers | [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
| plat.safari | no | Not in the list of supported browsers | [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
| plat.os | partial | Atlas: macOS only. The desktop app of today: macOS and Windows | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes), [built-in browser](https://help.openai.com/en/articles/20001277-using-the-built-in-browser-in-the-chatgpt-desktop-app) |
| new.retired | yes | The product has ended and gets no updates | [OpenAI help](https://help.openai.com/en/articles/20001371-chatgpt-atlas-retirement) |
| new.logged_out | yes | A mode with no cookies of the user, for tasks that need no account | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| new.clipboard | yes | A clipboard for the agent, separate from the one of the user | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| new.no_shortcuts | yes | Events of the agent cannot trigger browser shortcuts | [engineering post](https://openai.com/index/building-chatgpt-atlas/) |
| new.history_apart | yes | Pages that the agent visits do not enter the history of the user | [release notes, archived](http://web.archive.org/web/20260802182203/https://help.openai.com/en/articles/12591856-chatgpt-atlas-release-notes) |
| new.watch_mode | yes | Pauses on sensitive sites, such as banks, to make sure that the user is watching | [launch post](https://openai.com/index/introducing-chatgpt-atlas/) |
| new.take_over | yes | Successor, cloud browser: buttons **Take over** and **Return control** | [browser guide](https://learn.chatgpt.com/docs/browser.md) |
| new.allow_once | yes | Successor, extension: allow once, allow the site, allow all sites, or decline | [extension guide](https://learn.chatgpt.com/docs/chrome-extension.md) |
