"use strict";

const strip2 = h => { const d = document.createElement("div"); d.innerHTML = h.replace(/<br>/g, "\n"); return d.textContent; };

function jumpToContract(id) {
  const section = document.getElementById(id);
  if (!section || !document.getElementById("contract").contains(section)) return;
  section.focus({ preventScroll: true });
  section.scrollIntoView();
}

function init(followLink = false) {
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

  const rows = CLAUSES.map(([id, title]) => ({
    id, title, html: t[id],
    hasDefaults: clauseBy(id).some(key => ch[key] !== undefined && state.choice[key] === undefined)
  }));
  const draft = document.getElementById("contract");
  draft.innerHTML =
    `<section id="plan-rules" tabindex="-1"><h1>Equity plan rules</h1><p class="muted small">Group rules used with the applicable country schedule and a Grant Notice.</p>` +
    rows.map(c => `<section class="ctc" id="c-${c.id}" tabindex="-1"><h3>${esc(c.title)}</h3>${c.hasDefaults ? '<span class="ct-default">Includes standard terms</span>' : ""}<p>${c.html}</p></section>`).join("") +
    `</section><section id="grant-notice" tabindex="-1"><h2 class="part2">Grant Notice</h2><p class="muted small">Template for a participant in ${esc(JUR[state.view])}.</p>${grantNoticeHtml(ch)}</section>`;
  const blanks = draft.querySelectorAll(".ph").length;
  const defaults = Math.max(0, r.total - r.given);
  document.getElementById("ctnote").textContent = `Draft · ${defaults} decisions use standard terms · ${blanks} highlighted fields to review`;

  const planText = `# Equity plan rules\n\n` + rows.map(c => `## ${c.title}\n\n${strip2(c.html.replace(/<\/?b>/g, "**"))}\n`).join("\n");
  const scope = document.getElementById("ctscope");
  const status = document.getElementById("ctstatus");
  const selectedText = () => {
    if (scope.value === "plan") return planText;
    const notice = grantNoticeText(ch);
    return scope.value === "notice" ? notice : planText + "\n---\n\n" + notice;
  };
  document.getElementById("ctcopy").onclick = async () => {
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(selectedText());
      status.textContent = "Copied";
    } catch (error) {
      status.textContent = "Copy unavailable. Use Download.";
    }
  };
  document.getElementById("ctdl").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([selectedText()], { type: "text/markdown" }));
    a.download = { both: "esop-contract.md", plan: "esop-plan.md", notice: "esop-grant-notice.md" }[scope.value];
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
  };
  document.getElementById("ctprint").onclick = () => {
    document.body.dataset.printDocument = scope.value;
    window.print();
  };
  document.querySelectorAll("[data-contract-jump]").forEach(b => {
    b.onclick = () => jumpToContract(b.dataset.contractJump);
  });
  const target = getParam("go", "");
  if (followLink && target) jumpToContract(target);
}

window.addEventListener("afterprint", () => { delete document.body.dataset.printDocument; });
init(true);
