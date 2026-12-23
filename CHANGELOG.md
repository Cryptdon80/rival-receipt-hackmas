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
