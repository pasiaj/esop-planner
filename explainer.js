"use strict";
/* Explainer 1: every clause of the generated contract, next to the reason for it. */

/* Why the clause exists: one or two plain sentences per clause (the choice-specific parts come from the answers). */
const CLAUSE_WHY = {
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

// Plain-words summaries of the Definitions clause. Review them whenever that clause changes.
function keyDefinitions(ch) {
  const price = pricing(ch);
  const items = [["Fair market value (FMV)", "The Board sets a share’s fair value in good faith, using advice from an independent valuer."]];
  if (price.term) {
    const date = ch.instrument === "purchase" ? "subscription date" : "grant date";
    const value = ch.price === "discount" ? `A discount to the share’s fair market value on the ${date}. The draft still needs the discount percentage.` : `The share’s fair market value on the ${date}.`;
    items.push([price.term, price.zero ? "The draft sets this at zero." : value]);
  }
  if (ch.exit) {
    const sale = "A sale of more than half the shares or substantially all the company’s assets. A merger counts if existing shareholders are left with half the votes or less.";
    items.push(["Liquidity Event", {
      sale_ipo: sale + " An IPO or direct listing also counts.",
      sale,
      full: "A sale of all the shares to one buyer."
    }[ch.exit]]);
  }
  return items;
}

const sectionLink = (id, label, cls = "") =>
  `<a class="${cls}" href="${linkWith("explainer.html", { go: id })}" data-explainer-section="${id}">${esc(label)}</a>`;

/* ---------- render ---------- */
function render() {
  const { ch } = loadChoices();
  document.getElementById("head").innerHTML = siteHeader("explainer.html");
  const text = compose(ch);
  const clauses = CLAUSES.map(([id, title]) => ({ id, html: text[id], num: title.split(".")[0], name: title.replace(/^\d+\.\s*/, "") }));

  const overview = `<header id="top">
    <h1 class="page">Understand the contract terms</h1>
    <p class="lead">Read each clause and see what it changes for employees and the company.</p>
    <p class="explainer-reference-link"><a href="${pageHref("contract.html")}">Read the full draft contract</a> <a href="${pageHref("outcome.html")}">How it applies to me</a></p>
  </header>`;

  const sections = clauses.map(c => {
    if (c.id === "def") {
      return `<section class="section explainer-definitions" id="c-${c.id}">
        <div class="kicker">Clause ${c.num}</div><h2>${esc(c.name)}</h2>
        <dl class="explainer-defs">${keyDefinitions(ch).map(([term, meaning]) => `<div><dt>${esc(term)}</dt><dd>${esc(meaning)}</dd></div>`).join("")}</dl>
        <a href="${linkWith("contract.html", { go: "c-def" })}">Read all definitions in the contract</a>
      </section>`;
    }
    const b = boxesFor(c.id, ch), why = CLAUSE_WHY[c.id] || ["This clause is part of the contract you built."];
    return `<section class="section" id="c-${c.id}">
      <div class="kicker">Clause ${c.num}</div><h2>${esc(c.name)}</h2>
      <div class="row">
        <article class="card"><span class="tag">Contract text</span><blockquote>${c.html}</blockquote>
          ${b.chosen.length ? `<div class="chosen">Shaped by: ${b.chosen.map(x => `<a href="${pageHref("builder.html").replace(/#.*/, "")}${location.hash}" title="Open the builder">Decision ${x.num}</a> ${esc(x.label)}`).join(" · ")}</div>` : ""}</article>
        <article class="card"><span class="tag teal">Why this exists</span><p style="margin:10px 0 0">${why.map(esc).join(" ")}</p>
          <div class="boxes"><div class="box emp"><h4>For the employee</h4>${li(b.emp)}</div><div class="box co"><h4>For the company</h4>${li(b.co)}</div><div class="box trade"><h4>Main tradeoff</h4>${li(b.trade)}</div></div></article>
      </div></section>`;
  }).join("");

  const FIELD_WHY = {
    "Participant": "Awards are personal, so the notice names the one person who holds it.",
    "Employing company": "Decides who withholds tax and pays, and which local rules apply.",
    "Country of work": "Shows where the participant works.",
    "Country Schedule": "Names the schedule, if any, that applies to this participant, so local rules sit in one place.",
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
  document.getElementById("main").innerHTML = overview + sections + grantSection;
  document.getElementById("nav").innerHTML =
    clauses.map(c => sectionLink("c-" + c.id, c.num + ". " + c.name, "nav")).join("") +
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
  const go = getParam("go", "");
  // Older links to the employee guide should still reach the relocated sections.
  if (["faq", "glossary", "example"].includes(go)) {
    location.replace(linkWith("outcome.html", { go }));
    return;
  }
  const target = document.getElementById(go);
  if (target) setTimeout(() => target.scrollIntoView({ block: "start" }), 50);
  if ("IntersectionObserver" in window) {
    const links = [...document.querySelectorAll("a.nav")];
    const io = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (v) links.forEach(l => l.classList.toggle("active", l.dataset.explainerSection === v.target.id)); }, { rootMargin: "-20% 0px -65% 0px", threshold: [.1, .25, .5] });
    document.querySelectorAll("#main > section, #main section.section").forEach(s => s.id && io.observe(s));
  }
}
render();
