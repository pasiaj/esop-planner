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
function plainSummary(ch) {
  const I = ch.instrument;
  const what = { options: "options: the right to buy company shares later at a fixed price", units: "units: a cash payment that follows the growth of the company share value, with no shares involved", purchase: "an offer to buy real company shares at today's price", restricted: "real company shares that you earn by staying" }[I];
  const when = { exit: "when the company is sold or listed", windows: "when the company is sold or listed, or in a window the Board opens", free: "whenever you ask, once the award is earned" }[ch.when || "windows"];
  const keep = (ch.keep || "keep") === "keep" ? "If you leave in good standing you keep what you have earned" : "If you leave in good standing the company buys back what you have earned";
  const cause = { all: "If you are dismissed for serious misconduct you lose the whole award", unearned: "If you are dismissed for serious misconduct you lose only what you have not yet earned", fraud: "If you are dismissed for serious misconduct you lose what is unearned, and what is earned only if the misconduct is fraud, theft or a breach of confidentiality" }[ch.cause || "all"];
  const cash = (I === "purchase" || I === "restricted") ? "" : ` You turn it into value ${when}.`;
  return `You receive ${what}. ${vestPhrase(ch)}.${cash} ${keep}. ${cause}.`;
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
  const I = ch.instrument, s = vestSchedule(ch), q = [];
  q.push(["What am I actually getting?", plainSummary(ch).split(". ")[0] + "."]);
  q.push(["When do I earn it?", vestPhrase(ch) + "."]);
  q.push(["Do I need to pay anything when I leave?", I === "options" ? "No. You do not have to exercise when you leave. Earned options stay " + ((ch.keep || "keep") === "keep" ? "alive until an exit or a window." : "with you only until the company buys them back at fair value.") : I === "units" ? "No. Nothing is payable by you at any time; the company pays you." : "You have already paid, if you bought shares; otherwise nothing is payable."]);
  q.push(["What if I leave normally?", (ch.keep || "keep") === "keep" ? "You are a good leaver. You keep what has vested and lose what has not." : "You are a good leaver. The company buys back what has vested, at fair value, and you lose what has not vested."]);
  q.push(["What if I am dismissed for serious misconduct?", { all: "That is a bad-leaver case: the whole award ends.", unearned: "You lose the unearned part; what you earned stays yours.", fraud: "You lose the unearned part. Earned awards are lost only for fraud-type conduct." }[ch.cause || "all"] + " In some countries a court may reduce this; see the country schedule."]);
  q.push(["When do I actually get money or shares?", I === "purchase" || I === "restricted" ? "You already hold the shares; selling them follows the company's articles and any shareholders' agreement." : "Usually " + ({ exit: "when the company is sold or listed.", windows: "when the company is sold or listed, or in a window the Board opens.", free: "whenever you ask, once the award is earned." }[ch.when || "windows"])]);
  q.push(["Will I need my own cash?", I === "options" ? ((ch.paying || "deduct") === "deduct" ? "No. The price and tax come out of the proceeds." : "Yes. You pay the exercise price in cash when you exercise.") : I === "units" ? "No." : I === "purchase" ? "Yes. You pay the full price to buy the shares." : "No payment, but tax may be due on shares you receive."]);
  q.push(["How does tax work?", "In most countries tax arises when value is paid or realised, not when the award is granted. " + ((ch.tax || "employee") === "employee" ? "Tax is yours; the company withholds where the law requires and does not top it up." : "The company pays the tax on top (a gross-up).") + " The exact answer depends on your country and on whether you moved during vesting."]);
  return q;
}

/* ---------- render ---------- */
function render() {
  const { ch, given, total } = loadChoices();
  document.getElementById("head").innerHTML = siteHeader("explainer.html");
  const full = {}; for (const m of Object.keys(JUR)) full[m] = assess(ch, m);
  const clauses = CLAUSES.map(([id, title]) => ({ id, title, html: compose(ch)[id], num: title.split(".")[0], name: title.replace(/^\d+\.\s*/, "") }));
  const countryOn = { fi: ch.gateFI === "yes", cn: ch.gateCN === "yes" };

  const hero = `
    <section class="hero" id="top">
      <div class="card big">
        <div class="kicker">Start here</div>
        <h1 class="page">How to read your equity plan</h1>
        <p class="lead">A plain-English guide to the contract you built. For each clause: what it says, why it is there, and what it means for the employee and for the company.</p>
        <div class="callout"><b>In plain English.</b> ${esc(plainSummary(ch))}</div>
      </div>
      <div class="card"><h3 style="margin:0 0 10px;font-size:1rem">Quick glossary</h3><div class="gloss">${glossary(ch).map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div></div>
    </section>
    ${sourceBanner(given, total)}
    <section><h2 style="margin:0 0 4px">Which route are you on?</h2><p class="muted" style="margin:0">The same economic story, but not always the same legal tool in every country.</p>
      <div class="route-grid">
        ${[["hk", "Hong Kong", "General terms", ""], ["fi", "Finland", countryOn.fi ? "General terms plus Finland schedule" : "General terms", ""], ["cn", "China", countryOn.cn ? "General terms plus China schedule" : "General terms", ""]].map(([m, n, t]) => `<div class="route"><b>${n}: ${esc(ch.instrument === "options" && m === "cn" && !(countryOn.cn && ch.cnUnits === "yes") ? "options (not workable in China)" : ch.instrument === "units" || (m === "cn" && countryOn.cn && ch.cnUnits === "yes") ? "cash-settled units" : labelOf(ch, "instrument").toLowerCase())}</b><span>${t}. Compatibility score ${full[m].score === null ? "n/a" : full[m].score} (${full[m].label.toLowerCase()}).</span></div>`).join("")}
      </div></section>`;

  const sections = clauses.map(c => {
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
  const sch = vestSchedule(ch), units = 1600;
  let example = `<section class="section" id="example"><div class="kicker">Employee view</div><h2>Example vesting timeline</h2>`;
  if (sch.kind === "schedule") {
    const pts = [0, 12, 18, 24, 30, 36, 48].filter(m => m <= sch.months);
    example += `<p class="muted">A grant of ${units.toLocaleString("en-US")} units under your vesting answers.</p>
      <div class="timeline">${pts.map(m => `<div class="tp"><b>${m === 0 ? "Grant" : m + " months"}</b><span>${Math.round(vestedFraction(sch, m) * 1000) / 10}%</span></div>`).join("")}</div>
      <div class="card" style="margin-top:12px"><span class="tag">Worked example</span><table class="t"><thead><tr><th>Service</th><th>Vested</th><th>Units</th></tr></thead><tbody>${pts.map(m => `<tr><td>${m === 0 ? "Grant date" : m + " months"}</td><td>${Math.round(vestedFraction(sch, m) * 1000) / 10}%</td><td>${Math.round(units * vestedFraction(sch, m)).toLocaleString("en-US")}</td></tr>`).join("")}</tbody></table></div>`;
  } else example += `<p class="muted">${sch.kind === "owned" ? "Bought shares are owned from the start, so there is no vesting schedule." : "Vesting follows milestones, so there is no time-based schedule to show."}</p>`;
  example += `</section>`;

  const faqHtml = `<section class="section faq" id="faq"><div class="kicker">Employee view</div><h2>Quick answers</h2>${faq(ch).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
    <div class="footnote">This guide simplifies the contract for readability. If there is ever a conflict, the contract text and the relevant country schedule control. It is a draft for counsel review, not legal advice.</div></section>`;

  document.getElementById("main").innerHTML = hero + sections + grantSection + example + faqHtml;
  document.getElementById("nav").innerHTML = [["top", "Start here"]].concat(clauses.map(c => ["c-" + c.id, c.num + ". " + c.name]), [["grant-notice", "What you actually sign"], ["example", "Vesting example"], ["faq", "Quick answers"]]).map(([id, t]) => `<a class="nav" href="#${id}" data-id="${id}">${esc(t)}</a>`).join("");
  bindSourceBanner();
  // keep the builder's state in the URL when navigating in-page: use scrolling instead of changing the hash
  document.querySelectorAll("a.nav").forEach(a => a.onclick = e => { e.preventDefault(); const el = document.getElementById(a.dataset.id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
  const go = getParam("go", ""); if (go) { const t = document.getElementById(go); if (t) setTimeout(() => t.scrollIntoView({ block: "start" }), 50); }
  if ("IntersectionObserver" in window) {
    const links = [...document.querySelectorAll("a.nav")];
    const io = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (v) links.forEach(l => l.classList.toggle("active", l.dataset.id === v.target.id)); }, { rootMargin: "-20% 0px -65% 0px", threshold: [.1, .25, .5] });
    document.querySelectorAll("#main > section, #main section.section").forEach(s => s.id && io.observe(s));
  }
}
render();
