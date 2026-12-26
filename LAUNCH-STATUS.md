# Rival Receipt launch status

## Proof
- Context.dev free account is set up with 1,000 one time credits. A dashboard scrape of the Rival Receipt site succeeded and used 1 credit.
- The server route at api/context-receipt.js reads CONTEXT_DEV_API_KEY from the server environment only. No key sits in browser code.
- Scores are rule based and shown with their arithmetic mean, so the headline always matches the rows.
- Revenue is $0 until a completed sale exists. No checkout or revenue is claimed before then.

- Teardown Tape scores pasted or scraped page text line by line, every point quoted.

## Roadmap, roadmap stages
1. Set CONTEXT_DEV_API_KEY in Vercel env from the Context.dev dashboard, then redeploy and test one rival URL end to end.
2. Polar checkout: finish onboarding with legal name, country and date of birth, agree to terms, add business and product details for the $29 full receipt, then paste the checkout link into the site and Hackmas. Stop for tax, bank or document verification and complete it as owner.
3. TrustMRR listing: after Polar is live, connect the read only payment key, list with $0 revenue until a completed sale, choose the paid listing tier as owner, then paste the TrustMRR URL into Hackmas and publish.
4. Hackmas product is saved. Final publish follows the TrustMRR link.
