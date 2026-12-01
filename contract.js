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

/* The body of a clause. A country schedule is a list of rules separated by line breaks: give each its own paragraph,
   with the lettered rules indented, so the schedule reads airily. Other clauses stay as one paragraph. */
function clauseBody(id, html) {
  if (id !== "fi" && id !== "cn") return `<p>${html}</p>`;
  return html.split("<br>").map(part => `<p class="cs${/^\([a-z]\)\s/.test(part) ? " item" : ""}">${part}</p>`).join("");
}

/* Whether the answers behind a clause are all standard, or at least one differs from the standard answer. */
function clauseStatus(ch, id) {
  for (const d of DECISIONS) {
    if (!d.by.includes(id) || d.skip(ch)) continue;
    if (d.noStd ? state.choice[d.id] !== undefined : ch[d.id] !== d.std(ch)) return "modified";
  }
  return "standard";
}

function init() {
  const r = loadChoices(), ch = r.ch, t = compose(ch);
  document.getElementById("head").innerHTML = siteHeader("contract.html");

  const rows = CLAUSES.map(([id, title]) => ({ id, title, html: t[id], status: clauseStatus(ch, id) }));
  const notices = grantNotices(ch);
  const draft = document.getElementById("contract");
  draft.innerHTML =
    `<section id="plan-rules"><h1>Equity plan rules</h1>` +
    rows.map(c => `<section class="ctc ${c.status}" id="c-${c.id}" title="${c.status === "modified" ? "Differs from the standard terms" : "Standard terms"}"><h3>${esc(c.title)}</h3>${clauseBody(c.id, c.html)}</section>`).join("") +
    `</section>` +
    notices.map((n, i) => `<hr class="ct-divider${i ? " minor" : ""}"><section id="grant-notice${i ? "-" + (i + 1) : ""}"><h2 class="part2">Grant Notice: ${esc(n.label)}</h2>` +
      `${n.html}</section>`).join("");

  const defaults = Math.max(0, r.total - r.given);
  const count = notices.length === 1 ? "One Grant Notice covers every market." : `${notices.length} Grant Notices, because the award or country terms differ.`;
  document.getElementById("ctnote").textContent = `Draft, not legal advice · ${defaults} decisions use standard terms · ${draft.querySelectorAll(".ph").length} yellow fields to fill in · ${count} The bar on the right of a clause is grey where the terms are standard and green where your choices change them; it does not print.`;

  const target = getParam("go", "");
  const el = target && document.getElementById(target);
  if (el) el.scrollIntoView();
}
init();
