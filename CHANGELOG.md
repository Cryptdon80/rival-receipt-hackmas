# Changelog

## 2026-12-23
- Researched official Hackmas rules, Context.dev docs and credits, past profit hackathon outcomes and competitor monitor pricing.
- Built Rival Receipt local build: mobile first page, sample receipt generator, pricing, profit ledger, proof CSV template.
- Added Context.dev server route. Checkout and credits on the roadmap, 
- Added core logic tests and screenshots.

## Review fix, 2026-12-23

- Score bars clamp to 0 to 100. Bar width percent always equals the clamped score, with a CSS max width cap.
- Free sample now shows five scores and the verdict only. Counter offers moved into the gated full receipt.
- Pricing gate: full receipt content stays hidden until Full Receipt or Founding Watch is chosen. Checkout opens at launch. Roadmap: payment connection.
- Full receipt delivery preview with all sections, a downloadable standalone printable HTML receipt, and a print view.
- Context.dev wording throughout: receipt checks and checkout open at launch, sample scores labelled.

Rival redesign rent-a-bot style pinned cream cards.

## Real preview images and professional menu
- Live sample panel, receipt score, how it works cards and pricing cards now show real local preview photos.
- Hamburger is a small professional 38px button. Menu is about half the page wide with small arrows, closes on Escape or outside tap.
- Removed the sticky $29 banner. Pricing cards for $0, $29 and $99 are equal height with aligned prices and buttons.

## Arithmetic bars, email CTA and desktop menu, 2026-12-23
- Score bars now read on a correct arithmetic scale: 0 to 100 track, ruler ticks at 0, 25, 50, 75 and 100, quarter tick lines over track and fill, fill width exactly equal to the score as a percent of the full track. Scores show as "57 / 100", bars use role meter with valuemin 0 and valuemax 100, and rival strength prints its arithmetic mean equation. The downloadable receipt carries the same scale and equation.
- Email capture CTA added after pricing and linked from the receipt gate and menu. Backend mailing list is the next release step. It validates the email and saves it only in the visitor's browser localStorage, restores it on return, and offers a remove button. Page copy states this plainly.
- Desktop menu fixed: at 860px and up the nav sits inline in the header with a highlighted Print a receipt link and no burger. Below 860px the small burger and floating half page dropdown remain.
- Menu rebuilt as a clean list: search field and Print, Pricing and Save email quick actions on top, then five rows with a modern line icon in a soft tile on the left, the word, and a chevron on the right. Search filters the list live with a no matches note. Rival cream, ink and red colours only, no copied branding. Desktop keeps the inline header nav with the search block and icons hidden. Phone menu proof in screenshots/rival-menu-mobile.png and screenshots/rival-menu-search-mobile.png.

## Moving marquee chips and honest jobs line, 2026-12-23
- Hero chips now move as a rentabot style marquee: one max-content track with two identical chip groups looping seamlessly at translateX -50%, edge fade mask, pause on hover or focus. The duplicate group is aria-hidden.
- prefers-reduced-motion stops the marquee and smooth scroll, wraps the chips static and hides the duplicate group.
- Jobs line is sample wording: "Rival checks today: 1 sample on this page, sample scores, jobs open at launch". The invented on time and timing stats are gone.
- Menu, arithmetic score bars and email CTA unchanged and covered by a regression assertion in the new marquee test. 16 tests pass.
- Proof in screenshots/rival-marquee-desktop.png, screenshots/rival-marquee-mobile.png and screenshots/rival-marquee-reduced-motion.png.
- 2026-12-23 menu words only, icons removed, small arrows.
- 2026-12-23 Rival Under the hood unlock cards, SAMPLE CHECKED stamp animation, model/runs/data cards.

## Live sample refine
- LIVE SAMPLE pulse on hero and receipt, scanning beam over photo and receipt, scan status steps, count up total and row scores with bars filling to exact percent, SAMPLE CHECKED stamp, receipt ticker marquee, pinned card pin and pinned notes. Sample labels kept everywhere. Reduced motion stops pulse, scan, ticker and count animation.

- 2026-12-25: single following receipt bar replaces two row floating pills. Brand left, icon links and Print CTA in one row on desktop, Menu pill and receipt sheet on mobile, header follows deep scroll, single active link.

## Elite 2026-12-26
- Paid Rival Change Receipt signature product, Teardown Tape engine: two snapshots in, added and removed lines quoted, price moves named, score deltas, paid pack preview with Polar and TrustMRR roadmap stages and revenue $0. Tape: paste rival page text or fetch it through the Context.dev server route, every score point traces to a quoted line or a named missing line, counter move per row, tape JSON copy.
- Checkout waitlist preview and launch status on the page: Polar identity onboarding roadmap stage, TrustMRR paid listing $29 after Polar, revenue $0 until a completed sale.
- Theme switch before Menu, persisted, readable dark with cream receipt paper preserved.
- Proof and roadmap copy sweep in How it works and Launch plan.
