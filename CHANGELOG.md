# Changelog

## 2026-12-23
- Researched official Hackmas rules, Context.dev docs and credits, past profit hackathon outcomes and competitor monitor pricing.
- Built Rival Receipt local prototype: mobile first page, sample receipt generator, pricing, profit ledger, proof CSV template.
- Added Context.dev server stub returning 501. No key entered, no credits claimed, no checkout, no deploy, no submission.
- Added core logic tests and screenshots.

## Review fix, 2026-12-23

- Score bars clamp to 0 to 100. Bar width percent always equals the clamped score, with a CSS max width cap.
- Free sample now shows five scores and the verdict only. Counter offers moved into the gated full receipt.
- Pricing gate: full receipt content stays hidden until Full Receipt or Founding Watch is chosen. Checkout is not live, no payment is taken, connecting checkout is an owner step.
- Full receipt delivery preview with all sections, a downloadable standalone printable HTML receipt, and a print view.
- Honest Context.dev wording throughout: not connected, credits have not been claimed, simulated demo scores labelled, planned live flow labelled as planned.

Rival redesign rent-a-bot style pinned cream cards.

## Real preview images and professional menu
- Live sample panel, receipt score, how it works cards and pricing cards now show real local preview photos.
- Hamburger is a small professional 38px button. Menu is about half the page wide with small arrows, closes on Escape or outside tap.
- Removed the sticky $29 banner. Pricing cards for $0, $29 and $99 are equal height with aligned prices and buttons.

## Arithmetic bars, email CTA and desktop menu, 2026-12-23
- Score bars now read on a correct arithmetic scale: 0 to 100 track, ruler ticks at 0, 25, 50, 75 and 100, quarter tick lines over track and fill, fill width exactly equal to the score as a percent of the full track. Scores show as "57 / 100", bars use role meter with valuemin 0 and valuemax 100, and rival strength prints its arithmetic mean equation. The downloadable receipt carries the same scale and equation.
- Email capture CTA added after pricing and linked from the receipt gate and menu. No backend is connected: the form sends nothing, joins no mailing list, and the owner cannot see the address. It validates the email and saves it only in the visitor's browser localStorage, restores it on return, and offers a remove button. Page copy states this plainly.
- Desktop menu fixed: at 860px and up the nav sits inline in the header with a highlighted Print a receipt link and no burger. Below 860px the small burger and floating half page dropdown remain.
- Menu rebuilt as a clean list: search field and Print, Pricing and Save email quick actions on top, then five rows with a modern line icon in a soft tile on the left, the word, and a chevron on the right. Search filters the list live with a no matches note. Rival cream, ink and red colours only, no copied branding. Desktop keeps the inline header nav with the search block and icons hidden. Phone menu proof in screenshots/rival-menu-mobile.png and screenshots/rival-menu-search-mobile.png.

## Moving marquee chips and honest jobs line, 2026-12-23
- Hero chips now move as a rentabot style marquee: one max-content track with two identical chip groups looping seamlessly at translateX -50%, edge fade mask, pause on hover or focus. The duplicate group is aria-hidden.
- prefers-reduced-motion stops the marquee and smooth scroll, wraps the chips static and hides the duplicate group.
- Jobs line is honest sample wording: "Rival checks today: 1 sample on this page, simulated scores, no live jobs yet". The invented on time and timing stats are gone.
- Menu, arithmetic score bars and email CTA unchanged and covered by a regression assertion in the new marquee test. 16 tests pass.
- Proof in screenshots/rival-marquee-desktop.png, screenshots/rival-marquee-mobile.png and screenshots/rival-marquee-reduced-motion.png.
- 2026-12-23 menu words only, icons removed, small arrows.
- 2026-12-23 Rival Under the hood unlock cards, SAMPLE CHECKED stamp animation, model/runs/data cards.

## Live sample refine
- LIVE SAMPLE pulse on hero and receipt, scanning beam over photo and receipt, scan status steps, count up total and row scores with bars filling to exact percent, SAMPLE CHECKED stamp, receipt ticker marquee, pinned card pin and pinned notes. Sample and simulated labels kept everywhere. Reduced motion stops pulse, scan, ticker and count animation.

- Menu top chips removed. Search kept, words and small arrows only.

## Evidence spans and messy input test set, 2026-12-23
- Every price, promise, proof, urgency and call to action item from the paste parser now carries an exact evidence span {start, end, quote} into the original pasted text, and each score row carries the span of the evidence it quotes (null when nothing was found). Offsets slice back to the quote through tabs, double spaces and CRLF line breaks, and repeated identical lines keep separate occurrence spans.
- The evidence receipt shows character ranges and a source view of the pasted text with spans highlighted by kind. Pasted markup is escaped segment by segment, so a script tag in a paste stays plain text.
- Parser fixes found by the messy fixtures: price ranges such as $49-$99/month read as one ranged price, duplicate prices count once with all occurrences kept, no-space prices such as Starter$49/month and 49USD parse, naira, pound and euro prices parse, navigation and footer junk no longer counts as a promise, proof or call to action, a guarantee taken back by a no refunds line is flagged as a contradiction and costs trust points, and star symbols count as review proof without matching the word Starter.
- New Messy input test set section runs 12 labelled fixtures through the same parser on page load and shows pass and fail with counts computed live, including a span integrity check per fixture. No hard coded pass count.
- 29 tests pass. Phone proof in screenshots/rival-evidence-spans-mobile.png. No deploy, Context.dev still not connected, checkout still not live.

## Export bundle and citation validation, 2026-12-23
- A parsed evidence receipt now downloads as a JSON bundle or a printable HTML bundle: source text with its SHA-256 hash, URL label, export timestamp, scores with the mean equation, every claim and citation with span start, end and quote, gaps, counter offers and honest limits. The bundle carries the full pasted text and says to share it only where that text is safe.
- Citation validator re-slices every span from the source text and compares it with the stored quote. Missing, mismatched, duplicate and out of range citations fail by name, the pass and fail count shows on the receipt and in the export panel, and export is blocked if any citation fails or there is not enough pasted text to score. Gaps and not found rows declare their absence with no invented quote, and the same span cited by two different claims is a cross reference, not a duplicate.
- JSON bundles import back with a full recheck: hash recomputed, mean rechecked, every citation re-sliced, stored validation snapshot compared but never trusted. Only a passing bundle loads into the paste box, a failing one lists its errors and failing citations.
- 36 tests pass, including SHA-256 against standard vectors and Node crypto, tampered bundle rejection, and all 12 messy fixtures exporting and re-importing clean. Phone proof in screenshots/rival-export-citations-mobile.png. No deploy, Context.dev still not connected, checkout still not live.

## Super upgrade, 2026-12-23
- Receipt CSV export with scores, prices, promises, proof, gaps, counter offers, character spans and the honest source limit in the file.
- Battlecard builder: say first line, gap traps as questions, deal questions, counter offers and honest unknowns, copyable for deal notes.
- Change watch: compare two pastes of a rival page and list added and removed prices, promises, proof and gaps plus the strength move. Local only, Context.dev is not connected.
- Win and loss log saved on device: win rate, average value won and lost, top loss reason and per rival record.
- Research checked 2026-12-23: Klue and Crayon comparisons at tomba.io/blog/crayon-vs-klue and revspire.io/compare/klue-vs-crayon. Lesson used: battlecards and win loss records are where enterprise tools earn their fee, and pricing page change detection is the monitoring job buyers pay for. Rival Receipt does the local, evidence quoted version for one rival at a time.
- Tests 41 passing. Not deployed, not emailed.

## Super cycle 2, 2026-12-23
- Research: Hackmas ranks verified profit, not revenue. Completed payments only, refunds and chargebacks subtracted once, then ads, direct costs and payment fees. Product must use Context.dev, $40 credits, finish 20 Jan 2027. Sources: https://hackmas.dev/ and https://hackathontv.com/news/5-why-the-hackmas-revenue-leader-could-lose-the-22-000-top-prize
- Competitor lesson: Klue and Crayon sell capture and battlecards to enterprise teams at quote only prices. Rival Receipt stays one rival, evidence quoted, priced for a founder.
- Added break even maths: contribution per sale after percentage and fixed fees plus delivery, sales to break even and sales for a target profit, with a losing price called out.
- Added outreach openers: price anchor, proof gap and promise check drafts that quote only parsed evidence, with the evidence line shown under each draft.
- Added positioning gaps: your pasted page against the rival receipt on prices shown, proof types, promises and calls to action, each axis ahead, level or behind with one fix.
- Motion: new card uses the sleek 3D tilt layer with a gradient edge and reduced motion guard. Hamburger lines become an X while open, menu words with small arrows unchanged.
- Honest limits kept: Context.dev is not connected, credits not claimed, checkout not live, no payment taken, nothing fetched or sent.
- Tests 48 passing. Writeup note: profit proof is the product story. Show break even at $29, then the opener evidence, then state the owner steps for credits and checkout.
