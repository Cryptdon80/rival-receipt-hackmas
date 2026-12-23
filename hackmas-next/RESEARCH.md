# Research

Checked 2026-12-23. Sources are listed so claims can be rechecked before launch.

## Official Hackmas rules
Source: https://hackmas.dev/
- $70,000 pool, up to 15 eligible projects, verified profit decides.
- Must use Context.dev, $40 credits offered.
- New product only, one per team, solo or up to 2 teammates.
- Completed payments in window only. Upfront subscriptions count in full.
- Profit deducts refunds, chargebacks, ads and marketing, direct costs and payment fees.
- TrustMRR link plus private transaction and cost records for verification.
- Deadline 20 January 2027 18:00 UTC, which is 19:00 WAT.

Note on prize drift: secondary coverage earlier reported $60,000 and lower splits. The official page at check time says $70,000. Trust the official page and recheck before submitting.

## Context.dev docs
Sources: https://docs.context.dev/account/credits , https://www.context.dev/llms.txt , https://www.context.dev/llms-full.txt
- Scrape Anything POST /v1/web/scrape: Markdown, HTML, screenshots, structured JSON and product data. 1 credit per request, JSON extraction adds 4.
- Map URLs GET /v1/web/urls: 1 credit, 2 with search.
- Crawl POST /v1/web/crawl: 1 credit per successful page, up to 500 pages.
- Brand POST /v1/brand: 10 credits including styleguide.
- Monitor POST /v1/monitors: 1 credit per page or sitemap run, 10 for extract.
- Keyless scrape and search exist with limits. Brand, monitor and structured work need a key.
- Free organizations receive 1,000 credits monthly per docs at check time.

Design consequence: a full receipt can be built for roughly 13 credits if brand lookup is used once and pages are cached. Delivery cost per sale stays low, which protects verified profit.

## Past profit hackathon lessons
Sources: https://techfounderpro.com/2026-12-17-marc-lou-ship-or-die/ , https://theaireceipts.com/blog/how-much-are-100k-hackathon-builders-making/ , https://info.devpost.com/blog/hackathon-winning-project-salesshortcut
- In the Ship or Die 30 day profit contest, only about 312 of roughly 7,900 entrants made money. Shipping was the entry fee. Selling was the contest.
- Top revenue came from a seasonal consumer product sold with heavy ads. Revenue leadership does not equal profit leadership once ads, refunds and fees come off.
- Marketing and sales tools were the largest revenue category. Buyers pay for customers and clarity.
- A local business prospecting tool sold to agencies used a high one time lifetime price, then moved to monthly. Upfront pricing pulled revenue into the window.
- SalesShortcut won by finding local businesses without websites and writing a custom offer. Specific buyer, specific outcome, done for you feel.
- Disqualification risk is real for products started before the window or reworked from an old business. Keep launch history clean and dated.

## Similar products and price anchors
Source: https://dev.to/benthepythondev/six-competitor-price-monitors-compared-what-the-pricing-pages-leave-out-december-2026-120l
- Competitor price monitors for stores start around $19 to $99 per month and rise to $399 per month. They serve catalogs of SKUs, not a founder who needs one rival read today.
- Small business competitor tools commonly sit between $29 and $150 per month.
- Gap: a one time, plain English receipt for one rival at $29, with an annual watch upsell at $99 upfront. Cheaper to try, faster to understand, no catalog setup.

## Rubric mapping
There is no creativity score. The rubric is verified profit with rules compliance.
- New product, Context.dev used: map, scrape, brand and monitor are core, not decoration.
- Completed payments: one checkout product, upfront prices, no invoices.
- Profit protection: no ads until conversion is proven, cached API calls, low delivery cost.
- Proof: separate product ID, TrustMRR, weekly exports, cost ledger in the prototype.
- Distribution: daily public receipt posts and direct niche samples. This is the weakest link and the main risk.

## Super upgrade research, 2026-12-23
- Sources: https://tomba.io/blog/crayon-vs-klue and https://www.revspire.io/compare/klue-vs-crayon
- Enterprise competitive intelligence splits into capture (Crayon, wide monitoring of pricing pages, reviews, jobs and ads) and enablement (Klue, curated battlecards in the deal plus win loss analysis). Both are quote only, commonly tens of thousands of dollars a year.
- Gap Rival Receipt takes: one rival, evidence quoted with spans, battlecard and change diff from pasted text, win loss log on device. No fetch is claimed because Context.dev is not connected.

## Super cycle 2, 2026-12-23
- Research: Hackmas ranks verified profit, not revenue. Completed payments only, refunds and chargebacks subtracted once, then ads, direct costs and payment fees. Product must use Context.dev, $40 credits, finish 20 Jan 2027. Sources: https://hackmas.dev/ and https://hackathontv.com/news/5-why-the-hackmas-revenue-leader-could-lose-the-22-000-top-prize
- Competitor lesson: Klue and Crayon sell capture and battlecards to enterprise teams at quote only prices. Rival Receipt stays one rival, evidence quoted, priced for a founder.
- Added break even maths: contribution per sale after percentage and fixed fees plus delivery, sales to break even and sales for a target profit, with a losing price called out.
- Added outreach openers: price anchor, proof gap and promise check drafts that quote only parsed evidence, with the evidence line shown under each draft.
- Added positioning gaps: your pasted page against the rival receipt on prices shown, proof types, promises and calls to action, each axis ahead, level or behind with one fix.
- Motion: new card uses the sleek 3D tilt layer with a gradient edge and reduced motion guard. Hamburger lines become an X while open, menu words with small arrows unchanged.
- Honest limits kept: Context.dev is not connected, credits not claimed, checkout not live, no payment taken, nothing fetched or sent.
- Tests 48 passing. Writeup note: profit proof is the product story. Show break even at $29, then the opener evidence, then state the owner steps for credits and checkout.
