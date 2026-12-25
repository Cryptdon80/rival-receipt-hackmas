# Rival Receipt launch status (2026-12-25)

Live sample: https://cryptdon80.github.io/rival-receipt-hackmas/ (labelled sample, $0 revenue, no payment taken)

## Rectified
- Context.dev: free Google signup completed for the owner account, no card/KYC. Current Plan Free, 1,000 one-time credits. Dashboard scrape of the live Rival Receipt page succeeded: 1 credit used, 999 remaining. API key exists in dashboard only, never committed or exposed.
- Repo integration: api/context-receipt.js is now a real server-only handler calling POST https://api.context.dev/v1/web/scrape with CONTEXT_DEV_API_KEY from the server environment. GitHub Pages cannot run it; deploy on a serverless host and set that env var to go live.
- Checkout route (truthful): no live checkout and no fake revenue. The site waitlist/checkout-preview is the launch route until a provider is verified. Polar free Google signup succeeded, but onboarding then requires legal first/last name, country and date of birth (identity/KYC-type details), so it was stopped under the no-KYC rule.

## Blockers that need the owner (exact vital steps)
1. Polar checkout: open https://polar.sh/onboarding/personal signed in as the owner, enter legal first/last name, country, date of birth, agree to Terms/Privacy/AUP, Continue, then Business details (organization: Rival Receipt) and Product details ($29 one-time Rival Receipt). If tax/bank/document verification appears, complete it as owner. Then copy the product checkout link into the site/Hackmas and keep the waitlist as fallback.
2. TrustMRR: listing is NOT free. It requires a payment-provider API key (Stripe, Polar, Lemon Squeezy, Paddle, Dodo, Creem, etc.), an asking price, and a one-time listing plan (Starter $29 / Growth $99 / Pro $249 shown 2026-12-25). Do not invent revenue: after Polar is live, connect its read-only key, list Rival Receipt truthfully at $0 revenue until a completed sale exists, and only pay a listing plan if you choose to. Then paste the TrustMRR URL into Hackmas https://hackmas.dev/product/ and publish.
3. Hackmas: product page already saved (Rival Receipt, live URL, repo URL). It cannot be final/qualifying until the TrustMRR link above is pasted and published; keep checkout link separate from TrustMRR link.

## Hackmas writeup (truthful final draft)
Rival Receipt turns one competitor page into an evidence-quoted receipt: prices shown, promises, proof gaps, positioning gaps, break-even maths at $29 and outreach openers that quote only parsed evidence. The public page is a labelled live sample with $0 revenue and no payment taken. Context.dev free tier is connected at account level and proven with a successful 1-credit scrape of the live page (999 credits remaining); the server handler is in api/context-receipt.js and needs a serverless deploy with CONTEXT_DEV_API_KEY set. Checkout is waitlist/preview only until Polar owner identity verification is completed; TrustMRR listing is pending because it requires a provider API key and a paid listing plan, so no revenue is claimed.
