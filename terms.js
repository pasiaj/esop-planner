"use strict";
/* Terms table: every builder option in a compact table, and interactive. Click an option to choose it; the choice goes into the
   shared URL, so the builder and every other page follow. General terms first, then Finland and China, each split into risk
   mitigation and tax optimisation. All data comes from the engine, so the table never drifts from the builder. */

let CH, LAST_FOCUS = null;
/* Three layers, all hidden until switched on: recommendations (Standard, Recommended), scores, details. */
const FLAG = k => getParam(k, "0") === "1";
const SHOW = () => FLAG("det");
const RLAB = { none: "no risk", low: "low risk", medium: "medium risk", high: "high risk" };
const GATE = { fi: "gateFI", cn: "gateCN" };

/* ---------- changing an answer ---------- */
function persist() {
  const keep = { det: getParam("det", ""), rec: getParam("rec", ""), sc: getParam("sc", "") };
  writeHash();
  for (const k in keep) if (keep[k]) setParam(k, keep[k]);
  syncPageLinks();
}
function applyChoice(changes) {
  Object.assign(state.choice, changes);
  const draft = withDefaults(state.choice);
  for (const id of Object.keys(state.choice)) {
    if (draft[id] !== state.choice[id]) delete state.choice[id];
  }
  saveMine(state.choice);
  persist(); CH = withDefaults(state.choice); render();
}
const setAnswer = (id, v) => applyChoice({ [id]: v });
function setTerm(t, v) { const c = { [t.id]: v }; if (v === "yes") c[GATE[t.c]] = "yes"; applyChoice(c); }
function setGate(c, on) { applyChoice({ [GATE[c]]: on ? "yes" : "no" }); }
/* ---------- presets ---------- */
/* Each preset is built by a stated rule from the engine's own data, never hand-picked, and is a complete set of answers. */
const MINE_KEY = "esop-mine-v1";
function saveMine(ch) { try { if (ch && Object.keys(ch).length) localStorage.setItem(MINE_KEY, JSON.stringify(ch)); else localStorage.removeItem(MINE_KEY); } catch (e) { /* storage unavailable */ } }
function loadMine() { try { const v = JSON.parse(localStorage.getItem(MINE_KEY) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; } }
const plain = h => String(h).replace(/<[^>]+>/g, "");
const planLength = ch => { const t = compose(ch); return CLAUSES.reduce((n, c) => n + plain(t[c[0]]).length, 0); };
const TIER = { none: 0, low: 1, medium: 2, high: 3 };
const worstTier = (d, id, ch) => Math.max(...Object.keys(JUR).map(m => TIER[worstOf(issuesOf(d, id, m, ch))]));
/* Walk the questions in order, asking pick(d, answersSoFar) for each one that applies. */
function build(pick) { const c = {}; for (const d of DECISIONS) { if (d.skip(c)) continue; c[d.id] = pick(d, c); } return c; }
const isRiskTerm = d => d.term && d.term.kind === "risk", isTaxTerm = d => d.term && d.term.kind === "tax";

const PRESETS = [
  { id: "mine", name: "Your choices", desc: "What you picked in the builder or in this table." },
  { id: "simple", name: "Simple", desc: "Cash bonus, no country terms, and the shortest wording that carries no medium or high risk." },
  { id: "standard", name: "Standard", desc: "The standard (term-sheet) answers. No country terms." },
  { id: "risk", name: "Fully risk optimised", desc: "The lowest-risk option for every question, plus all risk-mitigation terms for Finland and China. No tax terms." },
  { id: "tax", name: "Fully tax optimised", desc: "Every tax term on: options for Finland, cash units for China. Risk terms off, except the China cash units the China tax terms depend on." }
];
const PRESET_BUILD = {
  standard: () => build((d, c) => d.std(c)),
  simple: () => build((d, c) => {
    if (d.gate) return "no";                          // no country-specific terms
    if (d.id === "instrument") return "units";        // a cash bonus is the lightest instrument: no shares, no price to fund
    if (d.noStd) return d.std(c);                     // the user's own figures (reserve, notice period) keep their defaults
    const ids = optIds(d, c);
    const tier = id => worstTier(d, id, Object.assign({}, c, { [d.id]: id }));
    const best = Math.min(...ids.map(tier)), ok = ids.filter(id => tier(id) <= Math.max(1, best));
    // among the safe-enough options pick the one that makes the plan shortest; ties go to the standard answer
    return ok.map(id => ({ id, n: planLength(withDefaults(Object.assign({}, c, { [d.id]: id }))) })).sort((x, y) => x.n - y.n || (x.id === d.std(c) ? -1 : 1))[0].id;
  }),
  risk: () => build((d, c) => d.gate ? "yes" : isRiskTerm(d) ? "yes" : isTaxTerm(d) ? "no" : (recommended(d, c) || d.std(c))),
  tax: () => build((d, c) => d.gate ? "yes" : isTaxTerm(d) ? "yes" : d.id === "cnUnits" ? "yes" : d.term ? "no" : d.std(c))
};
let PRESET_CH = {};
const keyOf = ch => JSON.stringify(Object.keys(ch).sort().map(k => [k, ch[k]]));
function scoresOf(ch) { const full = withDefaults(ch); return Object.keys(JUR).map(m => ({ m, s: assess(full, m).score })); }
function activePreset() {
  const cur = keyOf(state.choice);
  for (const p of PRESETS) if (p.id !== "mine" && PRESET_CH[p.id] && keyOf(PRESET_CH[p.id]) === cur) return p.id;
  return "mine";
}
function presetBar() {
  const act = activePreset(), mine = loadMine(), hasMine = !!mine || act === "mine";
  return `<div class="presets" role="group" aria-label="Preset plans">${PRESETS.map(p => {
    const ch = p.id === "mine" ? (act === "mine" ? state.choice : mine) : PRESET_CH[p.id];
    const sc = FLAG("sc") && ch ? scoresOf(ch).map(x => `<span class="ps ${x.s === null ? "" : x.s >= 80 ? "g" : x.s >= 50 ? "y" : "r"}">${x.m.toUpperCase()} ${x.s === null ? "–" : x.s}</span>`).join("") : "";
    const off = p.id === "mine" && !hasMine;
    return `<button type="button" class="pcard ${act === p.id ? "on" : ""}" data-preset="${p.id}" aria-pressed="${act === p.id}" ${off ? "disabled" : ""}><b>${esc(p.name)}</b><span class="pd">${esc(off ? "Nothing of your own yet: choose an option below and it is kept here." : p.desc)}</span><span class="psr">${sc}</span></button>`;
  }).join("")}</div>`;
}
function applyPreset(id) {
  const src = id === "mine" ? loadMine() : PRESET_CH[id];
  if (!src) return;
  const draft = withDefaults(src);
  state.choice = Object.fromEntries(Object.entries(src).filter(([id, value]) => draft[id] === value));
  persist(); CH = draft; render();
}

/* ---------- what-if: the change in each market's score if this option were chosen ---------- */
const scoreOf = (ch, m) => { const s = assess(ch, m).score; return s === null ? 0 : s; };
function deltas(alt) {
  const full = withDefaults(alt), out = [];
  for (const m of Object.keys(JUR)) { const d = scoreOf(full, m) - scoreOf(CH, m); if (d) out.push({ m, d }); }
  return out;
}
/* ---------- pieces ---------- */
/* Three tags (HK, FI, CN). On the option in your plan they show its worst risk in that market (green none to red high);
   on every other option they show how that market's score would change if it were chosen. */
function riskTags(d, id) {
  return `<span class="mk">${Object.keys(JUR).map(j => { const w = worstOf(issuesOf(d, id, j, CH)); return `<span class="mkd r-${w}" title="${JUR[j]}: ${RLAB[w]}">${j.toUpperCase()}</span>`; }).join("")}</span>`;
}
function deltaTags(alt, selected) {
  if (!FLAG("sc") || selected) return "";
  const full = withDefaults(alt);
  return `<span class="mk">${Object.keys(JUR).map(m => { const dl = scoreOf(full, m) - scoreOf(CH, m); return `<span class="mkd ${dl > 0 ? "d-up" : dl < 0 ? "d-dn" : "d-0"}" title="${JUR[m]}: score would ${dl === 0 ? "not change" : "change by " + (dl > 0 ? "+" : "−") + Math.abs(dl)} if chosen">${m.toUpperCase()} ${dl > 0 ? "+" : dl < 0 ? "−" : ""}${Math.abs(dl)}</span>`; }).join("")}</span>`;
}
function marketTags(d, id, selected, alt) {
  if (!FLAG("sc")) return "";
  return selected ? riskTags(d, id) : deltaTags(alt, false);
}
function reviewStatus(d) {
  if (d.skip(CH)) return "inactive";
  const answer = state.choice[d.id], slider = d.opts[answer]?.slider;
  if (slider && sliderVal(slider) !== slider.def) return "changed";
  if (answer === undefined) return "pending";
  return answer === d.std(CH) ? "confirmed" : "changed";
}
function currentBadge(d) {
  return reviewStatus(d) === "pending"
    ? '<span class="bg default">Draft default</span>'
    : '<span class="bg sel">Chosen</span>';
}
function currentTerm(d) {
  const status = reviewStatus(d);
  return status === "inactive" ? "" :
    `<span class="term-current"><b>${status === "pending" ? "Draft default" : status === "changed" ? "Changed" : "Chosen"}</b> · ${esc(d.opts[CH[d.id]].label)}</span>`;
}
function badges(d, id) {
  const b = [];
  if (CH[d.id] === id) b.push(currentBadge(d));
  if (FLAG("rec") && CH[d.id] !== id && !d.noStd && d.std(CH) === id) b.push('<span class="bg std">Standard</span>');
  if (FLAG("rec") && recommended(d, CH) === id) b.push('<span class="bg rec">★ Recommended</span>');
  return b.join("");
}
function detail(o) {
  if (!SHOW()) return "";
  return `<span class="dt"><b>Employee:</b> ${esc(val(o.emp, CH))}</span><span class="dt"><b>Company:</b> ${esc(val(o.co, CH))}</span><span class="dt"><b>Fits when:</b> ${esc(val(o.best, CH))}</span>`;
}
function sliderHtml(d, id, o, inactive) {
  if (!o.slider) return "";
  const s = o.slider, v = sliderVal(s);
  return `<span class="slx"><input type="range" data-slider="${s.key}" data-unit="${esc(s.unit)}" data-dec="${d.id}" data-opt="${id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}" aria-label="${esc(o.label)}" ${inactive ? "disabled" : ""}><output>${v}${esc(s.unit)}</output></span>`;
}
function optionCell(d, id, reason) {
  const o = d.opts[id], on = CH[d.id] === id;
  const alt = Object.assign({}, CH, { [d.id]: id });
  return `<div class="oc ${on ? "on" : ""} ${reason ? "off" : ""}" role="radio" aria-checked="${on}" ${reason ? 'aria-disabled="true"' : 'tabindex="0"'} data-dec="${d.id}" data-opt="${id}" data-t="${esc((o.label + " " + val(o.gist, CH)).toLowerCase())}" title="${reason ? esc("Not used in your plan: " + reason) : "Click to choose"}">
    <div class="oh"><b>${esc(o.label)}</b>${badges(d, id)}</div><div class="og">${esc(val(o.gist, CH))}</div>${sliderHtml(d, id, o, reason)}${reason ? "" : marketTags(d, id, on, alt)}${detail(o)}</div>`;
}
function generalRow(d) {
  const ids = val(d.main, CH).concat(val(d.other, CH)), n = DECISIONS.indexOf(d) + 1, reason = d.skip(CH), title = val(d.title, CH);
  return `<div class="tr ${reason ? "inactive" : ""}" data-t="${esc(title.toLowerCase())}"><div class="tc"><a href="${pageHref("index.html")}" title="Open the builder">${n}. ${esc(title)}</a>${currentTerm(d)}${reason ? `<span class="skip">Not used in your plan: ${esc(reason)}</span>` : ""}</div><div class="to" role="radiogroup" aria-label="${esc(title)}">${ids.map(id => optionCell(d, id, reason)).join("")}</div></div>`;
}
function valueText(t) {
  if (t.kind === "tax") { const s = t.save, lo = Math.round(s.lo / s.base * 100), hi = Math.round(s.hi / s.base * 100); return `Saves ${s.lo === s.hi ? s.cur + " " + fmtN(s.lo) : s.cur + " " + fmtN(s.lo) + "–" + fmtN(s.hi)} of ${s.cur} ${fmtN(s.base)} (${lo === hi ? lo + "%" : lo + "–" + hi + "%"}), ${tierOf(lo).toLowerCase()}${tierOf(hi) !== tierOf(lo) ? " to " + tierOf(hi).toLowerCase() : ""}`; }
  const v = termValue(t, CH);
  const moves = v.lowered.map(m => `${word(m.from)} → ${word(m.to)}`).join(", ");
  return `${v.delta > 0 ? "+" : ""}${v.delta} points${moves ? " (" + moves + ")" : ""}${v.closes ? ", closes " + v.closes + " open requirement" + (v.closes === 1 ? "" : "s") : ""}`;
}
function termRow(t) {
  const d = byId(t.id), on = CH[t.id] === "yes", gateOn = CH[GATE[t.c]] === "yes", n = DECISIONS.indexOf(d) + 1, q = `${COUNTRY_NAME[t.c]}: ${t.q}`;
  const reason = d.skip(Object.assign({}, CH, { [GATE[t.c]]: "yes" })), noText = typeof t.noEmp === "function" ? t.noEmp(CH) : t.noEmp;
  const offNow = !on && gateOn;
  const altYes = Object.assign({}, CH, { [GATE[t.c]]: "yes", [t.id]: "yes" }), altNo = Object.assign({}, CH, { [t.id]: "no" });
  const detA = SHOW() ? `<span class="dt"><b>Employee:</b> ${esc(t.benefit)}</span><span class="dt"><b>Company:</b> ${esc(t.cost)}</span><span class="dt"><b>Source:</b> ${esc(t.ref)}</span>` : "";
  const detN = SHOW() ? `<span class="dt"><b>Then:</b> ${esc(noText)}</span>` : "";
  const cell = (kind, selected, head, body, wi, det) => `<div class="oc ${selected ? "on" : ""} ${reason ? "off" : ""} ${!gateOn && !selected ? "dim" : ""}" role="radio" aria-checked="${selected}" ${reason ? 'aria-disabled="true"' : 'tabindex="0"'} data-term="${t.id}" data-v="${kind}" title="${reason ? esc("Not available for your plan: " + reason) : "Click to choose"}">${head}${body}${reason ? "" : wi}${det}</div>`;
  return `<div class="tr ${reason ? "inactive" : ""}" data-t="${esc((t.label + " " + q).toLowerCase())}"><div class="tc"><a href="${pageHref("index.html")}" title="Open the builder">${n}. ${esc(t.label)}</a><span class="skip q">${esc(t.q)}</span>${currentTerm(d)}${reason ? `<span class="skip">Not available for your plan: ${esc(reason)}</span>` : ""}</div>
    <div class="to" role="radiogroup" aria-label="${esc(q)}">
      ${cell("yes", on, `<div class="oh"><b>Apply</b>${on ? currentBadge(d) : ""}${FLAG("rec") && t.rec !== false ? '<span class="bg rec">★ Recommended</span>' : ""}</div>`, `<div class="og">${esc(val(t.gist, CH))}</div>${FLAG("sc") ? `<span class="vl ${t.kind}">${esc(valueText(t))}</span>${t.kind === "tax" ? `<span class="cond">${esc(t.save.cond)}</span>` : ""}` : ""}`, deltaTags(altYes, on), detA)}
      ${cell("no", offNow, `<div class="oh"><b>Don't apply</b>${offNow ? currentBadge(d) : ""}${FLAG("rec") ? '<span class="bg std">Standard</span>' : ""}</div>`, `<div class="og">${esc(noText)}</div>`, deltaTags(altNo, offNow), detN)}
    </div></div>`;
}
function countrySwitch(c) {
  const on = CH[GATE[c]] === "yes";
  return `<label class="gsw"><input type="checkbox" data-gate="${c}" ${on ? "checked" : ""}> <b>${COUNTRY_NAME[c]} terms ${on ? "on" : "off"}</b> <span class="muted small">${on ? "Your plan has a " + COUNTRY_NAME[c] + " schedule." : "Choosing Apply below turns them on."}</span> ${currentBadge(byId(GATE[c]))}</label>`;
}
function section(title, intro, rows, extra) {
  return `<section class="tsec"><h2>${esc(title)}</h2>${intro ? `<p class="muted small">${intro}</p>` : ""}${extra || ""}${rows ? `<div class="tt">${rows}</div>` : ""}</section>`;
}
function scoreBar() {
  return `<div class="scorebar" role="group" aria-label="Compatibility scores">${Object.keys(JUR).map(m => { const a = assess(CH, m); return `<div class="tile ${a.color}" title="${JUR[m]}: ${a.label}"><span class="jn">${JUR[m]}</span><span class="num">${a.score === null ? "–" : a.score}</span></div>`; }).join("")}</div>`;
}

/* ---------- render ---------- */
function render() {
  const y = window.scrollY;
  document.getElementById("presets").innerHTML = presetBar();
  document.getElementById("score").innerHTML = scoreBar();
  const review = document.getElementById("term-review").value;
  const include = d => review === "all" || reviewStatus(d) === review;
  const count = status => DECISIONS.filter(d => reviewStatus(d) === status).length;
  document.getElementById("term-summary").textContent = `${count("pending")} unresolved · ${count("changed")} changed from defaults`;
  const general = DECISIONS.filter(d => !d.term && !d.gate && include(d));
  let last = -1, grows = "";
  for (const d of general) { if (d.step !== last) { grows += `<div class="tg">${esc(FLOW[d.step])}</div>`; last = d.step; } grows += generalRow(d); }
  const countries = ["fi", "cn"].map(c => {
    const name = COUNTRY_NAME[c], terms = TERMS.filter(t => t.c === c && include(byId(t.id)));
    const risk = terms.filter(t => t.kind === "risk").map(termRow).join("");
    const tax = terms.filter(t => t.kind === "tax").map(termRow).join("");
    if (!terms.length && !include(byId(GATE[c]))) return "";
    const showRisk = risk || include(byId(GATE[c])) || tax;
    return (showRisk ? section(`${name}${risk ? ": risk mitigation" : " terms"}`, risk && FLAG("sc") ? `Value is shown as points on ${name}'s compatibility score.` : "", risk, countrySwitch(c)) : "") +
      (tax ? section(`${name}: tax optimisation`, FLAG("sc") ? "Value is the saving in the research example." : "", tax) : "");
  }).join("");
  const sections = (grows ? section("General terms", "", grows) : "") + countries;
  document.getElementById("main").innerHTML = sections || `<p class="terms-empty">No ${review === "pending" ? "unresolved decisions" : "changes from the default terms"}.</p>`;
  bind(); window.scrollTo(0, y);
  if (LAST_FOCUS) { const sel = LAST_FOCUS.term ? `.oc[data-term="${LAST_FOCUS.term}"][data-v="${LAST_FOCUS.v}"]` : `.oc[data-dec="${LAST_FOCUS.dec}"][data-opt="${LAST_FOCUS.opt}"]`; const el = document.querySelector(sel); (el && el.getAttribute("tabindex") !== null ? el : document.getElementById("term-review")).focus({ preventScroll: true }); LAST_FOCUS = null; }
}
function bind() {
  const choose = el => {
    if (el.getAttribute("aria-disabled") === "true") return;
    if (el.dataset.term) { LAST_FOCUS = { term: el.dataset.term, v: el.dataset.v }; setTerm(TERMS.find(t => t.id === el.dataset.term), el.dataset.v); }
    else { LAST_FOCUS = { dec: el.dataset.dec, opt: el.dataset.opt }; setAnswer(el.dataset.dec, el.dataset.opt); }
  };
  document.querySelectorAll("#main .oc").forEach(el => {
    el.onclick = e => { if (e.target.closest(".slx")) return; choose(el); };
    el.onkeydown = e => { if (e.target.closest(".slx")) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(el); } };
  });
  // sliders: dragging updates the value and the scores live; releasing also selects the option and redraws the table
  document.querySelectorAll("#main input[data-slider]").forEach(sl => {
    sl.oninput = () => { const p = new URLSearchParams(location.hash.slice(1)); p.set(sl.dataset.slider, sl.value); history.replaceState(null, "", "#" + p.toString()); sl.nextElementSibling.textContent = sl.value + sl.dataset.unit; document.getElementById("score").innerHTML = scoreBar(); };
    sl.onchange = () => { LAST_FOCUS = { dec: sl.dataset.dec, opt: sl.dataset.opt }; setAnswer(sl.dataset.dec, sl.dataset.opt); };
  });
  document.querySelectorAll("#presets [data-preset]").forEach(b => b.onclick = () => applyPreset(b.dataset.preset));
  document.querySelectorAll("#main input[data-gate]").forEach(i => i.onchange = () => setGate(i.dataset.gate, i.checked));
}
function controls() {
  document.getElementById("view").innerHTML = `<span class="lbl2">Show</span><label class="tog"><input type="checkbox" id="frec" ${FLAG("rec") ? "checked" : ""}> Tags</label><label class="tog"><input type="checkbox" id="fsc" ${FLAG("sc") ? "checked" : ""}> Scores</label><label class="tog"><input type="checkbox" id="det" ${SHOW() ? "checked" : ""}> Details</label>`;
  document.getElementById("frec").onchange = e => { setParam("rec", e.target.checked ? "1" : "0"); render(); };
  document.getElementById("fsc").onchange = e => { setParam("sc", e.target.checked ? "1" : "0"); render(); };
  document.getElementById("det").onchange = e => { setParam("det", e.target.checked ? "1" : "0"); render(); };
}
function init() {
  const r = loadChoices(); CH = r.ch;
  document.getElementById("head").innerHTML = siteHeader("terms.html");
  for (const k of Object.keys(PRESET_BUILD)) PRESET_CH[k] = PRESET_BUILD[k]();
  if (r.given > 0 && activePreset() === "mine") saveMine(state.choice);
  document.getElementById("term-review").onchange = render;
  controls(); render();
}
init();
