import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, demoReceipt, profitCalc, foundingPrice, proofCsv, creditPlan, clampScore, barWidthPercent, receiptGate, fullReceipt, fullReceiptHtml, receiptFileName } from "../core.js";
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
    assert.ok(!/sk-[A-Za-z0-9]|Bearer [A-Za-z0-9]/.test(t), f + " may contain a key");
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
