# What the big sites say about automated access

All pages were read on 2026-12-29, unless a line says otherwise. This is a reading of public pages, not legal advice.

## The answer first

- **Three sites name the thing that chrome-control does.** LinkedIn names "AI agents" and browser extensions that "automate activity". X's developer guidelines name "browser automation" and "browser scripting", with permanent suspension. Amazon has a section called "Agents" that covers any software that acts for a person.
- **Amazon sets conditions that a real, unmodified browser does not meet.** An agent must put `Agent/[agent name]` in the user agent string of every request. It must not mimic "the speed or pattern of human keystrokes".
- **Google's rule for its advertising platforms is announced, not published.** Two news sites reproduce the notice. On 2026-12-29 Google's own policy page did not contain the rule. Google Ads is not in the list of products of that policy, but its own terms already forbid automated collection of advertising data.
- **No site on this list was found to give a general permission** for an agent that works the website in the user's own browser. X, Google Ads, Meta (for ads), TikTok (for ads) and Amazon (for ads) each have an official MCP server.
- **A slow pace is not a permission.** None of the quoted rules has an exception for low volume or human speed.

## Overview

| Site | Does the rule cover an agent in the user's browser? | Official way | Penalty for the account named? |
|---|---|---|---|
| X | Yes, by name in the developer guidelines | X API, X MCP server | Yes: permanent suspension |
| Google Search | Automated access against robots.txt; an agent that a user directs is not named | No open API for new customers was found | Yes, in general terms |
| Google Ads | Automated collection of advertising data; ordinary edits by an agent are not named | Google Ads API and MCP server | Yes: suspension from the programs |
| Google's advertising platforms | Announced for January 2027, by name; not on Google's page yet | The API of each product | Yes: suspension or termination |
| LinkedIn | Yes, by name | LinkedIn API, with approval for most uses | Yes: restriction |
| Facebook | Accessing or collecting data by automated means; agents are not named | Meta APIs and MCP servers | Yes, in general terms |
| Instagram | Accessing or collecting information in an automated way; agents are not named | Instagram API | Yes, in general terms |
| Reddit | Yes: the terms apply to "agentic" access | Reddit Data API, Reddit developer platform | Yes, in general terms |
| TikTok | Automated extraction of data; other agent actions are not named in the clause | TikTok APIs, MCP server for ads | Yes: ban or suspension |
| Amazon (shopping site) | Yes, by name | Creators API for product data | Yes, in general terms |
| Amazon (Seller Central) | Yes, by name in Amazon's announcement | Selling Partner API, Amazon Ads MCP server | Access may be restricted |
| YouTube | Access by "any automated means"; agents are not named | YouTube Data API | Yes, in general terms |

"In general terms" means that the page allows suspension for any breach, but does not tie a penalty to automation.

## X

**The rule.** The terms in force since 9 October 2026 forbid access "by any means (automated or otherwise) other than through our currently available, published interfaces", and say that "crawling or scraping the Services in any form, for any purpose without our prior written consent is expressly prohibited" ([X terms](https://x.com/en/tos)). A new version applies from 17 January 2027, with one section from 1 January 2027. It keeps the same sentence.

X's developer guidelines are stricter: "Non-API automation (scraping, browser automation) results in permanent suspension. Always use the official X API." Their list of prohibited activities includes "Browser scripting, scraping, any automation outside official API" ([developer guidelines](https://docs.x.com/developer-guidelines)). These guidelines are written for people who build apps.

**Use instead.** The X API, or X's own MCP server at `https://api.x.com/mcp`. It searches and reads posts, manages bookmarks, and drafts and publishes Articles ([X MCP](https://docs.x.com/tools/mcp)).

**Penalty.** Yes: "permanent suspension" in the guidelines. The terms also claim damages of $15,000 for each 1,000,000 posts viewed in 24 hours above that number.

**Not verified.** The Automation Rules page at help.x.com refused our request (HTTP 403).

## Google Search

**The rule.** Google's terms, in force since 30 July 2026, list as abuse "using automated means to access content from any of our services in violation of the machine-readable instructions on our web pages (for example, robots.txt files that disallow crawling, training, or other activities)" ([Google terms](https://policies.google.com/terms?hl=en-US)). Google's robots.txt has `Disallow: /search` for all agents ([robots.txt](https://www.google.com/robots.txt)). The page does not say whether an agent that a user directs, in the user's own browser, counts as "automated means".

**Use instead.** The Custom Search JSON API is closed to new customers, and existing customers must move by 1 January 2027. Google names Vertex AI Search as the alternative, for up to 50 domains, and asks customers who need full web search to contact it ([Custom Search page](https://developers.google.com/custom-search/v1/overview)). So no open replacement for full web search was found.

**Penalty.** Yes, in general terms. Google may suspend or terminate access, or delete the Google Account, if a user "materially or repeatedly" breaches the terms. The page also names "scraping content that doesn't belong to you" as an example of harmful conduct. A Google Account carries mail, files and advertising accounts, so this risk is larger than one site.

## Google Ads

**The rule.** Google Ads has its own terms. A customer will not "use any automated means or form of scraping or data extraction to access, query or otherwise collect Google advertising-related information from any Property except as expressly permitted by Google" ([Google Ads terms](https://support.google.com/adspolicy/answer/54818?hl=en)). Terms can differ by country. The clause is about collecting information. It does not name AI agents or edits through the website.

**The January 2027 rule.** Google Ads is not in the product list of the platforms policy described below ([policy page](https://support.google.com/platformspolicy/answer/3013851?hl=en)).

**Use instead.** The Google Ads API, or Google's own MCP server for it. The server reads account data and makes some changes: assets, videos, labels and negative keywords. It uses a "propose-and-confirm" step for changes, and it has a read-only mode ([Google Ads MCP server](https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server)).

**Penalty.** Yes. Google may suspend the customer's ability to take part for "suspected or actual violations of the Policies or these Terms".

## Google's advertising platforms

**Which products.** The policy page is called "Platforms program policies". It names exactly six products: Authorized Buyers, Campaign Manager 360, Google Ad Manager 360, Google Ad Manager, Search Ads 360, and Display & Video 360 ([policy page](https://support.google.com/platformspolicy/answer/3013851?hl=en)).

**What Google's page says today.** It has no sentence about AI agents, browsers or automated access. The nearest rule is: "You must not engage in practices that circumvent or interfere with Google's advertising systems and processes, or make attempts to do so." The [announcements page](https://support.google.com/platformspolicy/announcements/9993559?hl=en) and the [archive of updates](https://support.google.com/platformspolicy/answer/9098931?hl=en) do not mention the new rule either.

**What is announced.** Google wrote to customers of Ad Manager and of Display & Video 360. We read the text only as others reproduce it: "you must not use any autonomous browser environments, AI agents, agentic browsers, or other tools to programmatically scrape, access, collect, interact with, or modify Google's user interfaces, accounts, campaigns, inventory, or advertising-related data across Google's platform products, except as expressly permitted by Google" ([Search Engine Roundtable, 23 December 2026](https://www.seroundtable.com/google-ads-ai-agents-block-42835.html)). PPC Land describes the same notice from "The DV360 Team". It gives January 2027 and no day ([PPC Land](https://ppc.land/google-to-ai-agents-hands-off-dv360-use-the-service-entrance/)).

**Use instead.** The notice points to the official APIs:
- [Display & Video 360 API](https://developers.google.com/display-video/api/guides/quickstart/overview), version 5
- [Campaign Manager 360 API](https://developers.google.com/doubleclick-advertisers)
- [Search Ads 360 Reporting API](https://developers.google.com/search-ads/reporting/overview). As the name says, it is for reports.
- [Ad Manager API](https://developers.google.com/ad-manager/api/getting-started)

An official MCP server for these products was not verified.

**Penalty.** Yes. The page already says: "If you fail to comply with these policies, we may suspend and/or terminate your account or particular ads."

**Check again** in January 2027, when the page is due to change.

## LinkedIn

**The rule.** LinkedIn says that "we don't permit the use of unauthorized third party software, including "crawlers", bots, browser plug-ins/extensions, or AI agents that copy data, modify the appearance of, or automate activity on LinkedIn's website" ([prohibited software](https://www.linkedin.com/help/linkedin/answer/a1341387)). The User Agreement, in force since 3 November 2025, also forbids "bots or other unauthorized automated methods" to access the service, send messages, or create, comment on, like or share posts ([User Agreement, section 8.2](https://www.linkedin.com/legal/user-agreement)).

**Use instead.** LinkedIn's API. A few permissions are open to every developer. Advertising permissions need approval ([access to the API](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access)). LinkedIn also allows "authorized agentic tools" ([automated activity](https://www.linkedin.com/help/linkedin/answer/a1340567)). A list of them, or an official MCP server, was not found.

**Penalty.** Yes. Members who use such tools "risk having their account restricted". The help page describes a suspension with an end time, after which the account is re-enabled.

## Meta: Facebook and Instagram

These pages were read through a summarising reader, because they do not load as plain text. Check the wording before you rely on it.

**Facebook.** "You may not access or collect data from our Products using automated means (without our prior permission)" ([Facebook terms](https://www.facebook.com/legal/terms), effective 1 January 2025). A separate document says that written permission is needed first, and that accepting the terms is not that permission. It covers "bots, robots, spiders, crawlers, user-agents, and other automated or programmatic mechanisms" and does not name AI agents ([Automated Data Collection Terms](https://www.facebook.com/legal/automated_data_collection_terms), effective 7 October 2024).

**Instagram.** The terms forbid "creating accounts or accessing or collecting information in an automated way without our express permission" ([Instagram terms](https://www.facebook.com/help/instagram/581066165581870), effective 1 January 2025).

**Use instead.** Meta runs MCP servers. The one for ads is `https://mcp.facebook.com/ads`; it reports on, creates and edits campaigns ([Meta MCP servers](https://developers.facebook.com/documentation/mcp), [ads server](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview)). For Instagram content there is the [Instagram Platform API](https://developers.facebook.com/documentation/instagram-platform).

**Penalty.** Yes, in general terms. Facebook may suspend or disable an account that "clearly, seriously or repeatedly" breaches its terms. Instagram may stop the service. The Automated Data Collection Terms name ending the "ability to use Meta Company Products".

## Reddit

**The rule.** The agreement, revised on 15 December 2026, applies to access "whether by automated, agentic or any other means". Users may not "access, search, or collect data from the Services" by any means, "automated or otherwise", except as the terms or a signed agreement allow, and "scraping the Services without Reddit's prior written consent is prohibited" ([User Agreement](https://redditinc.com/policies/user-agreement)). The same text forbids bypassing a CAPTCHA or a rate limit.

**Use instead.** The Reddit Data API. Commercial use needs a separate agreement ([Data API Terms](https://redditinc.com/policies/data-api-terms), revised 20 July 2026). For apps inside Reddit there is the [developer platform](https://developers.reddit.com/docs).

**Penalty.** Yes, in general terms. Reddit may suspend or terminate an account "at any time for any or no reason, including for violating these Terms".

**Not verified.** The Responsible Builder Policy, which may say more about bots and agents. The page refused our request (HTTP 403). An official MCP server was not verified.

## TikTok

**The rule.** The terms for the United States, updated on 15 July 2026, forbid users to "scrape, crawl, export or otherwise extract any data or content in any form, for any purpose, from the Platform using any automated system or software, including automated "bots," except as approved in writing" ([TikTok terms](https://www.tiktok.com/legal/page/us/terms-of-service/en)). Other regions have their own terms, which were not read. The terms of TikTok's advertising service were not read either.

**Use instead.** [TikTok's developer APIs](https://developers.tiktok.com/docs/en/welcome). For ads, TikTok runs its own MCP server, which creates campaigns and reads reports ([TikTok for Business MCP](https://ads.tiktok.com/resources/help/article/about-tiktok-for-business-mcp-server?lang=en)).

**Penalty.** Yes. TikTok may "ban or suspend your account" without notice if it believes that the user broke the terms.

## Amazon

**The rule for the shopping site.** The Conditions of Use, updated on 14 August 2026, have a section "Agents". It covers "any software or service that takes autonomous or semi-autonomous action on behalf of, or at the instruction of, any person or entity". An agent must:
1. put "Agent/[agent name]" in the user agent string of all requests;
2. not hide what it is, "such as by (a) mimicking the speed or pattern of human keystrokes, page navigation, or other interactions or (b) completing or circumventing CAPTCHAs";
3. answer truthfully when asked whether it is a human or a computer;
4. not avoid any measure that blocks or limits agents.

It must also stay away once Amazon asks it to ([Conditions of Use](https://digprjsurvey.amazon.com/csad/help/node/GLSBYFE9MGKKQXXM)).

**About this source.** The usual address on www.amazon.com did not answer us (HTTP 503). The text comes from the same help page on another amazon.com host. PPC Land quotes the same agent section ([PPC Land](https://ppc.land/amazon-forces-shoppers-into-arbitration-five-years-after-dropping-it/)).

**The rule for sellers.** Since 4 March 2026 all AI agents must "clearly identify themselves as automated systems", follow the Agent Policy, and "cease access if Amazon requests" ([Amazon's announcement](https://sellercentral.amazon.com/seller-forums/discussions/t/84e3f6b1-42f7-4cf3-a189-a5cc8d78d838)). The Agent Policy itself was not verified.

**Use instead.** The [Selling Partner API](https://developer-docs.amazon/sp-api/docs/what-is-the-selling-partner-api) for sellers, the [Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction) for affiliates, and the [Amazon Ads MCP server](https://advertising.amazon.com/library/news/amazon-ads-mcp-server-open-beta) for ads. The last was in open beta in February 2026, for partners with API access. An official API for a shopper's own orders was not found.

**Penalty.** Yes, in general terms. Amazon may "refuse service, terminate accounts" or cancel orders "in its sole discretion".

**The court case.** Amazon sued Perplexity over its Comet browser. It turns on where the agent runs, so it matters for our design. See [comet/README.md](comet/README.md).

## YouTube

**The rule.** Users may not "access the Service using any automated means (such as robots, botnets or scrapers)", except public search engines that follow robots.txt, or with YouTube's written permission ([YouTube terms](https://www.youtube.com/t/terms)). The copy that we were served is dated 5 January 2022. Another country may get another version.

**Use instead.** The [YouTube Data API](https://developers.google.com/youtube/data/getting-started), which works with a quota, under its [developer policies](https://developers.google.com/youtube/terms/developer-policies). An official MCP server was not verified.

**Penalty.** Yes, in general terms. YouTube may suspend or terminate "your Google account", not only the YouTube channel, for a material or repeated breach.

## One more rule with a date: Gmail, Drive and Calendar

This was not in the task, but it takes effect soon. From 1 February 2027 external AI agents that access Google Workspace data "must use Google Workspace MCP servers or the Google Workspace command-line interface". Internal use is exempt from the MCP requirement ([Google Workspace](https://developers.google.com/workspace/guides/quota-usage-tiers)). The section speaks about API access. Whether it reaches an agent that works Gmail's website was not verified.

## What this suggests for chrome-control

These are proposals. The owner decides.

1. Keep a list of sites in the code, with three levels: open, ask, and refuse. A sentence in a document does not stop an agent.
2. Start with a refusal for X, LinkedIn, Amazon and the six Google advertising platforms, because their rules or notices name agents or browser automation, and each allows action against the account. The refusal should name the official API or MCP server.
3. Ask an administrator for the other sites here, and show the penalty in the question.
4. Do not describe the calm pace as something that makes use acceptable to a site. On Amazon, a pace that imitates a person is itself against the rule.
5. Store the date on which each rule was read, and warn when it is old. X and Google change theirs in January 2027.

## Not verified

- X Automation Rules, Reddit Responsible Builder Policy, Amazon's seller Agent Policy: the pages could not be read.
- The wording of Google's January 2027 rule on a Google page, its exact day, and what "expressly permitted by Google" will include.
- Facebook and Instagram wording, word for word.
- Whether any of these sites treats an agent that the user directs, in the user's own signed-in browser, differently from a bot. The texts of Amazon and LinkedIn do not leave room for a difference; the others do not say.
- How often any of these sites enforces its rule.
