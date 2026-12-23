import { normalizeUrl, demoReceipt, fullReceipt, fullReceiptHtml, receiptFileName, receiptGate, clampScore, barWidthPercent, meanEquation, EMAIL_STORAGE_KEY, emailCaptureRecord, profitCalc, foundingPrice, proofCsv, parseRivalText, SAMPLE_RIVAL_TEXT, NOT_FOUND, highlightedSourceHtml, runMessyFixtures, buildExportBundle, exportBundleJson, exportBundleHtml, bundleFileName, parseExportBundle, receiptCsv, battlecardFromReceipt, diffReceipts, normalizeWinLossEntry, winLossSummary, breakEven, outreachOpeners, positioningGaps } from "./core.js";
const $ = (s) => document.querySelector(s);
let current = { host: "example-rival.com", cat: "saas" };
let choice = null;

function rowHtml(x) {
  const score = clampScore(x.score);
  // Fill width is the score itself as a percent of the 0 to 100 track.
  return `<div class="rRow"><div class="rRowTop"><span>${x.label}</span><span><b class="countNum" data-count="${score}">0</b> / 100</span></div>
     <div class="bar" role="meter" aria-label="${x.label} score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}" data-score="${score}"><i data-w="${barWidthPercent(score)}" style="width:0%"></i></div><p>${x.note}</p></div>`;
}

// Free sample only: five scores plus the verdict. Full content is gated.
function renderSample(host, cat) {
  const r = demoReceipt(host, cat);
  $("#rHost").textContent = r.host;
  $("#rTotal").dataset.count = clampScore(r.total);
  $("#rTotal").textContent = receiptSeen || reducedMotion ? clampScore(r.total) : 0;
  $("#rVerdict").textContent = r.verdict;
  $("#rMean").textContent = "Rival strength is the arithmetic mean: " + meanEquation(r.rows);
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
  $("#fMean").textContent = "Rival strength is the arithmetic mean: " + meanEquation(r.rows);
  $("#fRows").innerHTML = r.rows.map(rowHtml).join("");
  document.querySelectorAll("#fRows .countNum").forEach(el => { el.textContent = el.dataset.count; });
  document.querySelectorAll("#fRows .bar i").forEach(el => { el.style.width = el.dataset.w + "%"; });
  $("#fSections").innerHTML = r.sections.filter(s => s.id !== "scores").map(s =>
    `<div class="fSection"><h3>${s.title}</h3>` +
    (s.items ? "<ol>" + s.items.map(i => `<li>${i}</li>`).join("") + "</ol>" : `<p>${s.body}</p>`) +
    "</div>").join("");
  $("#fullGateMsg").textContent = gate.message;
  wrap.hidden = false;
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let receiptSeen = false, scanTimer = null;
function countTo(el, target, ms) {
  if (!el) return;
  if (reducedMotion || ms <= 0) { el.textContent = target; return; }
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / ms);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step); else el.textContent = target;
  };
  requestAnimationFrame(step);
}
function animateReceipt() {
  const card = $("#receiptCard");
  if (!card) return;
  card.classList.remove("scanning", "scanDone");
  void card.offsetWidth;
  const total = Number($("#rTotal").dataset.count || $("#rTotal").textContent) || 0;
  countTo($("#rTotal"), total, 1100);
  document.querySelectorAll("#rRows .countNum").forEach((el, i) => countTo(el, Number(el.dataset.count) || 0, 800 + i * 140));
  document.querySelectorAll("#rRows .bar i").forEach((el, i) => {
    el.style.transitionDelay = reducedMotion ? "0ms" : (i * 140) + "ms";
    requestAnimationFrame(() => { el.style.width = el.dataset.w + "%"; });
  });
  const steps = ["Scanning sample pages", "Checking price and promise", "Flagging proof gaps", "Sample checked. Simulated scores"];
  const txt = $("#scanText"), stamp = $("#receiptStamp");
  if (stamp) stamp.classList.remove("stamped");
  if (reducedMotion) {
    if (txt) txt.textContent = steps[steps.length - 1];
    if (stamp) stamp.classList.add("stamped");
    card.classList.add("scanDone");
    return;
  }
  card.classList.add("scanning");
  let i = 0;
  if (txt) txt.textContent = steps[0];
  clearInterval(scanTimer);
  scanTimer = setInterval(() => {
    i += 1;
    if (i < steps.length) { if (txt) txt.textContent = steps[i]; return; }
    clearInterval(scanTimer);
    card.classList.remove("scanning");
    card.classList.add("scanDone");
    if (stamp) stamp.classList.add("stamped");
  }, 520);
}
renderSample(current.host, current.cat);
renderFull();
if ("IntersectionObserver" in window) {
  const rio = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting && !receiptSeen) { receiptSeen = true; animateReceipt(); rio.disconnect(); }
  }), { threshold: 0.25 });
  rio.observe($("#receiptCard"));
} else { receiptSeen = true; animateReceipt(); }

$("#gen").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = normalizeUrl($("#url").value);
  if (!n) { $("#genMsg").textContent = "Enter a valid rival website, for example rivalstore.com."; return; }
  current = { host: n.host, cat: $("#cat").value };
  renderSample(current.host, current.cat);
  renderFull();
  $("#genMsg").textContent = "Free sample printed for " + n.host + ". Simulated demo scores only. Context.dev is not connected and the Hackmas credits have not been claimed.";
  document.querySelector("#receipt").scrollIntoView({ behavior: "smooth" });
  receiptSeen = true; animateReceipt();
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

// Email capture: localStorage only. No backend is connected, nothing is
// fetched or sent, and the page copy says so. The owner cannot see it.
const emailInput = $("#email"), emailMsg = $("#emailMsg"), emailRemove = $("#emailRemove");
function readSavedEmail() {
  try {
    const raw = localStorage.getItem(EMAIL_STORAGE_KEY);
    if (!raw) return null;
    const rec = JSON.parse(raw);
    return rec && rec.email ? rec : null;
  } catch { return null; }
}
function showSavedEmail(rec) {
  if (rec) {
    emailInput.value = rec.email;
    emailRemove.hidden = false;
    emailMsg.textContent = "Saved on this device only: " + rec.email +
      (rec.plan ? " (plan interest: " + rec.plan + ")" : "") +
      ". No backend is connected, so it was not sent anywhere and no launch email can be sent from it yet.";
  } else {
    emailRemove.hidden = true;
    emailMsg.textContent = "";
  }
}
showSavedEmail(readSavedEmail());
$("#emailForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const rec = emailCaptureRecord(emailInput.value, { plan: choice, host: current.host });
  if (!rec) {
    emailMsg.textContent = "Enter a valid email address, for example you@example.com. Nothing was saved.";
    emailInput.focus();
    return;
  }
  try {
    localStorage.setItem(EMAIL_STORAGE_KEY, JSON.stringify(rec));
  } catch {
    emailMsg.textContent = "This browser blocked local storage, so nothing was saved. No backend is connected, so there is no other copy.";
    return;
  }
  showSavedEmail(rec);
});
emailRemove.addEventListener("click", () => {
  try { localStorage.removeItem(EMAIL_STORAGE_KEY); } catch { /* nothing stored */ }
  emailInput.value = "";
  showSavedEmail(null);
  emailMsg.textContent = "Removed from this device. It was never sent anywhere, so there is nothing else to delete.";
});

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

// Paste parser. Real now: parses text the visitor pastes, in this
// browser only. Pasted text is escaped before it touches the page.
const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function evidenceList(title, items, render) {
  const body = items.length
    ? "<ul>" + items.map(i => "<li>" + render(i) + "</li>").join("") + "</ul>"
    : "<p class=\"notFound\">" + NOT_FOUND + "</p>";
  return "<div class=\"evBox\"><h4>" + esc(title) + " <span>" + items.length + "</span></h4>" + body + "</div>";
}
// Exact character range of an evidence span in the pasted text. The
// quote at those offsets is the span quote, repeats included.
function spanRange(item) {
  if (!item || !item.span) return "";
  let out = " <span class=\"spanRange\">chars " + item.span.start + " to " + item.span.end + "</span>";
  if (item.occurrenceCount > 1) {
    out += " <span class=\"spanRange\">seen " + item.occurrenceCount + " times at chars " +
      item.occurrences.map(o => o.span.start + " to " + o.span.end).join(", ") + "</span>";
  }
  return out;
}
let currentReceipt = null;
function downloadText(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
// Citation check and export gate. The bundle is rebuilt at download
// time and every citation is re-sliced from the source text. Export
// is blocked, with the reason on the page, if any citation fails or
// there is not enough pasted text to score.
function updateExportPanel(r, bundle) {
  const v = bundle.validation;
  const summary = $("#citationSummary");
  summary.textContent = "Citation check: " + v.passed + " of " + v.total +
    " citations pass, " + v.failed + " failed." +
    (v.ok ? " Every span slices back to its exact quote in the pasted text."
      : " Export is blocked until the failing citations are fixed.");
  summary.classList.toggle("isPass", v.ok);
  summary.classList.toggle("isFail", !v.ok);
  $("#sourceHash").textContent = bundle.source.hash;
  const blocked = !v.ok || !r.ok;
  $("#exportJsonBtn").disabled = blocked;
  $("#exportHtmlBtn").disabled = blocked;
  $("#exportMsg").textContent = !v.ok
    ? "Export blocked: " + v.failed + " citation(s) failed the check. Nothing was downloaded."
    : !r.ok
      ? "Export blocked: paste more of the rival page first, then parse again."
      : "Ready to export. The bundle includes the full pasted text, its hash, every citation span, gaps, counter offers and honest limits. Context.dev is not connected and checkout is not live, and the bundle says so.";
}
function exportBundle(kind) {
  if (!currentReceipt) return;
  const bundle = buildExportBundle(currentReceipt,
    { urlLabel: $("#pasteLabel").value.trim() || currentReceipt.label });
  updateExportPanel(currentReceipt, bundle);
  if (!bundle.validation.ok) return;
  if (!currentReceipt.ok) return;
  if (kind === "html") {
    downloadText(bundleFileName(bundle.urlLabel, "html"), exportBundleHtml(bundle), "text/html");
  } else {
    downloadText(bundleFileName(bundle.urlLabel, "json"), exportBundleJson(bundle), "application/json");
  }
  $("#exportMsg").textContent = "Downloaded the " + (kind === "html" ? "printable HTML" : "JSON") +
    " bundle for " + bundle.urlLabel + " at " + bundle.exportedAt +
    ". Citation check: " + bundle.validation.passed + " of " + bundle.validation.total +
    " citations pass. The bundle includes the full pasted text, so share it only where that text is safe to share.";
}
function renderPaste() {
  const r = parseRivalText($("#pasteText").value, { urlLabel: $("#pasteLabel").value });
  currentReceipt = r;
  const bundle = buildExportBundle(r, { urlLabel: $("#pasteLabel").value.trim() || r.label });
  const v = bundle.validation;
  $("#pasteMsg").textContent = r.message;
  const rows = r.rows.map(x => {
    const score = clampScore(x.score);
    return `<div class="rRow"><div class="rRowTop"><span>${esc(x.label)}</span><span>${score} / 100</span></div>` +
      `<div class="bar" role="meter" aria-label="${esc(x.label)} score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}"><i style="width:${barWidthPercent(score)}%"></i></div>` +
      `<p class="evidence">Evidence: ${esc(x.evidence)}${spanRange(x)}</p><p>${esc(x.note)}</p></div>`;
  }).join("");
  $("#pasteResult").innerHTML =
    `<div class="receipt evidenceReceipt"><div class="rHead"><span>EVIDENCE RECEIPT</span><strong>${esc(r.label)}</strong>` +
    `<small>Real parse of pasted text. ${esc(r.source)}. ${r.wordCount} words, ${r.lineCount} lines${r.truncated ? ", first 20,000 characters used" : ""}.</small></div>` +
    `<div class="evScore"><span>Rival strength from pasted text</span><strong>${clampScore(r.total)}</strong><small>/ 100</small><p>${esc(r.verdict)}</p></div>` +
    `<p class="meanLine">Rival strength is the arithmetic mean: ${esc(meanEquation(r.rows))}</p>` +
    `<p class="citationLine ${v.ok ? "isPass" : "isFail"}">Citation check: ${v.passed} of ${v.total} citations pass, ${v.failed} failed. Every span was sliced from your pasted text and compared with its quote. Export is blocked if any citation fails.</p>` + rows +
    `<div class="evGrid">` +
    evidenceList("Prices found", r.prices, x => "<b>" + esc(x.display) + "</b> in \"" + esc(x.evidence) + "\"" + spanRange(x)) +
    evidenceList("Promise lines", r.promises, x => "\"" + esc(x.text) + "\"" + spanRange(x)) +
    evidenceList("Proof signals", r.proof, x => "<b>" + esc(x.label) + ":</b> \"" + esc(x.evidence) + "\"" + spanRange(x)) +
    evidenceList("Urgency signals", r.urgency, x => "\"" + esc(x.evidence) + "\"" + spanRange(x)) +
    evidenceList("Call to action signals", r.ctas, x => "\"" + esc(x.evidence) + "\"" + spanRange(x)) +
    evidenceList("Contradictions", r.contradictions, x => "<b>" + esc(x.label) + ":</b> \"" + esc(x.evidence) + "\"" + spanRange(x)) +
    evidenceList("Missing proof gaps", r.gaps, x => "<b>" + esc(x.label) + ".</b> " + esc(x.detail)) +
    `</div><div class="sourceView"><h3>Your pasted text, evidence highlighted</h3>` +
    `<p>Each highlight is an exact character span in the text you pasted. Hover or tap a highlight for its kind and range. The pasted text is shown escaped, so markup in a paste stays plain text here.</p>` +
    `<div class="hlLegend"><span class="hl hl-price">price</span><span class="hl hl-promise">promise</span><span class="hl hl-proof">proof</span><span class="hl hl-urgency">urgency</span><span class="hl hl-cta">call to action</span><span class="hl hl-contradiction">contradiction</span></div>` +
    `<pre class="sourceText">${highlightedSourceHtml(r.sourceText, r.evidenceSpans)}</pre></div>` +
    `<div class="fSection"><h3>Three counter offers from the gaps</h3><ol>` +
    r.counterOffers.map(o => `<li><b>${esc(o.title)}.</b> ${esc(o.offer)} <span class="basedOn">Based on: ${esc(o.basedOn)}.</span></li>`).join("") +
    `</ol></div><div class="barcode" aria-hidden="true"></div><small>Evidence quoted from your pasted text. Nothing was fetched or sent.</small></div>`;
  updateExportPanel(r, bundle);
}
$("#pasteText").value = SAMPLE_RIVAL_TEXT;
renderPaste();
$("#pasteForm").addEventListener("submit", (e) => { e.preventDefault(); renderPaste(); $("#pasteResult").scrollIntoView({ behavior: "smooth", block: "start" }); });
$("#pasteSample").addEventListener("click", () => { $("#pasteText").value = SAMPLE_RIVAL_TEXT; $("#pasteLabel").value = "sample-rival.example/pricing"; renderPaste(); });
$("#pasteClear").addEventListener("click", () => { $("#pasteText").value = ""; renderPaste(); $("#pasteText").focus(); });
$("#exportJsonBtn").addEventListener("click", () => exportBundle("json"));
$("#exportHtmlBtn").addEventListener("click", () => exportBundle("html"));
// Import re-validates from scratch: hash recomputed, every citation
// re-sliced, stored snapshot not trusted. Only a passing bundle is
// loaded back into the paste box.
$("#importBundle").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  let text;
  try {
    text = await file.text();
  } catch {
    $("#importMsg").textContent = "That file could not be read. Nothing was loaded.";
    return;
  }
  const result = parseExportBundle(text);
  const v = result.validation.citations;
  if (!result.ok) {
    const failed = v.results.filter(x => x.status === "fail");
    $("#importMsg").textContent = "Import failed its recheck and was not loaded. " +
      v.passed + " of " + v.total + " citations pass, " + v.failed + " failed.";
    $("#importResult").innerHTML =
      "<ul class=\"importErrors\">" +
      result.errors.map(err => "<li>" + esc(err) + "</li>").join("") +
      failed.map(x => "<li>" + esc(x.id) + " " + esc(x.kind) + ": " + esc(x.label) +
        " failed (" + esc(x.issues.join(", ")) + ")</li>").join("") +
      "</ul>";
    return;
  }
  const bundle = result.bundle;
  $("#pasteText").value = bundle.source.text;
  $("#pasteLabel").value = bundle.urlLabel;
  renderPaste();
  $("#importResult").innerHTML = "";
  $("#importMsg").textContent = "Bundle rechecked and loaded: " + v.passed + " of " + v.total +
    " citations pass, " + v.failed + " failed. Source hash matches. Exported " +
    bundle.exportedAt + " for " + bundle.urlLabel + ".";
  $("#exportPanel").scrollIntoView({ behavior: "smooth", block: "start" });
});

// Messy input test set. The fixtures run through the same parser on
// page load and the counts below are computed from that run. Nothing
// here is a hard coded pass, so a parser regression would show as a
// failing fixture on this page.
function renderMessy() {
  const host = $("#messyResult");
  if (!host) return;
  const run = runMessyFixtures();
  const rows = run.fixtures.map(f => {
    const failed = f.checks.filter(c => !c.pass);
    return `<li class="messyRow ${f.pass ? "isPass" : "isFail"}">` +
      `<span class="messyBadge">${f.pass ? "PASS" : "FAIL"}</span>` +
      `<span class="messyLabel">${esc(f.label)}</span>` +
      `<span class="messyChecks">${f.passedChecks} of ${f.totalChecks} checks</span>` +
      (failed.length ? `<span class="messyFailed">Failed: ${failed.map(c => esc(c.label)).join("; ")}</span>` : "") +
      `</li>`;
  }).join("");
  host.innerHTML =
    `<p class="messySummary">${run.passed} of ${run.total} fixtures pass, ${run.passedChecks} of ${run.totalChecks} checks pass. Counted live in your browser just now.</p>` +
    `<ul class="messyList">${rows}</ul>`;
}
renderMessy();

/* quick-actions-beautify: active state follows tap and scroll position */
(function () {
  const tiles = [...document.querySelectorAll(".quickActions .qa")];
  if (!tiles.length) return;
  const setActive = (tile) => tiles.forEach((t) => {
    t.classList.toggle("isActive", t === tile);
    if (t === tile) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
  });
  tiles.forEach((t) => t.addEventListener("click", () => setActive(t)));
  if ("IntersectionObserver" in window) {
    const byId = new Map(tiles.map((t) => [t.getAttribute("href").slice(1), t]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting && byId.has(e.target.id)) setActive(byId.get(e.target.id)); });
    }, { rootMargin: "-30% 0px -55% 0px" });
    byId.forEach((tile, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();

// Super upgrade wiring: CSV export, battlecard, change watch, win log.
(function () {
  const msg = $("#superMsg");
  $("#csvExportBtn").addEventListener("click", () => {
    if (!currentReceipt || !currentReceipt.ok) { msg.textContent = "Parse a rival page above first, then export its CSV."; return; }
    downloadText(bundleFileName(currentReceipt.label, "csv"), receiptCsv(currentReceipt), "text/csv");
    msg.textContent = "Receipt CSV downloaded for " + currentReceipt.label + ". Spans included, limits stated in the file.";
  });
  function buildCard() {
    if (!currentReceipt || !currentReceipt.ok) { msg.textContent = "Parse a rival page above first, then build its battlecard."; return null; }
    const card = battlecardFromReceipt(currentReceipt);
    $("#battlecardOut").textContent = card.text;
    msg.textContent = "Battlecard built from the parsed evidence for " + card.rival + ".";
    return card;
  }
  $("#battlecardBtn").addEventListener("click", buildCard);
  $("#battlecardCopyBtn").addEventListener("click", async () => {
    const card = buildCard();
    if (!card) return;
    try { await navigator.clipboard.writeText(card.text); msg.textContent = "Battlecard copied. Paste it into your deal notes."; }
    catch { msg.textContent = "Copy was blocked by the browser. Select the battlecard text and copy it by hand."; }
  });
  buildCard();
  $("#watchOld").value = SAMPLE_RIVAL_TEXT;
  $("#watchNew").value = SAMPLE_RIVAL_TEXT.replace("$49/month", "$39/month")
    + "\nNow with a 30 day money back guarantee and 412 verified reviews.";
  function listLine(label, items) {
    return "<p><b>" + esc(label) + ":</b> " + (items.length ? items.map(esc).join("; ") : "none") + "</p>";
  }
  function runWatch() {
    const d = diffReceipts($("#watchOld").value, $("#watchNew").value, $("#pasteLabel").value);
    $("#watchOut").innerHTML = "<p class=\"messySummary\">" + esc(d.verdict) + "</p>"
      + listLine("Prices added", d.prices.added) + listLine("Prices removed", d.prices.removed)
      + listLine("Promises added", d.promises.added) + listLine("Promises removed", d.promises.removed)
      + listLine("Proof added", d.proof.added) + listLine("Proof removed", d.proof.removed)
      + listLine("Gaps opened", d.gaps.added) + listLine("Gaps closed", d.gaps.removed)
      + "<p class=\"fine\">" + esc(d.limit) + "</p>";
  }
  $("#watchBtn").addEventListener("click", runWatch);
  runWatch();
  const WL_KEY = "rival-receipt-winloss-v1";
  function loadLog() { try { return JSON.parse(localStorage.getItem(WL_KEY) || "[]"); } catch { return []; } }
  function renderLog() {
    const entries = loadLog();
    const s = winLossSummary(entries);
    if (!s.total) { $("#wlOut").innerHTML = "<p class=\"fine\">No deals logged yet. Your first entry starts the win rate.</p>"; return; }
    $("#wlOut").innerHTML = "<p class=\"messySummary\">" + s.won + " won, " + s.lost + " lost, win rate "
      + s.winRate + "% across " + s.total + " deals. Average won $" + s.avgWonValue
      + ", average lost $" + s.avgLostValue + ".</p>"
      + (s.topLossReason ? "<p>You lose most on <b>" + esc(s.topLossReason.reason) + "</b> (" + s.topLossReason.lost + " losses). That is the gap your next counter offer should close.</p>" : "<p>No losses logged yet.</p>")
      + "<ul class=\"importErrors\">" + s.rivals.map((r) => "<li>" + esc(r.rival) + ": " + r.won + " won, " + r.lost + " lost, " + r.winRate + "% win rate</li>").join("") + "</ul>"
      + "<ul class=\"importErrors\">" + entries.slice(0, 8).map((e) => "<li>" + esc(e.outcome) + " against " + esc(e.rival) + " on " + esc(e.reason) + (e.value ? ", $" + e.value : "") + "</li>").join("") + "</ul>";
  }
  $("#winLossForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const entry = normalizeWinLossEntry({ rival: $("#wlRival").value, outcome: $("#wlOutcome").value,
      reason: $("#wlReason").value, value: $("#wlValue").value });
    if (!entry) { $("#wlMsg").textContent = "Name the rival first, then log the deal."; return; }
    const entries = [entry, ...loadLog()].slice(0, 200);
    localStorage.setItem(WL_KEY, JSON.stringify(entries));
    $("#wlMsg").textContent = "Logged: " + entry.outcome + " against " + entry.rival + " on " + entry.reason + ". Saved on this device only.";
    renderLog();
  });
  $("#wlClear").addEventListener("click", () => {
    localStorage.removeItem(WL_KEY);
    $("#wlMsg").textContent = "Win and loss log cleared from this device.";
    renderLog();
  });
  renderLog();
})();
// Deep link: land on the super section when the link asks for it.
if (location.hash === "#super") setTimeout(() => { const el = document.getElementById("super"); if (el) { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); } }, 1200);

// Super cycle 2 wiring: break even, openers, positioning.
(function () {
  function runBreakEven() {
    const r = breakEven({ price: $("#bePrice").value, fixedCosts: $("#beFixed").value,
      targetProfit: $("#beTarget").value, deliveryCost: $("#beDelivery").value });
    $("#breakEvenOut").innerHTML = '<p class="messySummary"><span class="super2Score">$' + r.contribution.toFixed(2)
      + '</span> kept per sale after $' + r.perSaleFee.toFixed(2) + ' fees and $' + r.deliveryCost.toFixed(2) + ' delivery.</p>'
      + '<div class="super2Row"><span>Sales to break even</span><b>' + (r.salesToBreakEven ?? "never at this price") + '</b></div>'
      + '<div class="super2Row"><span>Sales for target profit</span><b>' + (r.salesForTarget ?? "never at this price") + '</b></div>'
      + '<p>' + esc(r.verdict) + '</p><p class="fine">' + esc(r.limit) + '</p>';
    return r;
  }
  $("#breakEvenForm").addEventListener("submit", (e) => { e.preventDefault(); runBreakEven(); });
  ["bePrice","beFixed","beTarget","beDelivery"].forEach((id) => $("#" + id).addEventListener("input", runBreakEven));
  runBreakEven();
  function buildOpeners() {
    if (!currentReceipt || !currentReceipt.ok) { $("#super2Msg").textContent = "Parse a rival page above first."; return null; }
    const o = outreachOpeners(currentReceipt);
    const pos = positioningGaps($("#ownText").value, currentReceipt);
    $("#openersOut").innerHTML = o.openers.map((x) =>
      '<div class="super2Row"><span><b>' + esc(x.angle) + '</b><br>' + esc(x.text)
      + '<br><span class="fine">Evidence: ' + esc(x.evidence) + '</span></span></div>').join("")
      + '<p class="messySummary">' + esc(pos.verdict) + ' Your counted score ' + pos.ownScore
      + ', rival ' + pos.rivalScore + '.</p>'
      + pos.rows.map((x) => '<div class="super2Row"><span><b>' + esc(x.label) + '</b>: you ' + x.own
        + ', rival ' + x.rival + ' (' + esc(x.state) + ')<br><span class="fine">' + esc(x.fix) + '</span></span></div>').join("")
      + '<p class="fine">' + esc(o.limit) + ' ' + esc(pos.limit) + '</p>';
    return o;
  }
  $("#openersBtn").addEventListener("click", buildOpeners);
  $("#openersCopyBtn").addEventListener("click", async () => {
    const o = buildOpeners(); if (!o) return;
    try { await navigator.clipboard.writeText(o.openers.map((x) => x.text).join("\n\n")); $("#super2Msg").textContent = "Openers copied. Edit before sending, nothing was sent."; }
    catch { $("#super2Msg").textContent = "Copy was blocked by the browser. The openers are on screen to copy by hand."; }
  });
  buildOpeners();
})();
