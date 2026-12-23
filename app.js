import { normalizeUrl, demoReceipt, fullReceipt, fullReceiptHtml, receiptFileName, receiptGate, clampScore, barWidthPercent, profitCalc, foundingPrice, proofCsv } from "./core.js";
const $ = (s) => document.querySelector(s);
let current = { host: "example-rival.com", cat: "saas" };
let choice = null;

function rowHtml(x) {
  const score = clampScore(x.score);
  return `<div class="rRow"><div class="rRowTop"><span>${x.label}</span><span>${score}</span></div>
     <div class="bar" role="img" aria-label="${x.label} score ${score} out of 100"><i style="width:${barWidthPercent(score)}%"></i></div><p>${x.note}</p></div>`;
}

// Free sample only: five scores plus the verdict. Full content is gated.
function renderSample(host, cat) {
  const r = demoReceipt(host, cat);
  $("#rHost").textContent = r.host;
  $("#rTotal").textContent = clampScore(r.total);
  $("#rVerdict").textContent = r.verdict;
  $("#rRows").innerHTML = r.rows.map(rowHtml).join("");
  $("#gateMsg").textContent = receiptGate(choice).message;
}

function renderFull() {
  const gate = receiptGate(choice);
  const wrap = $("#fullWrap");
  if (!gate.fullPreview) { wrap.hidden = true; return; }
  const r = fullReceipt(current.host, current.cat);
  $("#fHost").textContent = r.host;
  $("#fTotal").textContent = clampScore(r.total);
  $("#fVerdict").textContent = r.verdict;
  $("#fRows").innerHTML = r.rows.map(rowHtml).join("");
  $("#fSections").innerHTML = r.sections.filter(s => s.id !== "scores").map(s =>
    `<div class="fSection"><h3>${s.title}</h3>` +
    (s.items ? "<ol>" + s.items.map(i => `<li>${i}</li>`).join("") + "</ol>" : `<p>${s.body}</p>`) +
    "</div>").join("");
  $("#fullGateMsg").textContent = gate.message;
  wrap.hidden = false;
}

renderSample(current.host, current.cat);
renderFull();

$("#gen").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = normalizeUrl($("#url").value);
  if (!n) { $("#genMsg").textContent = "Enter a valid rival website, for example rivalstore.com."; return; }
  current = { host: n.host, cat: $("#cat").value };
  renderSample(current.host, current.cat);
  renderFull();
  $("#genMsg").textContent = "Free sample printed for " + n.host + ". Simulated demo scores only. Context.dev is not connected and the Hackmas credits have not been claimed.";
  document.querySelector("#receipt").scrollIntoView({ behavior: "smooth" });
});

// Pricing choice is the gate. No fake payment: checkout is not live.
document.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => {
  choice = b.dataset.plan;
  const gate = receiptGate(choice);
  $("#buyMsg").textContent = gate.message;
  renderSample(current.host, current.cat);
  renderFull();
  if (gate.fullPreview) {
    document.querySelector("#fullWrap").scrollIntoView({ behavior: "smooth" });
  } else {
    document.querySelector("#receipt").scrollIntoView({ behavior: "smooth" });
  }
}));

$("#downloadBtn").addEventListener("click", () => {
  if (!receiptGate(choice).fullPreview) return;
  const html = fullReceiptHtml(fullReceipt(current.host, current.cat));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = receiptFileName(current.host);
  a.click();
  URL.revokeObjectURL(a.href);
});
$("#printBtn").addEventListener("click", () => {
  if (!receiptGate(choice).fullPreview) return;
  document.body.classList.add("printing-full");
  window.print();
});
window.addEventListener("afterprint", () => document.body.classList.remove("printing-full"));

$("#foundPrice").innerHTML = "$" + foundingPrice(0) + " <small>/ year upfront</small>";
function ledger() {
  const f = new FormData($("#ledger"));
  const o = Object.fromEntries([...f].map(([k, v]) => [k, Number(v)]));
  const r = profitCalc(o);
  $("#ledgerOut").innerHTML = "Verified profit<br><strong>$" + r.profit.toFixed(2) + "</strong><br>" +
    (r.qualifies ? "Positive. This qualifies on profit if every sale and cost record checks out." : "Not positive yet. Hackmas only qualifies positive verified profit.") +
    "<br>Margin on gross: " + r.margin + "%";
}
$("#ledger").addEventListener("submit", e => { e.preventDefault(); ledger(); });
ledger();
$("#csvBtn").addEventListener("click", () => {
  const csv = proofCsv([{ orderId: "EXAMPLE_ONLY", date: "2027-01-05", currency: "USD", amount: 29, refund: 0, chargeback: 0, fee: 1.14, productId: "rival-receipt-full" }]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "hackmas-profit-proof-template.csv"; a.click(); URL.revokeObjectURL(a.href);
});
