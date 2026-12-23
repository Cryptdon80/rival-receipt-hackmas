// Rival Receipt core logic. Pure functions, shared by browser and tests.
export function normalizeUrl(input) {
  const raw = String(input || "").trim();
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : "https://" + raw;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) return null;
    return { url: u.href, host: u.hostname.replace(/^www\./, "") };
  } catch { return null; }
}
export function hashCode(s) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h >>> 0);
}
const ANGLES = {
  saas: ["Faster setup", "Clearer pricing", "Proof before payment"],
  store: ["Bundle value", "Delivery certainty", "Returns without friction"],
  agency: ["Fixed scope", "First result date", "Proof pack included"],
  creator: ["Post ready clips", "One clear niche", "Weekly proof board"],
};
// Demo scoring only. Live scores must come from Context.dev scrape, brand and map data.
export function demoReceipt(host, category = "saas") {
  const h = hashCode(host + category);
  const pick = (n, min, span) => min + ((h >> n) % span);
  const rows = [
    { label: "Promise clarity", score: pick(0, 42, 52), note: "Headline states an outcome, proof sits lower on the page." },
    { label: "Price visibility", score: pick(3, 35, 60), note: "Entry price found. Total cost needs one more click." },
    { label: "Trust proof", score: pick(6, 28, 58), note: "Logos or reviews present. Numbers are thin." },
    { label: "Offer urgency", score: pick(9, 30, 55), note: "No dated reason to buy this week." },
    { label: "Mobile checkout path", score: pick(12, 45, 50), note: "Main action visible. Form length is the risk." },
  ];
  const total = Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length);
  return { host, category, rows, total, angles: ANGLES[category] || ANGLES.saas,
    verdict: total >= 70 ? "Strong rival. Win on a narrower buyer and faster proof."
      : total >= 55 ? "Beat them on clarity. Put price, proof and date above the fold."
      : "Open lane. Their page leaves price and proof hard to find." };
}
export function profitCalc({ gross = 0, refunds = 0, chargebacks = 0, fees = 0, ads = 0, delivery = 0 } = {}) {
  const n = (v) => Math.max(0, Number(v) || 0);
  const profit = n(gross) - n(refunds) - n(chargebacks) - n(fees) - n(ads) - n(delivery);
  return { profit: Math.round(profit * 100) / 100, qualifies: profit > 0,
    margin: n(gross) ? Math.round((profit / n(gross)) * 1000) / 10 : 0 };
}
export function foundingPrice(sales) {
  // Price rises $10 after every 5 founding sales, capped. Scarcity must be real in production.
  const s = Math.max(0, Math.floor(Number(sales) || 0));
  return Math.min(149, 99 + Math.floor(s / 5) * 10);
}
export function proofCsv(rows) {
  const head = "order_id,date,currency,amount,refund,chargeback,fee,product_id";
  const esc = (v) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
  return [head, ...rows.map(r => [r.orderId, r.date, r.currency, r.amount, r.refund, r.chargeback, r.fee, r.productId].map(esc).join(","))].join("\n");
}
export function creditPlan() {
  // Based on Context.dev docs checked 2026-12-23. Verify before launch.
  return [
    { step: "Map rival site URLs", endpoint: "GET /v1/web/urls", credits: 1 },
    { step: "Scrape pricing and home page", endpoint: "POST /v1/web/scrape", credits: 2 },
    { step: "Brand and styleguide lookup", endpoint: "POST /v1/brand", credits: 10 },
    { step: "Weekly price monitor run", endpoint: "POST /v1/monitors", credits: 1 },
  ];
}
