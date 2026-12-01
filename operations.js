"use strict";
/* Running the plan: the duties and deadlines that follow from the contract you built. Data: operations-data.js */

let CH;
const TRIG = [
  ["setup", "Before the first grant", "Set the plan up once."],
  ["grant", "Every hire or grant", "Each time someone is given an award."],
  ["quarter", "Every quarter", "Vesting dates and quarter-end routines."],
  ["year", "Every year", "Annual valuation, filings and reviews."],
  ["window", "Every exercise, window or payout", "Each time value is realised."],
  ["pre", "Before a funding round", "Get the plan ready for diligence."],
  ["post", "After a funding round", "Update values and the pool."],
  ["leaver", "Every leaver", "Each time someone leaves in good standing."],
  ["cause", "Bad leaver or dismissal for Cause", "When someone is dismissed for serious misconduct."],
  ["move", "Employee moves country", "When someone relocates or works abroad."],
  ["death", "Employee dies", "What to do for the family."],
  ["exit", "Sale or merger", "When the company is sold."],
  ["ipo", "Listing (IPO)", "When the company goes public."],
  ["other", "Ongoing housekeeping", "Records, data and reviews."]
];
const LS_KEY = "esop-ops-done";
function doneMap() {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) && Object.values(saved).every(value => value === 1)
      ? saved : {};
  } catch (e) {
    return {};
  }
}
function setDone(id, v) { const m = doneMap(); if (v) m[id] = 1; else delete m[id]; try { localStorage.setItem(LS_KEY, JSON.stringify(m)); } catch (e) { /* storage unavailable */ } }
const CNAME = { hk: "Hong Kong", fi: "Finland", cn: "China" };
const staffSel = () => getParam("st", "hk,fi,cn").split(",").filter(c => Object.hasOwn(CNAME, c));
const hideDone = () => getParam("hd", "0") === "1";

function applicable(plan, staff) {
  if (!staff.length) return [];
  return OPS.filter(duty => (!duty.c || staff.includes(duty.c)) && (!duty.test || duty.test(plan)));
}

function operationsView(plan, staff, done, hide) {
  const duties = applicable(plan, staff);
  const section = ([key, title, description]) => {
    const matching = duties.filter(duty => duty.trig === key);
    const completed = matching.filter(duty => done[duty.id]).length;
    const visible = matching.filter(duty => !hide || !done[duty.id])
      .sort((a, b) => Number(!!a.c) - Number(!!b.c) || String(a.c).localeCompare(String(b.c)));
    const message = !matching.length ? "No duties apply to these filters."
      : !visible.length ? "All duties in this section are marked complete." : "";
    return { key, title, description, visible, completed, total: matching.length, message };
  };
  const [setup, ...later] = TRIG.map(section);
  return { setup, later: later.filter(group => group.total), progress: { completed: setup.completed, total: setup.total } };
}
function decisionLinks(ids) {
  return (ids || []).map(id => { const d = byId(id); if (!d) return ""; const n = DECISIONS.indexOf(d) + 1; const o = CH[id] !== undefined ? d.opts[CH[id]] : null; return `<a href="${pageHref("builder.html")}" title="Open the builder">Decision ${n}${o ? ": " + esc(o.label) : ""}</a>`; }).filter(Boolean).join(" · ");
}
function renderControls() {
  const s = staffSel();
  document.getElementById("controls").innerHTML = `<span class="lbl2">We have staff in</span>
    ${Object.keys(CNAME).map(c => `<label class="tog"><input type="checkbox" data-c="${c}" ${s.includes(c) ? "checked" : ""}> ${CNAME[c]}</label>`).join("")}
    <label class="tog"><input type="checkbox" id="hd" ${hideDone() ? "checked" : ""}> Hide finished</label>
    <span class="grow"></span>
    <button class="btn" id="csv" type="button">Download checklist (.csv)</button> <button class="btn" id="prt" type="button">Print</button>`;
  document.querySelectorAll("#controls input[data-c]").forEach(i => i.onchange = () => { const cur = new Set(staffSel()); i.checked ? cur.add(i.dataset.c) : cur.delete(i.dataset.c); setParam("st", [...cur].join(",") || "none"); render(); });
  document.getElementById("hd").onchange = e => { setParam("hd", e.target.checked ? "1" : "0"); render(); };
  document.getElementById("prt").onclick = () => window.print();
  document.getElementById("csv").onclick = exportCsv;
}
function operationsCsv(plan, staff, done) {
  const q = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
  const duties = applicable(plan, staff);
  const rows = [["Trigger", "Applies to", "Action", "What", "Who", "When", "Needed because", "Source", "Confidence", "Done", "Decisions"]];
  for (const [key, name] of TRIG) {
    for (const a of duties.filter(duty => duty.trig === key)) {
      rows.push([name, a.c ? CNAME[a.c] : "Company", a.title, a.what, a.who, a.when, a.because, a.src, a.conf, done[a.id] ? "yes" : "no", (a.ids || []).join(", ")]);
    }
  }
  return rows.map(row => row.map(q).join(",")).join("\n");
}
function exportCsv() {
  const blob = new Blob([operationsCsv(CH, staffSel(), doneMap())], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "esop-running-the-plan.csv"; a.click(); URL.revokeObjectURL(a.href);
}

const sentences = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;
function sourceLinks(source) {
  return (source || "not stated").split(/(https?:\/\/[^\s;)<>]+)/g).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const host = new URL(part).hostname.replace(/^www\./, "");
    return `<a href="${esc(part)}">${esc(host)}</a><span class="ops-print-url"> (${esc(part)})</span>`;
  }).join("");
}
function card(a, dm, heading) {
  const isDone = !!dm[a.id], links = decisionLinks(a.ids);
  const first = sentences?.segment(a.what).containing(0)?.segment ?? a.what;
  const more = a.what.slice(first.length).trim();
  return `<article class="op ${isDone ? "done" : ""}" id="a-${a.id}"><label class="opt"><input type="checkbox" data-id="${a.id}" ${isDone ? "checked" : ""} aria-label="Mark complete: ${esc(a.title)}"></label>
    <div class="opb"><${heading}>${esc(a.title)}</${heading}>
      <p class="ops-duty-meta"><b>Applies to</b> ${a.c ? CNAME[a.c] : "Company"} · <b>Owner</b> ${esc(a.who)} · <b>When</b> ${esc(a.when)}</p>
      <p>${esc(first.trim())}</p>
      <details class="ops-evidence">
        <summary>Why and source</summary>
        ${more ? `<p>${esc(more)}</p>` : ""}
        ${a.because ? `<p><b>Needed because</b> ${esc(a.because)}</p>` : ""}
        ${links ? `<p><b>Decisions</b> ${links}</p>` : ""}
        <p><b>Source</b> ${sourceLinks(a.src)} ${a.conf ? `· <b>Confidence</b> ${esc(a.conf)}` : ""}</p>
      </details></div></article>`;
}

function renderDuties(group, dm, heading) {
  if (group.message) return `<p class="muted">${group.message}</p>`;
  return `<div class="oplist">${group.visible.map(a => card(a, dm, heading)).join("")}</div>`;
}

function render() {
  const dm = doneMap();
  const { setup, later, progress } = operationsView(CH, staffSel(), dm, hideDone());
  renderControls();

  document.getElementById("t-setup").innerHTML = `
    <div class="ops-setup-header">
      <div>
        <h2 id="setup-title" tabindex="-1">Before the first grant</h2>
        <p>Start with approvals, documents, funding and payroll arrangements that apply to your plan.</p>
      </div>
      ${later.length ? `<a href="${linkWith("operations.html", { go: "later" })}" class="ops-jump" data-target="later" data-focus="later-title">Browse later duties</a>` : ""}
    </div>
    ${progress.total ? `<div class="ops-progress">
      <label for="setup-progress"><strong>${progress.completed} of ${progress.total}</strong> setup duties marked complete</label>
      <progress id="setup-progress" value="${progress.completed}" max="${progress.total}"></progress>
    </div>` : ""}
    <p class="small muted">Checkmarks are kept in this browser. Download the checklist to share progress.</p>
    ${renderDuties(setup, dm, "h3")}`;

  document.getElementById("overview").innerHTML = later.length ? `
    <nav class="ops-trigger-list" aria-label="Later duties by event">
      ${later.map(({ key, title, completed, total }) =>
        `<a href="${linkWith("operations.html", { go: "t-" + key })}" class="tt" data-target="t-${key}" data-focus="title-${key}"><b>${esc(title)}</b><span>${completed} of ${total} complete</span></a>`).join("")}
    </nav>` : '<p class="muted">No duties apply to these filters.</p>';

  document.getElementById("list").innerHTML = later.map(group => `
    <section class="section ops-trigger" id="t-${group.key}" aria-labelledby="title-${group.key}">
      <h3 id="title-${group.key}" tabindex="-1">${esc(group.title)}</h3>
      <p class="muted">${esc(group.description)}</p>
      ${renderDuties(group, dm, "h4")}
    </section>`).join("");

  document.querySelectorAll("input[data-id]").forEach(input => input.onchange = () => {
    const id = input.dataset.id, sectionId = input.closest("section").id;
    setDone(id, input.checked);
    render();
    const target = document.getElementById("a-" + id)?.querySelector("input")
      || document.getElementById(sectionId).querySelector("h2, h3");
    target.focus({ preventScroll: true });
  });
  document.querySelectorAll(".ops-page a[data-target]").forEach(link => link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.getElementById(link.dataset.focus).focus({ preventScroll: true });
    document.getElementById(link.dataset.target).scrollIntoView();
  });
}

function init() {
  const r = loadChoices(); CH = r.ch;
  document.getElementById("head").innerHTML = siteHeader("operations.html");
  document.getElementById("banner").innerHTML = sourceBanner(r.given, r.total); bindSourceBanner();
  render();
  const go = getParam("go", "");
  if (go === "later" || TRIG.some(([key]) => go === "t-" + key)) document.getElementById(go)?.scrollIntoView();

  let openedForPrint = [];
  window.addEventListener("beforeprint", () => {
    openedForPrint = [...document.querySelectorAll(".ops-evidence:not([open])")];
    openedForPrint.forEach(details => { details.open = true; });
  });
  window.addEventListener("afterprint", () => {
    openedForPrint.forEach(details => { details.open = false; });
    openedForPrint = [];
  });
}
if (typeof document !== "undefined" && document.getElementById("t-setup")) init();
