"use strict";
/* The final contract as one printable document: the Plan rules, then a Grant Notice for each market.
   There are no controls. Markets whose notice would read the same share one notice. */

/* One entry per distinct notice: the markets it covers and its HTML. A notice is separate only where something other
   than the country's name changes: the award, the vesting, the employing company, the Country Schedule. */
function grantNotices(ch) {
  const groups = [];
  for (const market of Object.keys(JUR)) {
    const g = composeGrantNotice(ch, market);
    const key = JSON.stringify([g.rows.filter(([k]) => k !== "Country of work"), g.keyTerms, g.acceptance]);
    const same = groups.find(x => x.key === key);
    if (same) same.markets.push(market);
    else groups.push({ key, markets: [market] });
  }
  const saved = state.view;
  for (const g of groups) {
    state.view = g.markets[0];
    const names = g.markets.map(m => (m === "cn" ? "Mainland China" : JUR[m]));
    g.label = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
    g.html = grantNoticeHtml(ch).replace(/(<th>Country of work<\/th><td>)[^<]*(<\/td>)/, `$1${esc(g.label)}$2`);
  }
  state.view = saved;
  return groups;
}

function init() {
  const r = loadChoices(), ch = r.ch, t = compose(ch);
  document.getElementById("head").innerHTML = siteHeader("contract.html");

  const rows = CLAUSES.map(([id, title]) => ({
    id, title, html: t[id],
    hasDefaults: clauseBy(id).some(key => ch[key] !== undefined && state.choice[key] === undefined)
  }));
  const notices = grantNotices(ch);
  const draft = document.getElementById("contract");
  draft.innerHTML =
    `<section id="plan-rules"><h1>Equity plan rules</h1><p class="muted small">Group rules used with the applicable country schedule and a Grant Notice.</p>` +
    rows.map(c => `<section class="ctc" id="c-${c.id}"><h3>${esc(c.title)}</h3>${c.hasDefaults ? '<span class="ct-default">Includes standard terms</span>' : ""}<p>${c.html}</p></section>`).join("") +
    `</section>` +
    notices.map((n, i) => `<section id="grant-notice${i ? "-" + (i + 1) : ""}"><h2 class="part2">Grant Notice: ${esc(n.label)}</h2>` +
      `<p class="muted small">Template for a participant in ${esc(n.label)}.</p>${n.html}</section>`).join("") +
    `<p class="small muted">Yellow text <span class="ph">[like this]</span> is a blank to fill in.</p>`;

  const defaults = Math.max(0, r.total - r.given);
  const count = notices.length === 1 ? "One Grant Notice covers every market." : `${notices.length} Grant Notices, because the award or country terms differ.`;
  document.getElementById("ctnote").textContent = `Draft, not legal advice · ${defaults} decisions use standard terms · ${draft.querySelectorAll(".ph").length} highlighted fields to fill in · ${count} Print this page for the full set.`;

  const target = getParam("go", "");
  const el = target && document.getElementById(target);
  if (el) el.scrollIntoView();
}
init();
