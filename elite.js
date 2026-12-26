import { teardownTape, changeReceipt, contextRouteState, launchStatus, SAMPLE_PAGE_TEXT, PREVIOUS_SAMPLE_TEXT } from "./elite-core.js";
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Theme switch before Menu, persisted. Light keeps the cream receipt look.
(function theme() {
  const btn = $("rivalThemeBtn"); if (!btn) return;
  let saved = null; try { saved = localStorage.getItem("rival-theme"); } catch (e) {}
  const apply = (t) => {
    document.documentElement.setAttribute("data-theme", t);
    btn.setAttribute("aria-pressed", String(t === "dark"));
    btn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
  };
  apply(saved === "dark" ? "dark" : "light");
  btn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(next); try { localStorage.setItem("rival-theme", next); } catch (e) {}
  });
})();

let lastTape = null;
function renderTape(tape) {
  lastTape = tape;
  $("tapeOut").innerHTML =
    '<div class="tapeHead"><span>TEARDOWN TAPE</span><strong>' + esc(tape.host) + '</strong>' +
    '<small>' + esc(tape.tapeId) + " · " + tape.linesRead + " lines read · " + tape.evidenceCount + " quoted lines</small></div>" +
    '<div class="tapeTotal"><span>Rival strength</span><strong>' + tape.total + '</strong><small>/ 100</small></div>' +
    "<p>" + esc(tape.verdict) + "</p>" +
    '<p class="tapeMean">Arithmetic mean: ' + esc(tape.equation) + "</p>" +
    tape.rows.map((r, i) =>
      '<button type="button" class="tapeRow" data-row="' + i + '" aria-expanded="false">' +
      '<span class="tapeRowTop"><b>' + esc(r.label) + "</b><b>" + r.score + " / 100</b></span>" +
      '<span class="tapeBar"><i style="width:' + r.score + '%"></i></span>' +
      '<span class="tapeScale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></span></button>' +
      '<div class="tapeDetail" id="tapeDetail' + i + '" hidden>' +
      r.points.map((p) => '<p class="tapePoint"><span>' + esc(p.label) + "</span><b>+" + p.value + "</b></p>").join("") +
      (r.evidence.length
        ? r.evidence.map((e) => '<blockquote>Line ' + e.line + ": “" + esc(e.text) + "”</blockquote>").join("")
        : '<p class="tapeMissing">Missing line: ' + esc(r.missing) + "</p>") +
      '<p class="tapeCounter"><b>Counter move:</b> ' + esc(r.counterMove) + "</p></div>"
    ).join("") +
    '<p class="tapeWeak">Weakest line: <b>' + esc(tape.weakest.label) + " " + tape.weakest.score + "/100</b>. " + esc(tape.weakest.counterMove) + "</p>" +
    '<div class="barcode" aria-hidden="true"></div><p class="tapeFoot">Every point traces to a quoted line or a named missing line. Tap a row for the proof.</p>';
  $("tapeOut").querySelectorAll(".tapeRow").forEach((b) => b.addEventListener("click", () => {
    const d = $("tapeDetail" + b.dataset.row);
    const open = d.hidden; d.hidden = !open; b.setAttribute("aria-expanded", String(open));
  }));
  $("tapeMsg").textContent = "Tape printed for " + tape.host + ". Weakest line: " + tape.weakest.label + " at " + tape.weakest.score + " out of 100.";
}
function runTape(host) {
  const text = $("tapeText").value.trim();
  if (!text) { $("tapeMsg").textContent = "Paste rival page text first, or load the sample page text."; return; }
  renderTape(teardownTape(text, host || ($("url")?.value || "rival page").replace(/^https?:\/\//, "").split("/")[0] || "rival page"));
}
$("tapeSampleBtn")?.addEventListener("click", () => { $("tapeText").value = SAMPLE_PAGE_TEXT; runTape("sample-rival.example"); });
$("tapeRunBtn")?.addEventListener("click", () => runTape());
$("tapeCopyBtn")?.addEventListener("click", async () => {
  if (!lastTape) { $("tapeMsg").textContent = "Print a tape first, then copy it."; return; }
  try { await navigator.clipboard.writeText(JSON.stringify(lastTape, null, 2)); $("tapeMsg").textContent = "Tape JSON copied. Scores, quoted lines and counter moves travel together."; }
  catch (e) { $("tapeMsg").textContent = "Copy was blocked by the browser. The tape stays on screen."; }
});
$("tapeFetchBtn")?.addEventListener("click", async () => {
  const raw = ($("url")?.value || "").trim();
  const url = /^https?:\/\//i.test(raw) ? raw : "https://" + raw;
  $("tapeMsg").textContent = "Asking the Context.dev server route for " + url + " …";
  try {
    const res = await fetch("/api/context-receipt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
    const body = await res.json().catch(() => ({}));
    const state = contextRouteState(res.status, body);
    $("tapeMsg").textContent = state.message;
    if (state.state === "scraped") { $("tapeText").value = body.markdown; runTape(body.host); }
  } catch (e) {
    $("tapeMsg").textContent = contextRouteState(404, {}).message;
  }
});
const launch = $("launchStatusList");
if (launch) launch.innerHTML = launchStatus().map((s) =>
  '<li><b>' + esc(s.step) + "</b><span>" + esc(s.state) + "</span>" +
  (s.owner ? '<em>Roadmap stage</em>' : '<em>In repo</em>') + "</li>").join("");
// First paint: sample tape so the mechanism reads in seconds.
if ($("tapeText") && !$("tapeText").value) { $("tapeText").value = SAMPLE_PAGE_TEXT; runTape("sample-rival.example"); }
// Pointer tilt for the tape stage, off under reduced motion.
(function tilt() {
  const stage = $("tapeStage"), inner = $("tapeStageInner");
  if (!stage || !inner || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let raf = 0;
  stage.addEventListener("pointermove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      inner.style.transform = "rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 7) + "deg)";
    });
  });
  stage.addEventListener("pointerleave", () => { inner.style.transform = ""; });
})();

// Paid Rival Change Receipt: previous snapshot against current page text.
function renderChange(c) {
  const delta = (d) => d > 0 ? '<span class="deltaUp">+' + d + "</span>" : d < 0 ? '<span class="deltaDown">' + d + "</span>" : "0";
  $("changeOut").innerHTML =
    '<div class="tapeHead"><span>PAID RIVAL CHANGE RECEIPT</span><strong>' + esc(c.host) + '</strong>' +
    "<small>" + c.added.length + " lines added · " + c.removed.length + " lines removed · strength " + c.totalBefore + " to " + c.totalAfter + " (" + delta(c.totalDelta) + ")</small></div>" +
    "<p>" + esc(c.verdict) + "</p>" +
    '<p class="tapePoint"><span>Price before</span><b>' + esc(c.priceMoves.before.join(", ") || "none printed") + "</b></p>" +
    '<p class="tapePoint"><span>Price after</span><b>' + esc(c.priceMoves.after.join(", ") || "none printed") + "</b></p>" +
    c.deltas.map((d) => '<p class="tapePoint"><span>' + esc(d.label) + "</span><b>" + d.before + " to " + d.after + " (" + delta(d.delta) + ")</b></p>").join("") +
    '<div class="changeCols"><div><h4>Added lines, quoted</h4><ul>' +
    (c.added.map((l) => "<li>Line " + l.line + ": “" + esc(l.text) + "”</li>").join("") || "<li>No new lines.</li>") +
    '</ul></div><div><h4>Removed lines, quoted</h4><ul>' +
    (c.removed.map((l) => "<li>Line " + l.line + ": “" + esc(l.text) + "”</li>").join("") || "<li>No removed lines.</li>") +
    "</ul></div></div>" +
    '<p class="tapeCounter"><b>' + esc(c.paidPreview.product) + " · " + esc(c.paidPreview.price) + ".</b> " + esc(c.paidPreview.paidAdds) + " " + esc(c.paidPreview.checkout) + "</p>" +
    '<div class="barcode" aria-hidden="true"></div><p class="tapeFoot">Free preview above. Full pack delivered after a completed checkout.</p>';
  $("changeMsg").textContent = "Change receipt printed: " + c.added.length + " added, " + c.removed.length + " removed, strength " + c.totalBefore + " to " + c.totalAfter + ".";
}
function runChange() {
  const prev = $("prevText").value.trim(), cur = $("tapeText").value.trim();
  if (!prev || !cur) { $("changeMsg").textContent = "Load the sample snapshot pair, or paste both snapshots first."; return; }
  renderChange(changeReceipt(prev, cur, ($("url")?.value || "rival page").replace(/^https?:\/\//, "").split("/")[0] || "rival page"));
}
$("changeRunBtn")?.addEventListener("click", runChange);
$("changeSampleBtn")?.addEventListener("click", () => {
  $("prevText").value = PREVIOUS_SAMPLE_TEXT; $("tapeText").value = SAMPLE_PAGE_TEXT;
  runTape("sample-rival.example"); runChange();
});
if ($("prevText") && !$("prevText").value) { $("prevText").value = PREVIOUS_SAMPLE_TEXT; runChange(); }
