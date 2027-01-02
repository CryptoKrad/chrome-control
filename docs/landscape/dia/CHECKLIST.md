# Dia: checklist

Read on 2026-12-29. See [README.md](README.md).

"Autopilot" is the browser agent of Dia. Its own documentation was not found, so most rows are not verified.

| id | status | how it does it | source |
|---|---|---|---|
| see.text | not verified | No source found |  |
| see.find | not verified | No source found |  |
| see.diff | not verified | No source found |  |
| see.structured | not verified | No source found |  |
| see.screenshot | not verified | No source found |  |
| see.article | yes | The chat reads open tabs that the user adds to it | [security page](https://www.diabrowser.com/security) |
| see.collect | not verified | No source found |  |
| see.console | not verified | No source found |  |
| see.network | not verified | No source found |  |
| see.record | not verified | No source found |  |
| act.press | yes | Autopilot clicks through pages. New in December 2026 | [changelog](https://www.diabrowser.com/changelog) |
| act.fill | yes | Autopilot fills forms. The security page says that the text is shown first | [changelog](https://www.diabrowser.com/changelog), [security page](https://www.diabrowser.com/security) |
| act.select | not verified | No source found |  |
| act.pointer | not verified | No source found |  |
| act.scroll | not verified | No source found |  |
| act.upload | not verified | No source found |  |
| act.download | not verified | No source found |  |
| act.dialog | not verified | No source found |  |
| act.script | not verified | No source found |  |
| nav.open | partial | The changelog says that Autopilot navigates the web. The security page says that the agent cannot change website | [changelog](https://www.diabrowser.com/changelog), [security page](https://www.diabrowser.com/security) |
| nav.tabs | not verified | No source found |  |
| nav.frames | not verified | No source found |  |
| nav.wait | not verified | No source found |  |
| run.batch | not verified | No source found |  |
| run.replay | not verified | No source found |  |
| run.heal | not verified | No source found |  |
| run.schedule | yes | A task runs daily, weekly or once, with the connected apps. Use of Autopilot in it is not verified | [changelog](https://www.diabrowser.com/changelog) |
| ses.parallel | not verified | No source found |  |
| ses.isolated | not verified | No source found |  |
| ses.background | not verified | No source found |  |
| ses.persist | yes | It is the normal browser of the user | [Dia](https://www.diabrowser.com/) |
| auth.existing | yes | It is the normal browser of the user | [Dia](https://www.diabrowser.com/) |
| auth.sso | partial | Sign-in to Dia itself through an identity provider. Sign-in to other sites by the agent is not described | [security page](https://www.diabrowser.com/security) |
| auth.handoff | not verified | No source found |  |
| auth.vault | no | Password fields are invisible to the agent | [security page](https://www.diabrowser.com/security) |
| safe.approve | partial | The user grants access to tabs and to write actions. An administrator can switch off AI on chosen sites | [security page](https://www.diabrowser.com/security) |
| safe.domains | partial | An administrator can switch off AI on chosen sites. The agent is said to stay on the current site | [security page](https://www.diabrowser.com/security) |
| safe.actions | yes | Text is shown before it is inserted. Irreversible actions are left to the user | [security page](https://www.diabrowser.com/security) |
| safe.secrets | partial | Password fields are kept from the agent. Other page text goes to the model provider | [security page](https://www.diabrowser.com/security) |
| safe.injection | partial | Layers that limit the harm. The vendor says that no defence is perfect | [security page](https://www.diabrowser.com/security) |
| safe.pace | not verified | No source found |  |
| safe.audit | not verified | No source found |  |
| perf.daemon | not verified | No source found |  |
| perf.budget | not verified | No source found |  |
| perf.settle | not verified | No source found |  |
| int.cli | not verified | No source found |  |
| int.mcp | not verified | No source found |  |
| int.skill | not verified | No source found |  |
| plat.chromium | yes | Dia is itself a browser built on Chromium | [security page](https://www.diabrowser.com/security) |
| plat.firefox | no | Dia is one browser, built on Chromium | [security page](https://www.diabrowser.com/security) |
| plat.safari | no | Dia is one browser, built on Chromium | [security page](https://www.diabrowser.com/security) |
| plat.os | partial | macOS and Windows. Autopilot is listed for the Mac only | [Dia](https://www.diabrowser.com/), [changelog](https://www.diabrowser.com/changelog) |
| new.hidden_controls | yes | Password fields and irreversible buttons are left out of what the agent sees | [security page](https://www.diabrowser.com/security) |
| new.preview | yes | The exact text is shown in a view of the browser, not of the page | [security page](https://www.diabrowser.com/security) |
| new.address_filter | yes | Addresses are not passed to the model word for word, and addresses that it wrote are not opened | [security page](https://www.diabrowser.com/security) |
| new.stay_on_site | partial | The agent cannot leave the site by itself. The changelog of December 2026 seems to say otherwise | [security page](https://www.diabrowser.com/security), [changelog](https://www.diabrowser.com/changelog) |
