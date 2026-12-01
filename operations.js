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
const doneMap = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); } catch (e) { return {}; } };
function setDone(id, v) { const m = doneMap(); if (v) m[id] = 1; else delete m[id]; try { localStorage.setItem(LS_KEY, JSON.stringify(m)); } catch (e) { /* storage unavailable */ } }
const staffSel = () => getParam("st", "hk,fi,cn").split(",").filter(Boolean);
const hideDone = () => getParam("hd", "0") === "1";
const CNAME = { hk: "Hong Kong", fi: "Finland", cn: "China" };

function applicable() {
  const s = staffSel();
  return OPS.filter(a => (!a.c || s.includes(a.c)) && (!a.test || a.test(a.c === "cn" ? awardForMarket(CH, a.c) : CH)));
}
function decisionLinks(ids) {
  return (ids || []).map(id => { const d = byId(id); if (!d) return ""; const n = DECISIONS.indexOf(d) + 1; const o = CH[id] !== undefined ? d.opts[CH[id]] : null; return `<a href="${pageHref("index.html")}" title="Open the builder">Decision ${n}${o ? ": " + esc(o.label) : ""}</a>`; }).filter(Boolean).join(" · ");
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
function exportCsv() {
  const dm = doneMap(), q = s => '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"';
  const rows = [["Trigger", "Applies to", "Action", "What", "Who", "When", "Needed because", "Source", "Confidence", "Done"]];
  for (const [k, name] of TRIG) for (const a of applicable().filter(x => x.trig === k)) rows.push([name, a.c ? CNAME[a.c] : "Company", a.title, a.what, a.who, a.when, a.because || "", a.src || "", a.conf || "", dm[a.id] ? "yes" : "no"]);
  const blob = new Blob([rows.map(r => r.map(q).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "esop-running-the-plan.csv"; a.click(); URL.revokeObjectURL(a.href);
}
function card(a, dm, heading) {
  const isDone = !!dm[a.id];
  return `<article class="op ${isDone ? "done" : ""}" id="a-${a.id}"><label class="opt"><input type="checkbox" data-id="${a.id}" ${isDone ? "checked" : ""} aria-label="Mark complete: ${esc(a.title)}"></label>
    <div class="opb"><${heading}>${esc(a.title)}</${heading}>
      <dl class="ops-duty-details">
        <div><dt>Applies to</dt><dd>${a.c ? CNAME[a.c] : "Company"}</dd></div>
        <div><dt>Owner</dt><dd>${esc(a.who)}</dd></div>
        <div><dt>When</dt><dd>${esc(a.when)}</dd></div>
      </dl>
      <p>${esc(a.what)}</p>
      ${a.because ? `<p class="small muted"><b>Needed because:</b> ${esc(a.because)}${a.ids && a.ids.length ? " · " + decisionLinks(a.ids) : ""}</p>` : ""}
      <p class="small muted src">Source: ${esc(a.src || "not stated")} ${a.conf ? `<span class="cf">confidence ${esc(a.conf)}</span>` : ""}</p></div></article>`;
}

function orderedDuties(duties) {
  return duties.slice().sort((a, b) => Number(!!a.c) - Number(!!b.c) || String(a.c).localeCompare(String(b.c)));
}

function renderDuties(duties, dm, hide, heading) {
  const visible = orderedDuties(duties).filter(a => !hide || !dm[a.id]);
  if (!duties.length) return '<p class="muted">No duties apply to these filters.</p>';
  if (!visible.length) return '<p class="muted">All duties in this section are marked complete.</p>';
  return `<div class="oplist">${visible.map(a => card(a, dm, heading)).join("")}</div>`;
}

function render() {
  const all = applicable(), dm = doneMap(), hide = hideDone();
  const byTrigger = new Map(TRIG.map(([key]) => [key, []]));
  all.forEach(duty => byTrigger.get(duty.trig)?.push(duty));
  const setup = byTrigger.get("setup"), completed = setup.filter(a => dm[a.id]).length;
  const laterTriggers = TRIG.filter(([key]) => key !== "setup" && byTrigger.get(key).length);
  renderControls();

  document.getElementById("t-setup").innerHTML = `
    <div class="ops-setup-header">
      <div>
        <h2 id="setup-title" tabindex="-1">Before the first grant</h2>
        <p>Start with approvals, documents, funding and payroll arrangements that apply to your plan.</p>
      </div>
      ${laterTriggers.length ? '<a href="#later" class="ops-jump" data-target="later" data-focus="later-title">Browse later duties</a>' : ""}
    </div>
    ${setup.length ? `<div class="ops-progress">
      <label for="setup-progress"><strong>${completed} of ${setup.length}</strong> setup duties marked complete</label>
      <progress id="setup-progress" value="${completed}" max="${setup.length}"></progress>
    </div>` : ""}
    <p class="small muted">Checkmarks are kept in this browser. Download the checklist to share progress.</p>
    ${renderDuties(setup, dm, hide, "h3")}`;

  document.getElementById("overview").innerHTML = laterTriggers.length ? `
    <nav class="ops-trigger-list" aria-label="Later duties by event">
      ${laterTriggers.map(([key, name]) => {
        const duties = byTrigger.get(key), done = duties.filter(a => dm[a.id]).length;
        return `<a href="#t-${key}" class="tt" data-target="t-${key}" data-focus="title-${key}"><b>${esc(name)}</b><span>${done} of ${duties.length} complete</span></a>`;
      }).join("")}
    </nav>` : '<p class="muted">No later duties apply to these filters.</p>';

  document.getElementById("list").innerHTML = laterTriggers.map(([key, title, description]) => `
    <section class="section ops-trigger" id="t-${key}" aria-labelledby="title-${key}">
      <h3 id="title-${key}" tabindex="-1">${esc(title)}</h3>
      <p class="muted">${esc(description)}</p>
      ${renderDuties(byTrigger.get(key), dm, hide, "h4")}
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
}
init();
