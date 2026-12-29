# Comet: checklist

Read on 2026-12-29. See [README.md](README.md).

| id | status | how it does it | source |
|---|---|---|---|
| see.text | not verified | No source found |  |
| see.find | not verified | No source found |  |
| see.diff | not verified | No source found |  |
| see.structured | not verified | No source found |  |
| see.screenshot | partial | The user can take a screenshot of a page and ask about it. Use by the agent is not described | [Brave](https://brave.com/blog/unseeable-prompt-injections/) |
| see.article | yes | The assistant summarises the open page | [Comet page](https://www.perplexity.ai/comet) |
| see.collect | not verified | No source found |  |
| see.console | not verified | No source found |  |
| see.network | not verified | No source found |  |
| see.record | not verified | No source found |  |
| act.press | yes | The assistant clicks. The sidebar shows where | [control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control) |
| act.fill | yes | Fills forms | [Comet page](https://www.perplexity.ai/comet) |
| act.select | not verified | No source found |  |
| act.pointer | not verified | No source found |  |
| act.scroll | yes | The assistant scrolls. The sidebar shows it | [control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control) |
| act.upload | not verified | No source found |  |
| act.download | not verified | No source found |  |
| act.dialog | not verified | No source found |  |
| act.script | not verified | No source found |  |
| nav.open | yes | The assistant navigates websites | [Comet page](https://www.perplexity.ai/comet) |
| nav.tabs | partial | The assistant talks about several tabs. Control of tabs is not described | [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md) |
| nav.frames | not verified | No source found |  |
| nav.wait | not verified | No source found |  |
| run.batch | not verified | No source found |  |
| run.replay | not verified | No source found |  |
| run.heal | not verified | No source found |  |
| run.schedule | not verified | No source found |  |
| ses.parallel | not verified | No source found |  |
| ses.isolated | not verified | No source found |  |
| ses.background | not verified | No source found |  |
| ses.persist | yes | It is the normal browser of the user | [Trail of Bits](https://blog.trailofbits.com/2026/02/20/using-threat-modeling-and-prompt-injection-to-audit-comet/) |
| auth.existing | yes | Works in the browser of the user, with the sign-ins there | [Trail of Bits](https://blog.trailofbits.com/2026/02/20/using-threat-modeling-and-prompt-injection-to-audit-comet/) |
| auth.sso | not verified | No source found |  |
| auth.handoff | partial | Asks for permission before a sign-in. No handover at a code or CAPTCHA is described | [control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control) |
| auth.vault | not verified | No source found |  |
| safe.approve | yes | An administrator sets if the assistant may act, and if users get "Always Allow" | [assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions) |
| safe.domains | yes | For each domain: Browser Control, Read Only or No Access. It wins over the general setting. For companies | [assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions) |
| safe.actions | yes | Asks before a message, a calendar change, a purchase, or giving personal details. One outside reviewer saw no such question | [safety post](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet), [AI Agent Index](https://aiagentindex.mit.edu/2025/comet) |
| safe.secrets | not verified | No source found |  |
| safe.injection | partial | A classifier, marked outside content, confirmation and a notice. Attacks were published later | [safety post](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet), [Zenity](https://labs.zenity.io/post/perplexedbrowser-perplexity-s-agent-browser-can-leak-your-personal-pc-local-files) |
| safe.pace | not verified | No source found |  |
| safe.audit | partial | Audit logs for larger companies. What they hold about each action is not verified | [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md) |
| perf.daemon | not verified | No source found |  |
| perf.budget | not verified | No source found |  |
| perf.settle | not verified | No source found |  |
| int.cli | not verified | No source found |  |
| int.mcp | not verified | No source found |  |
| int.skill | not verified | No source found |  |
| plat.chromium | yes | Comet is itself a browser built on Chromium | [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md) |
| plat.firefox | no | Comet is one browser, built on Chromium | [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md) |
| plat.safari | no | Comet is one browser, built on Chromium | [Comet for Enterprise](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise.md) |
| plat.os | partial | macOS, Windows, iOS and Android. Linux is not in the list | [Comet page](https://www.perplexity.ai/comet) |
| new.read_only | yes | A site can be readable but closed to actions | [assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions) |
| new.no_always | yes | An administrator can remove the "Always Allow" choice | [assistant permissions](https://www.perplexity.ai/help-center/en/articles/13531023-managing-comet-assistant-permissions) |
| new.file_block | yes | The agent cannot open `file://` addresses. A block in code, not a prompt | [Zenity](https://labs.zenity.io/post/perplexedbrowser-perplexity-s-agent-browser-can-leak-your-personal-pc-local-files) |
| new.block_notice | yes | Says what was blocked, why, and how to report a mistake | [safety post](https://www.perplexity.ai/hub/blog/mitigating-prompt-injection-in-comet) |
| new.stop | yes | Buttons to stop or guide the assistant. Taking over during the work is not possible, says one reviewer | [control post](https://www.perplexity.ai/hub/blog/comet-assistant-puts-you-in-control), [AI Agent Index](https://aiagentindex.mit.edu/2025/comet) |
| new.device_policy | yes | Browser policies of Chromium, set by the device management of the company | [policies](https://www.perplexity.ai/help-center/en/articles/13529668-comet-policies-and-controls.md) |
