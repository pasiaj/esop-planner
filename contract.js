"use strict";
/* The final contract text: the Plan rules and the Grant Notice for the current choices, with the standard answer wherever nothing is chosen. */
const strip2 = h => { const d = document.createElement("div"); d.innerHTML = h.replace(/<br>/g, "\n"); return d.textContent; };
function init() {
  const r = loadChoices(), ch = r.ch, t = compose(ch);
  document.getElementById("head").innerHTML = siteHeader("contract.html");
  const market = document.getElementById("notice-market");
  market.innerHTML = Object.entries(JUR).map(([id, name]) =>
    `<option value="${id}"${state.view === id ? " selected" : ""}>${esc(name)}</option>`
  ).join("");
  market.onchange = () => {
    setParam("v", market.value);
    init();
  };
  document.getElementById("ctnote").textContent = `${r.given} of ${r.total} choices made in the builder; the rest use the standard answer. Draft, not legal advice.`;
  const rows = CLAUSES.map(([id, title]) => ({ title, html: t[id] }));
  document.getElementById("contract").innerHTML =
    `<h1>Equity plan rules</h1><p class="muted small">Written once and reused for every employee.</p>` +
    rows.map(c => `<section class="ctc"><h3>${esc(c.title)}</h3><p>${c.html}</p></section>`).join("") +
    `<h1 class="part2">Grant Notice</h1><p class="muted small">One short page per employee. It refers to the Plan for everything else.</p>${grantNoticeHtml(ch)}` +
    `<p class="small muted">Yellow text <span class="ph">[like this]</span> is a blank to fill in.</p>`;
  const text = () => `# Equity plan rules\n\n` + rows.map(c => `## ${c.title}\n\n${strip2(c.html.replace(/<\/?b>/g, "**"))}\n`).join("\n") + `\n---\n\n` + grantNoticeText(ch);
  document.getElementById("ctcopy").onclick = e => navigator.clipboard && navigator.clipboard.writeText(text()).then(() => { const b = e.target, o = b.textContent; b.textContent = "Copied"; setTimeout(() => b.textContent = o, 1200); });
  document.getElementById("ctdl").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text()], { type: "text/markdown" })); a.download = "esop-contract.md"; a.click(); URL.revokeObjectURL(a.href); };
  document.getElementById("ctprint").onclick = () => window.print();
}
init();
