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
function exportCsv() {
  const dm = doneMap(), q = s => '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"';
  const rows = [["Trigger", "Applies to", "Action", "What", "Who", "When", "Needed because", "Source", "Confidence", "Done"]];
  for (const [k, name] of TRIG) for (const a of applicable().filter(x => x.trig === k)) rows.push([name, a.c ? CNAME[a.c] : "Company", a.title, a.what, a.who, a.when, a.because || "", a.src || "", a.conf || "", dm[a.id] ? "yes" : "no"]);
  const blob = new Blob([rows.map(r => r.map(q).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "esop-running-the-plan.csv"; a.click(); URL.revokeObjectURL(a.href);
}
function card(a, dm) {
  const isDone = !!dm[a.id];
  return `<article class="op ${isDone ? "done" : ""}" id="a-${a.id}"><label class="opt"><input type="checkbox" data-id="${a.id}" ${isDone ? "checked" : ""} aria-label="Done: ${esc(a.title)}"></label>
    <div class="opb"><h3>${esc(a.title)}</h3>
      <div class="opm"><span class="chip ${a.c ? "info" : "good"}">${a.c ? CNAME[a.c] : "Company"}</span><span class="who">${esc(a.who)}</span><span class="when"><b>When:</b> ${esc(a.when)}</span></div>
      <p>${esc(a.what)}</p>
      ${a.because ? `<p class="small muted"><b>Needed because:</b> ${esc(a.because)}${a.ids && a.ids.length ? " · " + decisionLinks(a.ids) : ""}</p>` : ""}
      <p class="small muted src">Source: ${esc(a.src || "not stated")} ${a.conf ? `<span class="cf">confidence ${esc(a.conf)}</span>` : ""}</p></div></article>`;
}
function render() {
  const all = applicable(), dm = doneMap(), hide = hideDone();
  renderControls();
  const tot = all.length, fin = all.filter(a => dm[a.id]).length;
  document.getElementById("overview").innerHTML = `<div class="card"><b>${tot} duties</b> apply to your plan and the countries you selected${fin ? `, ${fin} marked finished` : ""}. <span class="small muted">Click a box to jump to it. Tick duties off as you complete them; ticks stay in this browser.</span>
    <div class="tiles-op">${TRIG.map(([k, name]) => { const l = all.filter(a => a.trig === k); if (!l.length) return ""; const d = l.filter(a => dm[a.id]).length; return `<a href="#t-${k}" class="tt" data-t="${k}"><b>${esc(name)}</b><span>${l.length} duties${d ? `, ${d} done` : ""}</span></a>`; }).join("")}</div></div>`;
  document.getElementById("list").innerHTML = TRIG.map(([k, name, sub]) => {
    let l = all.filter(a => a.trig === k); if (!l.length) return "";
    l = l.slice().sort((a, b) => (a.c ? 1 : 0) - (b.c ? 1 : 0) || String(a.c).localeCompare(String(b.c)));
    if (hide) l = l.filter(a => !dm[a.id]);
    if (!l.length) return `<section class="section" id="t-${k}"><h2>${esc(name)}</h2><p class="muted">Everything here is marked finished.</p></section>`;
    return `<section class="section" id="t-${k}"><div class="kicker">${esc(sub)}</div><h2>${esc(name)}</h2><div class="oplist">${l.map(a => card(a, dm)).join("")}</div></section>`;
  }).join("");
  document.querySelectorAll("input[data-id]").forEach(i => i.onchange = () => { setDone(i.dataset.id, i.checked); render(); });
  document.querySelectorAll("a.tt").forEach(a => a.onclick = e => { e.preventDefault(); const el = document.getElementById("t-" + a.dataset.t); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
}
function init() {
  const r = loadChoices(); CH = r.ch;
  document.getElementById("head").innerHTML = siteHeader("operations.html");
  document.getElementById("banner").innerHTML = sourceBanner(r.given, r.total); bindSourceBanner();
  render();
}
init();
