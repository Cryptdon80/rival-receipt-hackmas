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
