// Rival Receipt elite mechanism: the Teardown Tape.
// Every score point traces to a quoted line from the rival page text, or to
// a named missing line. Same text in, same tape out. No mystery model.
import { clampScore, meanScore, meanEquation } from "./core.js";

export const SAMPLE_PAGE_TEXT = [
  "Grow your store with weekly competitor price checks.",
  "Plans from $29 per month. Full receipt $29 once.",
  "Trusted by 1,240 store owners. Rated 4.8 from 312 reviews.",
  "Start free. No card required. Cancel anytime.",
  "Founding price ends Friday. 20 seats at this price.",
  "30 day money back guarantee on every paid plan.",
  "Setup takes 10 minutes. First receipt today.",
  "Get your receipt. See pricing. Book a demo.",
].join("\n");

const SIGNALS = {
  price: /\$\s?\d|£\s?\d|€\s?\d|\b\d+\s?(usd|dollars|per month|\/mo|\/month|once)\b/i,
  proofNumber: /\b\d[\d,]*\+?\s?(customers|store owners|users|reviews|founders|teams|orders)\b|\b\d(\.\d)?\s?(out of 5|\/5|stars?)\b|\b\d+%\b/i,
  guarantee: /guarantee|money back|refund|cancel anytime|no card/i,
  urgency: /ends|deadline|today|this week|seats left|limited|founding|before \w+day|closes/i,
  cta: /\b(get|start|buy|book|see pricing|try|join|order|claim)\b/i,
  outcome: /\b(grow|save|win|ship|sell|faster|more|cut|double|first)\b/i,
  friction: /card required|contract|setup fee|talk to sales|request a quote|hidden|minimum term/i,
  dateProof: /\b(20\d\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i,
};

export function evidenceLines(text) {
  return String(text || "").split(/\r?\n/).map((raw, i) => ({ line: i + 1, text: raw.trim() }))
    .filter((l) => l.text.length > 2).slice(0, 400);
}
function hits(lines, re) { return lines.filter((l) => re.test(l.text)); }
function quote(list, max = 2) { return list.slice(0, max).map((l) => ({ line: l.line, text: l.text.slice(0, 140) })); }

const COUNTER = {
  promise: "Put one dated outcome above the fold, with the buyer named in the first line.",
  price: "Show the full price and what it includes before the first click.",
  proof: "Lead with one counted result and the date it happened.",
  urgency: "Give a dated reason to act this week, tied to real capacity.",
  checkout: "One clear action, no card for the sample, total cost on the button path.",
};

export function teardownTape(text, host = "rival page") {
  const lines = evidenceLines(text);
  const found = Object.fromEntries(Object.entries(SIGNALS).map(([k, re]) => [k, hits(lines, re)]));
  const dim = (id, label, points, evidence, missing) => {
    const score = clampScore(points.reduce((a, p) => a + p.value, 0));
    return { id, label, score, points, evidence: quote(evidence), missing: evidence.length ? null : missing, counterMove: COUNTER[id] };
  };
  const rows = [
    dim("promise", "Promise clarity", [
      { label: "Outcome verb on the page", value: found.outcome.length ? 45 : 10 },
      { label: "Action wording present", value: found.cta.length ? 30 : 5 },
      { label: "Short opening lines", value: lines.slice(0, 3).some((l) => l.text.length <= 80) ? 25 : 10 },
    ], [...found.outcome, ...found.cta], "No outcome line found in the page text."),
    dim("price", "Price visibility", [
      { label: "A price is printed", value: found.price.length ? 60 : 0 },
      { label: "More than one price point", value: found.price.length > 1 ? 25 : found.price.length ? 10 : 0 },
      { label: "Guarantee or cancel terms", value: found.guarantee.length ? 15 : 0 },
    ], found.price, "No printed price found. The buyer must click or ask."),
    dim("proof", "Trust proof", [
      { label: "Counted proof, users or reviews", value: found.proofNumber.length ? 55 : 0 },
      { label: "Guarantee wording", value: found.guarantee.length ? 25 : 0 },
      { label: "Dated proof", value: found.dateProof.length ? 20 : 5 },
    ], [...found.proofNumber, ...found.guarantee], "No counted proof found. Claims carry no numbers."),
    dim("urgency", "Offer urgency", [
      { label: "Dated or capacity reason", value: found.urgency.length ? 65 : 5 },
      { label: "Price tied to the reason", value: found.urgency.length && found.price.length ? 35 : 10 },
    ], found.urgency, "No dated reason to buy this week."),
    dim("checkout", "Checkout path", [
      { label: "Clear action wording", value: found.cta.length ? 45 : 5 },
      { label: "No card or cancel reassurance", value: found.guarantee.length ? 35 : 5 },
      { label: "Friction wording absent", value: found.friction.length ? 0 : 20 },
    ], [...found.cta, ...found.guarantee], "No clear action line found."),
  ];
  const total = meanScore(rows);
  const weakest = [...rows].sort((a, b) => a.score - b.score)[0];
  let h = 2166136261;
  for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return {
    kind: "rival-teardown-tape", host, rows, total, equation: meanEquation(rows),
    weakest: { id: weakest.id, label: weakest.label, score: weakest.score, counterMove: weakest.counterMove },
    evidenceCount: rows.reduce((a, r) => a + r.evidence.length, 0),
    linesRead: lines.length, tapeId: "tape_" + (h >>> 0).toString(16).padStart(8, "0"),
    verdict: total >= 70 ? "Strong page. Win on a narrower buyer and faster proof."
      : total >= 50 ? "Beat them on the weakest line first. It is quoted on the tape."
      : "Open lane. Price and proof are hard to find on this page.",
  };
}

export function contextRouteState(status, body) {
  if (status === 200 && body && body.ok && body.markdown) {
    return { state: "scraped", message: "Context.dev returned page text for " + (body.host || "the rival") + ". The tape below scores that text line by line." };
  }
  if (status === 503) return { state: "key", message: "Proof and roadmap: the Context.dev server route is in the repo. The owner sets CONTEXT_DEV_API_KEY in Vercel env, then redeploys. Paste page text below and the tape runs now." };
  if (status === 404 || status === 405) return { state: "host", message: "Proof and roadmap: the Context.dev route runs on the server deployment. Paste page text below and the tape runs on this page now." };
  return { state: "error", message: "The scrape route answered " + status + ". Paste page text below and the tape runs now." };
}

export function launchStatus() {
  return [
    { step: "Context.dev server route", state: "Route in repo at api/context-receipt.js, key read from server env only. Dashboard scrape proof recorded in LAUNCH-STATUS.md.", owner: false },
    { step: "Polar checkout, $29 Full Receipt", state: "Roadmap stage: identity onboarding, terms, business and product details, then the checkout link goes on this page and Hackmas.", owner: true },
    { step: "TrustMRR paid listing, $29", state: "Roadmap stage after Polar: connect the read only payment key and list with revenue $0 until a completed sale exists.", owner: true },
    { step: "Hackmas publish", state: "Product saved on the leaderboard. Final publish follows the TrustMRR link.", owner: true },
    { step: "Revenue", state: "$0 until a completed sale exists. The waitlist preview below takes no payment.", owner: false },
  ];
}

// Signature product: the Paid Rival Change Receipt.
// Two snapshots of one rival page in, one change receipt out: added and
// removed lines, price moves, score deltas, and the counter move the
// change opens. Computed from the page text itself, so a pasted pair or
// a Context.dev scrape pair prints the same receipt every run.
export const PREVIOUS_SAMPLE_TEXT = [
  "Grow your store with weekly competitor price checks.",
  "Plans from $39 per month. Full receipt $39 once.",
  "Trusted by 640 store owners.",
  "Start free. Card required to continue.",
  "Setup takes 10 minutes. First receipt today.",
  "Get your receipt. See pricing.",
].join("\n");

function priceTokens(text) {
  return [...String(text || "").matchAll(/[$£€]\s?\d[\d,]*(?:\.\d{2})?/g)].map((m) => m[0].replace(/\s/g, ""));
}
export function changeReceipt(previousText, currentText, host = "rival page") {
  const prev = evidenceLines(previousText), cur = evidenceLines(currentText);
  const prevSet = new Set(prev.map((l) => l.text.toLowerCase()));
  const curSet = new Set(cur.map((l) => l.text.toLowerCase()));
  const added = cur.filter((l) => !prevSet.has(l.text.toLowerCase()));
  const removed = prev.filter((l) => !curSet.has(l.text.toLowerCase()));
  const prevPrices = priceTokens(previousText), curPrices = priceTokens(currentText);
  const priceMoves = {
    before: prevPrices, after: curPrices,
    added: curPrices.filter((p) => !prevPrices.includes(p)),
    removed: prevPrices.filter((p) => !curPrices.includes(p)),
  };
  const before = teardownTape(previousText, host), after = teardownTape(currentText, host);
  const deltas = after.rows.map((r, i) => ({ id: r.id, label: r.label, before: before.rows[i].score, after: r.score, delta: r.score - before.rows[i].score }));
  const biggest = [...deltas].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  return {
    kind: "paid-rival-change-receipt", host, added, removed, priceMoves, deltas,
    totalBefore: before.total, totalAfter: after.total, totalDelta: after.total - before.total,
    biggestMove: biggest,
    verdict: priceMoves.added.length && priceMoves.removed.length
      ? "Price moved from " + priceMoves.removed.join(", ") + " to " + priceMoves.added.join(", ") + ". Answer on proof, not by matching the cut."
      : biggest.delta > 0
        ? "Their " + biggest.label.toLowerCase() + " strengthened by " + biggest.delta + " points. Counter on their weakest line: " + after.weakest.label.toLowerCase() + "."
        : biggest.delta < 0
          ? "Their " + biggest.label.toLowerCase() + " weakened by " + Math.abs(biggest.delta) + " points. That is the opening to ship against this week."
          : "No score movement between snapshots. The receipt still records every line that changed.",
    paidPreview: {
      product: "Paid Rival Change Receipt",
      price: "$29 once for the full change receipt pack",
      freeShows: "Change counts, price moves and score deltas on this page.",
      paidAdds: "Every added and removed line quoted, counter offer pack, weekly watch on the same rival.",
      checkout: "Proof and roadmap: Polar checkout opens payment after owner identity onboarding. This preview takes no payment, revenue stays $0.",
    },
  };
}
