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

// Rival page text parser. Real now, runs in the browser on text the
// visitor pastes. Nothing is fetched and nothing is sent anywhere.
// Every score is computed from evidence actually found in that text,
// so different pasted pages produce different receipts. Same text in,
// same receipt out. A score line with no evidence says so plainly.
export const NOT_FOUND = "not found in pasted text";
export const SAMPLE_RIVAL_TEXT = [
  "Grow your store without hiring a marketer",
  "Turn one product page into a week of posts in minutes.",
  "Starter $49/month. Growth $99/month. Scale $199/month.",
  "Rated 4.8 from 612 reviews by 2,300 stores.",
  "Store owners saw 38% more orders in 30 days.",
  "Limited launch pricing ends Friday. Only 12 spots left this month.",
  "Start free trial. No card required.",
  "Add to cart or book a demo to see it on your store.",
].join("\n");

const clip = (s, n = 140) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "..." : t;
};
const uniqBy = (items, key) => {
  const seen = new Set(), out = [];
  for (const it of items) { const k = key(it); if (!seen.has(k)) { seen.add(k); out.push(it); } }
  return out;
};

export function parseRivalText(input, { urlLabel = "" } = {}) {
  const rawFull = String(input || "");
  const truncated = rawFull.length > 20000;
  const raw = rawFull.slice(0, 20000);
  const lines = raw.split(/\r?\n/).map(l => l.replace(/^[\s\-*•>#]+/, "").trim()).filter(Boolean);
  // Long pasted paragraphs still count: split them into sentences too.
  const units = [];
  for (const line of lines) {
    if (line.length <= 180) units.push(line);
    else for (const s of line.split(/(?<=[.!?])\s+/)) if (s.trim()) units.push(s.trim());
  }
  const text = units.join("\n");
  const labelNorm = normalizeUrl(urlLabel);
  const label = labelNorm ? labelNorm.host : clip(urlLabel, 60) || "pasted rival page";
  const wordCount = (raw.match(/\S+/g) || []).length;

  // Prices, with the line each price was found on.
  const prices = [];
  const priceRe = /([$£€₦])\s?(\d[\d,]*(?:\.\d{1,2})?)(\s*(?:\/\s*(?:month|mo|year|yr)|per\s+(?:month|year)|once|one[- ]time))?/gi;
  for (const line of units) {
    for (const m of line.matchAll(priceRe)) {
      const amount = Number(m[2].replaceAll(",", ""));
      if (!Number.isFinite(amount)) continue;
      const period = (m[3] || "").trim().toLowerCase().replace(/\s+/g, " ");
      prices.push({ display: m[1] + m[2] + (period ? " " + period : ""), amount, currency: m[1], period: period || null, evidence: clip(line) });
    }
    for (const m of line.matchAll(/\b(\d+(?:\.\d{1,2})?)\s*(USD|dollars)\b/gi)) {
      prices.push({ display: m[1] + " " + m[2].toUpperCase(), amount: Number(m[1]), currency: "USD", period: null, evidence: clip(line) });
    }
  }
  const pricesFound = uniqBy(prices, p => p.display.toLowerCase());
  const freeFound = /\bfree\b/i.test(text);

  // Promise and headline lines: outcome language, early position helps.
  const outcomeRe = /\b(save|grow|sell|book|get|turn|stop|without|more|faster|increase|cut|launch|find|win|ship|automate|convert|double|build|write|send|fill|close)\b/i;
  const ctaOnlyRe = /^(buy|checkout|start|get started|sign up|add to cart|subscribe|order|book a|try|join)\b/i;
  const promiseLines = [];
  units.forEach((line, i) => {
    if (line.length < 14 || line.length > 120) return;
    if (ctaOnlyRe.test(line) && line.length < 45) return;
    if (/^[$£€₦]?\d/.test(line)) return;
    if (/[$£€₦]\s?\d/.test(line)) return;
    if (/\b(reviews?|rated|guarantee|refund|limited|spots left|add to cart|free trial)\b/i.test(line)) return;
    let points = 0;
    if (outcomeRe.test(line)) points += 2;
    if (/\byou(r)?\b/i.test(line)) points += 1;
    if (/\d/.test(line)) points += 1;
    if (i < 3 && line.length >= 20) points += 2;
    if (points >= 3) promiseLines.push({ text: clip(line), points });
  });
  const promises = uniqBy(promiseLines.sort((a, b) => b.points - a.points), p => p.text.toLowerCase()).slice(0, 4);

  // Proof signals by type, each with its quoted line.
  const proofRules = [
    ["reviews", "Reviews or rating", /\b(reviews?|testimonials?|rated|rating|stars?|★)\b/i],
    ["numbers", "Customer or result numbers", /\b\d[\d,]*\+?\s*(customers|users|stores|founders|teams|orders|sales|clients|businesses|reviews)\b|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|\b\d\.\d\s*(?:\/\s*5|stars?)\b/i],
    ["guarantee", "Guarantee or refund", /\b(guarantee|money[- ]back|refund|risk[- ]free)\b/i],
    ["logos", "Logos or featured proof", /\b(trusted by|featured in|as seen|customers include|used by teams at)\b/i],
    ["case", "Case study or named result", /\b(case study|increased .{0,30} by|results? for|before and after)\b/i],
  ];
  const proofSignals = [];
  for (const [type, label2, re] of proofRules) {
    for (const line of units) if (re.test(line)) proofSignals.push({ type, label: label2, evidence: clip(line) });
  }
  const proof = uniqBy(proofSignals, p => p.type + "|" + p.evidence.toLowerCase()).slice(0, 10);
  const proofTypes = [...new Set(proof.map(p => p.type))];

  const urgencyRe = /\b(limited|ends? (today|tonight|friday|monday|soon)|only \d+ (left|spots|seats)|spots? left|deadline|hurry|last chance|sale ends|offer ends|this week only|while stocks last|closing soon)\b/i;
  const urgency = uniqBy(units.filter(l => urgencyRe.test(l)).map(l => ({ evidence: clip(l) })), u => u.evidence.toLowerCase()).slice(0, 5);

  const ctaRe = /\b(buy now|checkout|add to cart|start (free|now|your)|get started|sign up|subscribe|order now|book a (demo|call)|try (it )?free|join now|claim|pay now|start trial)\b/i;
  const ctas = uniqBy(units.filter(l => ctaRe.test(l)).map(l => ({ evidence: clip(l) })), c => c.evidence.toLowerCase()).slice(0, 6);
  const checkoutWords = /\b(checkout|cart|pay|payment|card required|no card)\b/i.test(text);

  const gapDefs = [
    ["price", "No price in the pasted text", pricesFound.length === 0, "A buyer cannot compare cost without leaving the page or asking."],
    ["promise", "No clear promise line", promises.length === 0, "No headline line states an outcome for a named buyer."],
    ["reviews", "No reviews or rating", !proofTypes.includes("reviews"), "No review count, rating or testimonial was pasted."],
    ["numbers", "No customer or result numbers", !proofTypes.includes("numbers"), "Claims carry no count, percent or result figure."],
    ["guarantee", "No guarantee or refund line", !proofTypes.includes("guarantee"), "Nothing in the text lowers the risk of trying."],
    ["logos", "No logos or featured proof", !proofTypes.includes("logos"), "No trusted by, featured in or named customer proof."],
    ["urgency", "No dated reason to act now", urgency.length === 0, "No deadline, limit or closing date in the text."],
    ["cta", "No clear call to action", ctas.length === 0, "No buy, start, book or checkout line was pasted."],
  ];
  const gaps = gapDefs.filter(g => g[2]).map(([id, label3, , detail]) => ({ id, label: label3, detail }));

  const ev = (list, pick) => list.length ? '"' + pick(list[0]) + '"' : NOT_FOUND;
  const hasNumberPromise = promises.some(p => /\d/.test(p.text));
  const rows = [
    { id: "promise", label: "Promise clarity",
      score: promises.length ? clampScore(30 + Math.min(2, promises.length - 1) * 12 + (hasNumberPromise ? 10 : 0) + (promises.some(p => /\byou(r)?\b/i.test(p.text)) ? 12 : 0) + (promises[0].text.length >= 25 && promises[0].text.length <= 85 ? 10 : 0)) : 0,
      evidence: ev(promises, p => p.text),
      note: promises.length + " promise line(s) found. Score rises with count, a number, you language and headline length." },
    { id: "price", label: "Price visibility",
      score: pricesFound.length ? clampScore(35 + Math.min(3, pricesFound.length - 1) * 12 + (pricesFound.some(p => p.period) ? 15 : 0) + (new Set(pricesFound.map(p => p.amount)).size > 1 ? 8 : 0) + (freeFound ? 5 : 0)) : 0,
      evidence: ev(pricesFound, p => p.evidence),
      note: pricesFound.length + " distinct price(s) found" + (pricesFound.length ? ": " + pricesFound.map(p => p.display).join(", ") + "." : ".") },
    { id: "trust", label: "Trust proof",
      score: clampScore((proofTypes.includes("reviews") ? 26 : 0) + (proofTypes.includes("numbers") ? 22 : 0) + (proofTypes.includes("guarantee") ? 20 : 0) + (proofTypes.includes("logos") ? 18 : 0) + (proofTypes.includes("case") ? 14 : 0)),
      evidence: ev(proof, p => p.evidence),
      note: proofTypes.length + " of 5 proof types found" + (proofTypes.length ? ": " + proofTypes.join(", ") + "." : ".") },
    { id: "urgency", label: "Offer urgency",
      score: urgency.length ? clampScore(42 + Math.min(2, urgency.length - 1) * 14 + (urgency.some(u => /\d|friday|monday|today|tonight|deadline/i.test(u.evidence)) ? 16 : 0)) : 0,
      evidence: ev(urgency, u => u.evidence),
      note: urgency.length + " urgency line(s) found. A specific date or remaining count scores higher." },
    { id: "checkout", label: "Checkout path in text",
      score: ctas.length ? clampScore(35 + Math.min(3, ctas.length - 1) * 12 + (checkoutWords ? 15 : 0) + (/free trial|no card/i.test(text) ? 10 : 0)) : 0,
      evidence: ev(ctas, c => c.evidence),
      note: ctas.length + " call to action line(s) found. Pasted text cannot judge mobile layout, so this scores words only." },
  ];
  const total = meanScore(rows);
  const ok = wordCount >= 8;
  return {
    ok, label, wordCount, lineCount: lines.length, truncated,
    message: ok ? "Parsed " + wordCount + " words from the pasted text. Scores come only from evidence quoted below."
      : "Paste more of the rival page first. At least a headline, a price line and a call to action give the parser something real to score.",
    prices: pricesFound, freeFound, promises, proof, proofTypes, urgency, ctas, gaps, rows, total,
    verdict: !ok ? "Not enough pasted text to judge this rival."
      : total >= 70 ? "Strong page in the pasted text. Win on a narrower buyer, a dated proof point, or a lower risk first step."
      : total >= 45 ? "Beat them on the gaps below. Put the missing price, proof or guarantee where a buyer sees it first."
      : "Open lane in the pasted text. Price, proof or the next step is missing, so a clear page can win the click.",
    counterOffers: counterOffersFromEvidence({ gaps, prices: pricesFound, proofTypes, total }),
    source: "pasted text only, parsed in this browser",
  };
}
export const evidenceReceipt = parseRivalText;

export function counterOffersFromEvidence({ gaps = [], prices = [], proofTypes = [], total = 0 } = {}) {
  const byGap = {
    price: { title: "Put one exact price above the fold", basedOn: "No price in the pasted text", offer: "Lead with a single starting price and what it includes, so the buyer never has to ask what it costs." },
    promise: { title: "Name the buyer and the outcome in one line", basedOn: "No clear promise line", offer: "Write the headline for one buyer type with a dated result, for example first result in 7 days or the setup is free." },
    reviews: { title: "Show a review count with a name attached", basedOn: "No reviews or rating", offer: "Put a real rating, review count and one named quote next to the price, not buried at the bottom." },
    numbers: { title: "Publish one counted result", basedOn: "No customer or result numbers", offer: "State how many buyers, orders or hours saved, with the date it was counted. One true number beats five adjectives." },
    guarantee: { title: "Remove the risk in writing", basedOn: "No guarantee or refund line", offer: "Offer a plain refund window or a first result guarantee beside the buy button, with the exact terms." },
    logos: { title: "Borrow proof the rival does not show", basedOn: "No logos or featured proof", offer: "Show named customers, marketplaces or communities that already trust you, only where you have permission." },
    urgency: { title: "Give a real reason to buy this week", basedOn: "No dated reason to act now", offer: "Use a true dated bonus, cohort start or price change date. No fake countdown." },
    cta: { title: "One obvious next step", basedOn: "No clear call to action", offer: "Use one repeated action with the price beside it, for example Start for $29 once, no card for the sample." },
  };
  const offers = gaps.map(g => byGap[g.id]).filter(Boolean);
  const entry = prices.length ? [...prices].sort((a, b) => a.amount - b.amount)[0] : null;
  const fillers = [
    entry
      ? { title: "Anchor against their entry price", basedOn: "Lowest price found: " + entry.display, offer: "Price the first step under or beside " + entry.display + " with proof included, so the comparison is cost plus evidence, not cost alone." }
      : { title: "Sample first, payment second", basedOn: "No entry price to anchor against", offer: "Give a free sample result before asking for payment, then charge once for the full version." },
    { title: "Proof before payment", basedOn: proofTypes.length ? "Proof types present: " + proofTypes.join(", ") : "No proof types found", offer: "Show the evidence a buyer can check in under a minute, then ask for the order. Date every claim." },
    { title: "Narrower buyer, faster first result", basedOn: "Rival strength from pasted text: " + clampScore(total) + " / 100", offer: "Pick one buyer type the rival page speaks to only in general, and promise their first result by a named day." },
  ];
  for (const f of fillers) { if (offers.length >= 3) break; if (!offers.some(o => o.title === f.title)) offers.push(f); }
  return offers.slice(0, 3);
}
