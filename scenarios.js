"use strict";
/* Scenario tool: typical events, and how the contract handles each one, from the employee's or the employer's side. */

let PLAN, CH, VIEW = "both";
const pc = f => Math.round(f * 1000) / 10 + "%";
const mo = m => m === 1 ? "1 month" : m < 24 ? m + " months" : (m % 12 ? (Math.round(m / 12 * 10) / 10) : m / 12) + " years";
const A = () => CH.instrument === "options" ? "options" : CH.instrument === "units" ? "units" : CH.instrument === "purchase" ? "shares" : "restricted shares";
const isCash = () => CH.instrument === "options" || CH.instrument === "units";
const hasWindows = () => (CH.when || "windows") !== "exit";

/* Worst remaining risk (after country terms) among the given decisions, for the chosen country, as a scenario level. */
function levelFor(c, ids) {
  const items = assess(PLAN, c).items.filter(x => ids.includes(x.id));
  if (items.some(x => x.r === "high")) return "gap";
  if (items.some(x => x.r === "medium")) return "watch";
  return "good";
}
const bump = (lvl, to) => (["good", "watch", "gap"].indexOf(to) > ["good", "watch", "gap"].indexOf(lvl) ? to : lvl);

function deferredSale(c) {
  if (CH.needsUnitTerms) return { level: "gap",
    emp: ["The China schedule gives you cash units. The draft still needs terms for vesting, payment timing, expiry and what happens when you leave."],
    co: ["Complete the China unit terms before making grants."],
    ids: ["cnUnits"] };

  if (CH.instrument === "units") {
    if (c === "cn" && CH.gateCN === "yes" && CH.cnStaged === "yes") return { level: "good",
      emp: ["Your payout follows the schedule and proportions of what shareholders receive, including escrow, earn-out and deferred consideration. It may span up to three calendar years and must be paid in full within 36 months after the Liquidity Event."],
      co: ["Set the payment schedule and proportions for all holders at or before the Liquidity Event. Fill in the interest rate on deferred instalments, which is paid through payroll."],
      ids: ["exit", "cnStaged"] };
    if (CH.timing === "proportional") return { level: "good",
      emp: ["If shareholders are paid in instalments or part of the price is held back in escrow or as an earn-out, you are paid in the same instalments and on the same conditions."],
      co: ["Use the shareholders' payment schedule and conditions to calculate each instalment."],
      ids: ["exit", "timing"] };
    if (CH.timing === "lump") return { level: "watch",
      emp: ["The Company pays the amount in one payment within 30 days after the Liquidity Event or the Participant's request, whichever is later."],
      co: ["Check how the company will fund the single payment if sale proceeds are still outstanding when it comes due."],
      ids: ["exit", "timing"] };
    return { level: "watch",
      emp: ["The China schedule gives you cash units and applies the plan's exit treatment to them. It does not set an instalment schedule."],
      co: ["Confirm in the deal terms when the China cash units will be paid if sale proceeds come in stages."],
      ids: ["exit", "cnUnits", "exittreat"] };
  }

  if (CH.instrument === "purchase") return { level: "watch",
    emp: ["You become a shareholder when you subscribe. You may sell only as the articles and any shareholders' agreement allow."],
    co: ["Check the articles, shareholders' agreement and sale documents for the terms of any deferred payment."],
    ids: ["instrument", "sharesterms"] };

  const trigger = {
    sale_ipo: "The draft counts a sale of more than half the shares as a Liquidity Event. A qualifying asset sale, merger or listing can also count.",
    sale: "The draft counts a sale of more than half the shares as a Liquidity Event. A qualifying asset sale or merger can also count.",
    full: "The sale counts as a Liquidity Event only if one buyer buys all the shares."
  }[CH.exit];
  const treatment = CH.exittreat;
  if (treatment === "assume") return { level: "watch",
    emp: [trigger, "At a Liquidity Event, the buyer must assume your award or replace it with one of equal value and vesting terms. If it does neither, unearned awards vest in full just before the exit, and vested awards are paid at the shareholder price per share less any price payable on the award. The draft gives no instalment dates for this payout."],
    co: ["If the buyer will neither assume nor replace awards, confirm when each payment is due."],
    ids: ["exit", "exittreat"] };

  const action = CH.instrument === "restricted" ? "sold with the other shares" : "exercised";
  const emp = [trigger, `At a Liquidity Event, the Board can arrange for the buyer to assume or replace your award, or arrange a cash-out. If your award is vested and none of these happens, it may be ${action} before closing.`];
  if (treatment !== "board") emp.push("A cash-out must pay at least the shareholder price per share less any price payable on the award. The draft requires treatment no worse than for ordinary shareholders and comparable participants.");
  if (treatment === "double") emp.push("If you are dismissed without Cause within 12 months after the exit following an assumption or replacement, your unearned awards vest in full on dismissal.");
  emp.push("The draft gives no instalment dates for a cash-out under this clause.");
  return { level: "watch", emp,
    co: ["Confirm the award treatment and any payment dates in the sale documents."],
    ids: ["exit", "exittreat"] };
}

/* Each scenario: id, title, story (one plain sentence), countries (null = all), run(c) -> { level, emp:[...], co:[...], ids:[decision ids] } */
const SCENARIOS = [
  { id: "resign2", title: "Leaves after two years", story: "A good performer resigns after 24 months to take another job.", ids: ["keep", "vlen", "cliff", "vfreq"],
    run(c) {
      const s = vestSchedule(CH), vf = vestedFraction(s, 24), keep = (CH.keep || "keep") === "keep";
      if (CH.instrument === "purchase") return { level: "good", emp: ["You own the shares you bought. The company may buy them back at fair value, so you receive the market value rather than waiting for an exit."], co: ["The company needs cash or a buyer for the shares it buys back."], ids: ["keep"] };
      return { level: levelFor(c, ["keep"]),
        emp: [`You are a Good Leaver. After ${mo(24)}, ${pc(vf)} of your ${A()} is earned; the rest lapses.`, keep ? `You keep the earned part and do not have to exercise or pay anything now. It pays out at an exit${hasWindows() ? " or in a window the Board opens" : ""}.` : "The company buys back the earned part at fair value shortly after you leave, so you are paid soon rather than waiting for an exit."],
        co: [keep ? "The earned part stays on the books until an exit or expiry; the company must track a former employee for years." : "The company needs cash at the time of departure, and a valuation of that day.", `${pc(1 - vf)} of the award lapses and can be granted again.`], ids: ["keep"] };
    } },
  { id: "early", title: "Leaves before the first anniversary", story: "Someone leaves in month 8, before the one-year mark.", ids: ["cliff", "vlen"],
    run(c) {
      if (CH.instrument === "purchase") return { level: "good", emp: ["You keep the shares you bought; the company may buy them back."], co: ["No vesting to clean up."], ids: ["keep"] };
      const vf = vestedFraction(vestSchedule(CH), 8);
      return { level: "good", emp: vf === 0 ? ["Nothing has vested yet, so nothing is kept. This is the cost of the one-year wait before anything is earned."] : [`${pc(vf)} has vested and is kept as a Good Leaver.`], co: vf === 0 ? ["No cost: the whole award lapses and goes back into the pool."] : ["A small amount stays outstanding."], ids: ["cliff"] };
    } },
  { id: "cause", title: "Dismissed for serious misconduct", story: "The company dismisses someone for fraud, theft or a serious breach.", ids: ["cause", "causedef"],
    run(c) {
      const r = CH.cause || "all", def = (CH.causedef || "list") === "list";
      return { level: levelFor(c, ["cause", "causedef"]),
        emp: [{ all: "You lose the whole award, earned and unearned.", unearned: "You lose only what you have not yet earned. What you earned stays yours.", fraud: "You lose what is unearned; what you earned is lost only if the misconduct is fraud, theft or a breach of confidentiality." }[r], def ? "Cause means the listed conduct (fraud, theft, serious crime, serious or repeated breach, breach of confidentiality)." : "Cause means grounds for dismissal without notice under your country's employment law."],
        co: [r === "all" ? "A strong deterrent, but the hardest term to enforce: in some countries a court or tribunal may not take earned awards away." : "A weaker deterrent, but easier to defend.", "The company must be able to show the conduct and that the dismissal was valid."], ids: ["cause", "causedef"] };
    } },
  { id: "redundancy", title: "Made redundant", story: "The company reduces staff for business reasons and the employee's job goes.", ids: ["keep"],
    run(c) { const keep = (CH.keep || "keep") === "keep"; return { level: levelFor(c, ["keep"]),
      emp: ["Redundancy is not Cause, so you are a Good Leaver: you keep what you have earned and lose what you have not.", keep ? "The earned part stays alive until an exit or a window." : "The earned part is bought back at fair value."],
      co: ["There is no extra vesting and no severance for the award: it is not part of pay.", "Statutory redundancy rules in the employee's country still apply separately."], ids: ["keep"] }; } },
  { id: "sale", title: "The company is sold", story: "A buyer acquires the company while the employee is still working there.", ids: ["unearned", "exit", "when"],
    run(c) {
      const u = CH.unearned || "continue", ex = CH.exit || "sale_ipo";
      const lvl = bump(levelFor(c, ["unearned", "exit"]), u === "board" ? "watch" : "good");
      return { level: lvl,
        emp: [`A sale counts as an exit, so the earned part of your ${A()} pays out from the sale proceeds${CH.instrument === "units" ? " in cash" : ""}.`, { continue: "What you have not yet earned keeps vesting on the same schedule, so you have to stay with the buyer to finish earning it.", accelerate: "Everything vests at the exit, so you are paid for the whole award.", board: "What happens to the unearned part is decided by the Board at the time, so it is uncertain until the deal." }[u], (CH.exit || "sale_ipo") === "full" ? "Only a sale of all the shares counts, so a partial sale pays nothing." : ""].filter(Boolean),
        co: [{ continue: "Buyers usually like this: staff stay committed after the deal.", accelerate: "Buyers may dislike it: employees can leave right after being paid.", board: "Flexible to negotiate with the buyer, but employees may feel the terms are not fixed." }[u], "The contract does not yet say whether the buyer must take over the awards or what happens if it will not."], ids: ["unearned", "exit"] };
    } },
  { id: "sale_deferred", title: "A sale pays out in instalments", story: "A buyer pays part of the price at closing and plans to pay the rest later.", ids: [], run: deferredSale },
  { id: "ipo", title: "The company lists on a stock exchange", story: "The company goes public.", ids: ["exit"],
    run(c) {
      const counts = (CH.exit || "sale_ipo") === "sale_ipo";
      return { level: counts ? "good" : "watch",
        emp: [counts ? `A listing counts as an exit, so you can turn your ${A()} into value.` : "A listing alone does not count as an exit under your terms, so nothing pays out until a sale.", CH.instrument === "units" ? "Cash-settled units are paid in cash, not converted to listed shares, unless the contract says so." : ""].filter(Boolean),
        co: ["After a listing, shares become tradable, so the company should plan the transition (lock-ups, stock-exchange rules)."], ids: ["exit"] };
    } },
  { id: "death", title: "The employee dies", story: "An employee dies while holding earned and unearned awards.", ids: ["death"],
    run(c) { const r = CH.death || "estate"; return { level: levelFor(c, ["death"]),
      emp: [{ estate: "What was earned passes to the estate and is settled as if the employee were alive. The unearned part lapses.", lapse: "The awards lapse and the family receives nothing.", board: "The Board decides what happens, so the family cannot know in advance." }[r]],
      co: [r === "estate" ? "Awards stay on the books after death; the company deals with the estate's representatives." : "Nothing further to administer."], ids: ["death"] }; } },
  { id: "leave", title: "Long illness or parental leave", story: "An employee is away for many months during the vesting period.", ids: ["vlen"],
    run(c) { return { level: "watch", emp: ["The contract says vesting runs while you are employed. It does not say whether time on statutory leave counts, so check the rules of your country."], co: ["The contract has no clause for leave. Decide whether vesting continues or pauses and write it in, so that the employee is treated the same way every time."], ids: ["vlen"] }; } },
  { id: "noexit", title: "No exit for ten years", story: "The company stays private and independent for a decade.", ids: ["expiry", "when"],
    run(c) {
      if (!isCash()) return { level: "good", emp: ["You hold real shares; selling them follows the articles and any shareholders' agreement."], co: ["The shares stay on the register."], ids: [] };
      const e = CH.expiry || "y10", w = hasWindows();
      return { level: levelFor(c, ["expiry"]), emp: [{ y10: "The award lapses on its tenth anniversary and is then worth nothing.", y5: "The award lapses on its fifth anniversary and is then worth nothing.", exit: "The award never lapses before an exit, so it stays alive however long it takes." }[e], w ? "A window the Board opens can give you a chance to cash in before then." : "Without windows, the only way to cash in is an exit."],
        co: [{ y10: "The company's open claims end after ten years.", y5: "Open claims end after five years, which is cleaner but may feel unfair to staff.", exit: "Claims can stay open indefinitely." }[e]], ids: ["expiry", "when"] };
    } },
  { id: "insolvency", title: "The company becomes insolvent", story: "The company cannot pay its debts and is wound up.", ids: [],
    run(c) { return { level: "watch", emp: [CH.instrument === "units" ? "Units are a promise to pay: in an insolvency you rank with other unsecured creditors and may recover little or nothing." : "Options and unvested awards are normally worth nothing in an insolvency, because shareholders are paid last.", "Nothing in the contract changes this; it is a feature of how a failed company is wound up."], co: ["The company's duties come from insolvency law, not from the plan."], ids: [] }; } },
  { id: "cashneed", title: "Wants cash before an exit", story: "An employee needs money for a house and asks to cash in now.", ids: ["when"],
    run(c) { const w = CH.when || "windows"; if (!isCash()) return { level: "good", emp: ["You hold shares; selling needs the buyer and the shareholders' agreement's permission."], co: ["The company decides whether to allow transfers."], ids: [] };
      return { level: w === "free" ? "good" : "watch", emp: [{ exit: "You cannot cash in before an exit. There is no window.", windows: "You can only cash in if the Board has opened a window. It is not a right: the Board decides if and when.", free: "You can ask once the award is earned. Cash in is at your request." }[w]],
        co: [{ exit: "No cash drain before an exit.", windows: "Each window needs a valuation and cash.", free: "Hard to manage: constant valuations and cash outflow." }[w]], ids: ["when"] }; } },
  { id: "taxcash", title: "A tax bill and no cash", story: "Value is realised, but the tax falls due before any money reaches the employee.", ids: ["tax", "paying"],
    run(c) { const risky = CH.instrument === "options" || CH.instrument === "restricted";
      const mit = c === "fi" && CH.gateFI === "yes" && CH.fiPayroll === "yes";
      return { level: risky && !mit ? (c === "fi" ? "watch" : "good") : "good",
        emp: [risky ? (c === "fi" ? (mit ? "Tax is withheld through Finnish payroll from the proceeds, so you are not taxed on a benefit without cash." : "In Finland the benefit is taxed when shares are acquired, even if no cash arrives. The Finland payroll term in the builder fixes this.") : "Tax arises when you realise value. Cashless settlement pays the tax out of the proceeds, so you do not need your own cash.") : "Cash-settled units pay cash, so the tax is taken from the payment.", (CH.paying || "deduct") === "cash" && CH.instrument === "options" ? "You pay the exercise price in cash, so you need your own money as well as for the tax." : ""].filter(Boolean),
        co: ["The company may withhold tax or hold back payment until tax steps are complete, as the law requires."], ids: ["tax", "paying"] }; } },
  { id: "relocate", title: "Moves to another country", story: "An employee relocates abroad in year three, while still vesting.", ids: [],
    run(c) { return { level: "watch", emp: ["The contract has no clause for moving countries. Tax on the award can be split between the countries where you worked while earning it, and the employer must report it."], co: ["Without a clause, the company cannot require information about moves or pause payment while it sorts out tax. Add a mobility clause."], ids: [] }; } },
  { id: "dispute", title: "Employee and company disagree", story: "An employee believes the company has treated the award unfairly.", ids: ["law"],
    run(c) { const l = CH.law || "hkcourts"; return { level: levelFor(c, ["law"]),
      emp: [{ hkcourts: "The contract points to the courts of Hong Kong. In many countries employees can still use their local courts or tribunal.", hkarb: "The contract points to arbitration in Hong Kong. Local mandatory protections still apply.", local: "Your local law and courts apply, so you can resolve the dispute at home." }[l]],
      co: [{ hkcourts: "One legal home for everyone, but local courts may still take the case.", hkarb: "Private and enforceable in many countries, but local mandatory rules still apply.", local: "Many legal systems to deal with." }[l]], ids: ["law"] }; } },
  { id: "change", title: "The company wants to change the plan", story: "Years in, the company wants to change the terms.", ids: ["changes"],
    run(c) { const m = CH.changes || "consent"; return { level: levelFor(c, ["changes"]),
      emp: [{ consent: "Nothing changes without your written agreement.", law: "The company can change terms to follow the law, but never cuts what you have earned. Other changes need your signature.", majorityAwards: "A majority of the awards can approve a change for everyone, so a change can be imposed on you. Earned awards are protected.", majorityPeople: "More than half of the participants, one vote each, can approve a change for everyone. Earned awards are protected." }[m]],
      co: [{ consent: "Hard to change one plan for everyone: each person must sign.", law: "Can react to new rules without asking everyone.", majorityAwards: "One vote can update the whole plan, but you need a register of holders and a voting process.", majorityPeople: "One vote can update the whole plan, and every person counts equally." }[m]], ids: ["changes"] }; } },
  { id: "exleaver", title: "An ex-employee holds earned awards for years", story: "Someone left in year three and the company is still private in year seven.", ids: ["keep", "expiry"],
    run(c) { const keep = (CH.keep || "keep") === "keep"; if (!keep) return { level: "good", emp: ["You were paid when you left, so there is nothing left to hold."], co: ["No ongoing tracking of former employees."], ids: ["keep"] };
      return { level: levelFor(c, ["keep"]), emp: ["Your earned awards are still alive and pay out at an exit or window. You must keep the company informed of your address and bank details."], co: ["The company keeps tracking a former employee, may have to report the gain and withhold tax years later, and carries the claim on its books until expiry."], ids: ["keep", "expiry"] }; } },

  /* ----- country-specific ----- */
  { id: "fi_invalid", title: "A Finnish court finds the dismissal invalid", story: "An employee dismissed for Cause challenges the dismissal and wins.", countries: ["fi"], ids: ["cause", "causedef"],
    run(c) { const on = CH.gateFI === "yes" && CH.fiCause === "yes"; return { level: on ? "good" : "watch",
      emp: [on ? "Cause means a valid dismissal under Finnish law, so if a court finds the dismissal invalid, the awards are restored to you." : "The contract's own Cause list is not tied to Finnish dismissal law. A court may not accept the forfeiture, but the contract does not say what happens to the awards."],
      co: [on ? "The company cannot treat conduct as Cause unless the dismissal itself is valid. It must be ready to restore awards." : "The company has no clear contractual answer and may face a claim."], ids: ["cause", "causedef"] }; } },
  { id: "fi_window", title: "A Finnish employee exercises early", story: "An employee exercises vested options in an annual window, years before an exit.", countries: ["fi"], ids: ["when"],
    run(c) { const on = CH.gateFI === "yes" && CH.fiWindow === "yes" && CH.instrument === "options"; return { level: on ? "good" : "watch",
      emp: [on ? "Tax on the spread at exercise is earned income (about 46%), but later growth is taxed as capital income (30%, 34% above €30,000). The research example saves about a third of the tax." : "Without an early-exercise window, all growth up to the exit is taxed as earned income at about 46%."],
      co: [on ? "The company needs an annual valuation, more small shareholders and a call right to buy shares back from leavers. The employee must fund the price and the tax." : "Simpler: no extra valuations or small shareholders."], ids: ["when"] }; } },
  { id: "cn_lowincome", title: "A Chinese leaver is paid in a low-income year", story: "A leaver with little other income receives the payout.", countries: ["cn"], ids: ["keep"],
    run(c) { const on = CH.gateCN === "yes" && CH.cnLeaver === "yes"; return { level: on ? "good" : "watch",
      emp: [on ? "A Good Leaver is paid on the normal schedule after leaving. In a year with little other income the research example shows tax of 6.2% instead of 30.3%." : "Payment at departure is taxed together with that year's other income, which can mean the highest rates."],
      co: [on ? "The company tracks former employees and keeps withholding duties for years." : "Nothing extra to administer."], ids: ["keep"] }; } },
  { id: "cn_staged", title: "A large payout in China", story: "An exit pays a Chinese employee a large amount in one go.", countries: ["cn"], ids: ["timing"],
    run(c) { const on = CH.gateCN === "yes" && CH.cnStaged === "yes"; return { level: on ? "good" : "watch",
      emp: [on ? "The payout follows the sellers' schedule and can be spread over up to three tax years. The research example saves about RMB 119,760 of RMB 885,120 on a RMB 2.1m gain." : "The whole payout is taxed in one year at the top rates (up to 45%)."],
      co: [on ? "The company carries a payment liability for up to 36 months, and the employee carries the company's credit risk on later instalments." : "A single payment is simpler."], ids: ["timing"] }; } },
  { id: "cn_ipo", title: "The company lists: Chinese staff", story: "The company goes public and wants its Chinese staff to take part.", countries: ["cn"], ids: ["exit"],
    run(c) { const on = CH.gateCN === "yes" && CH.cnIpo === "yes"; return { level: on ? "good" : "watch",
      emp: [on ? "Units may convert into RSUs or options under SAFE Circular 7. After listing, the favourable separate tax computation can apply if the event is by the end of 2027." : "Units stay cash-only at a listing, with wage tax of up to 45%."],
      co: [on ? "A SAFE filing after listing, and accounting for the conversion." : "No conversion to manage."], ids: ["exit"] }; } },
  { id: "cn_arb", title: "A Chinese employee brings a claim", story: "A Chinese employee disputes the forfeiture of an award.", countries: ["cn"], ids: ["law", "cause"],
    run(c) { const on = CH.gateCN === "yes" && CH.cnForum === "yes"; return { level: levelFor(c, ["law", "cause"]),
      emp: [on ? "You can use labour dispute arbitration where your employer is located, which PRC law gives you anyway. Mandatory PRC law is expressly kept." : "The contract points to Hong Kong, but a Chinese employee may still have to start in labour arbitration."],
      co: ["Expect the case to be heard in China whatever the contract says; the dispute is decided under PRC labour rules."], ids: ["law", "cause"] }; } },
  { id: "hk_leaveHK", title: "A Hong Kong employee leaves Hong Kong", story: "An employee moves abroad for good while holding options.", countries: ["hk"], ids: ["keep"],
    run(c) { return { level: "watch", emp: ["A Hong Kong employment stays taxable in Hong Kong after you leave, and there is no time-apportionment for it. The Inland Revenue Department allows an election for a notional exercise at the date of leaving, which can lower the tax if the share value then grows."], co: ["The employer must notify the Inland Revenue Department when an employee leaves and may have to hold back payments for a month. The contract gives the employee no duty to tell the company in advance."], ids: ["keep"] }; } },
  { id: "hk_rollover", title: "A buyer swaps options for its own", story: "In a share-for-share deal the buyer offers its own options in place of yours.", countries: ["hk"], ids: ["unearned"],
    run(c) { return { level: "watch", emp: ["A swap that keeps the same value and vesting can defer the Hong Kong tax; a cash payment alongside it can make the cash taxable at once. The contract does not yet say that the buyer must offer a swap."], co: ["Agree the swap with the buyer early and tell the Inland Revenue Department if cash is part of the deal."], ids: ["unearned"] }; } }
];

/* ---------- rendering ---------- */
const LEVEL = { good: "Handled clearly", watch: "Watch", gap: "Gap or risk" };
const FIRST_CASES = ["resign2", "sale_deferred", "noexit"];

function applicable(s, c) { return !s.countries || s.countries.includes(c); }

function clauseLinks(ids) {
  const relevant = new Set(ids.flatMap(id => byId(id)?.by || []));
  return CLAUSES.filter(([id]) => relevant.has(id)).map(([id, title]) =>
    `<a href="${linkWith("explainer.html", { go: "c-" + id })}">${esc(title)}</a>`).join("");
}

function viewpoint(title, lines, who) {
  return `<div class="sc-b sc-${who}"><h4>${title}</h4><ul>${lines.map(line => `<li>${esc(line)}</li>`).join("")}</ul></div>`;
}

function card(s, r, c) {
  const facts = (FACTS[s.id] || {})[c];
  const clauses = clauseLinks([...s.ids, ...r.ids]);
  return `<article class="card sc"><div class="sc-h"><h3>${esc(s.title)}</h3><span class="chip ${r.level}">${LEVEL[r.level]}</span></div>
    <p class="muted sc-story">${esc(s.story)}</p>
    <div class="sc-views">
      ${VIEW !== "employer" ? viewpoint("For the employee", r.emp, "emp") : ""}
      ${VIEW !== "employee" ? viewpoint("For the company", r.co, "co") : ""}
    </div>
    ${clauses ? `<div class="sc-clauses"><b>Clauses to review</b><div>${clauses}</div></div>` : ""}
    ${facts ? `<details class="sc-f"><summary>${JUR[c]} research note</summary><p>${esc(facts[0])}</p><small class="src">${esc(facts[1])}</small></details>` : ""}</article>`;
}

function render() {
  const c = state.view;
  if (CH.needsUnitTerms) {
    document.getElementById("summary").textContent = "Some scenarios are unavailable because the China cash-unit terms are incomplete.";
    const sale = SCENARIOS.find(s => s.id === "sale_deferred");
    document.getElementById("list").innerHTML = card(sale, sale.run(c), c);
    return;
  }
  const entries = SCENARIOS.filter(s => applicable(s, c)).map(s => ({ s, result: s.run(c) }));
  const counts = { good: 0, watch: 0, gap: 0 };
  entries.forEach(({ result }) => counts[result.level]++);
  const first = entries.filter(({ s }) => FIRST_CASES.includes(s.id));
  const other = entries.filter(({ s }) => !s.countries && !FIRST_CASES.includes(s.id));
  const country = entries.filter(({ s }) => s.countries);
  const section = (title, items) => items.length
    ? `<section class="sc-section"><h2 class="grp">${title}</h2><div class="sc-grid">${items.map(({ s, result }) => card(s, result, c)).join("")}</div></section>`
    : "";
  document.getElementById("summary").innerHTML = `<div class="card sum">
    <b>${entries.length} scenarios for ${JUR[c]}</b>
    <span class="chip good">${counts.good} handled clearly</span>
    <span class="chip watch">${counts.watch} to watch</span>
    <span class="chip gap">${counts.gap} gap or risk</span>
    <span class="small muted">Labels describe how clearly the draft handles each case.</span></div>`;
  document.getElementById("list").innerHTML =
    section("Start with these cases", first) + section("Other scenarios", other) + section(`Specific to ${JUR[c]}`, country);
}
function head() {
  const sub = `<span class="lbl2">Viewpoint</span><div class="seg" role="group" aria-label="Viewpoint"><button type="button" data-p="both" aria-pressed="${VIEW === "both"}">Both</button><button type="button" data-p="employee" aria-pressed="${VIEW === "employee"}">Employee</button><button type="button" data-p="employer" aria-pressed="${VIEW === "employer"}">Employer</button></div>
    <span class="lbl2" style="margin-left:10px">Country</span><div class="seg" role="group" aria-label="Country">${Object.keys(JUR).map(j => `<button type="button" data-j="${j}" aria-pressed="${j === state.view}">${JUR[j]}</button>`).join("")}</div>`;
  document.getElementById("head").innerHTML = siteHeader("scenarios.html", sub);
  document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { VIEW = b.dataset.p; setParam("p", VIEW); head(); render(); });
  document.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { state.view = b.dataset.j; CH = awardForMarket(PLAN, state.view); setParam("v", state.view); head(); render(); });
}
function init() {
  const r = loadChoices(); PLAN = r.ch; CH = awardForMarket(PLAN, state.view);
  const view = getParam("p", new URLSearchParams(location.search).get("p"));
  VIEW = ["employee", "employer"].includes(view) ? view : "both";
  document.getElementById("banner").innerHTML = sourceBanner(r.given, r.total); bindSourceBanner(); head(); render();
}
init();
