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

// Evidence spans. Every extracted item carries span {start, end, quote}
// where start and end are string offsets into the original pasted text,
// so source.slice(start, end) === quote always. Repeated identical lines
// keep separate occurrence spans, so each repeat points at its own place
// in the source instead of collapsing onto the first match.
export function makeSpan(source, start, end) {
  return { start, end, quote: String(source).slice(start, end) };
}
export function verifySpan(source, span) {
  return Boolean(span) && Number.isInteger(span.start) && Number.isInteger(span.end) &&
    span.start >= 0 && span.end > span.start && span.end <= String(source).length &&
    String(source).slice(span.start, span.end) === span.quote;
}

// Split the pasted text into units (lines, then sentences, then chunks of
// very long run-on lines) while remembering where each unit sits in the
// original text. CRLF, CR and LF line breaks all work, and leading list
// markers are skipped by moving the start offset, never by editing text.
function buildUnits(raw) {
  const units = [];
  let lineCount = 0;
  const pushUnit = (start, end, lineIndex) => {
    if (end <= start) return;
    units.push({ start, end, text: raw.slice(start, end), lineIndex, index: units.length });
  };
  const pushChunked = (start, end, lineIndex) => {
    let s = start;
    while (end - s > 180) {
      let cut = raw.lastIndexOf(" ", s + 180);
      if (cut <= s + 40) cut = raw.lastIndexOf("\t", s + 180);
      if (cut <= s + 40) cut = s + 180;
      let e = cut;
      while (e > s && /\s/.test(raw[e - 1])) e -= 1;
      pushUnit(s, e, lineIndex);
      s = cut;
      while (s < end && /\s/.test(raw[s])) s += 1;
    }
    pushUnit(s, end, lineIndex);
  };
  const pushSegment = (start, end, lineIndex) => {
    let s = start, e = end;
    while (s < e && /\s/.test(raw[s])) s += 1;
    while (e > s && /\s/.test(raw[e - 1])) e -= 1;
    if (e <= s) return;
    if (e - s <= 180) { pushUnit(s, e, lineIndex); return; }
    // Long paragraph: sentence pieces first, chunking any run-on piece.
    const text = raw.slice(s, e);
    let last = 0, split = false;
    for (const m of text.matchAll(/[.!?]+["')\]]*(?=\s|$)/g)) {
      const pieceEnd = m.index + m[0].length;
      if (pieceEnd <= last) continue;
      split = true;
      const piece = text.slice(last, pieceEnd);
      const lead = piece.length - piece.trimStart().length;
      const trail = piece.length - piece.trimEnd().length;
      const ps = s + last + lead, pe = s + pieceEnd - trail;
      if (pe - ps > 180) pushChunked(ps, pe, lineIndex); else pushUnit(ps, pe, lineIndex);
      last = pieceEnd;
    }
    if (!split || last < text.length) {
      const rest = text.slice(last);
      const lead = rest.length - rest.trimStart().length;
      const trail = rest.length - rest.trimEnd().length;
      const ps = s + last + lead, pe = e - trail;
      if (pe > ps) { if (pe - ps > 180) pushChunked(ps, pe, lineIndex); else pushUnit(ps, pe, lineIndex); }
    }
  };
  let lineStart = 0, lineIndex = 0;
  for (let i = 0; i <= raw.length; i += 1) {
    const atEnd = i === raw.length;
    if (!atEnd && raw[i] !== "\n" && raw[i] !== "\r") continue;
    let s = lineStart, e = i;
    const lead = raw.slice(s, e).match(/^[\s\-*•>#]+/);
    if (lead) s += lead[0].length;
    while (e > s && /\s/.test(raw[e - 1])) e -= 1;
    if (e > s) { lineCount += 1; pushSegment(s, e, lineIndex); }
    lineIndex += 1;
    if (atEnd) break;
    if (raw[i] === "\r" && raw[i + 1] === "\n") i += 1;
    lineStart = i + 1;
  }
  return { units, lineCount };
}

// Matching runs on a whitespace-collapsed copy of each unit so tabs,
// double spaces and stray gaps still match phrases like "money back" or
// "start free trial". The index map translates every match back to exact
// offsets in the original text, messy whitespace included in the quote.
function normalizeUnit(unit) {
  let norm = "";
  const map = [];
  for (let i = 0; i < unit.text.length; i += 1) {
    const ch = unit.text[i];
    if (/\s/.test(ch)) {
      if (norm && !norm.endsWith(" ")) { norm += " "; map.push(unit.start + i); }
      continue;
    }
    norm += ch;
    map.push(unit.start + i);
  }
  if (norm.endsWith(" ")) { norm = norm.slice(0, -1); map.pop(); }
  return { norm, map };
}
function spanFromNorm(raw, unit, normStart, normEnd) {
  const { map } = unit._norm;
  const start = map[normStart];
  const end = map[normEnd - 1] + 1;
  return makeSpan(raw, start, end);
}

const NAV_WORDS = ["home", "pricing", "features", "about", "login", "log in", "sign up", "contact", "blog", "products", "cart", "account", "menu", "search", "faq", "support", "dashboard"];
function isJunkUnit(norm) {
  const low = norm.toLowerCase();
  if (/(©|\(c\)|copyright|all rights reserved|privacy policy|terms of (service|use)|cookie (policy|settings)|do not sell)/i.test(low)) return true;
  const navHits = NAV_WORDS.filter(w => new RegExp("(^|[^a-z])" + w.replace(" ", "\\s+") + "([^a-z]|$)").test(low)).length;
  const separators = (low.match(/[|•·/]/g) || []).length;
  if (navHits >= 3 && separators >= 2) return true;
  // A bare row of menu words with no sentence in it is navigation, not copy.
  const tokens = low.replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
  if (tokens.length >= 4 && tokens.every(t => NAV_WORDS.includes(t) || t === "in" || t === "up")) return true;
  return false;
}

// Group identical items into one entry that keeps every occurrence span.
// Distinct counts stay honest (a price pasted three times is one price),
// while each repeat still points at its own offset in the source.
function groupOccurrences(items, keyOf) {
  const byKey = new Map(), out = [];
  for (const item of items) {
    const key = keyOf(item);
    const existing = byKey.get(key);
    if (existing) {
      existing.occurrences.push(item.occurrence);
      existing.occurrenceCount = existing.occurrences.length;
    } else {
      const entry = { ...item.entry, occurrences: [item.occurrence], occurrenceCount: 1 };
      byKey.set(key, entry);
      out.push(entry);
    }
  }
  return out;
}

const AMOUNT_SRC = "(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)";
const PERIOD_SRC = "(?:\\s*(?:\\/\\s*|per\\s+|per(?=month|year)))?\\s*(month|monthly|mo|year|yearly|yr|once|one[- ]time)(?![a-z])";
function parseAmount(token) {
  const t = String(token);
  if (/^\d{1,3}(,\d{3})+/.test(t)) return Number(t.replaceAll(",", ""));
  return Number(t.replace(",", "."));
}
function canonicalPeriod(word) {
  if (!word) return null;
  const w = word.toLowerCase();
  if (w === "month" || w === "monthly" || w === "mo") return "/month";
  if (w === "year" || w === "yearly" || w === "yr") return "/year";
  if (w === "once") return "once";
  return "one-time";
}

export function parseRivalText(input, { urlLabel = "" } = {}) {
  const rawFull = String(input || "");
  const truncated = rawFull.length > 20000;
  const raw = rawFull.slice(0, 20000);
  const { units, lineCount } = buildUnits(raw);
  for (const unit of units) {
    unit._norm = normalizeUnit(unit);
    unit.norm = unit._norm.norm;
    unit.junk = isJunkUnit(unit.norm);
    unit.span = makeSpan(raw, unit.start, unit.end);
    unit.evidence = clip(unit.norm);
  }
  const text = units.map(u => u.norm).join("\n");
  const labelNorm = normalizeUrl(urlLabel);
  const label = labelNorm ? labelNorm.host : clip(urlLabel, 60) || "pasted rival page";
  const wordCount = (raw.match(/\S+/g) || []).length;

  // Prices. Ranges are read first as one price with a low and high end,
  // so "$49-$99/month" is one ranged price, not two distinct prices.
  // Duplicate prices group into one entry with every occurrence span.
  const priceOccurrences = [];
  const rangeRe = new RegExp("([$£€₦])\\s*(" + AMOUNT_SRC + ")(?:" + PERIOD_SRC + ")?\\s*(?:-|\\u2013|\\u2014|to)\\s*([$£€₦])?\\s*(" + AMOUNT_SRC + ")(?:" + PERIOD_SRC + ")?", "gi");
  const symbolRe = new RegExp("([$£€₦])\\s*(" + AMOUNT_SRC + ")(?:" + PERIOD_SRC + ")?", "gi");
  const symbolAfterRe = new RegExp("(" + AMOUNT_SRC + ")\\s*([$£€₦])(?:" + PERIOD_SRC + ")?", "gi");
  const codeBeforeRe = new RegExp("\\b(USD|NGN|GBP|EUR)\\s*(" + AMOUNT_SRC + ")(?:" + PERIOD_SRC + ")?", "gi");
  const codeAfterRe = new RegExp("(" + AMOUNT_SRC + ")\\s*(USD|NGN|GBP|EUR|dollars|naira|pounds|euros)\\b(?:" + PERIOD_SRC + ")?", "gi");
  const codeSymbol = { USD: "$", NGN: "₦", GBP: "£", EUR: "€", DOLLARS: "$", NAIRA: "₦", POUNDS: "£", EUROS: "€" };
  for (const unit of units) {
    const consumed = [];
    const overlaps = (s, e) => consumed.some(([cs, ce]) => s < ce && e > cs);
    const addPrice = (m, fields) => {
      const span = spanFromNorm(raw, unit, m.index, m.index + m[0].length);
      priceOccurrences.push({
        entry: { ...fields, evidence: unit.evidence, span, evidenceSpan: unit.span },
        occurrence: { span, evidenceSpan: unit.span, evidence: unit.evidence },
      });
      consumed.push([m.index, m.index + m[0].length]);
    };
    for (const m of unit.norm.matchAll(rangeRe)) {
      const amount = parseAmount(m[2]), amountHigh = parseAmount(m[5]);
      if (!Number.isFinite(amount) || !Number.isFinite(amountHigh)) continue;
      const period = canonicalPeriod(m[6] || m[3]);
      const curHigh = m[4] || m[1];
      addPrice(m, {
        display: m[1] + m[2] + "-" + curHigh + m[5] + (period ? " " + period : ""),
        amount, amountHigh, isRange: true, currency: m[1], period,
      });
    }
    for (const m of unit.norm.matchAll(symbolRe)) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const amount = parseAmount(m[2]);
      if (!Number.isFinite(amount)) continue;
      const period = canonicalPeriod(m[3]);
      addPrice(m, { display: m[1] + m[2] + (period ? " " + period : ""), amount, amountHigh: null, isRange: false, currency: m[1], period });
    }
    for (const m of unit.norm.matchAll(symbolAfterRe)) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const amount = parseAmount(m[1]);
      if (!Number.isFinite(amount)) continue;
      const period = canonicalPeriod(m[3]);
      addPrice(m, { display: m[2] + m[1] + (period ? " " + period : ""), amount, amountHigh: null, isRange: false, currency: m[2], period });
    }
    for (const m of unit.norm.matchAll(codeBeforeRe)) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const amount = parseAmount(m[2]);
      if (!Number.isFinite(amount)) continue;
      const period = canonicalPeriod(m[3]);
      addPrice(m, { display: m[1].toUpperCase() + " " + m[2] + (period ? " " + period : ""), amount, amountHigh: null, isRange: false, currency: codeSymbol[m[1].toUpperCase()], period });
    }
    for (const m of unit.norm.matchAll(codeAfterRe)) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const amount = parseAmount(m[1]);
      if (!Number.isFinite(amount)) continue;
      const period = canonicalPeriod(m[3]);
      addPrice(m, { display: m[1] + " " + m[2].toUpperCase() + (period ? " " + period : ""), amount, amountHigh: null, isRange: false, currency: codeSymbol[m[2].toUpperCase()], period });
    }
  }
  priceOccurrences.sort((a, b) => a.entry.span.start - b.entry.span.start);
  const pricesFound = groupOccurrences(priceOccurrences,
    p => [p.entry.currency, p.entry.amount, p.entry.amountHigh, p.entry.period].join("|"));
  const freeFound = /\bfree\b/i.test(text);

  // Promise and headline lines: outcome language, early position helps.
  // Navigation and footer junk never counts as a promise.
  const outcomeRe = /\b(save|grow|sell|book|get|turn|stop|without|more|faster|increase|cut|launch|find|win|ship|automate|convert|double|build|write|send|fill|close)\b/i;
  const ctaOnlyRe = /^(buy|checkout|start|get started|sign up|add to cart|subscribe|order|book a|try|join)\b/i;
  const promiseOccurrences = [];
  units.forEach((unit, i) => {
    const line = unit.norm;
    if (unit.junk) return;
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
    if (points >= 3) {
      promiseOccurrences.push({
        entry: { text: clip(line), evidence: clip(line), points, span: unit.span, evidenceSpan: unit.span, firstIndex: i },
        occurrence: { span: unit.span, evidenceSpan: unit.span, evidence: clip(line) },
      });
    }
  });
  const promises = groupOccurrences(promiseOccurrences, p => p.entry.text.toLowerCase())
    .sort((a, b) => b.points - a.points || a.firstIndex - b.firstIndex).slice(0, 4);

  // Proof signals by type, each with its quoted line and exact span.
  const proofRules = [
    ["reviews", "Reviews or rating", /\b(reviews?|testimonials?|rated|rating|stars?)\b|★+|⭐+/i],
    ["numbers", "Customer or result numbers", /\b\d[\d,]*\+?\s*(customers|users|stores|founders|teams|orders|sales|clients|businesses|reviews)\b|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|\b\d\.\d\s*(?:\/\s*5|stars?)\b/i],
    ["guarantee", "Guarantee or refund", /\b(guarantee|money[- ]back|refund|risk[- ]free)\b/i],
    ["logos", "Logos or featured proof", /\b(trusted by|featured in|as seen|customers include|used by teams at)\b/i],
    ["case", "Case study or named result", /\b(case study|increased .{0,30} by|results? for|before and after)\b/i],
  ];
  const proofOccurrences = [];
  for (const [type, proofLabel, re] of proofRules) {
    for (const unit of units) {
      if (unit.junk) continue;
      const m = unit.norm.match(re);
      if (!m) continue;
      const matchSpan = spanFromNorm(raw, unit, m.index, m.index + m[0].length);
      proofOccurrences.push({
        entry: { type, label: proofLabel, evidence: unit.evidence, span: unit.span, evidenceSpan: unit.span, matchSpan },
        occurrence: { span: unit.span, evidenceSpan: unit.span, matchSpan, evidence: unit.evidence },
      });
    }
  }
  const proof = groupOccurrences(proofOccurrences, p => p.entry.type + "|" + p.entry.evidence.toLowerCase()).slice(0, 10);
  const proofTypes = [...new Set(proof.map(p => p.type))];

  // A guarantee that the same page takes back is flagged, not trusted.
  const contradictionRe = /\b(no refunds?|all sales (are )?final|non[- ]refundable|no guarantee|guarantee (does not|doesn['’]t|do not) apply|refunds? (are )?not (offered|available|given))\b/i;
  const contradictionOccurrences = [];
  for (const unit of units) {
    const m = unit.norm.match(contradictionRe);
    if (!m) continue;
    const matchSpan = spanFromNorm(raw, unit, m.index, m.index + m[0].length);
    contradictionOccurrences.push({
      entry: { type: "guarantee", label: "Guarantee taken back in the same text", evidence: unit.evidence, span: unit.span, evidenceSpan: unit.span, matchSpan,
        detail: "The pasted text also says refunds or the guarantee do not apply, so the guarantee proof is contradicted." },
      occurrence: { span: unit.span, evidenceSpan: unit.span, matchSpan, evidence: unit.evidence },
    });
  }
  const contradictions = groupOccurrences(contradictionOccurrences, c => c.entry.evidence.toLowerCase());
  const guaranteeContradicted = contradictions.length > 0 && proofTypes.includes("guarantee");

  const signalOccurrences = (re) => {
    const found = [];
    for (const unit of units) {
      if (unit.junk) continue;
      const m = unit.norm.match(re);
      if (!m) continue;
      const matchSpan = spanFromNorm(raw, unit, m.index, m.index + m[0].length);
      found.push({
        entry: { evidence: unit.evidence, span: unit.span, evidenceSpan: unit.span, matchSpan },
        occurrence: { span: unit.span, evidenceSpan: unit.span, matchSpan, evidence: unit.evidence },
      });
    }
    return groupOccurrences(found, s => s.entry.evidence.toLowerCase());
  };
  const urgencyRe = /\b(limited|ends? (today|tonight|friday|monday|soon)|only \d+ (left|spots|seats)|spots? left|deadline|hurry|last chance|sale ends|offer ends|this week only|today only|flash sale|while stocks last|closing soon)\b/i;
  const urgency = signalOccurrences(urgencyRe).slice(0, 5);
  const ctaRe = /\b(buy now|checkout|add to cart|start (free|now|your)|start (your )?(free )?trial|get started|sign up|subscribe|order now|book a (demo|call)|try (it )?free|join now|claim|pay now|start trial)\b/i;
  const ctas = signalOccurrences(ctaRe).slice(0, 6);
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
  const gaps = gapDefs.filter(g => g[2]).map(([id, gapLabel, , detail]) => ({ id, label: gapLabel, detail, span: null }));

  const ev = (list, pick) => list.length ? '"' + pick(list[0]) + '"' : NOT_FOUND;
  const rowSpans = (list) => ({
    span: list.length ? list[0].span : null,
    spans: list.map(item => item.span),
    evidenceSpan: list.length ? (list[0].evidenceSpan || list[0].span) : null,
  });
  const hasNumberPromise = promises.some(p => /\d/.test(p.text));
  const repeatCount = pricesFound.reduce((a, p) => a + p.occurrenceCount, 0);
  const rows = [
    { id: "promise", label: "Promise clarity", ...rowSpans(promises),
      score: promises.length ? clampScore(30 + Math.min(2, promises.length - 1) * 12 + (hasNumberPromise ? 10 : 0) + (promises.some(p => /\byou(r)?\b/i.test(p.text)) ? 12 : 0) + (promises[0].text.length >= 25 && promises[0].text.length <= 85 ? 10 : 0)) : 0,
      evidence: ev(promises, p => p.text),
      note: promises.length + " promise line(s) found. Score rises with count, a number, you language and headline length." },
    { id: "price", label: "Price visibility", ...rowSpans(pricesFound),
      score: pricesFound.length ? clampScore(35 + Math.min(3, pricesFound.length - 1) * 12 + (pricesFound.some(p => p.period) ? 15 : 0) + (new Set(pricesFound.map(p => p.amount)).size > 1 ? 8 : 0) + (freeFound ? 5 : 0)) : 0,
      evidence: ev(pricesFound, p => p.evidence),
      note: pricesFound.length + " distinct price(s) found" + (pricesFound.length ? ": " + pricesFound.map(p => p.display).join(", ") + "." : ".") +
        (repeatCount > pricesFound.length ? " Repeated prices counted once, with every occurrence span kept." : "") },
    { id: "trust", label: "Trust proof", ...rowSpans(proof),
      score: clampScore((proofTypes.includes("reviews") ? 26 : 0) + (proofTypes.includes("numbers") ? 22 : 0) + (proofTypes.includes("guarantee") ? 20 : 0) + (proofTypes.includes("logos") ? 18 : 0) + (proofTypes.includes("case") ? 14 : 0) - (guaranteeContradicted ? 10 : 0)),
      evidence: ev(proof, p => p.evidence),
      note: proofTypes.length + " of 5 proof types found" + (proofTypes.length ? ": " + proofTypes.join(", ") + "." : ".") +
        (guaranteeContradicted ? " Contradiction flagged: the guarantee is taken back elsewhere in the pasted text, so 10 points come off." : "") },
    { id: "urgency", label: "Offer urgency", ...rowSpans(urgency),
      score: urgency.length ? clampScore(42 + Math.min(2, urgency.length - 1) * 14 + (urgency.some(u => /\d|friday|monday|today|tonight|deadline/i.test(u.evidence)) ? 16 : 0)) : 0,
      evidence: ev(urgency, u => u.evidence),
      note: urgency.length + " urgency line(s) found. A specific date or remaining count scores higher." },
    { id: "checkout", label: "Checkout path in text", ...rowSpans(ctas),
      score: ctas.length ? clampScore(35 + Math.min(3, ctas.length - 1) * 12 + (checkoutWords ? 15 : 0) + (/free trial|no card/i.test(text) ? 10 : 0)) : 0,
      evidence: ev(ctas, c => c.evidence),
      note: ctas.length + " call to action line(s) found. Pasted text cannot judge mobile layout, so this scores words only." },
  ];
  const total = meanScore(rows);
  const ok = wordCount >= 8;

  // Flat span list for the source view. Every occurrence is included, so
  // a repeated line is highlighted at each place it actually appears.
  const evidenceSpans = [];
  const addSpans = (kind, items, labelOf) => {
    for (const item of items) {
      for (const occ of item.occurrences) {
        evidenceSpans.push({ kind, label: labelOf(item), start: occ.span.start, end: occ.span.end, quote: occ.span.quote });
      }
    }
  };
  addSpans("price", pricesFound, p => "Price " + p.display);
  addSpans("promise", promises, p => "Promise");
  addSpans("proof", proof, p => p.label);
  addSpans("urgency", urgency, () => "Urgency");
  addSpans("cta", ctas, () => "Call to action");
  addSpans("contradiction", contradictions, () => "Contradiction");
  const seenSpan = new Set();
  const flatSpans = evidenceSpans.filter(s => {
    const k = s.kind + "|" + s.start + "|" + s.end;
    if (seenSpan.has(k)) return false;
    seenSpan.add(k);
    return true;
  }).sort((a, b) => a.start - b.start || a.end - b.end);

  for (const unit of units) { delete unit._norm; }
  return {
    ok, label, wordCount, lineCount, truncated,
    message: ok ? "Parsed " + wordCount + " words from the pasted text. Scores come only from evidence quoted below, each with its character span in your text."
      : "Paste more of the rival page first. At least a headline, a price line and a call to action give the parser something real to score.",
    prices: pricesFound, freeFound, promises, proof, proofTypes, urgency, ctas,
    contradictions, gaps, rows, total,
    sourceText: raw, evidenceSpans: flatSpans,
    verdict: !ok ? "Not enough pasted text to judge this rival."
      : total >= 70 ? "Strong page in the pasted text. Win on a narrower buyer, a dated proof point, or a lower risk first step."
      : total >= 45 ? "Beat them on the gaps below. Put the missing price, proof or guarantee where a buyer sees it first."
      : "Open lane in the pasted text. Price, proof or the next step is missing, so a clear page can win the click.",
    counterOffers: counterOffersFromEvidence({ gaps, prices: pricesFound, proofTypes, total }),
    source: "pasted text only, parsed in this browser",
  };
}
export const evidenceReceipt = parseRivalText;

// Source view with evidence highlighted. The pasted text is escaped
// segment by segment, so markup in the paste can never become markup on
// the page. Overlapping spans (a price inside a proof line) are split at
// every boundary and each covered segment is wrapped in a mark element.
export function highlightedSourceHtml(source, entries) {
  const text = String(source || "");
  const valid = (Array.isArray(entries) ? entries : [])
    .filter(s => s && Number.isInteger(s.start) && Number.isInteger(s.end) &&
      s.start >= 0 && s.end > s.start && s.end <= text.length &&
      (s.quote === undefined || text.slice(s.start, s.end) === s.quote));
  if (!valid.length) return escHtml(text);
  const priority = { price: 6, contradiction: 5, cta: 4, urgency: 3, proof: 2, promise: 1 };
  const points = [...new Set([0, text.length, ...valid.flatMap(s => [s.start, s.end])])].sort((a, b) => a - b);
  let html = "";
  for (let i = 0; i < points.length - 1; i += 1) {
    const s = points[i], e = points[i + 1];
    if (e <= s) continue;
    const covering = valid.filter(v => v.start <= s && v.end >= e)
      .sort((a, b) => (priority[b.kind] || 0) - (priority[a.kind] || 0));
    const segment = escHtml(text.slice(s, e));
    if (!covering.length) { html += segment; continue; }
    const kind = covering[0].kind || "evidence";
    const title = [...new Set(covering.map(v => v.label || v.kind || "evidence"))].join("; ");
    html += '<mark class="hl hl-' + escHtml(kind) + '" title="' + escHtml(title) +
      " chars " + covering[0].start + " to " + covering[0].end + '">' + segment + "</mark>";
  }
  return html;
}

function allResultSpans(r) {
  const spans = [];
  for (const list of [r.prices, r.promises, r.proof, r.urgency, r.ctas, r.contradictions]) {
    for (const item of list || []) {
      spans.push(item.span, item.evidenceSpan, item.matchSpan);
      for (const occ of item.occurrences || []) spans.push(occ.span, occ.evidenceSpan, occ.matchSpan);
    }
  }
  for (const row of r.rows || []) spans.push(row.span, row.evidenceSpan, ...(row.spans || []));
  for (const s of r.evidenceSpans || []) spans.push(s);
  return spans.filter(Boolean);
}

// Messy input test set. Labelled fixtures with real expectations, run
// through the same parser the page uses. The page renders the counts
// from runMessyFixtures() at load, so the numbers are computed live and
// a failing fixture would show as failing, never as a hard coded pass.
export const MESSY_FIXTURES = [
  {
    id: "all-caps", label: "ALL CAPS page",
    text: "GROW YOUR STORE WITHOUT HIRING A MARKETER\nSTARTER $49/MONTH. GROWTH $99/MONTH.\nRATED 4.8 FROM 612 REVIEWS BY 2,300 STORES.\nLIMITED OFFER ENDS FRIDAY. ONLY 12 SPOTS LEFT.\nSTART FREE TRIAL. NO CARD REQUIRED.",
    check: (r) => [
      ["promise found in caps", r.promises.length >= 1],
      ["both caps prices found", r.prices.map(p => p.display).join(",") === "$49 /month,$99 /month"],
      ["reviews proof found", r.proofTypes.includes("reviews")],
      ["urgency found", r.urgency.length >= 1],
      ["call to action found", r.ctas.length >= 1],
    ],
  },
  {
    id: "emoji", label: "Emoji around every line",
    text: "🚀 Grow your store without hiring a marketer 🔥\n💸 Starter $49/month ✨\n⭐ Rated 4.8 from 612 reviews\n👉 Start free trial today 🎉",
    check: (r) => [
      ["promise found past the emoji", r.promises.some(p => p.text.includes("Grow your store"))],
      ["price found past the emoji", r.prices.some(p => p.display === "$49 /month")],
      ["proof found", r.proofTypes.includes("reviews")],
      ["call to action found", r.ctas.length >= 1],
    ],
  },
  {
    id: "html-injection", label: "HTML and script injection attempt",
    text: "<script>alert('x')</script> Grow your sales fast today.\n<img src=x onerror=alert(1)> Starter $10/month. Buy now and checkout.",
    check: (r) => {
      const html = highlightedSourceHtml(r.sourceText, r.evidenceSpans);
      return [
        ["price still parsed as text", r.prices.some(p => p.display === "$10 /month")],
        ["call to action still parsed", r.ctas.length >= 1],
        ["script tag escaped in source view", html.includes("&lt;script&gt;") && !html.includes("<script>alert")],
        ["img tag escaped in source view", html.includes("&lt;img") && !html.includes("<img src=x")],
      ];
    },
  },
  {
    id: "duplicate-prices", label: "Duplicate prices and repeated lines",
    text: "Grow your store without hiring a marketer.\n$49/month\n$49/month\nStarter $49/month\nGrowth $99/month\nStart free trial today.",
    check: (r) => {
      const starter = r.prices.find(p => p.display === "$49 /month");
      const starts = starter ? starter.occurrences.map(o => o.span.start) : [];
      return [
        ["duplicates counted once", r.prices.length === 2],
        ["three occurrences kept", Boolean(starter) && starter.occurrenceCount === 3],
        ["occurrence spans are distinct places", new Set(starts).size === 3 && starts.every((s, i) => i === 0 || s > starts[i - 1])],
      ];
    },
  },
  {
    id: "currencies", label: "Naira, pound and euro prices",
    text: "Grow your store without hiring a marketer.\nStarter ₦5,000/month. Growth £20/month. Scale €30/month.\nRated 4.8 from 612 reviews.\nStart free trial today.",
    check: (r) => [
      ["three prices found", r.prices.length === 3],
      ["currencies kept", ["₦", "£", "€"].every(c => r.prices.some(p => p.currency === c))],
      ["naira amount read as 5000", r.prices.some(p => p.currency === "₦" && p.amount === 5000)],
    ],
  },
  {
    id: "price-ranges", label: "Price ranges",
    text: "Grow your store without hiring a marketer.\nPlans $49-$99/month or ₦5,000 \u2013 ₦10,000 once.\nRated 4.8 from 612 reviews.\nStart free trial today.",
    check: (r) => [
      ["two ranged prices, not four prices", r.prices.length === 2 && r.prices.every(p => p.isRange)],
      ["dollar range low and high", r.prices.some(p => p.amount === 49 && p.amountHigh === 99 && p.period === "/month")],
      ["naira range low and high", r.prices.some(p => p.amount === 5000 && p.amountHigh === 10000 && p.period === "once")],
      ["range span covers the whole range", r.prices.every(p => p.span.quote.includes("-") || p.span.quote.includes("\u2013"))],
    ],
  },
  {
    id: "no-space-prices", label: "No-space prices",
    text: "Grow your store today without ads.\nStarter$49/month Growth£20permonth Scale€30once Team49USD\nStart free trial today.",
    check: (r) => [
      ["four stuck together prices found", r.prices.length === 4],
      ["periods read without spaces", r.prices.filter(p => p.period === "/month").length === 2 && r.prices.some(p => p.period === "once")],
      ["code price read", r.prices.some(p => p.display === "49 USD")],
    ],
  },
  {
    id: "nav-footer-junk", label: "Navigation and footer junk",
    text: "Home | Pricing | Features | Login | Sign up\nGrow your store without hiring a marketer.\nStarter $49/month.\nStart free trial today.\n© 2026 Rival Co. All rights reserved. Privacy Policy | Terms of Service | Cookie Policy",
    check: (r) => [
      ["real promise kept", r.promises.some(p => p.text.includes("Grow your store"))],
      ["real price kept", r.prices.some(p => p.display === "$49 /month")],
      ["nav sign up not counted as the call to action", r.ctas.length === 1 && /Start free trial/.test(r.ctas[0].evidence)],
      ["footer makes no proof", r.proof.length === 0],
    ],
  },
  {
    id: "contradictory-guarantee", label: "Contradictory guarantee",
    text: "Grow your sales without ads today.\n$39/month. 30 day money back guarantee.\nNo refunds. All sales final.\nStart free trial today.",
    check: (r) => [
      ["guarantee proof seen", r.proofTypes.includes("guarantee")],
      ["contradiction flagged with a span", r.contradictions.length === 1 && verifySpan(r.sourceText, r.contradictions[0].span)],
      ["trust row note names the contradiction", /[Cc]ontradiction/.test(r.rows.find(x => x.id === "trust").note)],
    ],
  },
  {
    id: "very-long-line", label: "Very long single line",
    text: "careful notes about pricing and proof for small shops, ".repeat(14) +
      "starter $59/month, rated 4.9 from 800 reviews, start free trial today.",
    check: (r) => [
      ["price found at the end of the long line", r.prices.some(p => p.display === "$59 /month")],
      ["proof found in the long line", r.proof.length >= 1],
      ["call to action found in the long line", r.ctas.length >= 1],
      ["evidence stays clipped for display", [...r.proof, ...r.ctas].every(x => x.evidence.length <= 143)],
    ],
  },
  {
    id: "unicode", label: "Unicode accents and CJK text",
    text: "Café owners in Zürich grow sales without extra staff.\nCafe\u0301 plan ₦12,500/month for 東京の店舗 teams.\n★★★★★ rated 4.9 from 300 reviews.\nStart free trial today.",
    check: (r) => [
      ["promise found with accents", r.promises.length >= 1],
      ["naira price found beside CJK text", r.prices.some(p => p.currency === "₦" && p.amount === 12500)],
      ["star rating proof found", r.proofTypes.includes("reviews")],
    ],
  },
  {
    id: "messy-whitespace-crlf", label: "Tabs, double spaces, CRLF, repeated line",
    text: "  Grow   your\tstore without hiring a marketer  \r\n\r\nStarter\t$49 / month\r\nRated   4.8 from 612 reviews\r\nStart   free   trial\r\nGrow   your\tstore without hiring a marketer\r\n",
    check: (r) => {
      const promise = r.promises.find(p => p.text.includes("Grow your store"));
      return [
        ["price period read across spaces", r.prices.some(p => p.display === "$49 /month")],
        ["proof read across double spaces", r.proofTypes.includes("reviews")],
        ["call to action read across double spaces", r.ctas.length >= 1],
        ["repeated promise line has two occurrence spans", Boolean(promise) && promise.occurrenceCount === 2 &&
          promise.occurrences[0].span.start !== promise.occurrences[1].span.start],
        ["span quote keeps the messy tabs", Boolean(promise) && promise.span.quote.includes("\t")],
      ];
    },
  },
];

export function runMessyFixtures() {
  const fixtures = MESSY_FIXTURES.map(fixture => {
    const r = parseRivalText(fixture.text);
    const spans = allResultSpans(r);
    const checks = [
      { label: "every span slices back to its quote", pass: spans.length > 0 && spans.every(s => verifySpan(fixture.text, s)) },
      { label: "each score row span matches its evidence", pass: r.rows.every(row =>
        row.evidence === NOT_FOUND ? row.span === null : verifySpan(fixture.text, row.span)) },
      ...fixture.check(r).map(([label, pass]) => ({ label, pass: Boolean(pass) })),
    ];
    return {
      id: fixture.id, label: fixture.label, checks,
      passedChecks: checks.filter(c => c.pass).length,
      totalChecks: checks.length,
      pass: checks.every(c => c.pass),
    };
  });
  return {
    fixtures,
    passed: fixtures.filter(f => f.pass).length,
    total: fixtures.length,
    passedChecks: fixtures.reduce((a, f) => a + f.passedChecks, 0),
    totalChecks: fixtures.reduce((a, f) => a + f.totalChecks, 0),
  };
}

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

// Export bundle and citation validation. A parsed receipt can be
// downloaded as a JSON bundle or a printable HTML file that carries the
// source text, its SHA-256 hash, the scores with the mean equation,
// every citation span, the gaps, the counter offers and the honest
// limits. The validator re-slices every citation span from the source
// text and compares it with the stored quote, so a bundle can be
// imported later and re-checked without trusting the file. Nothing is
// fetched or sent: export and import run in this browser only.
export const EXPORT_FORMAT = "rival-receipt-export";
export const EXPORT_VERSION = 1;
export const EXPORT_LIMITS = [
  "Parsed from pasted text only. No rival page was fetched to make this bundle.",
  "Context.dev is not connected and the Hackmas credits have not been claimed.",
  "Checkout is not live and no payment was taken for this receipt.",
  "Scores are rule based counts of evidence in the pasted text. They cannot judge layout, speed or mobile checkout.",
  "The bundle contains the full pasted source text so citations can be rechecked offline. Share it only where that text is safe to share.",
  "A passing citation check proves each quote sits at its stated offsets in the bundled source text. It does not prove the rival page still says it today.",
];

// SHA-256 over the UTF-8 bytes of the text, pure and synchronous so the
// browser page and the tests hash the same way. Checked against the
// standard test vectors and Node crypto in the test suite.
export function sha256Hex(input) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const bytes = new TextEncoder().encode(String(input ?? ""));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296));
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let block = 0; block < paddedLen; block += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(block + i * 4);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(x => x.toString(16).padStart(8, "0")).join("");
}

const cleanSpan = (span) => span && typeof span === "object"
  ? { start: span.start, end: span.end, quote: span.quote } : null;

// Extra spans a citation also relies on (the evidence line around a
// price token, the matched words inside a proof line, the other spans
// behind a score). Exact repeats of the main span are dropped so one
// place in the source is never counted twice inside one citation.
function extraSpans(primary, candidates) {
  const seen = new Set();
  if (primary) seen.add(primary.start + "|" + primary.end + "|" + primary.quote);
  const out = [];
  for (const [role, span] of candidates) {
    if (!span) continue;
    const key = span.start + "|" + span.end + "|" + span.quote;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ role, start: span.start, end: span.end, quote: span.quote });
  }
  return out;
}

// Flat citation list for a parsed receipt. Every extracted occurrence,
// every score row and every declared gap becomes one citation with a
// stable id. Gaps and not found score rows declare their absence with
// citationExpected false and a null span: there is no quote to check,
// and inventing one would be worse than saying so.
export function collectCitations(receipt) {
  const r = receipt || {};
  const citations = [];
  const add = (citation) => {
    citations.push({ id: "cite-" + (citations.length + 1), ...citation });
  };
  const itemLists = [
    ["price", r.prices, x => "Price " + x.display, x => "Price found: " + x.display],
    ["promise", r.promises, () => "Promise line", x => "Promise line: " + x.text],
    ["proof", r.proof, x => x.label, x => x.label + ": " + x.evidence],
    ["urgency", r.urgency, () => "Urgency signal", x => "Urgency signal: " + x.evidence],
    ["cta", r.ctas, () => "Call to action", x => "Call to action: " + x.evidence],
    ["contradiction", r.contradictions, x => x.label, x => x.label + ": " + x.evidence],
  ];
  for (const [kind, items, labelOf, claimOf] of itemLists) {
    for (const item of items || []) {
      const occurrences = item.occurrences && item.occurrences.length
        ? item.occurrences : [{ span: item.span, evidenceSpan: item.evidenceSpan, matchSpan: item.matchSpan }];
      occurrences.forEach((occ, i) => {
        const span = cleanSpan(occ.span || item.span);
        add({
          kind, label: labelOf(item), claim: claimOf(item),
          evidence: item.evidence || item.text || "",
          occurrence: i + 1, occurrenceCount: occurrences.length,
          citationExpected: true, span,
          additionalSpans: extraSpans(span, [
            ["evidence line", occ.evidenceSpan || item.evidenceSpan],
            ["matched words", occ.matchSpan || item.matchSpan],
          ]),
        });
      });
    }
  }
  for (const row of r.rows || []) {
    const span = cleanSpan(row.span);
    add({
      kind: "score", label: row.label,
      claim: row.label + " score " + clampScore(row.score) + " / 100",
      evidence: row.evidence || NOT_FOUND, note: row.note || "",
      citationExpected: row.evidence !== NOT_FOUND, span,
      additionalSpans: extraSpans(span, [
        ["evidence line", row.evidenceSpan],
        ...(row.spans || []).map(s => ["score evidence", s]),
      ]),
    });
  }
  for (const gap of r.gaps || []) {
    add({
      kind: "gap", label: gap.label, claim: gap.label,
      evidence: NOT_FOUND, note: gap.detail || "",
      citationExpected: false, span: null, additionalSpans: [],
    });
  }
  return citations;
}

function spanIssues(source, span, prefix = "") {
  if (!span || typeof span !== "object") return [prefix + "missing-citation"];
  const issues = [];
  const integers = Number.isInteger(span.start) && Number.isInteger(span.end);
  if (!integers) issues.push(prefix + "invalid-span");
  const inRange = integers && span.start >= 0 && span.end > span.start && span.end <= source.length;
  if (integers && !inRange) issues.push(prefix + "out-of-range");
  if (typeof span.quote !== "string" || span.quote.length === 0) {
    issues.push(prefix + "missing-quote");
  } else if (inRange && source.slice(span.start, span.end) !== span.quote) {
    issues.push(prefix + "mismatched-quote");
  }
  return issues;
}

// Re-check every citation against the source text. A citation passes
// only when its span slices back to its exact quote. Missing spans,
// missing or mismatched quotes, out of range offsets, duplicate
// citations and duplicate ids all fail by name. Declared absences
// (citationExpected false with no span) pass as absences, never as
// evidence. The same span cited by two different claims, for example
// a price token and the price score row, is not a duplicate.
export function validateCitations(sourceText, citations) {
  const source = String(sourceText ?? "");
  if (!Array.isArray(citations)) {
    return { ok: false, total: 0, passed: 0, failed: 0, byIssue: {},
      errors: ["Citations are missing or not a list."], results: [] };
  }
  const seenIds = new Set();
  const seenTuples = new Set();
  const byIssue = {};
  const results = citations.map((citation, index) => {
    const c = citation && typeof citation === "object" ? citation : {};
    const issues = [];
    const id = typeof c.id === "string" && c.id ? c.id : null;
    if (!id) issues.push("missing-id");
    else if (seenIds.has(id)) issues.push("duplicate-id");
    else seenIds.add(id);
    const expected = c.citationExpected !== false;
    const span = cleanSpan(c.span);
    if (!span) {
      if (expected) issues.push("missing-citation");
    } else {
      issues.push(...spanIssues(source, span));
      const tuple = [c.kind || "", c.label || "", span.start, span.end, span.quote].join("|");
      if (seenTuples.has(tuple)) issues.push("duplicate-citation");
      else seenTuples.add(tuple);
    }
    for (const extra of Array.isArray(c.additionalSpans) ? c.additionalSpans : []) {
      issues.push(...spanIssues(source, extra, "additional-"));
    }
    for (const issue of issues) byIssue[issue] = (byIssue[issue] || 0) + 1;
    return {
      id: id || "citation-" + (index + 1),
      kind: c.kind || "unknown", label: c.label || "", claim: c.claim || "",
      citationExpected: expected, span,
      status: issues.length ? "fail" : "pass", issues,
    };
  });
  const passed = results.filter(x => x.status === "pass").length;
  const failed = results.length - passed;
  const errors = results.length ? [] : ["No citations to check."];
  return {
    ok: results.length > 0 && failed === 0,
    total: results.length, passed, failed, byIssue, errors, results,
  };
}

const plainCopy = (value) => JSON.parse(JSON.stringify(value ?? null));

// Build the downloadable bundle for a parsed receipt. The validation
// snapshot inside is a record of the check at export time. Import
// recomputes it from the bundled source text and never trusts it.
export function buildExportBundle(receipt, { exportedAt = null, urlLabel = null } = {}) {
  const r = receipt || {};
  const sourceText = String(r.sourceText ?? "");
  const when = exportedAt && !Number.isNaN(Date.parse(exportedAt))
    ? new Date(exportedAt).toISOString() : new Date().toISOString();
  const citations = collectCitations(r);
  const validation = validateCitations(sourceText, citations);
  const scoreCitationId = (row) => {
    const found = citations.find(c => c.kind === "score" && c.label === row.label);
    return found ? found.id : null;
  };
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: when,
    urlLabel: String(urlLabel || r.label || "pasted rival page"),
    source: {
      text: sourceText,
      hashAlgorithm: "SHA-256",
      hash: sha256Hex(sourceText),
      charCount: sourceText.length,
      wordCount: r.wordCount ?? (sourceText.match(/\S+/g) || []).length,
      lineCount: r.lineCount ?? null,
      truncated: Boolean(r.truncated),
      origin: r.source || "pasted text only, parsed in this browser",
      fetched: false,
      sent: false,
    },
    ok: Boolean(r.ok),
    verdict: r.verdict || "",
    scores: {
      rows: (r.rows || []).map(row => ({
        id: row.id || null, label: row.label, score: clampScore(row.score),
        evidence: row.evidence || NOT_FOUND, note: row.note || "",
        citationId: scoreCitationId(row),
      })),
      total: clampScore(r.total),
      meanEquation: meanEquation(r.rows || []),
      scale: "Bar scale 0 to 100. Fill length equals the score as a percent of the full track.",
    },
    citations,
    evidence: {
      prices: plainCopy(r.prices || []),
      promises: plainCopy(r.promises || []),
      proof: plainCopy(r.proof || []),
      proofTypes: plainCopy(r.proofTypes || []),
      urgency: plainCopy(r.urgency || []),
      ctas: plainCopy(r.ctas || []),
      contradictions: plainCopy(r.contradictions || []),
    },
    gaps: plainCopy(r.gaps || []),
    counterOffers: plainCopy(r.counterOffers || []),
    validation: {
      ok: validation.ok, total: validation.total,
      passed: validation.passed, failed: validation.failed,
      byIssue: validation.byIssue, checkedAt: when,
      method: "Every citation span was sliced from source.text and compared with its quote.",
    },
    limits: [...EXPORT_LIMITS],
    contextConnected: CONTEXT_CONNECTED,
    checkoutLive: CHECKOUT_LIVE,
  };
}

export function exportBundleJson(bundle) {
  return JSON.stringify(bundle, null, 2) + "\n";
}

export function bundleFileName(label, extension = "json") {
  const safe = String(label || "rival").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "rival";
  const ext = extension === "html" ? "html" : "json";
  return "rival-receipt-" + safe + "-bundle." + ext;
}

// Printable standalone HTML bundle. No scripts, no external assets,
// every bundled string escaped, so a script tag in the pasted text
// stays plain text in the export too. The validation banner is
// recomputed here, not copied from the bundle snapshot.
export function exportBundleHtml(bundle) {
  const b = bundle || {};
  const source = b.source || {};
  const sourceText = String(source.text ?? "");
  const validation = validateCitations(sourceText, b.citations);
  const resultById = new Map(validation.results.map(x => [x.id, x]));
  const rows = (b.scores && b.scores.rows || []).map(row =>
    `<div class="row"><div class="top"><span>${escHtml(row.label)}</span><span>${clampScore(row.score)} / 100</span></div>` +
    `<div class="bar" role="meter" aria-label="${escHtml(row.label)} score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${clampScore(row.score)}"><i style="width:${barWidthPercent(row.score)}%"></i></div>` +
    `<p>Evidence: ${escHtml(row.evidence)}</p><p>${escHtml(row.note)}</p></div>`).join("");
  const citationRows = (Array.isArray(b.citations) ? b.citations : []).map(c => {
    const result = resultById.get(c.id) || { status: "fail", issues: ["missing-id"] };
    const range = c.span
      ? "chars " + c.span.start + " to " + c.span.end
      : "no citation, declared absence";
    const quote = c.span ? escHtml(c.span.quote) : escHtml(NOT_FOUND);
    const issues = result.issues.length ? " (" + escHtml(result.issues.join(", ")) + ")" : "";
    return `<li><b>${escHtml(c.id)} ${escHtml(c.kind)}: ${escHtml(c.label)}</b> ` +
      `<span class="badge ${result.status}">${result.status.toUpperCase()}</span>${issues}<br>` +
      `${escHtml(c.claim)}<br><span class="range">${escHtml(range)}</span> ` +
      `<q>${quote}</q></li>`;
  }).join("");
  const gapRows = (b.gaps || []).map(g =>
    `<li><b>${escHtml(g.label)}.</b> ${escHtml(g.detail)}</li>`).join("");
  const offerRows = (b.counterOffers || []).map(o =>
    `<li><b>${escHtml(o.title)}.</b> ${escHtml(o.offer)} Based on: ${escHtml(o.basedOn)}.</li>`).join("");
  const limitRows = (b.limits || []).map(l => `<li>${escHtml(l)}</li>`).join("");
  const banner = validation.ok
    ? `<p class="banner pass">Citation check: ${validation.passed} of ${validation.total} citations pass, 0 failed.</p>`
    : `<p class="banner fail">Citation check FAILED: ${validation.passed} of ${validation.total} citations pass, ${validation.failed} failed. Do not rely on this bundle until the failing citations are fixed.</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Rival Receipt export bundle for ${escHtml(b.urlLabel || "pasted rival page")}</title><style>` +
    `body{font-family:ui-monospace,Menlo,monospace;background:#f6f1e7;color:#14213d;margin:0;padding:18px}` +
    `.receipt{max-width:640px;margin:auto;background:#fffdf6;padding:28px 24px;overflow-wrap:anywhere}` +
    `h1{font-size:1.25rem;text-align:center;letter-spacing:.18em}h2{font-size:1rem;margin:24px 0 8px}` +
    `.host{text-align:center;font-weight:900;font-size:1.15rem}.note{color:#6b7280;font-size:.85rem;text-align:center}` +
    `.total{font-size:3rem;font-weight:900}.bar{height:8px;background:#eee3cb;border-radius:99px;overflow:hidden;margin:8px 0}` +
    `.bar i{display:block;height:100%;max-width:100%;background:#e4572e}` +
    `.row{padding:12px 0;border-bottom:1px dotted #cbbfa3}.top{display:flex;justify-content:space-between;gap:12px;font-weight:800}` +
    `.banner{font-weight:900;border-radius:12px;padding:12px 14px}.banner.pass{background:#177245;color:#fff}` +
    `.banner.fail{background:#e23b2e;color:#fff}.badge{border-radius:99px;padding:1px 8px;font-size:.75rem;font-weight:900}` +
    `.badge.pass{background:#177245;color:#fff}.badge.fail{background:#e23b2e;color:#fff}` +
    `.range{background:#17130c;color:#ffd23f;border-radius:99px;padding:1px 8px;font-size:.75rem;font-weight:800}` +
    `li{margin:8px 0;line-height:1.5}p{line-height:1.55}` +
    `pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#fdfaf2;border:1px solid #ddd0b8;border-radius:12px;padding:14px;font-size:.85rem;line-height:1.6}` +
    `@media print{body{background:#fff;padding:0}.receipt{max-width:none}}` +
    `</style></head><body><div class="receipt"><h1>RIVAL RECEIPT EXPORT</h1>` +
    `<div class="host">${escHtml(b.urlLabel || "pasted rival page")}</div>` +
    `<p class="note">Exported ${escHtml(b.exportedAt || "")}. Parsed from pasted text only. Context.dev is not connected and checkout is not live. No payment was taken.</p>` +
    banner +
    `<p>Source SHA-256<br><b>${escHtml(source.hash || "")}</b><br>` +
    `${escHtml(source.charCount ?? sourceText.length)} characters, ${escHtml(source.wordCount ?? "")} words${source.truncated ? ", first 20,000 characters used" : ""}. Nothing was fetched or sent.</p>` +
    `<p>Rival strength<br><span class="total">${clampScore(b.scores && b.scores.total)}</span> / 100</p>` +
    `<p>${escHtml(b.verdict || "")}</p>` +
    `<p>Rival strength is the arithmetic mean: ${escHtml(b.scores && b.scores.meanEquation || "")}</p>` +
    `<p class="note">${escHtml(b.scores && b.scores.scale || "")}</p>${rows}` +
    `<h2>Every claim and citation</h2><ol>${citationRows}</ol>` +
    `<h2>Missing proof gaps</h2>${gapRows ? "<ul>" + gapRows + "</ul>" : "<p>No gaps in the pasted text.</p>"}` +
    `<h2>Three counter offers from the gaps</h2><ol>${offerRows}</ol>` +
    `<h2>Honest limits</h2><ul>${limitRows}</ul>` +
    `<h2>Bundled source text</h2><pre>${escHtml(sourceText)}</pre>` +
    `<p class="note">Thank you. Price with proof.</p></div></body></html>`;
}

const CITATION_REQUIRED_KINDS = ["price", "promise", "proof", "urgency", "cta", "contradiction"];

// Re-validate an imported bundle from scratch: format, timestamp,
// source hash, score mean, every citation, and the honest limits.
// The validation snapshot stored in the file is compared with the
// recomputed result, never trusted on its own.
export function validateExportBundle(bundle) {
  const errors = [];
  const b = bundle && typeof bundle === "object" ? bundle : null;
  if (!b) {
    return { ok: false, errors: ["Bundle is not a JSON object."],
      citations: validateCitations("", null), hash: null, mean: null };
  }
  if (b.format !== EXPORT_FORMAT) errors.push("Unknown bundle format: " + String(b.format ?? "missing") + ".");
  if (b.version !== EXPORT_VERSION) errors.push("Unsupported bundle version: " + String(b.version ?? "missing") + ".");
  if (!b.exportedAt || Number.isNaN(Date.parse(b.exportedAt))) errors.push("Export timestamp is missing or not a date.");
  if (!b.urlLabel || typeof b.urlLabel !== "string") errors.push("URL label is missing.");
  const source = b.source && typeof b.source === "object" ? b.source : {};
  const sourceText = typeof source.text === "string" ? source.text : null;
  if (sourceText === null) errors.push("Bundled source text is missing.");
  const actualHash = sourceText === null ? null : sha256Hex(sourceText);
  const hash = { algorithm: source.hashAlgorithm || null, expected: source.hash || null,
    actual: actualHash, match: Boolean(actualHash && source.hash === actualHash) };
  if (source.hashAlgorithm !== "SHA-256") errors.push("Source hash algorithm is not SHA-256.");
  if (!hash.match) errors.push("Source hash does not match the bundled source text.");
  if (sourceText !== null && source.charCount !== undefined && source.charCount !== sourceText.length) {
    errors.push("Source character count does not match the bundled source text.");
  }
  const rows = b.scores && Array.isArray(b.scores.rows) ? b.scores.rows : null;
  if (!rows || !rows.length) errors.push("Score rows are missing.");
  const mean = rows && rows.length
    ? { total: b.scores.total, expectedTotal: meanScore(rows),
        equation: b.scores.meanEquation || null, expectedEquation: meanEquation(rows) }
    : null;
  if (mean && mean.total !== mean.expectedTotal) {
    errors.push("Score total " + String(mean.total) + " is not the mean of the rows (" + mean.expectedTotal + ").");
  }
  if (mean && mean.equation !== mean.expectedEquation) {
    errors.push("Mean equation does not match the score rows.");
  }
  const citations = validateCitations(sourceText ?? "", b.citations);
  if (!citations.ok) {
    errors.push("Citation check failed: " + citations.passed + " of " + citations.total +
      " citations pass, " + citations.failed + " failed.");
  }
  for (const c of Array.isArray(b.citations) ? b.citations : []) {
    if (!c || typeof c !== "object") continue;
    if (CITATION_REQUIRED_KINDS.includes(c.kind) && c.citationExpected === false) {
      errors.push("Citation " + String(c.id || "?") + " (" + c.kind + ") wrongly declares no citation expected.");
    }
    if (c.kind === "score" && c.evidence && c.evidence !== NOT_FOUND && c.citationExpected === false) {
      errors.push("Score citation " + String(c.id || "?") + " quotes evidence but declares no citation expected.");
    }
    if (c.kind === "gap" && c.span) {
      errors.push("Gap citation " + String(c.id || "?") + " carries a span, but a gap is a declared absence.");
    }
  }
  if (!Array.isArray(b.gaps)) errors.push("Gaps list is missing.");
  if (!Array.isArray(b.counterOffers)) errors.push("Counter offers list is missing.");
  const limitsText = Array.isArray(b.limits) ? b.limits.join(" ") : "";
  if (!/Context\.dev is not connected/i.test(limitsText)) errors.push("Honest limits do not state that Context.dev is not connected.");
  if (!/checkout is not live/i.test(limitsText)) errors.push("Honest limits do not state that checkout is not live.");
  if (b.validation && typeof b.validation === "object" &&
      (b.validation.passed !== citations.passed || b.validation.failed !== citations.failed ||
       b.validation.total !== citations.total)) {
    errors.push("Stored validation snapshot does not match the recomputed citation check.");
  }
  return { ok: errors.length === 0, errors, citations, hash, mean };
}

// Parse an imported bundle from JSON text or an already parsed object
// and re-validate it. Returns the bundle either way when it parses,
// so the page can show exactly which citations failed.
export function parseExportBundle(input) {
  let bundle = input;
  if (typeof input === "string") {
    try {
      bundle = JSON.parse(input);
    } catch {
      return { ok: false, bundle: null, errors: ["That file is not valid JSON."],
        validation: validateExportBundle(null) };
    }
  }
  const validation = validateExportBundle(bundle);
  return { ok: validation.ok, bundle: bundle && typeof bundle === "object" ? bundle : null,
    errors: validation.errors, validation };
}

// Super upgrade: CSV export, battlecard, change watch, win loss log.
// All local and rule based. Context.dev is not connected, so every
// output below is built only from text the user pasted or typed.
export function csvCell(value) {
  const s = String(value == null ? "" : value);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function receiptCsv(receipt) {
  const r = receipt || {};
  const rows = [["section", "item", "value", "evidence", "span_start", "span_end"]];
  const push = (section, item, value, evidence, span) => rows.push([
    section, item, value, evidence || "",
    span && Number.isFinite(span.start) ? span.start : "",
    span && Number.isFinite(span.end) ? span.end : ""]);
  push("receipt", "rival label", r.label || "", r.verdict || "");
  push("receipt", "rival strength", Number.isFinite(r.total) ? r.total : "", "Mean of the five scores below");
  (r.rows || []).forEach((x) => push("score", x.label, x.score, x.evidence, x.span));
  (r.prices || []).forEach((x) => push("price", x.display, x.amount, x.evidence, x.span));
  (r.promises || []).forEach((x) => push("promise", x.text, x.points, x.evidence, x.span));
  (r.proof || []).forEach((x) => push("proof", x.label, "", x.evidence, x.span));
  (r.gaps || []).forEach((x) => push("gap", x.label, "", x.detail));
  (r.counterOffers || []).forEach((x) => push("counter offer", x.title, "", x.offer + " Based on: " + x.basedOn));
  push("limit", "source", "pasted text only", "Context.dev is not connected. Nothing was fetched to make this file.");
  return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}
export function battlecardFromReceipt(receipt) {
  const r = receipt || {};
  const gaps = r.gaps || [];
  const prices = (r.prices || []).map((x) => x.display);
  const proofLabels = [...new Set((r.proof || []).map((x) => x.label))];
  const traps = gaps.slice(0, 3).map((g) =>
    "Ask where the " + g.label.toLowerCase() + " is. Their page does not show it: " + g.detail);
  if (!traps.length) traps.push("Their page covers the proof bases we check. Compete on fit and speed, not on missing proof.");
  const questions = [
    prices.length ? "Their listed prices are " + prices.join(", ") + ". What would make that price feel risky to you?" : "Their page shows no clear price. What budget did you have in mind before you landed there?",
    proofLabels.length ? "They show " + proofLabels.join(", ").toLowerCase() + ". Which of those actually matters for your decision?" : "They show no proof we can quote. What proof would you need before paying anyone?",
    "If both offers cost the same, what would you still want checked before you commit?"
  ];
  const counters = (r.counterOffers || []).map((x) => x.title + ": " + x.offer);
  const unknowns = [
    "Layout, speed and mobile checkout cannot be read from pasted text.",
    "Context.dev is not connected, so no rival page was fetched or watched to make this card.",
    "Prices are only the ones quoted in the pasted text, with spans in the receipt."
  ];
  const sayFirst = "Rival strength " + (Number.isFinite(r.total) ? r.total : "?") + "/100 from their own words. " + (r.verdict || "");
  const lines = ["Battlecard for " + (r.label || "rival"), "", "Say first", sayFirst, "",
    "Traps to set with questions", ...traps.map((x) => "- " + x), "",
    "Questions to ask", ...questions.map((x) => "- " + x), "",
    "Counter offers ready", ...(counters.length ? counters.map((x) => "- " + x) : ["- Parse a rival page first."]), "",
    "Honest unknowns", ...unknowns.map((x) => "- " + x)];
  return { rival: r.label || "", strength: r.total, sayFirst, traps, questions, counters, unknowns, text: lines.join("\n") };
}
function setDiff(before, after) {
  const b = new Set(before), a = new Set(after);
  return { added: [...a].filter((x) => !b.has(x)), removed: [...b].filter((x) => !a.has(x)) };
}
export function diffReceipts(oldText, newText, label = "") {
  const before = parseRivalText(oldText || "", { urlLabel: label });
  const after = parseRivalText(newText || "", { urlLabel: label });
  const prices = setDiff(before.prices.map((x) => x.display), after.prices.map((x) => x.display));
  const promises = setDiff(before.promises.map((x) => x.text), after.promises.map((x) => x.text));
  const proof = setDiff(before.proof.map((x) => x.label), after.proof.map((x) => x.label));
  const gaps = setDiff(before.gaps.map((x) => x.label), after.gaps.map((x) => x.label));
  const scoreDelta = (Number.isFinite(after.total) ? after.total : 0) - (Number.isFinite(before.total) ? before.total : 0);
  const moves = prices.added.length + prices.removed.length + promises.added.length + promises.removed.length
    + proof.added.length + proof.removed.length + gaps.added.length + gaps.removed.length;
  const verdict = moves === 0
    ? "No move found between these two pastes. Same prices, promises, proof and gaps."
    : moves + " move" + (moves === 1 ? "" : "s") + " found. Rival strength moved " + (scoreDelta > 0 ? "up " : scoreDelta < 0 ? "down " : "by ") + Math.abs(scoreDelta) + " points, from " + before.total + " to " + after.total + ".";
  return { before, after, prices, promises, proof, gaps, scoreDelta, moves, verdict,
    limit: "Change watch compares two texts you paste. Context.dev is not connected, so nothing is fetched or watched for you yet." };
}
export const WIN_LOSS_REASONS = ["price", "proof", "fit", "speed", "trust", "other"];
export function normalizeWinLossEntry(input) {
  const raw = input && typeof input === "object" ? input : {};
  const rival = String(raw.rival || "").trim().slice(0, 80);
  const outcome = raw.outcome === "lost" ? "lost" : "won";
  const reason = WIN_LOSS_REASONS.includes(raw.reason) ? raw.reason : "other";
  const value = Math.max(0, Math.min(10000000, Number(raw.value) || 0));
  if (!rival) return null;
  return { rival, outcome, reason, value, at: Number(raw.at) || Date.now() };
}
export function winLossSummary(entries) {
  const clean = (Array.isArray(entries) ? entries : []).map(normalizeWinLossEntry).filter(Boolean);
  const won = clean.filter((x) => x.outcome === "won");
  const lost = clean.filter((x) => x.outcome === "lost");
  const byReason = WIN_LOSS_REASONS.map((reason) => ({
    reason,
    won: won.filter((x) => x.reason === reason).length,
    lost: lost.filter((x) => x.reason === reason).length
  })).filter((x) => x.won + x.lost > 0).sort((a, b) => (b.won + b.lost) - (a.won + a.lost));
  const rivals = [...new Set(clean.map((x) => x.rival))].map((rival) => {
    const rows = clean.filter((x) => x.rival === rival);
    const w = rows.filter((x) => x.outcome === "won").length;
    return { rival, deals: rows.length, won: w, lost: rows.length - w,
      winRate: rows.length ? Math.round((w / rows.length) * 1000) / 10 : 0 };
  }).sort((a, b) => b.deals - a.deals);
  const avg = (rows) => rows.length ? Math.round(rows.reduce((s, x) => s + x.value, 0) / rows.length) : 0;
  return { total: clean.length, won: won.length, lost: lost.length,
    winRate: clean.length ? Math.round((won.length / clean.length) * 1000) / 10 : 0,
    avgWonValue: avg(won), avgLostValue: avg(lost), byReason, rivals,
    topLossReason: byReason.filter((x) => x.lost > 0).sort((a, b) => b.lost - a.lost)[0] || null };
}

// Super cycle 2: break even, evidence only openers, positioning gaps.
// Local maths on pasted text and typed numbers. Context.dev and checkout stay off.
export function breakEven({ price = 29, feePct = 2.9, feeFixed = 0.3, deliveryCost = 1, fixedCosts = 0, targetProfit = 0 } = {}) {
  const p = Math.max(0, Number(price) || 0);
  const pct = Math.max(0, Math.min(100, Number(feePct) || 0));
  const perSaleFee = Math.round((p * pct / 100 + Math.max(0, Number(feeFixed) || 0)) * 100) / 100;
  const delivery = Math.max(0, Number(deliveryCost) || 0);
  const contribution = Math.round((p - perSaleFee - delivery) * 100) / 100;
  const fixed = Math.max(0, Number(fixedCosts) || 0);
  const target = Math.max(0, Number(targetProfit) || 0);
  const salesFor = (amount) => contribution > 0 ? Math.ceil(amount / contribution) : null;
  return { price: p, feePct: pct, perSaleFee, deliveryCost: delivery, contribution,
    fixedCosts: fixed, targetProfit: target,
    salesToBreakEven: fixed === 0 ? 0 : salesFor(fixed),
    salesForTarget: salesFor(fixed + target),
    verdict: contribution <= 0
      ? "Each sale loses money after fees and delivery. Raise the price or cut delivery cost before selling."
      : "Each sale keeps $" + contribution.toFixed(2) + " after fees and delivery. "
        + (fixed === 0 ? "No fixed costs entered, so sale one is profit before refunds."
          : "You need " + salesFor(fixed) + " sales to cover fixed costs"
            + (target ? " and " + salesFor(fixed + target) + " sales to clear $" + target + " profit." : ".")),
    limit: "Planning maths from numbers you type. Hackmas counts completed payments minus refunds, chargebacks, fees, marketing and delivery. No checkout is live here." };
}
export function outreachOpeners(receipt, { ownOffer = "a one page rival receipt" } = {}) {
  const r = receipt && typeof receipt === "object" ? receipt : {};
  const offer = String(ownOffer || "a one page rival receipt").trim().slice(0, 80);
  const openers = [];
  const price = (r.prices || [])[0];
  if (price) openers.push({ angle: "Price anchor", evidence: price.evidence || price.display,
    text: "Saw the rival page lists " + price.display + ". I made " + offer + " that lines that price up against the proof on the same page. Want the free sample?" });
  const gap = (r.gaps || [])[0];
  if (gap) openers.push({ angle: "Proof gap", evidence: gap.label || String(gap),
    text: "One thing stood out on the rival page: " + String(gap.label || gap).toLowerCase() + ". That is the opening a smaller offer can win on. I can show you the receipt." });
  const promise = (r.promises || [])[0];
  if (promise) openers.push({ angle: "Promise check", evidence: promise.evidence || promise.text || String(promise),
    text: "The rival page promises: " + String(promise.text || promise).slice(0, 90) + ". I checked what proof sits behind that line. Happy to share the one page version." });
  if (!openers.length) openers.push({ angle: "No evidence yet", evidence: NOT_FOUND,
    text: "Parse a rival page first. Openers here only quote evidence found in pasted text, so there is nothing honest to send yet." });
  return { openers, count: openers.length,
    limit: "Drafts built only from quoted pasted evidence. Nothing is sent, and no rival claim is invented." };
}
export function positioningGaps(ownText, rivalReceipt) {
  const own = parseRivalText(ownText || "", { urlLabel: "your page" });
  const rival = rivalReceipt && typeof rivalReceipt === "object" ? rivalReceipt : parseRivalText("", {});
  const axis = (label, ownVal, rivalVal, fix) => ({
    label, own: ownVal, rival: rivalVal,
    state: ownVal > rivalVal ? "ahead" : ownVal < rivalVal ? "behind" : "level",
    fix: ownVal < rivalVal ? fix : "Hold this line. It is not where you lose." });
  const rows = [
    axis("Prices shown", own.prices.length, (rival.prices || []).length, "Put one clear price where a buyer sees it without hunting."),
    axis("Proof types", (own.proofTypes || []).length, (rival.proofTypes || []).length, "Add one proof type the rival already shows, such as a named result or a guarantee."),
    axis("Promises made", own.promises.length, (rival.promises || []).length, "Say the outcome in one plain line near the price."),
    axis("Calls to action", own.ctas.length, (rival.ctas || []).length, "Give the page one obvious next step.")
  ];
  const behind = rows.filter((x) => x.state === "behind");
  return { rows, ownScore: own.total, rivalScore: rival.total ?? null, behind: behind.length,
    verdict: !String(ownText || "").trim() ? "Paste your own page text to compare it against the rival receipt."
      : behind.length ? "Behind on " + behind.map((x) => x.label.toLowerCase()).join(", ") + ". Fix the first one before touching design."
      : "Level or ahead on every counted axis. Win on the offer itself, not on page furniture.",
    limit: "Counts evidence in two pasted texts. Context.dev is not connected, so neither page was fetched." };
}
