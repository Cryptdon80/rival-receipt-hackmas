import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, demoReceipt, profitCalc, foundingPrice, proofCsv, creditPlan, clampScore, barWidthPercent, BAR_SCALE_TICKS, meanScore, meanEquation, normalizeEmail, emailCaptureRecord, EMAIL_STORAGE_KEY, EMAIL_BACKEND_CONNECTED, receiptGate, fullReceipt, fullReceiptHtml, receiptFileName } from "../core.js";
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

test("menu words only: search on top, no duplicate chips, half page square panel", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const menu = html.split('id="menu"')[1].split("</nav>")[0];
  // Search sits above the list items. No duplicate Print/Pricing/Save email chips.
  assert.ok(menu.indexOf('id="menuSearch"') < menu.indexOf('class="menuItem"'));
  assert.ok(!menu.includes('class="menuActions"'), "duplicate menu chips removed");
  assert.match(menu, /placeholder="Search menu"/);
  assert.equal((menu.match(/>Pricing</g) || []).length, 1, "Pricing appears once");
  assert.ok(!menu.includes(">Print</a>"), "Print chip removed, Print a receipt stays once");
  assert.ok(!menu.includes(">Save email</a>"), "Save email chip removed, Launch note stays");
  assert.match(css, /height:50dvh/, "half page panel");
  assert.match(css, /width:min\(92vw,380px\)/, "near square half page panel width");
  // Five list items, word only, then a small arrow. No icons.
  const items = menu.match(/class="menuItem"/g) || [];
  assert.equal(items.length, 5);
  for (const word of ["Sample receipt", "Pricing", "Launch note", "Profit proof", "Print a receipt"]) {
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
  assert.match(css, /\.menuActions a\{flex:1/);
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
