# Rival Receipt

A Hackmas product concept for DoN. Paste a rival URL, get a receipt style teardown of what they charge, what they promise, where proof is missing, and three counter offers to test this week.

Real now: the paste a rival page parser. Paste visible rival page text and it extracts prices, promise lines, proof signals, urgency and calls to action in the browser, quotes the evidence for each score, lists missing proof gaps and builds three counter offers from those gaps. Different pasted text gives a different receipt. Nothing is fetched or sent. Every extracted item and every score row carries an exact evidence span (start, end, quote) into the pasted text, repeated lines keep separate occurrence spans, and the receipt highlights the spans in an escaped source view with character ranges. Price ranges read as one ranged price, duplicate prices count once with every occurrence kept, navigation and footer junk is ignored, and a guarantee taken back in the same text is flagged as a contradiction. The page also carries a messy input test set section that runs 12 labelled fixtures (all caps, emoji, script injection, duplicates, naira, pound and euro prices, ranges, no-space prices, nav and footer junk, contradictory guarantee, a very long line, unicode, and tabs with CRLF) through the same parser on load and counts pass and fail live. The parsed receipt can be downloaded as an export bundle, JSON or printable HTML, carrying the source text with its SHA-256 hash, the URL label, the export timestamp, the scores with the mean equation, every claim and citation with span start, end and quote, the gaps, the counter offers and the honest limits. A citation validator slices every span back out of the source text and compares it with the stored quote, flags missing, mismatched, duplicate and out of range citations by name, shows the pass and fail count on the receipt and in the export panel, and blocks export if any citation fails. Gaps and not found score rows declare their absence instead of carrying an invented quote. A JSON bundle can be imported again: the hash is recomputed and every citation is rechecked from the bundled source text, without trusting the validation snapshot stored in the file, and only a passing bundle loads back into the paste box. The bundle contains the full pasted text, so it should only be shared where that text is safe. A passing check proves the quotes sit at their stated offsets in the bundled text, not that the rival page still says it today. The page also carries a what is real table (real now vs simulated vs owner step), an FAQ and a roadmap.

Prototype status: local only. Demo scores are simulated and labelled. Context.dev is not connected, credits have not been claimed, no key was entered, checkout is not live, no payment is taken, nothing was deployed or submitted. Choosing a paid plan only previews full receipt delivery. Connecting checkout and Context.dev are owner steps.

Score bars use a correct arithmetic scale: the track is 0 to 100 with ticks at 0, 25, 50, 75 and 100, and the fill length equals the score as a percent of the full track, so 50 fills exactly half. Rival strength is the arithmetic mean of the five scores, and the equation is printed on the receipt.

The email capture CTA has no backend. It does not send the address anywhere, does not join a mailing list, and the owner cannot see it. It only saves the address in the visitor's own browser using localStorage, with a remove button, and the page copy says exactly that. Connecting a real email backend is an owner step.

## Contest facts checked 2026-12-23

- Hackmas by Context.dev. Official page: https://hackmas.dev/
- Window: 20 December 2026 18:00 UTC to 20 January 2027 18:00 UTC. Deadline for DoN: Wednesday 20 January 2027, 19:00 WAT.
- Prize pool on the official page at check time: $70,000 across up to 15 eligible projects. First place $22,000, 15th place $1,000.
- Solo or up to 2 teammates. One new product per team. Apps, websites and digital downloads qualify.
- Must use Context.dev somewhere in the project. $40 in credits are offered to participants.
- Only completed customer payments during the contest count. Upfront subscription payments count in full. Unpaid invoices and projected recurring revenue do not count.
- No prior launches, client work, test payments, self purchases, reimbursed orders, token resale or sales arranged to inflate ranking.
- Work or revenue before 20 December 2026 10:00 Pacific disqualifies the entry.
- Winners are picked by verified profit, not leaderboard revenue. Refunds and chargebacks are subtracted once, then advertising and marketing, direct product costs and payment processing fees are deducted. Shared or fixed expenses are ignored.
- Verification: add a TrustMRR link through Edit your product on the leaderboard, keep a separate product ID or checkout link, export transactions with order IDs, dates, currencies, amounts, refunds, chargebacks and fees, keep marketing and delivery cost records, redact customer details, submit privately with product URL and launch history. Never share passwords or API keys.

## Why this product

Judging is profit. That changes the build order. Distribution and price come before feature depth.

Rival Receipt sells a finished answer, not a dashboard to learn. One rival in, one receipt out. The receipt format is the demo, the shareable artifact and the sales page proof in one object. A founder can post their receipt, an agency can send it to a client, a store owner can act on it the same day.

Pricing is built for the contest window:

- Sample Receipt: $0, five scores and a verdict.
- Full Receipt: $29 once. Exact prices, proof gaps, screenshots, brand sheet, five post hooks, one outreach script.
- Founding Watch: $99 per year upfront for ten receipts and a weekly rival price watch. Price rises $10 after every 5 real sales, capped at $149. Upfront annual payment counts in full under the official rules.

Honest revenue path: no audience is assumed. First sales must come from direct outreach with a free sample made for a named niche, plus daily build in public posts from @ArchonDigital2. Ten Full Receipt sales is $290 gross before fees and refunds. That is a real start, not a win claim. A top 15 finish needs far more, likely a mix of Founding Watch upfront sales and repeat Full Receipt volume with near zero ad spend, because ads reduce verified profit. Paid ads only make sense after a sample to paid conversion rate is proven and the profit per sale still clears the ad cost.

## Context.dev plan

Docs checked: https://docs.context.dev/account/credits and the Context.dev llms index at https://www.context.dev/llms.txt

Planned server side calls, after DoN claims credits and approves deploy:

1. Map URLs: GET /v1/web/urls, 1 credit, to find pricing and offer pages.
2. Scrape Anything: POST /v1/web/scrape, 1 credit per page, Markdown plus structured fields for home and pricing pages.
3. Brand: POST /v1/brand, 10 credits including styleguide, for logo, colours and brand cues.
4. Monitor: POST /v1/monitors, 1 credit per page or sitemap run, for the weekly watch.

That is about 13 credits for a first full receipt and 1 credit per weekly watch run, before caching. Cache by host and page hash. Never call Context.dev from the browser. Never accept a visitor key. The stub in api/context-receipt.js returns 501 in prototype mode.

Free tier note from docs at check time: free organizations receive 1,000 credits monthly. Verify current terms before relying on that. The $40 Hackmas credits still need DoN to claim them through the official route.

## Run locally

Open index.html in a browser, or serve the folder:

    python3 -m http.server 8000

Then visit http://localhost:8000

## Tests

    node --test tests/core.test.mjs

Hero chips run as a seamless marquee (two identical groups, -50% loop, pause on hover) and stop under prefers-reduced-motion, where they wrap static. The jobs line reads as an honest sample count, not live stats. Tests cover the marquee, reduced motion and honest jobs line, URL handling, deterministic demo receipts, score clamping and bar widths, arithmetic bar scale and mean total, email capture validation and localStorage only storage with no sending, desktop inline menu and mobile burger dropdown, the pricing gate, full receipt sections and printable export, honest Context.dev wording, the Hackmas profit formula, the founding price ramp, proof CSV fields, the credit plan, SHA-256 against standard vectors and Node crypto, export bundle contents, citation validation failures (missing, mismatched, duplicate, out of range), tampered bundle import rejection, messy fixtures exporting and re-importing clean, the export panel wiring, and a scan for em dashes and key like strings.

## Files

- index.html, styles.css, app.js: mobile first product page with the paste parser, evidence receipt, export bundle panel and bundle import recheck. Free sample shows five scores and the verdict only. Full receipt content is gated behind choosing Full Receipt or Founding Watch in pricing, which opens a labelled demo delivery preview with download and print. Checkout is not live and no payment is taken.
- core.js: pure logic shared by page and tests.
- api/context-receipt.js: server stub. No live call, no key.
- tests/core.test.mjs: test suite.
- RESEARCH.md, IDEAS.md, LESSONS.md, CHANGELOG.md: research and decisions.
- screenshots/: prototype screenshots.

## Launch checklist, in order

1. DoN confirms this is the one Hackmas product. One product per team.
2. Claim $40 Context.dev credits through the official Hackmas route.
3. Implement server calls, cache, rate limits and abuse controls.
4. Deploy, connect one separate checkout product, connect TrustMRR.
5. Add the TrustMRR link on the Hackmas leaderboard.
6. Post one public sample receipt a day. DM 20 named prospects with a niche sample. Track every cost from sale one.
7. Export proof records weekly, not at the deadline.

No spending, KYC, payment setup or submission was done in this prototype step.

## Super upgrade, 2026-12-23
- Receipt CSV export with scores, prices, promises, proof, gaps, counter offers, character spans and the honest source limit in the file.
- Battlecard builder: say first line, gap traps as questions, deal questions, counter offers and honest unknowns, copyable for deal notes.
- Change watch: compare two pastes of a rival page and list added and removed prices, promises, proof and gaps plus the strength move. Local only, Context.dev is not connected.
- Win and loss log saved on device: win rate, average value won and lost, top loss reason and per rival record.
- Research checked 2026-12-23: Klue and Crayon comparisons at tomba.io/blog/crayon-vs-klue and revspire.io/compare/klue-vs-crayon. Lesson used: battlecards and win loss records are where enterprise tools earn their fee, and pricing page change detection is the monitoring job buyers pay for. Rival Receipt does the local, evidence quoted version for one rival at a time.
- Tests 41 passing. Not deployed, not emailed.

## Proof of functionality, 2026-12-23
- New Proof of functionality section on the page with three states and no blending. Implemented: paste parser, span citations, export bundle, battlecard, change diff. Sample and simulated: sample scores, sample text and fixtures, full receipt preview. Not yet: Context.dev is not connected, no automatic fetch, checkout is not live, no weekly monitoring.
- The What is real table gained matching Real now rows for the battlecard and receipt CSV and the change diff between two pastes.
- Menu unchanged, words only with small arrows.
- Tests 43 passing. Not deployed.

## Menu button X state, 2026-12-23
The mobile menu button now shows hamburger lines when the menu is closed and a clear X when it is open, in the same button and svg box so nothing shifts. The icon is keyed off aria-expanded, which setMenu updates on every open and close path (button tap, link tap, Escape, outside tap), and the label flips between Open menu and Close menu. Menu stays words only with small arrows, half page width, no top chips. Tests 44 passing. Phone proof in screenshots/menu-x-open-390.png. Not deployed.

## Super cycle 2 features, 2026-12-23
- Research: Hackmas ranks verified profit, not revenue. Completed payments only, refunds and chargebacks subtracted once, then ads, direct costs and payment fees. Product must use Context.dev, $40 credits, finish 20 Jan 2027. Sources: https://hackmas.dev/ and https://hackathontv.com/news/5-why-the-hackmas-revenue-leader-could-lose-the-22-000-top-prize
- Competitor lesson: Klue and Crayon sell capture and battlecards to enterprise teams at quote only prices. Rival Receipt stays one rival, evidence quoted, priced for a founder.
- Added break even maths: contribution per sale after percentage and fixed fees plus delivery, sales to break even and sales for a target profit, with a losing price called out.
- Added outreach openers: price anchor, proof gap and promise check drafts that quote only parsed evidence, with the evidence line shown under each draft.
- Added positioning gaps: your pasted page against the rival receipt on prices shown, proof types, promises and calls to action, each axis ahead, level or behind with one fix.
- Motion: new card uses the sleek 3D tilt layer with a gradient edge and reduced motion guard. Hamburger lines become an X while open, menu words with small arrows unchanged.
- Honest limits kept: Context.dev is not connected, credits not claimed, checkout not live, no payment taken, nothing fetched or sent.
- Tests 48 passing. Writeup note: profit proof is the product story. Show break even at $29, then the opener evidence, then state the owner steps for credits and checkout.
