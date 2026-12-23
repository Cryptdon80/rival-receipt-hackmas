import { normalizeUrl, demoReceipt, profitCalc, foundingPrice, proofCsv } from "./core.js";
const $ = (s) => document.querySelector(s);
function render(host, cat) {
  const r = demoReceipt(host, cat);
  $("#rHost").textContent = r.host;
  $("#rTotal").textContent = r.total;
  $("#rVerdict").textContent = r.verdict;
  $("#rRows").innerHTML = r.rows.map(x =>
    `<div class="rRow"><div class="rRowTop"><span>${x.label}</span><span>${x.score}</span></div>
     <div class="bar"><i style="width:${x.score}%"></i></div><p>${x.note}</p></div>`).join("");
  $("#rAngles").innerHTML = r.angles.map(a => `<li>${a}</li>`).join("");
}
render("example-rival.com", "saas");
$("#gen").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = normalizeUrl($("#url").value);
  if (!n) { $("#genMsg").textContent = "Enter a valid rival website, for example rivalstore.com."; return; }
  render(n.host, $("#cat").value);
  $("#genMsg").textContent = "Sample printed for " + n.host + ". Demo scores only. Live version reads public pages through Context.dev on the server.";
  document.querySelector("#receipt").scrollIntoView({ behavior: "smooth" });
});
document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
  $("#buyMsg").textContent = b.dataset.buy + " selected. Prototype only. Checkout, TrustMRR and Context.dev credits still need DoN approval before launch.";
}));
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
