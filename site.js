"use strict";
/* Shared helpers for the explainer, outcome and scenario pages. Loaded after engine.js. */

const PAGES = [
  ["index.html?intro=1", "Start here"],
  ["builder.html", "Builder"],
  ["terms.html", "Terms table"],
  ["contract.html", "Contract text"],
  ["scenarios.html", "Scenarios"],
  ["operations.html", "Running the plan"],
  ["explainer.html", "Explainer"],
  ["outcome.html", "Award example"],
];
// Some page-local links still use the former Builder filename.
const pageHref = file => (file === "index.html" ? "builder.html" : file) + (location.hash || "");
function siteHeader(active, sub) {
  return `<header class="site"><div class="site-in">
    <span class="logo">${nameParam("co") ? esc(nameParam("co")) + " · " : ""}ESOP tool</span>
    <nav class="sitenav" aria-label="Pages">${PAGES.map(([f, n]) => `<a href="${pageHref(f)}" data-page="${f}" ${f === active ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
    <span class="draft">DRAFT: not legal advice</span></div>
    ${sub ? `<div class="subbar">${sub}</div>` : ""}</header>`;
}

/* URL parameters beyond the builder's own (viewpoint, numbers, etc.) */
const hashParams = () => new URLSearchParams(location.hash.slice(1));
const getParam = (k, d) => { const v = hashParams().get(k); return v === null ? d : v; };
function syncPageLinks() {
  for (const link of document.querySelectorAll(".sitenav [data-page]")) link.href = pageHref(link.dataset.page);
}
function setParam(k, v) {
  const p = hashParams(); p.set(k, v);
  history.replaceState(null, "", "#" + p.toString());
  syncPageLinks();
}

/* A link to another page that keeps the builder's answers and adds parameters (for example go=c-vest). */
function linkWith(file, extra) { const p = hashParams(); for (const k in extra) p.set(k, extra[k]); return file + "#" + p.toString(); }

/* The builder's answers, with the standard answer filled in wherever the builder has not been answered yet. */
function withDefaults(ch) {
  const c = Object.assign({}, ch);
  for (const d of DECISIONS) {
    if (d.skip(c)) { delete c[d.id]; continue; }
    if (c[d.id] === undefined || !optIds(d, c).includes(c[d.id])) c[d.id] = d.std(c);
  }
  return c;
}
function loadChoices() {
  readHash();
  const given = Object.keys(state.choice).length;
  const full = withDefaults(state.choice);
  const total = DECISIONS.filter(d => !d.skip(full)).length;
  return { ch: full, given, total };
}
function recommendedChoices() { const c = {}; for (const d of DECISIONS) { if (d.skip(c)) continue; c[d.id] = recommended(d, c); } return c; }
function hashFor(ch, extra) { const p = new URLSearchParams(); for (const k in ch) p.set(k, ch[k]); p.set("v", state.view); for (const k of NAME_KEYS.concat("rp", "np")) { const v = (k === "rp" || k === "np") ? hashParams().get(k) : nameParam(k); if (v) p.set(k, v); } for (const k in (extra || {})) p.set(k, extra[k]); return "#" + p.toString(); }
function sourceBanner(given, total) {
  const rest = total - given;
  return `<div class="banner">Based on your answers in the <a href="${pageHref("builder.html")}">builder</a>: ${given} of ${total} questions answered${rest > 0 ? `; the remaining ${rest} use the standard term-sheet answer` : ""}. <button class="linkbtn" id="use-rec">Use the recommended answers instead</button></div>`;
}
function bindSourceBanner() {
  const b = document.getElementById("use-rec");
  if (b) b.onclick = () => { location.hash = hashFor(recommendedChoices()); location.reload(); };
}

/* ---------- illustrative tax calculators (from the country tax research) ---------- */
const TAXC = {
  hk: { cur: "HK$", name: "Hong Kong", salary: 1200000, price: 78, exit: 312, other: null,
    note: "Salaries tax 2026/27: the lower of progressive tax and the standard rate; MPF deduction HK$18,000; basic allowance HK$145,000.",
    tax(income) {
      const net = Math.max(0, income - 18000), nci = Math.max(0, net - 145000);
      const bands = [[50000, .02], [50000, .06], [50000, .10], [50000, .14]]; let prog = 0, rest = nci;
      for (const [w, r] of bands) { const t = Math.min(rest, w); prog += t * r; rest -= t; }
      prog += rest * .17;
      const std = .15 * Math.min(net, 5e6) + .16 * Math.max(0, net - 5e6);
      return Math.min(prog, std);
    },
    gainTax(g, salary) { return this.tax(salary + g) - this.tax(salary); },
    capital: () => 0 },
  fi: { cur: "€", name: "Finland", salary: 80000, price: 10, exit: 40, other: null,
    note: "Earned income 2026: state scale plus 7.57% municipal and 1.10% health care contribution (no church tax); capital income 30%, 34% above €30,000.",
    tax(x) {
      const B = [[0, 0, .1264], [22000, 2780.80, .19], [32600, 4794.80, .3025], [40100, 7063.55, .3325], [52100, 11053.55, .375]];
      let s = 0; for (const [lim, base, r] of B) if (x > lim) s = base + (x - lim) * r;
      return s + x * (.0757 + .011);
    },
    gainTax(g, salary) { return this.tax(salary + g) - this.tax(salary); },
    capital: g => g <= 0 ? 0 : .30 * Math.min(g, 30000) + .34 * Math.max(0, g - 30000) },
  cn: { cur: "RMB", name: "China", salary: 600000, price: 70, exit: 280, other: null,
    note: "Comprehensive income 2026: basic deduction RMB 60,000 and social insurance and housing fund RMB 79,200 assumed; 3-45% brackets. Separate computation is not assumed.",
    tax(income) {
      const x = Math.max(0, income - 60000 - 79200);
      const B = [[36000, .03, 0], [144000, .10, 2520], [300000, .20, 16920], [420000, .25, 31920], [660000, .30, 52920], [960000, .35, 85920], [Infinity, .45, 181920]];
      for (const [lim, r, q] of B) if (x <= lim) return x * r - q;
    },
    gainTax(g, salary) { return this.tax(salary + g) - this.tax(salary); },
    capital: g => g <= 0 ? 0 : .20 * g }
};
const money = (cur, n) => (n < 0 ? "−" : "") + cur + " " + Math.round(Math.abs(n)).toLocaleString("en-US");
