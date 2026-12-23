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
  // Unsigned shift: a signed shift on a large hash goes negative and
  // shrinks scores toward zero, which broke bar scaling.
  const pick = (n, min, span) => min + ((h >>> n) % span);
  const rows = [
    { label: "Promise clarity", score: pick(0, 42, 52), note: "Headline states an outcome, proof sits lower on the page." },
    { label: "Price visibility", score: pick(3, 35, 60), note: "Entry price found. Total cost needs one more click." },
    { label: "Trust proof", score: pick(6, 28, 58), note: "Logos or reviews present. Numbers are thin." },
    { label: "Offer urgency", score: pick(9, 30, 55), note: "No dated reason to buy this week." },
    { label: "Mobile checkout path", score: pick(12, 45, 50), note: "Main action visible. Form length is the risk." },
  ];
  for (const r of rows) r.score = clampScore(r.score);
  const total = meanScore(rows);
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

// Score safety: every displayed score and bar width is clamped to 0 to 100.
export function clampScore(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}
// Correct arithmetic scale: the track is 0 to 100, so the fill length is
// exactly the score as a percent of the full track. A score of 25 fills
// one quarter, 50 fills half, 75 fills three quarters. No offset, no
// minimum fill, no rescaling to the highest row.
export function barWidthPercent(score) {
  return clampScore(score);
}
export const BAR_SCALE_TICKS = [0, 25, 50, 75, 100];
// The headline total is the plain arithmetic mean of the five scores,
// rounded to a whole number and clamped to the same 0 to 100 scale.
export function meanScore(rows) {
  const scores = (Array.isArray(rows) ? rows : []).map(r => clampScore(r && r.score));
  if (!scores.length) return 0;
  return clampScore(Math.round(scores.reduce((a, s) => a + s, 0) / scores.length));
}
export function meanEquation(rows) {
  const scores = (Array.isArray(rows) ? rows : []).map(r => clampScore(r && r.score));
  if (!scores.length) return "0 / 100";
  return "(" + scores.join(" + ") + ") / " + scores.length + " = " + meanScore(rows) + " / 100";
}

// Email capture. There is no backend: nothing is sent anywhere, no mailing
// list is joined, and the owner cannot see the address. The only storage
// is localStorage in the visitor's own browser, and the copy on the page
// says exactly that.
export const EMAIL_STORAGE_KEY = "rival-receipt-email-capture-v1";
export const EMAIL_BACKEND_CONNECTED = false;
export function normalizeEmail(input) {
  const email = String(input || "").trim().toLowerCase();
  if (!email || email.length > 254) return null;
  // One @, a dotted domain, no spaces. Deliberately simple and strict.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  const [local, domain] = email.split("@");
  if (!local || local.startsWith(".") || local.endsWith(".") || email.includes("..") || domain.startsWith("-") || domain.endsWith("-") || domain.startsWith(".") || domain.endsWith(".")) return null;
  return email;
}
export function emailCaptureRecord(input, { plan = null, host = null, now = null } = {}) {
  const email = normalizeEmail(input);
  if (!email) return null;
  return {
    email,
    plan: ["sample", "full", "founding"].includes(plan) ? plan : null,
    host: host ? String(host) : null,
    savedAt: now ? String(now) : new Date().toISOString(),
    storage: "localStorage only",
    backendConnected: EMAIL_BACKEND_CONNECTED,
    sentAnywhere: false,
  };
}

// Pricing gate. The free sample is five scores plus the verdict only.
// Full receipt content stays hidden until a paid plan is chosen in the
// pricing UI. Choosing a plan in this prototype only opens a labelled
// demo preview: checkout is not live, no payment is taken, and live
// delivery is an owner step after a real checkout exists.
export const CHECKOUT_LIVE = false;
export const CONTEXT_CONNECTED = false;
export function receiptGate(choice) {
  const plan = ["sample", "full", "founding"].includes(choice) ? choice : null;
  if (plan === "full" || plan === "founding") {
    return {
      plan, sample: true, fullPreview: true, checkoutLive: CHECKOUT_LIVE,
      paymentTaken: false,
      message: "Checkout is not live yet and no payment was taken. Connecting checkout is an owner step. This is a demo preview of full receipt delivery. In the live version the full receipt is delivered after a completed checkout.",
    };
  }
  return {
    plan, sample: true, fullPreview: false, checkoutLive: CHECKOUT_LIVE,
    paymentTaken: false,
    message: "Free sample: five scores and the verdict only. Choose Full Receipt or Founding Watch in pricing to preview full receipt delivery. Checkout is not live yet, so no payment is taken here.",
  };
}

// Full receipt sections for the gated delivery preview. Prices, screenshots
// and brand data are NOT collected in this prototype, so those sections say
// so plainly instead of inventing rival data. Hooks and the outreach script
// are demo copy built from the simulated sample scores.
export function fullReceipt(host, category = "saas") {
  const base = demoReceipt(host, category);
  const rows = base.rows.map(r => ({ ...r, score: clampScore(r.score) }));
  const weakest = [...rows].sort((a, b) => a.score - b.score)[0];
  return {
    ...base, rows, total: clampScore(base.total),
    simulated: true, contextConnected: CONTEXT_CONNECTED,
    sections: [
      { id: "scores", title: "Scores and verdict" },
      { id: "prices", title: "Exact prices found", body: "Not collected in this demo. Context.dev is not connected and the Hackmas credits have not been claimed, so no rival prices were read. The live version lists each price with its source page link here." },
      { id: "proof", title: "Proof gaps", body: "Simulated demo read: " + weakest.label.toLowerCase() + " is the weakest simulated score at " + weakest.score + " out of 100. " + weakest.note + " Live proof gaps come from scraped public pages, not from this demo." },
      { id: "screenshots", title: "Page screenshots", body: "Not captured in this demo. The live version attaches home and pricing page screenshots here." },
      { id: "brand", title: "Brand sheet", body: "Not collected in this demo. Logo, colours and style cues need the planned Context.dev brand lookup, which is not connected yet." },
      { id: "angles", title: "Three counter offers to test", items: base.angles },
      { id: "hooks", title: "Five post hooks", items: [
        "I read " + host + " like a receipt. The weakest line was " + weakest.label.toLowerCase() + ".",
        "Before you copy a rival price, check what their page fails to prove.",
        "Five scores, one verdict, three counter offers. That is the whole teardown.",
        "Your rival promises an outcome. Where is the dated proof?",
        "Price with proof. Put the number, the evidence and the date above the fold.",
      ] },
      { id: "outreach", title: "One outreach script", body: "Hi, I made a sample receipt for a rival in your niche. It scores promise, price visibility and proof, then lists three counter offers. Want me to send the sample for your closest rival? No pitch attached. If it is useful, the full receipt is $29 once when checkout opens." },
    ],
  };
}

const escHtml = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Standalone printable receipt file the buyer can download and keep.
// Self contained HTML with inline styles, no scripts, no external assets.
export function fullReceiptHtml(receipt) {
  const rows = receipt.rows.map(r =>
    `<div class="row"><div class="top"><span>${escHtml(r.label)}</span><span>${clampScore(r.score)} / 100</span></div>` +
    `<div class="bar" role="meter" aria-label="${escHtml(r.label)} score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${clampScore(r.score)}"><i style="width:${barWidthPercent(r.score)}%"></i></div><p>${escHtml(r.note)}</p></div>`).join("");
  const scale = `<div class="scale" aria-hidden="true">${BAR_SCALE_TICKS.map(t => `<span>${t}</span>`).join("")}</div>` +
    `<p class="note">Bar scale 0 to 100. Fill length equals the score as a percent of the full track.</p>` +
    `<p class="note">Rival strength is the arithmetic mean: ${escHtml(meanEquation(receipt.rows))}</p>`;
  const sections = receipt.sections.filter(s => s.id !== "scores").map(s =>
    `<section><h2>${escHtml(s.title)}</h2>` +
    (s.items ? "<ol>" + s.items.map(i => `<li>${escHtml(i)}</li>`).join("") + "</ol>" : `<p>${escHtml(s.body)}</p>`) +
    "</section>").join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Rival Receipt for ${escHtml(receipt.host)}</title><style>` +
    `body{font-family:ui-monospace,Menlo,monospace;background:#f6f1e7;color:#14213d;margin:0;padding:18px}` +
    `.receipt{max-width:560px;margin:auto;background:#fffdf6;padding:28px 24px}` +
    `h1{font-size:1.3rem;text-align:center;letter-spacing:.2em}h2{font-size:1rem;margin:22px 0 8px}` +
    `.host{text-align:center;font-weight:900;font-size:1.2rem}.note{color:#6b7280;font-size:.85rem;text-align:center}` +
    `.total{font-size:3rem;font-weight:900}.bar{height:8px;background:#eee3cb;border-radius:99px;overflow:hidden;margin:8px 0}` +
    `.bar i{display:block;height:100%;max-width:100%;background:#e4572e}` +
    `.row{padding:12px 0;border-bottom:1px dotted #cbbfa3}.top{display:flex;justify-content:space-between;font-weight:800}` +
    `.scale{display:flex;justify-content:space-between;font-size:.75rem;color:#6b7280;margin-top:14px}` +
    `p{line-height:1.55}@media print{body{background:#fff;padding:0}.receipt{max-width:none}}` +
    `</style></head><body><div class="receipt"><h1>RIVAL RECEIPT</h1>` +
    `<div class="host">${escHtml(receipt.host)}</div>` +
    `<p class="note">Demo preview. Scores are simulated. Context.dev is not connected, credits have not been claimed, and checkout is not live. No payment was taken for this preview.</p>` +
    `<p>Rival strength<br><span class="total">${clampScore(receipt.total)}</span> / 100</p>` +
    `<p>${escHtml(receipt.verdict)}</p>${scale}${rows}${sections}` +
    `<p class="note">Thank you. Price with proof.</p></div></body></html>`;
}
export function receiptFileName(host) {
  const safe = String(host || "rival").toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^-+|-+$/g, "") || "rival";
  return "rival-receipt-" + safe + ".html";
}
