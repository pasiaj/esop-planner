"use strict";
/* Explainer 1: every clause of the generated contract, next to the reason for it. */

/* Why the clause exists: one or two plain sentences per clause (the choice-specific parts come from the answers). */
const CLAUSE_WHY = {
  def: ["Definitions fix what the words in the rest of the contract mean, above all what the award is, what price it is measured from and what counts as an exit.", "Everything later refers back to these terms, so ambiguity here becomes a dispute later."],
  grant: ["This is the promise itself: what the employee receives, how many, and that it is personal.", "It also says what the award is not: not a share and not a vote until shares exist."],
  vest: ["Vesting ties the award to staying. It is the clause that turns a gift into a long-term incentive.", "It also says what happens to unearned awards at an exit."],
  pay: ["This clause says when value can actually be turned into money or shares, and when an unused award lapses.", "It is the clause that decides how long an employee waits."],
  settle: ["This explains how the value reaches the employee, and who funds the price and the tax.", "Settlement mechanics are where an award most often turns out to be less useful than it looked."],
  leave: ["This is the fairness clause: what an employee keeps when they leave, what they lose when they are dismissed for serious misconduct, and what happens on death.", "It is also the clause most likely to be tested in a dispute."],
  tax: ["Tax is the employee's, and the contract says so. It also says what the company will and will not do about it.", "This protects the company from becoming everyone's tax guarantor."],
  wages: ["This keeps the award out of salary-based calculations such as severance, notice pay and social insurance.", "It also avoids any promise of continued employment."],
  law: ["A cross-border plan needs one legal home. This clause picks it, and says where disputes go.", "Local mandatory rules cannot be contracted away, so the clause has to coexist with them."],
  changes: ["Plans last for years. This clause says who can change the contract and under what limits.", "It protects both sides from surprise: the company from a plan it cannot adjust, the employee from terms cut after the fact."],
  fi: ["A schedule for staff of the Finnish subsidiary. Where it differs from the general terms it prevails for them.", "It exists so Finnish tax, employment law and court rules are handled where they bite, without rewriting the whole contract."],
  cn: ["A schedule for staff of the PRC subsidiary. Where it differs from the general terms it prevails for them.", "It exists because PRC foreign-exchange, tax and labour rules decide how an award can lawfully be delivered and enforced."]
};
const WHY_STATIC = {
  wages: { emp: ["The grant is honest that it is an incentive, not salary that is already earned.", "You are not told you will keep your job because of it."], co: ["Awards do not inflate severance, notice pay or social insurance by default.", "Normal employment-law flexibility stays intact."], trade: ["Employees should value the award as upside, not as guaranteed pay."] }
};
/* The main drawback of each answer. Terms without an entry fall back to "fits best when". */
const TRADE = {
  "instrument.options": "Real shares can mean tax before any cash arrives, and a shareholder register to keep.",
  "instrument.units": "No ownership and no votes; the payout rests on the company's promise to pay.",
  "instrument.purchase": "The employee puts their own money at risk, and there is no vesting to keep them.",
  "instrument.restricted": "Tax can fall due on shares received before any cash does.",
  "price.fmv": "No head start: only growth after the grant counts.",
  "price.zero": "Much more costly to the company, so fewer awards for the same budget.",
  "price.discount": "Costs more than today's value and may be taxed as a benefit.",
  "vlen.y4": "A long wait before the full award is earned.", "vlen.y3": "Weaker retention.", "vlen.milestones": "Needs clear targets; vague targets cause disputes.",
  "cliff.cliff": "Leaving in the first year means nothing is earned.", "cliff.none": "A short stay still earns a little, so retention is weaker.",
  "vfreq.quarterly": "More steps to track than yearly vesting.", "vfreq.monthly": "Many installments to track.", "vfreq.annual": "Big steps: leaving just before an anniversary costs a lot.",
  "when.exit": "No way to cash in before an exit.", "when.windows": "Needs a valuation and cash at each window.", "when.free": "Hardest to manage: constant valuations and cash outflow.",
  "exit.sale_ipo": "More events count, including a listing where shares may not be easy to sell.", "exit.sale": "A listing alone does not pay out.", "exit.full": "Partial sales never pay out.",
  "unearned.continue": "Staff must stay with the buyer to finish earning.", "unearned.accelerate": "Buyers may dislike it, since staff can leave right after.", "unearned.board": "The outcome is uncertain until the exit.",
  "expiry.y10": "A long time for the company to carry open claims.", "expiry.y5": "Earned value can be lost if an exit takes longer.", "expiry.exit": "Claims can stay open indefinitely.",
  "paying.deduct": "A more complex settlement at an exit.", "paying.cash": "Needs the employee's own cash, and the risk is theirs.",
  "timing.proportional": "The payout waits for the buyer's payments.", "timing.lump": "The company may pay money it has not yet received.",
  "keep.keep": "Former staff stay on the books for years.", "keep.buyback": "The company needs cash at every departure.",
  "cause.all": "The hardest term to enforce: courts in some countries refuse to take earned awards away.", "cause.unearned": "A weaker deterrent.", "cause.fraud": "Needs a clear line between fraud-type conduct and other misconduct.",
  "causedef.list": "May not match local dismissal law exactly.", "causedef.law": "The standard varies by country.",
  "death.estate": "Awards stay on the books after death.", "death.lapse": "The family receives nothing.", "death.board": "Uncertain for the family.",
  "tax.employee": "The employee carries the tax risk and may owe tax before cash arrives unless tax is withheld.", "tax.company": "Costs the company much more: it pays tax on the tax.",
  "law.hkcourts": "Local courts may still hear the employee's claims.", "law.hkarb": "Private proceedings with fewer routes of appeal.", "law.local": "Many legal systems for the company to deal with.",
  "changes.consent": "Hard to change one plan for everyone.", "changes.law": "Employees must trust the company's reading of what the law requires.",
  "changes.majorityAwards": "A change can be forced on people who voted against it.", "changes.majorityPeople": "A change can be forced on people who voted against it."
};

/* Explanations for the clauses and options added by the gap research (gaps.js). */
if (typeof GAP_WHY !== "undefined") Object.assign(CLAUSE_WHY, GAP_WHY);
if (typeof GAP_TRADE !== "undefined") Object.assign(TRADE, GAP_TRADE);

const optOf = (ch, id) => { const d = byId(id); return d && ch[id] !== undefined ? d.opts[ch[id]] : null; };
const labelOf = (ch, id) => { const o = optOf(ch, id); return o ? o.label : ""; };
const li = arr => arr.length ? `<ul>${arr.map(x => `<li>${x}</li>`).join("")}</ul>` : "<p class=\"muted small\">Nothing specific.</p>";

/* The three boxes for a clause, from the answers that shape it. */
function boxesFor(clauseId, ch) {
  if (WHY_STATIC[clauseId] && !DECISIONS.some(d => d.by.includes(clauseId))) { const s = WHY_STATIC[clauseId]; return { emp: s.emp.map(esc), co: s.co.map(esc), trade: s.trade.map(esc), chosen: [] }; }
  const emp = [], co = [], trade = [], chosen = [];
  for (const d of DECISIONS) {
    if (!d.by.includes(clauseId) || ch[d.id] === undefined) continue;
    const o = d.opts[ch[d.id]]; if (!o) continue;
    const num = DECISIONS.indexOf(d) + 1;
    chosen.push({ id: d.id, num, title: val(d.title, ch), label: o.label });
    if (d.term) { const t = d.term; if (ch[d.id] === "yes") { emp.push(`<b>${esc(t.label)}.</b> ${esc(t.benefit)}`); co.push(`<b>${esc(t.label)}.</b> ${esc(t.cost)}`); trade.push(`<b>${esc(t.label)}.</b> ${esc(t.kind === "tax" ? t.save.cond : "Does not change the general terms for staff elsewhere.")}`); } continue; }
    if (d.gate) continue;
    emp.push(`<b>${esc(o.label)}.</b> ${esc(val(o.emp, ch))}`);
    co.push(`<b>${esc(o.label)}.</b> ${esc(val(o.co, ch))}`);
    trade.push(`<b>${esc(o.label)}.</b> ${esc(TRADE[d.id + "." + ch[d.id]] || "Fits best when: " + val(o.best, ch))}`);
  }
  return { emp: emp.slice(0, 4), co: co.slice(0, 4), trade: trade.slice(0, 4), chosen };
}

/* ---------- plain-English pieces from the answers ---------- */
function employeeQuestions(ch) {
  const instrument = ch.instrument;
  const award = {
    options: "You receive options. Each gives you the right to buy a share at the exercise price.",
    units: "You receive cash-settled units. The plan uses the share value to calculate what you may be paid.",
    purchase: "You receive an offer to buy company shares at the subscription price.",
    restricted: "You receive shares at no purchase price, subject to the plan’s vesting and forfeiture rules."
  }[instrument];
  const timing = {
    exit: "at a liquidity event defined in the plan",
    windows: "at a liquidity event defined in the plan or during a window the Board opens",
    free: "once the award is earned, by written request"
  }[ch.when || "windows"];
  const realise = {
    options: `You can exercise earned options ${timing}. Exercise and selling shares can happen at different times.`,
    units: `Earned units are payable ${timing}, subject to the plan’s payment terms.`,
    purchase: "You own the shares when you buy them. A sale follows the company’s transfer rules.",
    restricted: "You can sell vested shares as the company’s transfer rules allow."
  }[instrument];
  const leaver = instrument === "purchase"
    ? "The company may buy back your shares. The price depends on why you leave."
    : ch.keep === "buyback"
      ? "If you leave for a reason other than Cause, the company buys back earned awards at fair value under the plan. Unearned awards lapse."
      : "If you leave for a reason other than Cause, you keep what you earned. Unearned awards lapse.";
  return [
    ["What am I receiving?", award, "c-grant", "Awards and Grant Notices"],
    ["When do I earn it?", vestPhrase(ch) + ".", "c-vest", "Vesting terms"],
    ["When can I turn it into shares or cash?", realise, "c-pay", "Exercise or payment terms"],
    ["What happens if I leave?", leaver, "c-leave", "Leaver terms"]
  ];
}
function glossary(ch) {
  const g = [];
  const I = ch.instrument;
  if (I === "options") g.push(["Option", "The right to buy one company share later at a fixed price (the exercise price)."]);
  if (I === "units") g.push(["Unit", "A notional unit that tracks one company share. It pays cash for the growth in value; it is not a share."]);
  if (I === "purchase") g.push(["Subscription price", "The price you pay to buy a share. It is the share's fair market value on the day."]);
  if (I === "restricted") g.push(["Restricted share", "A real share you receive for free and earn over time. If you leave early the unearned part goes back."]);
  g.push(["Fair market value (FMV)", "What a willing buyer would pay for one share, set by the Board, normally on an independent valuation."]);
  g.push(["Liquidity event", { sale_ipo: "A sale of the company or its assets, a merger, or a stock-market listing.", sale: "A sale of the company or its assets, or a merger. A listing alone does not count.", full: "A sale of all the shares to a single buyer." }[ch.exit || "sale_ipo"]]);
  g.push(["Good leaver / bad leaver", "A good leaver is anyone who leaves for any reason except Cause. A bad leaver is someone whose employment ends for Cause."]);
  g.push(["Cause", (ch.causedef || "list") === "list" ? "Fraud, theft, serious dishonesty, a serious crime, serious or repeated breach of duty, or serious breach of confidentiality." : "Whatever the employment law of your country treats as grounds for dismissal without notice."]);
  return g;
}
function faq(ch) {
  const upfront = {
    options: pricing(ch).zero ? "There is no exercise price. Tax may still be due."
      : ch.paying === "cash" ? "You generally pay the exercise price when you exercise. Check the settlement clause for exceptions."
      : "The plan covers the exercise price through settlement. Tax can still be due.",
    units: "You do not pay an exercise price. Any strike value reduces the payout.",
    purchase: "You pay the subscription price to buy the shares.",
    restricted: "There is no purchase price. Tax may still arise on the shares."
  }[ch.instrument];
  const cause = ch.instrument === "purchase"
    ? "The company may buy back your shares at the lower of their cost and fair market value."
    : {
      all: "Under the group terms, all awards lapse on dismissal for Cause.",
      unearned: "Under the group terms, you keep earned awards and lose unearned awards.",
      fraud: "Under the group terms, unearned awards lapse. Earned awards also lapse for fraud, theft or serious breach of confidentiality."
    }[ch.cause || "all"];
  return [
    ["Will I need my own cash?", upfront],
    ["What if I am dismissed for Cause?", cause + " Check the country schedule that applies to you."],
    ["Who pays tax on my award?", ch.tax === "company"
      ? "The group terms provide a tax gross-up. Check the tax clause and your country schedule for how it works."
      : "Under the group terms you bear the tax. The company withholds where required. The timing depends on your award and circumstances."]
  ];
}

/* The Definitions clause is a list of lines of the form: "Term" means ... Split it into pairs so it can be shown compactly. */
function definitionItems(html) {
  return html.split("<br>").map(line => line.trim()).filter(Boolean).map(line => {
    const m = line.match(/^(?:<b>)?"([^"]+)"(?:<\/b>)?\s+(means[\s\S]*)$/);
    return m ? { term: m[1], text: m[2] } : { term: "", text: line };
  });
}

const sectionLink = (id, label, cls = "") =>
  `<a class="${cls}" href="${linkWith("explainer.html", { go: id })}" data-explainer-section="${id}">${esc(label)}</a>`;

/* ---------- render ---------- */
function render() {
  const { ch, given, total } = loadChoices();
  const award = awardForMarket(ch, state.view);
  const picker = `<label class="lbl2" for="explainer-market">Market</label><select id="explainer-market">${Object.entries(JUR).map(([id, name]) =>
    `<option value="${id}"${state.view === id ? " selected" : ""}>${esc(name)}</option>`
  ).join("")}</select>`;
  document.getElementById("head").innerHTML = siteHeader("explainer.html", picker);
  document.getElementById("explainer-market").onchange = e => { setParam("v", e.target.value); location.reload(); };
  const text = compose(ch);
  const clauses = CLAUSES.map(([id, title]) => ({ id, html: text[id], num: title.split(".")[0], name: title.replace(/^\d+\.\s*/, "") }));

  const hero = `
    <section class="explainer-overview" id="top" aria-labelledby="award-questions-title">
      <h1 class="page" id="award-questions-title">Understand your award</h1>
      <p class="lead">Start with what the plan offers, when you earn it and what happens if you leave.</p>
      <div class="explainer-questions">
        ${(award.needsUnitTerms ? [["What am I receiving?", "The PRC employer would pay cash-settled units. The China schedule still needs vesting, payment, expiry and leaver terms.", "c-cn", "China schedule"]] : employeeQuestions(award)).map(([question, answer, id, label]) => `<article class="card">
          <h2>${esc(question)}</h2><p>${esc(answer)}</p>${sectionLink(id, label)}
        </article>`).join("")}
      </div>
      <p class="explainer-source">This guide shows the draft for ${esc(JUR[state.view])}. Check the applicable schedule and Grant Notice.
        ${given < total ? `The draft uses standard terms for ${total - given} unanswered choices.` : ""}
        <a href="${pageHref("contract.html")}">Read the draft contract</a>.</p>
    </section>
    <section class="section faq explainer-reference" id="faq" aria-labelledby="more-answers-title">
      <h2 id="more-answers-title">Cash, tax and dismissal</h2>
      ${(award.needsUnitTerms ? [] : faq(award)).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
      <details id="glossary"><summary>Glossary</summary><dl class="explainer-glossary">${glossary(award).map(([term, meaning]) => `<div><dt>${esc(term)}</dt><dd>${esc(meaning)}</dd></div>`).join("")}</dl></details>
    </section>`;

  const sections = clauses.map(c => {
    if (c.id === "def") {
      const items = definitionItems(c.html);
      return `<section class="section" id="c-${c.id}">
        <div class="kicker">Clause ${c.num}</div><h2>${esc(c.name)}</h2>
        <p class="muted explainer-def-why">${esc(CLAUSE_WHY.def[0])}</p>
        <details class="explainer-defs-box"><summary>Show the ${items.length} definitions</summary>
          <dl class="explainer-defs">${items.map(i => `<div>${i.term ? `<dt>${esc(i.term)}</dt>` : ""}<dd>${i.text}</dd></div>`).join("")}</dl></details>
      </section>`;
    }
    const b = boxesFor(c.id, ch), why = CLAUSE_WHY[c.id] || ["This clause is part of the contract you built."];
    return `<section class="section" id="c-${c.id}">
      <div class="kicker">Clause ${c.num}</div><h2>${esc(c.name)}</h2>
      <div class="row">
        <article class="card"><span class="tag">Contract text</span><blockquote>${c.html}</blockquote>
          ${b.chosen.length ? `<div class="chosen">Shaped by: ${b.chosen.map(x => `<a href="${pageHref("index.html").replace(/#.*/, "")}${location.hash}" title="Open the builder">Decision ${x.num}</a> ${esc(x.label)}`).join(" · ")}</div>` : ""}</article>
        <article class="card"><span class="tag teal">Why this exists</span><p style="margin:10px 0 0">${why.map(esc).join(" ")}</p>
          <div class="boxes"><div class="box emp"><h4>For the employee</h4>${li(b.emp)}</div><div class="box co"><h4>For the company</h4>${li(b.co)}</div><div class="box trade"><h4>Main tradeoff</h4>${li(b.trade)}</div></div></article>
      </div></section>`;
  }).join("");

  const FIELD_WHY = {
    "Participant": "Awards are personal, so the notice names the one person who holds it.",
    "Employing company": "Decides who withholds tax and pays, and which local rules apply.",
    "Country of work": "Decides which Country Schedule, if any, is attached, so local rules sit in one place.",
    "Award": "Which kind of award this is: options, cash units, a share offer or restricted shares.",
    "Number": "The size of the grant. The one number that always differs between people.",
    "Grant Date": "Fixes the price date and the start of the award's life.",
    "Vesting Start Date": "When the earning clock starts: usually the Grant Date, sometimes the first day of work.",
    "Subscription Date": "The day the price for buying shares is fixed.",
    "Exercise Price": "The price the gain is measured from, fixed on the Grant Date.",
    "Strike Value": "The price the cash payout is measured from, fixed on the Grant Date.",
    "Subscription Price": "What the employee pays per share.",
    "Valuation relied on": "A record of how fair value was set, which tax authorities may ask for.",
    "Vesting": "Restates the schedule in words, so the employee sees it without opening the Plan.",
    "Expiry": "The last day the award can be used, written as a date the employee can diarise."
  };
  const gn = composeGrantNotice(ch);
  const grantSection = `<section class="section" id="grant-notice"><div class="kicker">Paperwork</div><h2>What you actually sign</h2>
    <p class="muted" style="max-width:75ch">The plan rules are written once and reused. Each employee receives only a short Grant Notice that holds what is personal to them and points to the Plan for everything else, so nothing has to be redrafted per hire.</p>
    <div class="row"><article class="card"><span class="tag">Grant Notice template</span>${grantNoticeHtml(ch)}</article>
      <article class="card"><span class="tag teal">Why each line is there</span>
        <table class="t"><thead><tr><th>Line</th><th>Why</th></tr></thead><tbody>${gn.rows.map(([k]) => `<tr><td>${esc(k)}</td><td>${esc(FIELD_WHY[k] || "Personal to this grant.")}</td></tr>`).join("")}<tr><td>Key terms box</td><td>Puts the harshest terms (leaving, Cause, Board powers, changes, tax, forum) where the employee cannot miss them. A signature on terms buried in a long plan is weak evidence of agreement.</td></tr><tr><td>Acceptance</td><td>Records how and when the employee agreed, and that they received the Plan in time.</td></tr></tbody></table>
        <div class="boxes"><div class="box emp"><h4>For the employee</h4>${li(["The personal facts are on one page: is the name right, the number, the dates, the price?", "The key terms are in plain words."])}</div><div class="box co"><h4>For the company</h4>${li(["No contract rewriting per hire: fill in a few fields and send.", "One plan to amend, one set of terms to defend."])}</div><div class="box trade"><h4>Main tradeoff</h4>${li(["The employee reads two or three short documents together (Notice, Plan, Country Schedule), so the Notice must attach or link them clearly."])}</div></div></article></div></section>`;
  const sch = award.needsUnitTerms ? { kind: "unresolved" } : vestSchedule(award), units = 1600;
  let example = `<section class="section" id="example"><div class="kicker">Employee view</div><h2>Example vesting timeline</h2>`;
  if (sch.kind === "schedule") {
    const pts = [0, 12, 18, 24, 30, 36, 48].filter(m => m <= sch.months);
    example += `<p class="muted">A grant of ${units.toLocaleString("en-US")} units under your vesting answers.</p>
      <div class="timeline">${pts.map(m => `<div class="tp"><b>${m === 0 ? "Grant" : m + " months"}</b><span>${Math.round(vestedFraction(sch, m) * 1000) / 10}%</span></div>`).join("")}</div>
      <div class="card" style="margin-top:12px"><span class="tag">Worked example</span><table class="t"><thead><tr><th>Service</th><th>Vested</th><th>Units</th></tr></thead><tbody>${pts.map(m => `<tr><td>${m === 0 ? "Grant date" : m + " months"}</td><td>${Math.round(vestedFraction(sch, m) * 1000) / 10}%</td><td>${Math.round(units * vestedFraction(sch, m)).toLocaleString("en-US")}</td></tr>`).join("")}</tbody></table></div>`;
  } else example += `<p class="muted">${sch.kind === "owned" ? "Bought shares are owned from the start, so there is no vesting schedule." : sch.kind === "unresolved" ? "The China schedule still needs vesting terms." : "Vesting follows milestones, so there is no time-based schedule to show."}</p>`;
  example += `</section>`;

  const clauseGuide = `<section class="section explainer-reference" id="clauses"><h2>Read the plan clause by clause</h2>
    <p class="muted">Review the wording, the reason for each clause and how the draft affects both sides.</p></section>`;
  document.getElementById("main").innerHTML = hero + example + clauseGuide + sections + grantSection;
  document.getElementById("nav").innerHTML = [
    ["top", "Your award"], ["faq", "Cash, tax and dismissal"], ["example", "Vesting example"]
  ].map(([id, label]) => sectionLink(id, label, "nav")).join("") +
    `<details class="explainer-clause-links"><summary>Clauses</summary>${clauses.map(c => sectionLink("c-" + c.id, c.num + ". " + c.name, "nav")).join("")}</details>` +
    sectionLink("grant-notice", "What you sign", "nav");
  // Keep the plan in the fragment while jumping within the current page.
  document.querySelectorAll("[data-explainer-section]").forEach(a => a.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(a.dataset.explainerSection);
    if (!target) return;
    e.preventDefault();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  });
  const go = getParam("go", ""); if (go) { const t = document.getElementById(go); if (t) setTimeout(() => t.scrollIntoView({ block: "start" }), 50); }
  if ("IntersectionObserver" in window) {
    const links = [...document.querySelectorAll("a.nav")];
    const io = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (v) links.forEach(l => l.classList.toggle("active", l.dataset.explainerSection === v.target.id)); }, { rootMargin: "-20% 0px -65% 0px", threshold: [.1, .25, .5] });
    document.querySelectorAll("#main > section, #main section.section").forEach(s => s.id && io.observe(s));
  }
}
render();
