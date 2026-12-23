// Server stub only. Do not put a Context.dev key in browser code.
// Production plan, after DoN claims credits and approves deploy:
// 1. Read CONTEXT_DEV_API_KEY from the server environment.
// 2. Map URLs, scrape home and pricing pages, look up brand data.
// 3. Return structured fields. Cache by host to protect credits.
// This prototype never calls Context.dev and never accepts a key from a visitor.
export default function handler(req, res) {
  res.status(501).json({
    ok: false,
    error: "Prototype mode. Context.dev is not connected yet.",
    next: "Claim Hackmas credits, set the server environment variable, then implement map, scrape and brand calls."
  });
}
