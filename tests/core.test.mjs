import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, demoReceipt, profitCalc, foundingPrice, proofCsv, creditPlan } from "../core.js";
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
  for (const f of ["index.html", "app.js", "core.js", "README.md"]) {
    const t = readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert.ok(!t.includes("\u2014"), f + " has em dash");
    assert.ok(!/sk-[A-Za-z0-9]|Bearer [A-Za-z0-9]/.test(t), f + " may contain a key");
  }
});
