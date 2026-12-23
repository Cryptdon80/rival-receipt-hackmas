import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, demoReceipt, profitCalc, foundingPrice, proofCsv, creditPlan, clampScore, barWidthPercent, BAR_SCALE_TICKS, meanScore, meanEquation, normalizeEmail, emailCaptureRecord, EMAIL_STORAGE_KEY, EMAIL_BACKEND_CONNECTED, receiptGate, fullReceipt, fullReceiptHtml, receiptFileName, parseRivalText, evidenceReceipt, counterOffersFromEvidence, SAMPLE_RIVAL_TEXT, NOT_FOUND, verifySpan, highlightedSourceHtml, MESSY_FIXTURES, runMessyFixtures, sha256Hex, collectCitations, validateCitations, buildExportBundle, exportBundleJson, exportBundleHtml, bundleFileName, validateExportBundle, parseExportBundle, EXPORT_FORMAT, EXPORT_VERSION, EXPORT_LIMITS, receiptCsv, battlecardFromReceipt, diffReceipts, normalizeWinLossEntry, winLossSummary, breakEven, outreachOpeners, positioningGaps } from "../core.js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

test("normalizeUrl adds scheme and strips www", () => {
  assert.equal(normalizeUrl("www.RivalStore.com/pricing").host, "rivalstore.com");
  assert.equal(normalizeUrl("not a url"), null);
  assert.equal(normalizeUrl(""), null);
});
test("demo receipt is deterministic and bounded", () => {
  const a = demoReceipt("example.com", "store"), b = demoReceipt("example.com", "store");
  assert.deepEqual(a, b); assert.ok(a.total >= 0 && a.total <= 100); assert.equal(a.rows.length, 5);
});
test("profit formula matches Hackmas deductions", () => {
  const r = profitCalc({ gross: 290, refunds: 29, fees: 12.4, delivery: 6 });
  assert.equal(r.profit, 242.6); assert.equal(r.qualifies, true);
  assert.equal(profitCalc({ gross: 100, ads: 150 }).qualifies, false);
});
test("founding price ramp caps at 149", () => {
  assert.equal(foundingPrice(0), 99); assert.equal(foundingPrice(5), 109); assert.equal(foundingPrice(500), 149);
});
test("proof csv has judge fields and escapes quotes", () => {
  const csv = proofCsv([{ orderId: 'a"b', date: "2027-01-05", currency: "USD", amount: 29, refund: 0, chargeback: 0, fee: 1, productId: "p1" }]);
  assert.match(csv, /order_id,date,currency,amount,refund,chargeback,fee,product_id/);
  assert.match(csv, /"a""b"/);
});
test("credit plan uses Context.dev endpoints", () => {
  assert.ok(creditPlan().every(x => x.endpoint.includes("/v1/")));
  assert.equal(creditPlan().reduce((a, x) => a + x.credits, 0), 14);
});
test("no em dash and no key in shipped files", () => {
  for (const f of ["index.html", "app.js", "core.js", "styles.css", "README.md"]) {
    const t = readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert.ok(!t.includes("\u2014"), f + " has em dash");
    assert.ok(!/\bsk-[A-Za-z0-9]|Bearer [A-Za-z0-9]/.test(t), f + " may contain a key");
  }
});

test("clampScore clamps 0 to 100 and bar width equals clamped score", () => {
  assert.equal(clampScore(-40), 0);
  assert.equal(clampScore(0), 0);
  assert.equal(clampScore(57), 57);
  assert.equal(clampScore(100), 100);
  assert.equal(clampScore(150), 100);
  assert.equal(clampScore(9999), 100);
  assert.equal(clampScore("72"), 72);
  assert.equal(clampScore(NaN), 0);
  assert.equal(clampScore(undefined), 0);
  assert.equal(clampScore(Infinity), 0);
  for (const v of [-1, 0, 33, 100, 101, 500]) {
    const w = barWidthPercent(v);
    assert.equal(w, clampScore(v));
    assert.ok(w >= 0 && w <= 100, "bar width must never overflow: " + v);
  }
  // Every demo score and total is already inside the clamp.
  for (const host of ["a.com", "example-rival.com", "zzz-store.example.com"]) {
    const r = demoReceipt(host, "store");
    assert.ok(r.rows.every(x => x.score >= 28 && x.score <= 95), "scores stay in their designed ranges, not shrunk by a signed shift");
    assert.ok(r.total >= 0 && r.total <= 100);
  }
  // CSS also caps the fill so a stray width cannot overflow the track.
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.bar\{[^}]*overflow:hidden/);
  assert.match(css, /\.bar i\{[^}]*max-width:100%/);
});

test("pricing gate: sample is scores and verdict only, full needs a plan choice", () => {
  for (const choice of [null, undefined, "", "sample", "bogus"]) {
    const g = receiptGate(choice);
    assert.equal(g.sample, true);
    assert.equal(g.fullPreview, false, "full must stay gated for choice " + choice);
    assert.equal(g.checkoutLive, false);
    assert.equal(g.paymentTaken, false);
    assert.match(g.message, /Checkout is not live/);
  }
  for (const choice of ["full", "founding"]) {
    const g = receiptGate(choice);
    assert.equal(g.fullPreview, true);
    assert.equal(g.checkoutLive, false);
    assert.equal(g.paymentTaken, false);
    assert.match(g.message, /no payment was taken/);
    assert.match(g.message, /owner step/);
    assert.match(g.message, /demo preview/);
  }
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // Full receipt starts hidden and is only revealed by the pricing choice.
  assert.match(html, /id="fullWrap"[^>]*hidden/);
  assert.match(html, /data-plan="full"/);
  assert.match(html, /data-plan="founding"/);
  assert.match(html, /data-plan="sample"/);
  // Sample card carries no counter offers or full content.
  const sampleCard = html.split('id="receipt"')[1].split('id="fullWrap"')[0];
  assert.ok(!sampleCard.includes("rAngles"), "sample must not render counter offers");
  assert.match(sampleCard, /five scores and the verdict/);
  assert.match(sampleCard, /Full receipt is gated/);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /receiptGate\(choice\)\.fullPreview/);
  assert.ok(!app.includes("rAngles"));
});

test("full receipt delivery has all sections and exports a printable file", () => {
  const r = fullReceipt("example-rival.com", "saas");
  assert.deepEqual(r.sections.map(s => s.id),
    ["scores", "prices", "proof", "screenshots", "brand", "angles", "hooks", "outreach"]);
  assert.equal(r.sections.find(s => s.id === "hooks").items.length, 5);
  assert.equal(r.sections.find(s => s.id === "angles").items.length, 3);
  assert.equal(r.simulated, true);
  assert.equal(r.contextConnected, false);
  const out = fullReceiptHtml(r);
  for (const title of ["Exact prices found", "Proof gaps", "Page screenshots", "Brand sheet",
    "Three counter offers to test", "Five post hooks", "One outreach script"]) {
    assert.ok(out.includes(title), "export missing section: " + title);
  }
  assert.match(out, /Scores are simulated/);
  assert.match(out, /Context\.dev is not connected, credits have not been claimed, and checkout is not live/);
  assert.match(out, /No payment was taken/);
  assert.ok(!out.includes("\u2014"));
  // Exported bar widths are clamped even if a score arrives out of range.
  const wild = fullReceiptHtml({ ...r, total: 250, rows: [{ label: "X", score: 250, note: "n" }, { label: "Y", score: -20, note: "n" }] });
  assert.ok(wild.includes("width:100%"));
  assert.ok(wild.includes("width:0%"));
  assert.ok(!/style="width:(10[1-9]|1[1-9][0-9]|[2-9][0-9][0-9])%"/.test(wild));
  assert.equal(receiptFileName("Example-Rival.com"), "rival-receipt-example-rival.com.html");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="downloadBtn"[^>]*>Download printable receipt/);
  assert.match(html, /id="printBtn"[^>]*>Print this receipt/);
});

test("Context.dev wording is honest: not connected, credits not claimed, simulated", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /Context\.dev is not connected yet/);
  assert.match(html, /credits have not been claimed/);
  assert.match(html, /Simulated demo scores\. Not live Context\.dev data/);
  assert.match(html, /How the live version is planned to work/);
  assert.ok(!/Powered by Context\.dev/.test(html), "must not imply live Context.dev");
  assert.ok(!/reads their public pages and prints/.test(html), "must not claim live reading");
  assert.match(html, /Checkout is not live yet and no payment is taken/);
});

test("arithmetic bars: fill is exactly score percent of the 0 to 100 track", () => {
  assert.deepEqual(BAR_SCALE_TICKS, [0, 25, 50, 75, 100]);
  // Quarter, half, three quarter and full fills, no offset or minimum.
  assert.equal(barWidthPercent(0), 0);
  assert.equal(barWidthPercent(25), 25);
  assert.equal(barWidthPercent(50), 50);
  assert.equal(barWidthPercent(75), 75);
  assert.equal(barWidthPercent(100), 100);
  // Proportional: double the score, double the length.
  assert.equal(barWidthPercent(80) / barWidthPercent(40), 2);
  assert.equal(barWidthPercent(60) / barWidthPercent(20), 3);
  // Total is the arithmetic mean of the five scores, equation shown.
  assert.equal(meanScore([{ score: 57 }, { score: 90 }, { score: 85 }, { score: 68 }, { score: 86 }]), 77);
  assert.equal(meanEquation([{ score: 57 }, { score: 90 }, { score: 85 }, { score: 68 }, { score: 86 }]),
    "(57 + 90 + 85 + 68 + 86) / 5 = 77 / 100");
  assert.equal(meanScore([]), 0);
  for (const host of ["example-rival.com", "a.com", "rivalstore.com", "zzz.example.com"]) {
    for (const cat of ["saas", "store", "agency", "creator"]) {
      const r = demoReceipt(host, cat);
      const mean = Math.round(r.rows.reduce((a, x) => a + x.score, 0) / r.rows.length);
      assert.equal(r.total, mean, host + " " + cat + " total must equal the mean of its rows");
      assert.ok(r.rows.every(x => barWidthPercent(x.score) === x.score));
    }
  }
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // Both receipts carry the 0 25 50 75 100 ruler and the mean line.
  assert.equal((html.match(/scaleTicks/g) || []).length, 2);
  for (const tick of ["<span>0</span>", "<span>25</span>", "<span>50</span>", "<span>75</span>", "<span>100</span>"]) {
    assert.ok(html.includes(tick), "missing scale tick " + tick);
  }
  assert.match(html, /Fill length equals the score as a percent of the full track, so 50 fills half/);
  assert.match(html, /id="rMean"/);
  assert.match(html, /id="fMean"/);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /role="meter"/);
  assert.match(app, /aria-valuemin="0" aria-valuemax="100"/);
  assert.match(app, /meanEquation\(r\.rows\)/);
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.bar:after\{[^}]*25%/);
  assert.match(css, /\.bar:after\{[^}]*50%/);
  assert.match(css, /\.bar:after\{[^}]*75%/);
  const out = fullReceiptHtml(fullReceipt("example-rival.com", "saas"));
  assert.match(out, /Bar scale 0 to 100\. Fill length equals the score as a percent/);
  assert.match(out, /arithmetic mean: \(/);
});

test("email CTA: localStorage only, honest no backend, nothing sent", () => {
  assert.equal(EMAIL_BACKEND_CONNECTED, false);
  assert.equal(normalizeEmail("  You@Example.COM "), "you@example.com");
  for (const bad of ["", "nope", "a@b", "a b@c.com", "@x.com", "a@.com", "a..b@x.com", null, undefined]) {
    assert.equal(normalizeEmail(bad), null, "must reject " + bad);
    assert.equal(emailCaptureRecord(bad), null);
  }
  const rec = emailCaptureRecord("You@Example.com", { plan: "full", host: "example-rival.com", now: "2026-12-23T00:00:00.000Z" });
  assert.equal(rec.email, "you@example.com");
  assert.equal(rec.plan, "full");
  assert.equal(rec.storage, "localStorage only");
  assert.equal(rec.backendConnected, false);
  assert.equal(rec.sentAnywhere, false);
  assert.equal(emailCaptureRecord("a@b.co", { plan: "bogus" }).plan, null);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="notify"/);
  assert.match(html, /id="emailForm"/);
  assert.match(html, /type="email"/);
  assert.match(html, /no backend is connected\. This form does not send your email anywhere, does not join a mailing list/);
  assert.match(html, /only saves the address in this browser using localStorage/);
  assert.match(html, /Remove saved email from this device/);
  assert.ok(!/join the waitlist|you are on the list|we will email you/i.test(html),
    "must not promise a list or an email that cannot be sent");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.ok(app.includes("localStorage.setItem(EMAIL_STORAGE_KEY"));
  assert.ok(app.includes("localStorage.getItem(EMAIL_STORAGE_KEY"));
  assert.ok(app.includes("localStorage.removeItem(EMAIL_STORAGE_KEY"));
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon/.test(app),
    "email capture must not send anything anywhere");
  assert.match(app, /was not sent anywhere and no launch email can be sent/);
  assert.ok(EMAIL_STORAGE_KEY.length > 0);
});

test("menu: inline nav on desktop, burger dropdown only below 860px", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // Nav lives inside the header so desktop can lay it out inline.
  const header = html.split('<header class="top">')[1].split("</header>")[0];
  assert.ok(header.includes('id="menu"'), "menu must be inside the header");
  assert.ok(header.includes('id="burger"'), "burger must be inside the header");
  for (const href of ["#receipt", "#pricing", "#notify", "#proof", "#top"]) {
    assert.ok(header.includes('href="' + href + '"'), "missing menu link " + href);
  }
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const desktop = css.split("@media(min-width:860px)")[1];
  assert.ok(desktop, "desktop menu breakpoint missing");
  assert.match(desktop, /\.burger\{display:none!important\}/);
  assert.match(desktop, /\.menu,\.menu\[hidden\]\{display:flex!important;position:static/);
  assert.match(desktop, /\.menu a\{[^}]*white-space:nowrap/);
  assert.match(desktop, /\.menu a:last-child\{background:#ffd23f/);
  // Mobile keeps the floating dropdown panel and the small burger.
  assert.match(css, /\.menu\{position:fixed;top:66px;right:12px/);
  assert.match(css, /@media\(max-width:859px\)\{\s*\.menu\{flex-direction:column/);
  assert.ok(!/nav a:nth-child\(\d\)\{display:none\}/.test(css), "no menu link may be hidden on small screens");
});

test("menu words only: search on top, no top chips, small arrows", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const menu = html.split('id="menu"')[1].split("</nav>")[0];
  // Search sits above the list items. No top chips, words and arrows only.
  assert.ok(menu.indexOf('id="menuSearch"') < menu.indexOf('class="menuItem"'));
  assert.ok(!menu.includes('class="menuActions"'), "top chips removed");
  assert.ok(!menu.includes(">Save email</a>"), "Save email chip removed");
  assert.match(menu, /placeholder="Search menu"/);
  // Six list items, word only, then a small arrow. No icons.
  const items = menu.match(/class="menuItem"/g) || [];
  assert.equal(items.length, 6);
  for (const word of ["Sample receipt", "Pricing", "Launch note", "Profit proof", "Print a receipt", "Battlecard"]) {
    const at = menu.indexOf('class="menuWord">' + word);
    assert.ok(at > 0, "missing menu word " + word);
    assert.ok(!menu.includes('class="menuIcon"'), "menu icons removed, words only");
    assert.ok(menu.indexOf('class="menuChev"', at) > at, word + " must keep its chevron");
  }
  // Search filters the list in the page script.
  assert.match(html, /menuSearch/);
  assert.match(html, /filterMenu/);
  assert.match(html, /No menu items match/);
  // Clean list styling on phone, search block hidden in desktop inline nav.
  assert.match(css, /\.menuChev\{width:13px;height:13px/);
  assert.match(css, /\.menuSearch\{display:flex/);
  assert.ok(!css.includes(".menuActions"), "chip styles removed");
  assert.match(css, /@media\(min-width:860px\)\{\s*\.menuTop\{display:none!important\}/);
  // Rival branding only. Nothing copied from the reference product.
  assert.ok(!/seesaw/i.test(html + css), "reference branding must not appear");
  assert.match(html, /Rival Receipt/);
});

test("marquee chips: seamless loop, honest jobs line, reduced motion", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  // Two identical groups on one track; the copy is hidden from assistive tech.
  assert.equal((html.match(/class="chips marqueeGroup"/g) || []).length, 2);
  assert.equal((html.match(/class="chips marqueeGroup" aria-hidden="true"/g) || []).length, 1);
  const marquee = html.split('class="marquee"')[1].split('class="jobsLine"')[0];
  for (const chip of ["Needs 1 URL", "Prints 5 scores", "You get 3 counters",
    "rule based scores", "not connected", "Public pages", "simulated", "proof gaps"]) {
    assert.equal(marquee.split(chip).length - 1, 2, chip + " must appear in both marquee groups");
  }
  // Seamless mechanism: max-content track, -50% keyframe loop, edge fade, pause.
  assert.match(css, /\.marqueeTrack\{display:flex;width:max-content;animation:marqueeMove \d+s linear infinite/);
  assert.match(css, /@keyframes marqueeMove\{from\{transform:translateX\(0\)\}to\{transform:translateX\(-50%\)\}\}/);
  assert.match(css, /\.marquee\{[^}]*overflow:hidden/);
  assert.match(css, /mask-image:linear-gradient\(90deg,transparent/);
  assert.match(css, /\.marquee:hover \.marqueeTrack[^{]*\{animation-play-state:paused\}/);
  // Reduced motion stops the movement and hides the duplicate group.
  const reduced = css.split("@media (prefers-reduced-motion: reduce)")[1];
  assert.ok(reduced, "prefers-reduced-motion block missing");
  assert.match(reduced, /\.marqueeTrack\{animation:none/);
  assert.match(reduced, /\.marqueeGroup\[aria-hidden="true"\]\{display:none\}/);
  assert.match(reduced, /html\{scroll-behavior:auto\}/);
  // Jobs line is an honest sample count, not invented live stats.
  const jobs = html.split('class="jobsLine">')[1].split("</p>")[0];
  assert.match(jobs, /Rival checks today: 1 sample on this page/);
  assert.match(jobs, /simulated scores/);
  assert.match(jobs, /no live jobs yet/);
  assert.ok(!/100%|on time|2 minutes/.test(jobs), "jobs line must not invent live performance stats");
  // Menu, arithmetic bars and email CTA stay in place.
  assert.match(html, /id="menuSearch"/);
  assert.match(html, /id="burger"/);
  assert.equal((html.match(/scaleTicks/g) || []).length, 2);
  assert.match(html, /id="emailForm"/);
  assert.match(html, /class="gateBtn" href="#pricing"/);
});

test("under the hood unlocks, stamp checks, model runs data cards, honest sample", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /id="hood"/);
  assert.equal((html.match(/class="unlock"/g) || []).length, 3);
  assert.equal((html.match(/SAMPLE CHECKED/g) || []).length, 4); // 3 hood cards plus receipt stamp
  for (const w of ["Model", "Runs on", "Your data", "Brings its own", "Uses yours"]) assert.ok(html.includes("<small>" + w + "</small>"), w);
  assert.match(html, /Not connected yet, credits not claimed/);
  assert.match(css, /@keyframes stampIn/);
  assert.match(css, /prefers-reduced-motion: reduce\)\{\.stamp\{opacity:1/);
  assert.ok(!/rent-a-bot|rentabot/i.test(html + css), "no copied branding");
});

test("live sample refine: pulse, scan, count up, stamp, ticker, pinned, honest", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.ok((html.match(/LIVE SAMPLE/g) || []).length >= 2, "hero and receipt live sample tags");
  assert.match(html, /class="scanBeam"/);
  assert.match(html, /id="scanStatus"/);
  assert.match(html, /Scanning sample pages/);
  assert.match(html, /id="receiptStamp">SAMPLE CHECKED/);
  assert.match(html, /class="receiptTicker"/);
  assert.match(html, /sample data only/);
  assert.match(html, /class="pinnedNotes"/);
  assert.match(html, /class="cardPin"/);
  assert.match(css, /@keyframes livePulse/);
  assert.match(css, /@keyframes receiptScan/);
  assert.match(css, /@keyframes tickerMove/);
  assert.match(css, /\.bar i\{transition:width/);
  const reduced = css.split("@media (prefers-reduced-motion: reduce)").pop();
  assert.match(reduced, /\.tickerTrack\{animation:none/);
  assert.match(reduced, /\.scanBeam\{display:none\}|\.livePhoto:after,\.scanBeam\{display:none\}/);
  assert.match(app, /function countTo/);
  assert.match(app, /function animateReceipt/);
  assert.match(app, /Scanning sample pages/);
  assert.match(app, /Sample checked\. Simulated scores/);
  assert.match(app, /prefers-reduced-motion: reduce/);
  assert.match(app, /data-count/);
  // Honest: moving pieces never claim live data.
  assert.match(html, /Simulated demo scores\. Not live Context\.dev data/);
  assert.ok(!/LIVE DATA|live jobs running/i.test(html));
});

test("paste parser extracts prices, promise, proof, urgency and cta with quoted evidence", () => {
  const r = parseRivalText(SAMPLE_RIVAL_TEXT, { urlLabel: "rivalstore.com/pricing" });
  assert.equal(r.ok, true);
  assert.equal(r.label, "rivalstore.com");
  assert.deepEqual(r.prices.map(x => x.display), ["$49 /month", "$99 /month", "$199 /month"]);
  assert.ok(r.prices.every(x => x.evidence.includes(x.display.split(" ")[0])));
  assert.ok(r.promises.some(x => x.text.includes("Grow your store")));
  assert.ok(r.proofTypes.includes("reviews") && r.proofTypes.includes("numbers"));
  assert.ok(r.urgency.some(x => /ends Friday/.test(x.evidence)));
  assert.ok(r.ctas.some(x => /Start free trial/.test(x.evidence)));
  assert.deepEqual(r.gaps.map(g => g.id), ["guarantee", "logos"]);
  for (const row of r.rows) {
    assert.ok(row.score >= 0 && row.score <= 100);
    assert.ok(row.evidence.startsWith('"') || row.evidence === NOT_FOUND, row.label + " must quote evidence or say not found");
  }
  assert.equal(r.total, meanScore(r.rows));
  assert.equal(r.counterOffers.length, 3);
  assert.match(r.counterOffers[0].basedOn, /guarantee/i);
  assert.match(r.counterOffers[2].basedOn, /\$49 \/month/);
});

test("paste parser: different inputs produce different scores and evidence, deterministically", () => {
  const strong = parseRivalText(SAMPLE_RIVAL_TEXT);
  const thin = parseRivalText("Welcome to our company. We do many things for many people. Contact us to learn more about our services and team today please.");
  const mid = parseRivalText("Book more calls without ads.\nOne plan $29 once.\n30 day money back guarantee.\nGet started today.");
  assert.notEqual(strong.total, thin.total);
  assert.notEqual(strong.total, mid.total);
  assert.notDeepEqual(strong.rows.map(x => x.score), thin.rows.map(x => x.score));
  assert.notDeepEqual(strong.rows.map(x => x.evidence), thin.rows.map(x => x.evidence));
  assert.ok(thin.rows.every(x => x.score === 0 && x.evidence === NOT_FOUND));
  assert.ok(mid.prices.some(x => x.display === "$29 once"));
  assert.ok(mid.proofTypes.includes("guarantee"));
  assert.ok(mid.gaps.some(g => g.id === "reviews"));
  assert.ok(strong.total > mid.total && mid.total > thin.total);
  // Deterministic and the alias is the same pure function.
  assert.deepEqual(parseRivalText(SAMPLE_RIVAL_TEXT), strong);
  assert.equal(evidenceReceipt, parseRivalText);
  // Counter offers follow the gaps, not a fixed list.
  assert.notDeepEqual(strong.counterOffers.map(o => o.title), thin.counterOffers.map(o => o.title));
  assert.equal(counterOffersFromEvidence({ gaps: [{ id: "price" }], prices: [], proofTypes: [], total: 10 })[0].basedOn,
    "No price in the pasted text");
});

test("paste parser handles empty, tiny, hostile and very long input", () => {
  for (const input of ["", "   ", null, undefined, "hi"]) {
    const r = parseRivalText(input);
    assert.equal(r.ok, false);
    assert.equal(r.total, 0);
    assert.ok(r.rows.every(x => x.evidence === NOT_FOUND));
    assert.match(r.message, /Paste more/);
    assert.equal(r.counterOffers.length, 3);
  }
  const hostile = parseRivalText("<script>alert(1)</script> Grow your sales fast today. Starter $10/month. Buy now and checkout.");
  assert.ok(hostile.prices.length >= 1);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /const esc =/);
  assert.match(app, /esc\(x\.evidence\)/);
  assert.ok(!/innerHTML =[^;]*pasteText/.test(app), "pasted text must never be injected raw");
  const long = parseRivalText("Grow your store today. ".repeat(2000));
  assert.equal(long.truncated, true);
  assert.ok(long.wordCount > 1000);
});

test("what is real table, FAQ and roadmap are present and honest", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="paste"/);
  assert.match(html, /id="pasteText"/);
  assert.match(html, /nothing is fetched and nothing is sent anywhere/);
  assert.match(html, /different page prints a different receipt/);
  assert.match(html, /id="real"/);
  assert.match(html, /What is real, what is simulated, what is an owner step/);
  for (const state of ["Real now", "Simulated", "Owner step"]) assert.ok(html.includes(state), state);
  assert.match(html, /Context\.dev is not connected and the Hackmas credits have not been claimed/);
  assert.match(html, /Checkout is not live and no payment is taken/);
  assert.match(html, /\$0 sample, \$29 Full Receipt and \$99 Founding Watch/);
  assert.match(html, /id="faq"/);
  assert.ok((html.match(/<details>/g) || []).length >= 5);
  assert.match(html, /id="roadmap"/);
  assert.match(html, /Never in browser code, never a visitor key/);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /parseRivalText\(\$\("#pasteText"\)\.value/);
  assert.match(app, /SAMPLE_RIVAL_TEXT/);
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon/.test(app), "parser must not send pasted text anywhere");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.realTable/);
  assert.match(css, /\.evidenceReceipt/);
});

test("quick actions are gradient glass tiles with motion and active state", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  for (const href of ['href="#receipt"', 'href="#paste"', 'href="#pricing"', 'href="#hood"'])
    assert.ok(html.includes(href), href);
  for (const cls of ["qaRed", "qaTeal", "qaAmber", "qaViolet"]) assert.ok(html.includes(cls), cls);
  assert.match(css, /quick-actions-beautify/);
  assert.match(css, /backdrop-filter:blur\(14px\)/);
  assert.match(css, /@keyframes qaRise/);
  assert.match(css, /\.qa\.isActive\{/);
  assert.match(app, /IntersectionObserver/);
  assert.match(app, /isActive/);
});

test("evidence spans slice back to their quote, rows included", () => {
  const r = parseRivalText(SAMPLE_RIVAL_TEXT);
  for (const list of [r.prices, r.promises, r.proof, r.urgency, r.ctas]) {
    assert.ok(list.length > 0);
    for (const item of list) {
      assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, item.span), "span must slice back: " + JSON.stringify(item.span));
      assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, item.evidenceSpan));
      for (const occ of item.occurrences) assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, occ.span));
    }
  }
  // Price span is the exact price token, promise span is the exact line.
  assert.equal(r.prices[0].span.quote, "$49/month");
  assert.equal(SAMPLE_RIVAL_TEXT.slice(r.prices[0].span.start, r.prices[0].span.end), "$49/month");
  assert.equal(r.promises[0].span.quote, "Grow your store without hiring a marketer");
  assert.equal(r.promises[0].span.start, 0);
  // Each score row carries the span of the evidence it quotes.
  for (const row of r.rows) {
    assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, row.span), row.label + " row span");
    assert.ok(row.spans.length >= 1 && row.spans.every(s => verifySpan(SAMPLE_RIVAL_TEXT, s)));
  }
  assert.equal(r.rows.find(x => x.id === "price").span.quote, "$49/month");
  // No evidence means a null span, never an invented range.
  const thin = parseRivalText("Welcome to our company. We do many things for many people. Contact us to learn more about our services and team today please.");
  assert.ok(thin.rows.every(x => x.span === null && x.spans.length === 0 && x.evidence === NOT_FOUND));
  assert.equal(thin.evidenceSpans.length, 0);
});

test("spans survive messy whitespace, CRLF and repeated lines", () => {
  const text = "  Grow   your\tstore without hiring a marketer  \r\n\r\nStarter\t$49 / month\r\nRated   4.8 from 612 reviews\r\nStart   free   trial\r\nGrow   your\tstore without hiring a marketer\r\n";
  const r = parseRivalText(text);
  assert.equal(r.prices[0].display, "$49 /month");
  assert.equal(r.prices[0].span.quote, "$49 / month");
  assert.ok(r.proofTypes.includes("reviews"));
  assert.ok(r.ctas.length >= 1);
  const promise = r.promises.find(p => p.text.includes("Grow your store"));
  assert.equal(promise.occurrenceCount, 2);
  const [first, second] = promise.occurrences;
  assert.notEqual(first.span.start, second.span.start, "repeated line must point at its own occurrence");
  assert.ok(second.span.start > first.span.start);
  assert.ok(first.span.quote.includes("\t"), "quote keeps the messy tab");
  for (const occ of promise.occurrences) assert.equal(text.slice(occ.span.start, occ.span.end), occ.span.quote);
  // Flat span list carries both occurrences for the source view.
  const promiseSpans = r.evidenceSpans.filter(s => s.kind === "promise");
  assert.equal(promiseSpans.length, 2);
  assert.ok(r.evidenceSpans.every(s => verifySpan(text, s)));
});

test("price ranges and duplicates are single prices with occurrence spans", () => {
  const ranged = parseRivalText("Grow your store without hiring a marketer.\nPlans $49-$99/month or ₦5,000 \u2013 ₦10,000 once.\nStart free trial today.");
  assert.equal(ranged.prices.length, 2, "a range is one price, not two");
  assert.ok(ranged.prices.every(p => p.isRange));
  assert.deepEqual(ranged.prices.map(p => [p.amount, p.amountHigh]), [[49, 99], [5000, 10000]]);
  assert.equal(ranged.prices[0].span.quote, "$49-$99/month");
  const dup = parseRivalText("Grow your store without hiring a marketer.\n$49/month\n$49/month\nStarter $49/month\nGrowth $99/month\nStart free trial today.");
  assert.equal(dup.prices.length, 2, "duplicate price counted once");
  const starter = dup.prices.find(p => p.display === "$49 /month");
  assert.equal(starter.occurrenceCount, 3);
  assert.equal(new Set(starter.occurrences.map(o => o.span.start)).size, 3);
  assert.match(dup.rows.find(x => x.id === "price").note, /counted once/);
  const currencies = parseRivalText("Grow your store today without ads.\nStarter ₦5,000/month. Growth £20/month. Scale €30/month.\nStart free trial today.");
  assert.deepEqual(currencies.prices.map(p => p.currency), ["₦", "£", "€"]);
  const stuck = parseRivalText("Grow your store today without ads.\nStarter$49/month Growth£20permonth Scale€30once Team49USD\nStart free trial today.");
  assert.equal(stuck.prices.length, 4);
  assert.ok(stuck.prices.some(p => p.display === "49 USD"));
});

test("nav and footer junk is ignored, contradictory guarantee is flagged", () => {
  const junk = parseRivalText("Home | Pricing | Features | Login | Sign up\nGrow your store without hiring a marketer.\nStarter $49/month.\nStart free trial today.\n© 2026 Rival Co. All rights reserved. Privacy Policy | Terms of Service | Cookie Policy");
  assert.equal(junk.ctas.length, 1, "nav sign up is not the call to action");
  assert.match(junk.ctas[0].evidence, /Start free trial/);
  assert.equal(junk.proof.length, 0, "footer text makes no proof");
  assert.ok(junk.promises.some(p => p.text.includes("Grow your store")));
  const contraText = "Grow your sales without ads today.\n$39/month. 30 day money back guarantee.\nNo refunds. All sales final.\nStart free trial today.";
  const contra = parseRivalText(contraText);
  assert.equal(contra.contradictions.length, 1);
  assert.ok(verifySpan(contraText, contra.contradictions[0].span));
  assert.equal(contra.contradictions[0].span.quote, "No refunds. All sales final.");
  const trust = contra.rows.find(x => x.id === "trust");
  assert.match(trust.note, /Contradiction flagged/);
  const clean = parseRivalText(contraText.replace("No refunds. All sales final.", "Refunds are simple and fast."));
  assert.equal(clean.contradictions.length, 0);
  assert.ok(trust.score < clean.rows.find(x => x.id === "trust").score, "contradiction costs trust points");
});

test("messy input test set: labelled fixtures pass and counts are live in the UI", () => {
  const ids = MESSY_FIXTURES.map(f => f.id);
  for (const id of ["all-caps", "emoji", "html-injection", "duplicate-prices", "currencies",
    "price-ranges", "no-space-prices", "nav-footer-junk", "contradictory-guarantee",
    "very-long-line", "unicode", "messy-whitespace-crlf"]) {
    assert.ok(ids.includes(id), "missing messy fixture " + id);
  }
  const run = runMessyFixtures();
  assert.equal(run.total, MESSY_FIXTURES.length);
  assert.equal(run.passed, run.total, "failing fixtures: " +
    run.fixtures.filter(f => !f.pass).map(f => f.id + " (" + f.checks.filter(c => !c.pass).map(c => c.label).join("; ") + ")").join(", "));
  assert.equal(run.passedChecks, run.totalChecks);
  assert.ok(run.totalChecks > run.total * 3, "each fixture carries several real checks");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="messy"/);
  assert.match(html, /<h2>Messy input test set<\/h2>/);
  assert.match(html, /counts below are computed from that live run/);
  assert.match(html, /If a fixture fails, it shows as failing here/);
  assert.ok(!/\d+ of \d+ fixtures pass/.test(html), "pass counts must not be hard coded in the page");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /runMessyFixtures\(\)/);
  assert.match(app, /\$\{run\.passed\} of \$\{run\.total\} fixtures pass/);
  assert.match(app, /messyBadge/);
  assert.ok(!/\d+ of \d+ fixtures pass/.test(app), "pass counts must be computed, not written in");
});

test("source view highlights spans and escapes pasted markup", () => {
  const text = "<script>alert('x')</script> Grow your sales fast today.\nStarter $10/month. Buy now and checkout.";
  const r = parseRivalText(text);
  const html = highlightedSourceHtml(r.sourceText, r.evidenceSpans);
  assert.ok(html.includes("&lt;script&gt;"), "script tag must be escaped");
  assert.ok(!html.includes("<script>alert"), "pasted script must never become page markup");
  assert.match(html, /<mark class="hl hl-price" title="Price \$10 \/month[^"]*chars \d+ to \d+">\$10\/month<\/mark>/);
  // Overlapping spans split cleanly and no raw angle bracket leaks.
  const overlap = highlightedSourceHtml("Rated 4.8, starter $10/month today", [
    { kind: "proof", label: "Reviews or rating", start: 0, end: 34, quote: "Rated 4.8, starter $10/month today" },
    { kind: "price", label: "Price $10 /month", start: 19, end: 28, quote: "$10/month" },
  ]);
  assert.match(overlap, /hl-proof/);
  assert.match(overlap, /<mark class="hl hl-price"[^>]*>\$10\/month<\/mark>/);
  // A span whose quote does not match the source is dropped, not rendered.
  const bogus = highlightedSourceHtml("hello world", [{ kind: "price", label: "x", start: 0, end: 5, quote: "wrong" }]);
  assert.equal(bogus, "hello world");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /highlightedSourceHtml\(r\.sourceText, r\.evidenceSpans\)/);
  assert.match(app, /Your pasted text, evidence highlighted/);
  assert.match(app, /chars " \+ item\.span\.start \+ " to " \+ item\.span\.end/);
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.sourceText\{[^}]*overflow-wrap:anywhere/);
  assert.match(css, /mark\.hl\{/);
  assert.match(css, /\.messyRow\.isFail/);
});

test("sha256Hex matches standard vectors and Node crypto", () => {
  assert.equal(sha256Hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const s of [SAMPLE_RIVAL_TEXT, "Café ₦12,500\r\n★★★★★ 東京 🚀", "x".repeat(5000), "tabs\tand  double  spaces"]) {
    assert.equal(sha256Hex(s), createHash("sha256").update(s, "utf8").digest("hex"));
  }
});

test("export bundle carries hash, label, timestamp, scores, citations, gaps, offers and limits", () => {
  const r = parseRivalText(SAMPLE_RIVAL_TEXT, { urlLabel: "sample-rival.example/pricing" });
  const b = buildExportBundle(r, { exportedAt: "2026-12-23T18:00:00Z", urlLabel: "sample-rival.example/pricing" });
  assert.equal(b.format, EXPORT_FORMAT);
  assert.equal(b.version, EXPORT_VERSION);
  assert.equal(b.exportedAt, "2026-12-23T18:00:00.000Z");
  assert.equal(b.urlLabel, "sample-rival.example/pricing");
  assert.equal(b.source.text, SAMPLE_RIVAL_TEXT);
  assert.equal(b.source.hashAlgorithm, "SHA-256");
  assert.equal(b.source.hash, createHash("sha256").update(SAMPLE_RIVAL_TEXT, "utf8").digest("hex"));
  assert.equal(b.source.charCount, SAMPLE_RIVAL_TEXT.length);
  assert.equal(b.source.fetched, false);
  assert.equal(b.source.sent, false);
  assert.equal(b.scores.rows.length, 5);
  assert.equal(b.scores.total, meanScore(r.rows));
  assert.equal(b.scores.meanEquation, meanEquation(r.rows));
  assert.ok(b.scores.rows.every(row => row.citationId));
  assert.ok(b.citations.length > 10);
  for (const c of b.citations) {
    assert.ok(c.id && c.kind && c.label && c.claim, "citation carries id, kind, label, claim");
    if (c.span) {
      assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, c.span), c.id + " span slices to quote");
      assert.equal(SAMPLE_RIVAL_TEXT.slice(c.span.start, c.span.end), c.span.quote);
    } else {
      assert.equal(c.citationExpected, false, c.id + " spanless citation must declare absence");
    }
    for (const extra of c.additionalSpans) assert.ok(verifySpan(SAMPLE_RIVAL_TEXT, extra), c.id + " extra span");
  }
  // Every extracted occurrence and every score row is cited.
  const kinds = b.citations.map(c => c.kind);
  for (const kind of ["price", "promise", "proof", "urgency", "cta", "score", "gap"]) {
    assert.ok(kinds.includes(kind), "missing citation kind " + kind);
  }
  assert.equal(b.citations.filter(c => c.kind === "price").length, 3);
  assert.equal(b.citations.filter(c => c.kind === "score").length, 5);
  assert.deepEqual(b.gaps, r.gaps);
  assert.equal(b.counterOffers.length, 3);
  assert.deepEqual(b.limits, EXPORT_LIMITS);
  assert.ok(b.limits.some(l => /Context\.dev is not connected/.test(l)));
  assert.ok(b.limits.some(l => /Checkout is not live/.test(l)));
  assert.equal(b.contextConnected, false);
  assert.equal(b.checkoutLive, false);
  assert.equal(b.validation.ok, true);
  assert.equal(b.validation.failed, 0);
  assert.equal(b.validation.passed, b.validation.total);
  assert.equal(bundleFileName(b.urlLabel), "rival-receipt-sample-rival-example-pricing-bundle.json");
  assert.equal(bundleFileName(b.urlLabel, "html"), "rival-receipt-sample-rival-example-pricing-bundle.html");
  // JSON round trip re-validates clean.
  const imported = parseExportBundle(exportBundleJson(b));
  assert.equal(imported.ok, true, imported.errors.join("; "));
  assert.equal(imported.validation.citations.passed, b.citations.length);
  assert.equal(imported.validation.hash.match, true);
});

test("printable HTML bundle shows the check and escapes pasted markup", () => {
  const text = "<script>alert('x')</script> Grow your sales fast today.\nStarter $10/month. Buy now and checkout.";
  const b = buildExportBundle(parseRivalText(text, { urlLabel: "evil.example" }),
    { exportedAt: "2026-12-23T18:00:00Z" });
  const html = exportBundleHtml(b);
  assert.ok(html.includes("Citation check: " + b.validation.passed + " of " + b.validation.total + " citations pass"));
  assert.ok(html.includes(b.source.hash));
  assert.ok(html.includes(b.scores.meanEquation));
  assert.ok(html.includes("chars "));
  assert.ok(html.includes("$10/month"));
  assert.ok(html.includes("Context.dev is not connected"));
  assert.ok(html.includes("Checkout is not live"));
  assert.ok(html.includes("&lt;script&gt;"), "pasted script escaped in export");
  assert.ok(!html.includes("<script>alert"), "pasted script must never become export markup");
  assert.ok(!html.includes("<script"), "export carries no scripts at all");
  // A failing bundle is bannered as failed in its own HTML.
  const bad = JSON.parse(exportBundleJson(b));
  bad.citations[0].span.quote = "tampered quote";
  assert.match(exportBundleHtml(bad), /Citation check FAILED/);
});

test("citation validator flags missing, mismatched, duplicate and out of range citations", () => {
  const source = "Starter $49/month. Start free trial today.";
  const good = { id: "cite-1", kind: "price", label: "Price $49 /month", claim: "Price found",
    citationExpected: true, span: { start: 8, end: 17, quote: "$49/month" }, additionalSpans: [] };
  assert.equal(source.slice(8, 17), "$49/month");
  const cases = [
    [{ ...good, id: "cite-2", span: null }, "missing-citation"],
    [{ ...good, id: "cite-3", span: { start: 8, end: 17, quote: "$99/month" } }, "mismatched-quote"],
    [{ ...good, id: "cite-4", span: { start: 8, end: 9999, quote: "$49/month" } }, "out-of-range"],
    [{ ...good, id: "cite-5", span: { start: -1, end: 17, quote: "$49/month" } }, "out-of-range"],
    [{ ...good, id: "cite-6", span: { start: 17, end: 8, quote: "$49/month" } }, "out-of-range"],
    [{ ...good, id: "cite-7", span: { start: 8.5, end: 17, quote: "$49/month" } }, "invalid-span"],
    [{ ...good, id: "cite-8", span: { start: 8, end: 17, quote: "" } }, "missing-quote"],
    [{ ...good, id: "cite-9", additionalSpans: [{ role: "evidence line", start: 0, end: 7, quote: "wrong!!" }] },
      "additional-mismatched-quote"],
  ];
  for (const [citation, issue] of cases) {
    const v = validateCitations(source, [citation]);
    assert.equal(v.ok, false, issue);
    assert.equal(v.passed, 0, issue);
    assert.equal(v.failed, 1, issue);
    assert.ok(v.results[0].issues.includes(issue), issue + " named, got " + v.results[0].issues.join(","));
    assert.equal(v.byIssue[issue], 1);
  }
  // Exact duplicate citation and duplicate id both fail, the original passes.
  const dup = validateCitations(source, [good, { ...good, id: "cite-2" }]);
  assert.equal(dup.passed, 1);
  assert.equal(dup.failed, 1);
  assert.ok(dup.results[1].issues.includes("duplicate-citation"));
  const dupId = validateCitations(source, [good,
    { ...good, kind: "score", label: "Price visibility", span: { start: 19, end: 24, quote: "Start" } }]);
  assert.ok(dupId.results[1].issues.includes("duplicate-id"));
  // The same span cited by a different claim is a cross reference, not a duplicate.
  const crossRef = validateCitations(source, [good,
    { ...good, id: "cite-2", kind: "score", label: "Price visibility" }]);
  assert.equal(crossRef.ok, true);
  assert.equal(crossRef.passed, 2);
  // Declared absence passes as absence; an empty list never passes.
  const absence = validateCitations(source, [
    { id: "cite-1", kind: "gap", label: "No reviews or rating", claim: "No reviews or rating",
      citationExpected: false, span: null, additionalSpans: [] }]);
  assert.equal(absence.ok, true);
  assert.equal(validateCitations(source, []).ok, false);
  assert.equal(validateCitations(source, null).ok, false);
});

test("legit repeats and declared gaps validate clean in a real bundle", () => {
  const dupText = "Grow your store without hiring a marketer.\n$49/month\n$49/month\nStarter $49/month\nGrowth $99/month\nStart free trial today.";
  const dup = buildExportBundle(parseRivalText(dupText));
  assert.equal(dup.validation.ok, true, JSON.stringify(dup.validation.byIssue));
  const priceCites = dup.citations.filter(c => c.kind === "price" && c.label === "Price $49 /month");
  assert.equal(priceCites.length, 3, "each occurrence cited at its own place");
  assert.equal(new Set(priceCites.map(c => c.span.start)).size, 3);
  const thin = buildExportBundle(parseRivalText(
    "Welcome to our company. We do many things for many people. Contact us to learn more about our services and team today please."));
  assert.equal(thin.validation.ok, true, "gaps and not found rows are declared absences");
  assert.ok(thin.citations.some(c => c.kind === "gap" && c.span === null));
  assert.ok(thin.citations.filter(c => c.kind === "score").every(c => c.span === null && c.citationExpected === false));
  assert.equal(parseExportBundle(exportBundleJson(thin)).ok, true);
  // Messy fixtures all export and re-import clean.
  for (const fixture of MESSY_FIXTURES) {
    const bundle = buildExportBundle(parseRivalText(fixture.text));
    assert.equal(bundle.validation.ok, true, fixture.id + " " + JSON.stringify(bundle.validation.byIssue));
    assert.equal(parseExportBundle(exportBundleJson(bundle)).ok, true, fixture.id + " re-import");
  }
});

test("tampered bundles fail import re-validation by name", () => {
  const good = buildExportBundle(parseRivalText(SAMPLE_RIVAL_TEXT, { urlLabel: "sample-rival.example/pricing" }),
    { exportedAt: "2026-12-23T18:00:00Z", urlLabel: "sample-rival.example/pricing" });
  const tamper = (fn) => {
    const copy = JSON.parse(exportBundleJson(good));
    fn(copy);
    return parseExportBundle(JSON.stringify(copy));
  };
  const quote = tamper(b => { b.citations[0].span.quote = "not the quote"; });
  assert.equal(quote.ok, false);
  assert.ok(quote.validation.citations.results[0].issues.includes("mismatched-quote"));
  const removed = tamper(b => { b.citations[0].span = null; });
  assert.equal(removed.ok, false);
  assert.ok(removed.validation.citations.results[0].issues.includes("missing-citation"));
  const duplicated = tamper(b => { b.citations.push({ ...b.citations[0], id: "cite-extra" }); });
  assert.equal(duplicated.ok, false);
  assert.ok(duplicated.validation.citations.results.some(x => x.issues.includes("duplicate-citation")));
  const sourceEdit = tamper(b => { b.source.text = b.source.text.replace("$49", "$59"); });
  assert.equal(sourceEdit.ok, false);
  assert.ok(sourceEdit.errors.some(e => /Source hash does not match/.test(e)), sourceEdit.errors.join("; "));
  const totalEdit = tamper(b => { b.scores.total = 99; });
  assert.equal(totalEdit.ok, false);
  assert.ok(totalEdit.errors.some(e => /not the mean/.test(e)));
  const evasion = tamper(b => { b.citations[0].citationExpected = false; b.citations[0].span = null; });
  assert.equal(evasion.ok, false);
  assert.ok(evasion.errors.some(e => /wrongly declares no citation expected/.test(e)), evasion.errors.join("; "));
  const snapshotLie = tamper(b => { b.validation.passed = 1; });
  assert.equal(snapshotLie.ok, false);
  assert.ok(snapshotLie.errors.some(e => /snapshot does not match/.test(e)));
  const limitsCut = tamper(b => { b.limits = ["All good here."]; });
  assert.equal(limitsCut.ok, false);
  assert.ok(limitsCut.errors.some(e => /Context\.dev is not connected/.test(e)));
  assert.equal(parseExportBundle("not json at all").ok, false);
  assert.equal(parseExportBundle("{}").ok, false);
  assert.equal(validateExportBundle(null).ok, false);
});

test("export panel UI shows live counts, blocks failed export and imports with a recheck", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="exportPanel"/);
  assert.match(html, /<h3>Export bundle and citation check<\/h3>/);
  assert.match(html, /id="exportJsonBtn"[^>]*>Download JSON bundle</);
  assert.match(html, /id="exportHtmlBtn"[^>]*>Download printable HTML bundle</);
  assert.match(html, /id="importBundle" type="file" accept="\.json,application\/json"/);
  assert.match(html, /Export is blocked if any citation fails/);
  assert.match(html, /includes the full pasted text/);
  assert.match(html, /does not trust the validation snapshot/);
  assert.match(html, /Context\.dev is not connected and checkout is not live/);
  assert.ok(!/\d+ of \d+ citations pass/.test(html), "citation counts must not be hard coded in the page");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /buildExportBundle\(currentReceipt/);
  assert.match(app, /parseExportBundle\(text\)/);
  assert.match(app, /\$\{v\.passed\} of \$\{v\.total\} citations pass, \$\{v\.failed\} failed/);
  assert.match(app, /"Citation check: " \+ v\.passed \+ " of " \+ v\.total/);
  assert.match(app, /exportJsonBtn"\)\.disabled = blocked/);
  assert.match(app, /if \(!bundle\.validation\.ok\) return;/);
  assert.match(app, /Import failed its recheck and was not loaded/);
  assert.ok(!/\d+ of \d+ citations pass/.test(app), "citation counts must be computed, not written in");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.exportPanel\{[^}]*min-width:0/);
  assert.match(css, /\.citationSummary\.isFail/);
  assert.match(css, /\.sourceHash span\{[^}]*word-break:break-all/);
  assert.match(css, /button:disabled/);
});

test("super: receipt CSV carries scores, prices, spans and honest limit", () => {
  const r = parseRivalText(SAMPLE_RIVAL_TEXT, { urlLabel: "sample-rival.example/pricing" });
  const csv = receiptCsv(r);
  assert.match(csv, /^section,item,value,evidence,span_start,span_end/);
  assert.match(csv, /price,\$49 \/month,49/);
  assert.match(csv, /counter offer/);
  assert.match(csv, /Context\.dev is not connected/);
  assert.ok(!csv.includes("\u2014"), "no em dash in CSV copy");
});
test("super: battlecard turns gaps into questions and names unknowns", () => {
  const card = battlecardFromReceipt(parseRivalText(SAMPLE_RIVAL_TEXT));
  assert.ok(card.traps.length >= 1 && card.questions.length === 3);
  assert.match(card.text, /Battlecard for/);
  assert.match(card.text, /Context\.dev is not connected/);
  assert.ok(!card.text.includes("\u2014"));
});
test("super: change watch catches price and proof moves, quiet pair stays quiet", () => {
  const newer = SAMPLE_RIVAL_TEXT.replace("$49/month", "$39/month") + "\nNow with a 30 day money back guarantee and 412 verified reviews.";
  const d = diffReceipts(SAMPLE_RIVAL_TEXT, newer);
  assert.ok(d.prices.added.some((x) => x.includes("39")));
  assert.ok(d.prices.removed.some((x) => x.includes("49")));
  assert.ok(d.moves >= 2);
  const quiet = diffReceipts(SAMPLE_RIVAL_TEXT, SAMPLE_RIVAL_TEXT);
  assert.equal(quiet.moves, 0);
  assert.match(quiet.verdict, /No move found/);
});
test("super: win loss summary computes rate, averages and top loss reason", () => {
  assert.equal(normalizeWinLossEntry({ rival: " " }), null);
  const s = winLossSummary([
    { rival: "a.com", outcome: "won", reason: "proof", value: 290 },
    { rival: "a.com", outcome: "lost", reason: "price", value: 490 },
    { rival: "b.com", outcome: "lost", reason: "price", value: 190 },
    { rival: "", outcome: "won", reason: "fit", value: 999 }
  ]);
  assert.equal(s.total, 3); assert.equal(s.winRate, 33.3);
  assert.equal(s.avgWonValue, 290); assert.equal(s.avgLostValue, 340);
  assert.equal(s.topLossReason.reason, "price");
  assert.equal(s.rivals[0].rival, "a.com");
});
test("super UI: section, wide image, csv and battlecard wiring, no em dash", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  for (const id of ["super", "csvExportBtn", "battlecardBtn", "watchOld", "watchNew", "winLossForm"]) assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(html, /superWide"><img src="assets\/rival-deal\.jpg"/);
  assert.match(app, /receiptCsv\(currentReceipt\)/);
  assert.match(app, /diffReceipts/);
  assert.ok(!html.split('id="super"')[1].split('class="how"')[0].includes("\u2014"));
});

test("proof of functionality: three states with the honest lists", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const start = html.indexOf('id="proof-of-functionality"');
  assert.ok(start > 0);
  const section = html.slice(start, html.indexOf('id="real"', start));
  for (const phrase of [
    "Proof of functionality",
    "IMPLEMENTED",
    "Paste parser",
    "Span citations",
    "character span",
    "Export bundle",
    "Battlecard",
    "Change diff",
    "SAMPLE AND SIMULATED",
    "Sample scores",
    "simulated demo scores",
    "NOT YET",
    "Context.dev is not connected",
    "No automatic fetch",
    "Checkout is not live",
    "No weekly monitoring",
  ]) assert.ok(section.includes(phrase), "missing: " + phrase);
  assert.ok(!section.includes("—"), "no em dash in proof section");
  // The implemented claims are backed by real core functions, not copy.
  const parsed = parseRivalText(SAMPLE_RIVAL_TEXT);
  assert.ok(parsed.prices.length > 0 && parsed.prices[0].span);
  assert.ok(battlecardFromReceipt(parsed).sayFirst.length > 0);
  const quiet = diffReceipts(SAMPLE_RIVAL_TEXT, SAMPLE_RIVAL_TEXT);
  assert.deepEqual(quiet.prices.added, []);
  assert.deepEqual(quiet.prices.removed, []);
  // Real table stays in step with the section.
  assert.match(html, /Battlecard and receipt CSV/);
  assert.match(html, /Change diff between two pastes/);
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.proofStateGrid/);
  assert.match(css, /\.proofStateNotYet/);
});

test("proof section keeps the menu words only", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const menu = html.split('id="menu"')[1].split("</nav>")[0];
  assert.equal((menu.match(/class="menuItem"/g) || []).length, 6);
  assert.ok(!menu.includes('class="menuIcon"'));
  assert.ok(!menu.includes("proof-of-functionality"), "menu unchanged by proof section");
  for (const word of ["Sample receipt", "Pricing", "Launch note", "Profit proof", "Print a receipt", "Battlecard"]) {
    assert.ok(menu.includes('class="menuWord">' + word), word);
  }
});

test("menu button shows X when open and hamburger lines when closed", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /id="burger"[^>]*aria-label="Open menu" aria-expanded="false"/);
  assert.match(html, /class="burger-lines" d="M4 7h16M4 12h16M4 17h10"\/>/);
  assert.match(html, /class="burger-x" d="M6 6l12 12M18 6L6 18"\/>/);
  assert.match(css, /\.burger \.burger-x\{display:none\}/);
  assert.match(css, /\.burger\[aria-expanded="true"\] \.burger-lines\{display:none\}/);
  assert.match(css, /\.burger\[aria-expanded="true"\] \.burger-x\{display:block\}/);
  // setMenu is the single place that flips aria-expanded and the label,
  // and every close path goes through it, so the icon reverts with it.
  assert.match(html, /b\.setAttribute\('aria-expanded',String\(open\)\)/);
  assert.match(html, /b\.setAttribute\('aria-label',open\?'Close menu':'Open menu'\)/);
  assert.match(html, /setMenu\(m\.hidden\)/);
  assert.match(html, /a\.addEventListener\('click',function\(\)\{setMenu\(false\);\}\)/);
  assert.match(html, /e\.key==='Escape'&&!m\.hidden/);
  assert.match(html, /!m\.contains\(e\.target\)&&!b\.contains\(e\.target\)/);
});

test("super2: break even maths covers fees, delivery, fixed costs and target", () => {
  const r = breakEven({ price: 29, fixedCosts: 100, targetProfit: 500, deliveryCost: 1 });
  assert.equal(r.perSaleFee, 1.14); assert.equal(r.contribution, 26.86);
  assert.equal(r.salesToBreakEven, 4); assert.equal(r.salesForTarget, 23);
  assert.equal(breakEven({ price: 5, deliveryCost: 9 }).salesForTarget, null);
  assert.match(r.limit, /No checkout is live/);
});
test("super2: openers quote only parsed evidence and invent nothing", () => {
  const receipt = parseRivalText(SAMPLE_RIVAL_TEXT);
  const o = outreachOpeners(receipt);
  assert.ok(o.count >= 2);
  assert.ok(o.openers[0].text.includes(receipt.prices[0].display));
  assert.ok(o.openers.every((x) => x.evidence && x.evidence !== NOT_FOUND));
  const empty = outreachOpeners({});
  assert.match(empty.openers[0].text, /Parse a rival page first/);
  assert.match(o.limit, /Nothing is sent/);
});
test("super2: positioning gaps compare counted evidence on both pages", () => {
  const receipt = parseRivalText(SAMPLE_RIVAL_TEXT);
  const pos = positioningGaps("Full Receipt $29 once. Start with the free sample.", receipt);
  assert.equal(pos.rows.length, 4);
  assert.ok(pos.behind >= 1);
  assert.ok(pos.rows.every((x) => ["ahead","behind","level"].includes(x.state) && x.fix.length));
  assert.match(pos.limit, /Context.dev is not connected/);
  assert.match(positioningGaps("", receipt).verdict, /Paste your own page/);
});
test("super2 UI: break even, openers, tilt card, honest limits, no em dash", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const sleek = readFileSync(new URL("../sleek-3d.js", import.meta.url), "utf8");
  for (const needle of ["Break even, openers and positioning", "super2Card", "Hackmas ranks verified profit"]) assert.ok(html.includes(needle), needle);
  for (const needle of ["breakEven({", "outreachOpeners(currentReceipt)", "positioningGaps"]) assert.ok(app.includes(needle), needle);
  assert.ok(css.includes(".super2Card")); assert.ok(sleek.includes(".super2Card"));
  assert.ok(!html.includes("\u2014"));
});
