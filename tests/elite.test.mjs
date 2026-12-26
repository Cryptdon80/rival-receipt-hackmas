import test from "node:test";
import assert from "node:assert/strict";
import { teardownTape, contextRouteState, launchStatus, SAMPLE_PAGE_TEXT } from "../elite-core.js";

test("tape scores trace to quoted lines and mean matches", () => {
  const t = teardownTape(SAMPLE_PAGE_TEXT, "sample-rival.example");
  assert.equal(t.rows.length, 5);
  assert.ok(t.evidenceCount >= 5);
  const mean = Math.round(t.rows.reduce((a, r) => a + r.score, 0) / 5);
  assert.equal(t.total, mean);
  for (const r of t.rows) {
    assert.equal(r.score, Math.min(100, r.points.reduce((a, p) => a + p.value, 0)));
    assert.ok(r.counterMove.length > 10);
  }
});
test("empty page text scores low with named missing lines", () => {
  const t = teardownTape("Hello there friend.", "quiet.example");
  assert.ok(t.total < 50);
  assert.ok(t.rows.some((r) => r.missing));
});
test("same text, same tape id", () => {
  assert.equal(teardownTape(SAMPLE_PAGE_TEXT).tapeId, teardownTape(SAMPLE_PAGE_TEXT).tapeId);
});
test("context route states stay truthful", () => {
  assert.equal(contextRouteState(200, { ok: true, markdown: "x", host: "a.com" }).state, "scraped");
  assert.match(contextRouteState(503, {}).message, /CONTEXT_DEV_API_KEY/);
  assert.match(contextRouteState(404, {}).message, /server deployment/);
});
test("launch status keeps revenue at zero and owner steps named", () => {
  const s = launchStatus();
  assert.ok(s.some((x) => /Polar/.test(x.step) && x.owner));
  assert.ok(s.some((x) => /TrustMRR/.test(x.step) && /\$29/.test(x.step)));
  assert.ok(s.some((x) => /Revenue/.test(x.step) && /\$0/.test(x.state)));
});

import { changeReceipt, PREVIOUS_SAMPLE_TEXT } from "../elite-core.js";
test("paid change receipt names the price move and quoted lines", () => {
  const c = changeReceipt(PREVIOUS_SAMPLE_TEXT, SAMPLE_PAGE_TEXT, "sample-rival.example");
  assert.equal(c.kind, "paid-rival-change-receipt");
  assert.ok(c.priceMoves.removed.includes("$39"));
  assert.ok(c.priceMoves.added.includes("$29"));
  assert.ok(c.added.length >= 3 && c.removed.length >= 2);
  assert.equal(c.deltas.length, 5);
  assert.match(c.verdict, /Price moved/);
  assert.match(c.paidPreview.checkout, /revenue stays \$0/);
});
test("identical snapshots print zero movement", () => {
  const c = changeReceipt(SAMPLE_PAGE_TEXT, SAMPLE_PAGE_TEXT);
  assert.equal(c.added.length + c.removed.length, 0);
  assert.equal(c.totalDelta, 0);
});
