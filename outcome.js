"use strict";
/* Explainer 2: how the contract plays out for one typical employee. Illustrative: the tax figures use the research files' rates. */

const DEF = { hk: { units: 1000, gp: 78, xp: 312, sal: 1200000 }, fi: { units: 1000, gp: 10, xp: 40, sal: 80000 }, cn: { units: 1000, gp: 70, xp: 280, sal: 600000 } };
const JOBS = [["stay", "I stay until the exit"], ["resign", "I resign"], ["redundant", "I am made redundant"], ["cause", "I am dismissed for serious misconduct (Cause)"], ["fraud", "I am dismissed for fraud or theft (Cause)"], ["death", "I die"]];
let CH, GIVEN, TOTAL;

/* ---------- the employee guide ---------- */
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
    ? "Check the plan’s buy-back terms and the shareholders’ agreement for what happens to your shares."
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
  if (I === "units") g.push(["Unit", "A notional unit that tracks one company share. It can result in a cash payment calculated under the plan."]);
  if (I === "purchase") g.push(["Subscription price", "The price you pay to buy a share, based on the share’s fair value on the subscription date."]);
  if (I === "restricted") g.push(["Restricted share", "A share issued at no cost, subject to the plan’s vesting and forfeiture terms."]);
  g.push(["Fair market value (FMV)", "The fair value of one share. The Board sets it in good faith on the advice of an independent valuer."]);
  g.push(["Liquidity event", { sale_ipo: "A qualifying sale or merger, or an IPO or direct listing.", sale: "A qualifying sale or merger.", full: "A sale of all the shares to a single buyer." }[ch.exit || "sale_ipo"]]);
  g.push(["Good leaver / bad leaver", "A good leaver is anyone who leaves for any reason except Cause. A bad leaver is someone whose employment ends for Cause."]);
  g.push(["Cause", (ch.causedef || "list") === "list" ? "The plan lists reasons for dismissal, including fraud, theft and serious breach of confidentiality. Check the leaver clause and your country schedule for the full definition." : "Whatever the employment law of your country treats as grounds for dismissal without notice."]);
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
    ? "For shares you bought, check the plan’s buy-back terms for the price and conditions."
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

function renderAwardGuide() {
  const award = awardForMarket(CH, state.view);
  const questions = award.needsUnitTerms
    ? [["What am I receiving?", "The PRC employer would pay cash-settled units. The China schedule still needs vesting, payment, expiry and leaver terms.", "c-cn", "China schedule"]]
    : employeeQuestions(award);
  document.getElementById("award-guide").innerHTML = `
    <div class="award-questions">
      ${questions.map(([question, answer, go, label]) => `<section class="card">
        <h2>${esc(question)}</h2><p>${esc(answer)}</p>
        <a href="${linkWith("explainer.html", { go })}">${esc(label)}</a>
      </section>`).join("")}
    </div>
    <p class="award-guide-source">Showing the draft for ${esc(JUR[state.view])}. Check your country schedule and Grant Notice.
      ${GIVEN < TOTAL ? `The draft uses standard terms for ${TOTAL - GIVEN} unanswered choices.` : ""}
      <a href="${pageHref("contract.html")}">Read the draft contract</a>.</p>
    <section class="faq" id="faq" aria-labelledby="award-faq-title">
      <h2 id="award-faq-title">${award.needsUnitTerms ? "Award glossary" : "Cash, tax and dismissal"}</h2>
      ${award.needsUnitTerms ? "" : faq(award).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
      <details id="glossary"><summary>Glossary</summary><dl class="award-glossary">${glossary(award).map(([term, meaning]) => `<div><dt>${esc(term)}</dt><dd>${esc(meaning)}</dd></div>`).join("")}</dl></details>
    </section>`;
}

function vestingTable(o) {
  if (o.sched.kind !== "schedule") return "";
  const points = [0, 12, 18, 24, 30, 36, 48].filter(m => m <= o.sched.months);
  return `<details id="example" class="award-vesting-table"><summary>Vesting timeline as a table</summary>
    <p class="muted small">Scheduled vesting if you stay through each date, using the award size in this example.</p>
    <table class="t"><thead><tr><th scope="col">Service</th><th scope="col">Vested</th><th scope="col">Awards vested</th></tr></thead>
    <tbody>${points.map(m => {
      const fraction = vestedFraction(o.sched, m);
      return `<tr><th scope="row">${m === 0 ? "Start" : m + " months"}</th><td>${Math.round(fraction * 1000) / 10}%</td><td>${Math.round(o.units * fraction).toLocaleString("en-US")}</td></tr>`;
    }).join("")}</tbody></table>
  </details>`;
}

const num = (k, d) => { const v = parseFloat(getParam(k, "")); return isFinite(v) ? v : d; };
function inputs() {
  const c = state.view, d = DEF[c];
  return { units: num("u", d.units), gp: num("gp", d.gp), xp: num("xp", d.xp), sal: num("sal", d.sal), job: getParam("job", "stay"), lm: num("lm", 30), xm: num("xm", 60) };
}

/* ---------- the calculation ---------- */
function compute(plan, c, inp) {
  const ch = awardForMarket(plan, c);
  const I = ch.instrument, sched = vestSchedule(ch), T = TAXC[c], notes = [];
  const out = { instrument: I, units: inp.units, sched, notes, expired: false, unmodelled: false };
  if (ch.needsUnitTerms) {
    out.unmodelled = true;
    notes.push("The China schedule must specify vesting, payment timing, expiry and leaver terms for these cash units.");
    return out;
  }
  const X = inp.xm, leaves = inp.job !== "stay" && inp.lm < X, Lm = leaves ? inp.lm : null;
  const expiry = { y10: 120, y5: 60, exit: Infinity }[ch.expiry || "y10"];
  const cashAward = I === "options" || I === "units";
  const strike = (ch.price || "fmv") === "zero" ? 0 : (ch.price || "fmv") === "discount" ? inp.gp * 0.8 : inp.gp;
  const path = t => inp.gp + (inp.xp - inp.gp) * Math.min(1, Math.max(0, t / X));   // straight-line value, for buy-backs before the exit
  out.strike = strike; out.leaves = leaves; out.Lm = Lm; out.X = X; out.expiry = expiry;
  if (sched.kind === "milestones") { out.unmodelled = true; notes.push("Vesting follows milestones, so the timeline and payout cannot be modelled here."); return out; }
  if (leaves && c === "cn" && ch.gateCN === "yes" && ch.cnCause === "yes" && ["cause", "fraud"].includes(inp.job)) {
    out.unmodelled = true;
    notes.push("Under the China schedule, loss of vested awards depends on the grounds and whether the dismissal was lawful.");
    return out;
  }

  let vf, kept = 0, continuing = 0, lostVested = 0, lostUnvested = 0, paidAtLeave = false, payMonth = X;
  if (!leaves) {
    vf = vestedFraction(sched, X);
    const rule = ch.unearned || "continue";
    if (rule === "accelerate") { kept = 1; notes.push("The exit makes everything vest, so the whole award is paid."); }
    else { kept = vf; continuing = 1 - vf; notes.push(rule === "board" ? "The Board decides what happens to the unearned part; shown here as still vesting." : "The unearned part keeps vesting on the same schedule and is paid later."); }
  } else {
    vf = vestedFraction(sched, Lm); lostUnvested = 1 - vf;
    const buyback = (ch.keep || "keep") === "buyback";
    if (inp.job === "resign" || inp.job === "redundant") { kept = vf; }
    else if (inp.job === "cause" || inp.job === "fraud") {
      const rule = ch.cause || "all";
      if (rule === "all" || (rule === "fraud" && inp.job === "fraud")) { lostVested = vf; kept = 0; notes.push("Dismissal for Cause: the earned part is lost too."); }
      else { kept = vf; notes.push(rule === "fraud" ? "The misconduct is not fraud-type, so the earned part is kept." : "Only the unearned part is lost; the earned part is kept."); }
    } else if (inp.job === "death") {
      const rule = ch.death || "estate";
      if (rule === "lapse") { lostVested = vf; kept = 0; notes.push("On death the awards lapse."); } else { kept = vf; notes.push(rule === "board" ? "On death the Board decides; shown as passing to the estate." : "The earned part passes to the estate."); }
    }
    if (kept > 0 && buyback && ["resign", "redundant"].includes(inp.job)) {
      paidAtLeave = true; payMonth = Lm;
      if (!cashAward || payMonth <= expiry) notes.push("The company buys back what you earned shortly after you leave, at the fair value of that day.");
    }
  }
  if (cashAward && payMonth > expiry) {
    out.expired = true;
    notes.push(`The award lapses after ${expiry / 12} years, before the payment date in this example.`);
  }
  out.vf = vf; out.kept = kept; out.continuing = continuing; out.lostVested = lostVested; out.lostUnvested = lostUnvested; out.paidAtLeave = paidAtLeave; out.payMonth = payMonth;

  // money
  const U = inp.units, unitsPaid = out.expired ? 0 : kept * U, priceAt = paidAtLeave ? path(Lm) : inp.xp;
  let gross = 0, tax = 0, invested = 0, staged = null, label = "Payout", blocked = null;
  if (I === "purchase") {
    invested = inp.gp * U; label = "Sale proceeds";
    if (!leaves) gross = inp.xp * U; else if (inp.job === "cause" || inp.job === "fraud") gross = Math.min(inp.gp, path(Lm)) * U; else gross = path(Lm) * U;
    const gain = gross - invested; tax = c === "hk" ? 0 : T.capital(gain);
    if (c === "cn") blocked = "Buying shares is not workable for staff in China (no lawful route to fund or register it). The figures are shown as if it were allowed.";
    out.gain = gain;
  } else if (I === "restricted") {
    gross = unitsPaid * priceAt; tax = T.gainTax(gross, inp.sal); label = "Value of shares";
    notes.push("Free shares are simplified here: tax on their full value is shown at the exit; in practice it can arise earlier.");
    if (c === "cn") blocked = "Holding shares is not workable for staff in China. The figures are shown as if the value were paid in cash.";
  } else {
    const spread = Math.max(0, priceAt - strike); gross = unitsPaid * spread;
    const stagedOn = c === "cn" && ch.gateCN === "yes" && ch.cnStaged === "yes" && !paidAtLeave && gross > 0;
    if (stagedOn) { const part = gross / 3; staged = [0, 1, 2].map(i => ({ year: i + 1, gross: part, tax: T.gainTax(part, inp.sal) })); tax = staged.reduce((s, y) => s + y.tax, 0); }
    else tax = T.gainTax(gross, inp.sal);
    label = I === "options" ? "Option gain" : "Unit payout";
    if (c === "cn" && I === "options" && !(ch.gateCN === "yes" && ch.cnUnits === "yes")) blocked = "Share options cannot lawfully be delivered to staff in China. Shown as if paid in cash; apply the China cash-units term in the builder.";
  }
  out.gross = gross; out.tax = tax; out.net = gross - tax - invested; out.invested = invested; out.staged = staged; out.label = label; out.blocked = blocked;
  out.eff = gross > invested ? tax / (gross - (I === "purchase" ? invested : 0)) : 0;
  return out;
}

/* ---------- drawing ---------- */
function timelineSvg(o) {
  const W = 820, H = 250, L = 46, R = 16, Tp = 34, B = 40, s = o.sched;
  const maxM = Math.min(144, Math.max(48, Math.ceil(Math.max(s.months || 48, o.X, o.leaves ? o.Lm : 0) / 12) * 12));
  const x = m => L + (m / maxM) * (W - L - R), y = f => H - B - f * (H - B - Tp);
  let area = `M${x(0)},${y(0)}`, last = 0;
  if (s.kind === "schedule") { for (const st of s.steps) { area += ` L${x(st.m)},${y(last)} L${x(st.m)},${y(st.f)}`; last = st.f; } area += ` L${x(Math.min(maxM, s.months))},${y(last)}`; if (s.months < maxM) area += ` L${x(maxM)},${y(last)}`; }
  else if (s.kind === "owned") area += ` L${x(0)},${y(1)} L${x(maxM)},${y(1)}`;
  area += ` L${x(maxM)},${y(0)} Z`;
  const cut = o.leaves ? x(o.Lm) : null;
  const ticks = []; for (let m = 0; m <= maxM; m += 12) ticks.push(`<line x1="${x(m)}" y1="${H - B}" x2="${x(m)}" y2="${H - B + 5}" stroke="#9aa3b5"/><text x="${x(m)}" y="${H - B + 20}" text-anchor="middle" font-size="12" fill="#5d6578">${m === 0 ? "Grant" : "Year " + m / 12}</text>`);
  const grid = [0, .5, 1].map(f => `<line x1="${L}" y1="${y(f)}" x2="${W - R}" y2="${y(f)}" stroke="#e5e8f0"/><text x="${L - 6}" y="${y(f) + 4}" text-anchor="end" font-size="12" fill="#5d6578">${f * 100}%</text>`).join("");
  const mark = (m, color, label, dash, row) => `<line x1="${x(m)}" y1="${Tp - 6}" x2="${x(m)}" y2="${H - B}" stroke="${color}" stroke-width="2" ${dash ? 'stroke-dasharray="5 4"' : ""}/><text x="${x(m)}" y="${Tp - 12 - row * 14}" text-anchor="middle" font-size="12" font-weight="700" fill="${color}">${label}</text>`;
  const exp = o.expiry !== Infinity && o.expiry <= maxM ? mark(o.expiry, "#8a5300", "Award expires", true, 0) : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vesting timeline with the leave month and the exit month marked">
    <defs><clipPath id="keep"><rect x="0" y="0" width="${cut === null ? W : cut}" height="${H}"/></clipPath><clipPath id="gone"><rect x="${cut === null ? W : cut}" y="0" width="${W}" height="${H}"/></clipPath></defs>
    ${grid}<path d="${area}" fill="#9fd9b6" clip-path="url(#keep)"/><path d="${area}" fill="#d5d9e2" clip-path="url(#gone)"/><path d="${area}" fill="none" stroke="#2e9e5b" stroke-width="2" clip-path="url(#keep)"/>
    ${ticks.join("")}${exp}
    ${o.leaves ? mark(o.Lm, "#d1303f", "You leave", true, 0) : ""}${mark(Math.min(o.X, maxM), "#1f4fd8", "Exit", false, o.leaves && Math.abs(o.X - o.Lm) < 8 ? 1 : 0)}</svg>`;
}
const pctOf = (n, d) => d ? Math.round((n / d) * 1000) / 10 : 0;
function stackBar(o) {
  const segs = [["Paid to you", o.expired ? 0 : o.kept, "#2e9e5b"], ["Still vesting", o.expired ? 0 : o.continuing, "#1f4fd8"], ["Earned but lost", o.expired ? o.kept + o.lostVested : o.lostVested, "#d1303f"], ["Unearned, lost", o.lostUnvested, "#aab2c4"]];
  return `<div class="stack" role="img" aria-label="Your units">${segs.map(([n, f, c]) => f > 0 ? `<i style="width:${f * 100}%;background:${c}" title="${n}"></i>` : "").join("")}</div>
    <div class="legendrow">${segs.filter(s => s[1] > 0).map(([n, f, c]) => `<span style="--c:${c}">${n}: ${Math.round(f * o.units).toLocaleString("en-US")} units (${pctOf(f, 1) * 1}%)</span>`).join("") || "<span style=\"--c:#aab2c4\">Nothing is earned yet</span>"}</div>`;
}
/* ---------- page ---------- */
function paymentNote(c, ch, o) {
  const terms = { fi: ch.gateFI === "yes", cn: ch.gateCN === "yes" };
  if (c === "fi") return terms.fi && ch.fiPayroll === "yes" ? "Paid through Finnish payroll in euros with tax withheld at source; the parent funds the tax." : "Without the Finland payroll term, tax on an option gain can fall due even when no cash has arrived. Apply the term in the builder.";
  if (c === "cn") {
    if (terms.cn && ch.cnUnits === "yes") return "Paid in RMB through the PRC employer's payroll, with individual income tax withheld.";
    if (ch.instrument === "units") return "Cash units apply. The plan needs the China payment term to specify RMB payroll and funding.";
    return "Confirm a route for taking delivery of shares or apply the China cash-units term.";
  }
  return "Paid by the Company. Hong Kong has no payroll withholding on this: you report it and pay the tax on your assessment, and the Company reports the gain on form IR56B.";
}
function assumptions(c, instrument, inp) {
  const cur = TAXC[c].cur;
  const award = { options: "Share options", units: "Cash units", purchase: "Purchased shares", restricted: "Restricted shares" }[instrument];
  const event = JOBS.find(([id]) => id === inp.job)?.[1] || JOBS[0][1];
  const rows = [
    ["Market and award", `${JUR[c]} · ${award}`],
    ["Award size", inp.units.toLocaleString("en-US")],
    ["Share value at grant", money(cur, inp.gp)],
    ["Share value at exit", money(cur, inp.xp)],
    ["Annual salary", money(cur, inp.sal)],
    ["Timing", `${event}${inp.job === "stay" ? "" : ` in month ${inp.lm}`}. Exit in month ${inp.xm}.`]
  ];
  return `<dl class="example-assumptions">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
}

function moneySummary(ch, c, o) {
  const instrument = o.instrument;
  const cur = TAXC[c].cur;
  if (o.blocked) return '<p class="say warn">This calculator cannot estimate a payout for this award in the selected country. Review the country schedule and settlement terms.</p>';
  if (instrument === "purchase" && ch.price === "discount") {
    return '<p class="say warn">This calculator cannot estimate a discounted share purchase. It needs the actual subscription price.</p>';
  }
  if (o.expired) return '<p class="say warn">The award expires before the exit in this example.</p>';
  if (o.gross <= 0 && !o.invested) return '<p>No payout in this example.</p>';

  const companyTax = ch.tax === "company";
  const cashExercise = instrument === "options" && ch.paying === "cash" && !o.paidAtLeave ? o.strike * o.kept * o.units : 0;
  const rows = [[o.label + " before tax", o.gross]];
  if (o.invested) rows.push(["Cash paid to buy shares", o.invested]);
  if (cashExercise > 0) rows.push(["Exercise price if you pay cash", cashExercise]);
  if (!companyTax) rows.push(["Estimated tax", o.tax], [o.invested ? "Net gain after estimated tax" : "Value after estimated tax", o.net]);

  const when = o.paidAtLeave ? `This example assumes a buyback in month ${o.payMonth}.`
    : `This example assumes ${instrument === "options" ? "exercise and sale" : instrument === "units" ? "settlement" : "a sale"} at the exit in month ${o.X}.`;
  let settlement = "";
  if (cashExercise > 0) {
    settlement = " In this example you pay the exercise price in cash when you exercise, under Price and settlement. The option gain above already subtracts the exercise price.";
  } else if (instrument === "options" && !o.paidAtLeave && o.strike > 0 && ch.paying !== "cash") {
    settlement = " Price and settlement allows cashless exercise or net settlement. You do not fund the exercise price from personal cash.";
  }
  return `<dl class="example-money">${rows.map(([label, amount]) => `<div><dt>${esc(label)}</dt><dd>${esc(money(cur, amount))}</dd></div>`).join("")}</dl>
    <p class="example-note">${esc(when + settlement)}</p>
    ${companyTax ? '<p class="say warn">The contract provides for company-paid tax. This calculator cannot estimate the gross-up or the resulting take-home amount.</p>' : ""}`;
}

function renderResults() {
  const c = state.view, inp = inputs(), ch = CH, T = TAXC[c], o = compute(ch, c, inp), cur = T.cur;
  const instrument = o.instrument;
  const award = awardForMarket(ch, c);
  const clauseLinks = [["c-vest", "Vesting"], ["c-pay", "Exercise or payment"], ["c-settle", "Price and settlement"], ["c-leave", "Leaving the company"], ["c-tax", "Taxes"]].concat(ch.gateFI === "yes" && c === "fi" ? [["c-fi", "Finland schedule"]] : [], ch.gateCN === "yes" && c === "cn" ? [["c-cn", "China schedule"]] : []);
  const earnedAtEnd = o.unmodelled ? 0 : o.leaves ? o.vf : vestedFraction(o.sched, o.X);
  const modelNotes = o.staged
    ? "This example uses three equal instalments and the same salary in each tax year."
    : "This example puts the payout in one tax year on top of the stated salary and assumes no other income.";
  const earlyExercise = c === "fi" && ch.gateFI === "yes" && ch.fiWindow === "yes" && instrument === "options";
  const discount = !o.unmodelled && !o.blocked && award.price === "discount" && (instrument === "options" || instrument === "units");
  const timingWarning = inp.job !== "stay" && inp.lm >= inp.xm
    ? '<p class="say warn">The departure is at or after the assumed exit, so the example treats the employee as staying through the exit.</p>' : "";
  document.getElementById("results").innerHTML = `
    <section class="card res-card example-result" aria-labelledby="example-result-title">
      <h2 id="example-result-title">Illustrative award value</h2>
      <div class="example-result-grid">
        <div>
          ${o.unmodelled ? `<p class="say warn">${esc(o.notes[0])}</p>` : moneySummary(award, c, o)}
          ${timingWarning}
          ${earlyExercise ? '<p class="say warn">The Finland schedule allows early exercise. This example does not calculate the cash needed, tax timing or later sale proceeds for that path.</p>' : ""}
          ${!o.unmodelled && !o.blocked && o.staged && ch.tax !== "company" ? `<div class="say">Illustrative instalments<div class="years">${o.staged.map(y => `<div class="yr"><b>Year ${y.year}</b>${money(cur, y.gross)} gross, ${money(cur, y.tax)} estimated tax</div>`).join("")}</div></div>` : ""}
        </div>
        <div class="example-basis">
          <h3>Assumptions used</h3>
          ${assumptions(c, instrument, inp)}
          ${discount ? '<p class="example-note">This example assumes a 20% discount. Confirm the price in the Grant Notice.</p>' : ""}
        </div>
      </div>
      ${!o.unmodelled && !o.blocked ? `<details class="example-limits"><summary>Tax and valuation assumptions</summary>
        <p>${esc(T.note)} ${modelNotes} The calculator assumes the share value changes in a straight line between grant and exit. It leaves out other income, mobility, and tax arising at a separate exercise or sale.</p>
        <p>${esc(paymentNote(c, ch, o))}</p>
      </details>` : ""}
    </section>
    ${!o.unmodelled ? `<section class="card res-card" aria-labelledby="example-vesting-title"><h2 id="example-vesting-title">How the award vests</h2>
      ${timelineSvg(o)}
      ${vestingTable(o)}
      <div class="kpis">
        <div class="kpi"><b>Earned at ${o.leaves ? "leaving" : "the exit"}</b><span>${Math.round(earnedAtEnd * 1000) / 10}%</span><small>${Math.round(earnedAtEnd * o.units).toLocaleString("en-US")} of ${o.units.toLocaleString("en-US")}</small></div>
        <div class="kpi"><b>Kept</b><span>${Math.round((o.expired ? 0 : o.kept) * o.units).toLocaleString("en-US")}</span></div>
        <div class="kpi"><b>Lost</b><span>${Math.round((o.lostVested + o.lostUnvested + (o.expired ? o.kept : 0)) * o.units).toLocaleString("en-US")}</span></div>
      </div>${stackBar(o)}
      ${o.notes.map(n => `<p class="example-note">${esc(n)}</p>`).join("")}</section>` : ""}
    <section class="card res-card" aria-labelledby="example-clauses-title"><h2 id="example-clauses-title">Clauses that affect this outcome</h2>
      <ul class="clist">${clauseLinks.map(([id, t]) => `<li><a href="${linkWith("explainer.html", { go: id })}">${t}</a></li>`).join("")}</ul>
      <p class="small muted"><a href="${pageHref("scenarios.html")}">Review other scenarios</a></p></section>`;
}

function renderCtrl() {
  const c = state.view, inp = inputs(), T = TAXC[c];
  const jobs = JOBS.map(([k, t]) => `<option value="${k}" ${inp.job === k ? "selected" : ""}>${esc(t)}</option>`).join("");
  document.getElementById("ctrl").innerHTML = `
    <h2>Adjust the example</h2><p class="small muted">Change an input to see the effect on the estimate.</p>
    <div class="two"><div><label for="u">Award size</label><input id="u" type="number" min="1" step="100" value="${inp.units}"></div><div><label for="gp">Share value at grant (${T.cur})</label><input id="gp" type="number" min="0" step="1" value="${inp.gp}"></div></div>
    <div class="two"><div><label for="xp">Share value at exit (${T.cur})</label><input id="xp" type="number" min="0" step="1" value="${inp.xp}"></div><div><label for="sal">Yearly salary (${T.cur})</label><input id="sal" type="number" min="0" step="1000" value="${inp.sal}"></div></div>
    <label for="job">What happens to my job</label><select id="job">${jobs}</select>
    <label for="lm">Month I leave <span class="val" id="lmv">${inp.lm}</span></label><input id="lm" type="range" min="1" max="120" value="${inp.lm}" ${inp.job === "stay" ? "disabled" : ""}>
    <label for="xm">Month of the exit <span class="val" id="xmv">${inp.xm}</span></label><input id="xm" type="range" min="6" max="132" value="${inp.xm}">
    <p class="small muted" style="margin:12px 0 0">Month 12 is the first anniversary of the grant. Year 10 is month 120.</p>`;
  const bind = (id, key) => { const e = document.getElementById(id); e.oninput = () => { setParam(key, e.value); const v = document.getElementById(id + "v"); if (v) v.textContent = e.value; if (id === "job") renderCtrl(); renderResults(); }; };
  bind("u", "u"); bind("gp", "gp"); bind("xp", "xp"); bind("sal", "sal"); bind("job", "job"); bind("lm", "lm"); bind("xm", "xm");
}
function renderHead() {
  const sub = `<span class="lbl2">Country</span><div class="seg" role="group" aria-label="Country">${Object.keys(JUR).map(j => `<button type="button" data-j="${j}" aria-pressed="${j === state.view}">${JUR[j]}</button>`).join("")}</div>`;
  document.getElementById("head").innerHTML = siteHeader("outcome.html", sub);
  renderAwardGuide();
  document.querySelectorAll(".seg button").forEach(b => b.onclick = () => { state.view = b.dataset.j; for (const k of ["u", "gp", "xp", "sal"]) { const p = hashParams(); p.delete(k); history.replaceState(null, "", "#" + p.toString()); } setParam("v", state.view); renderHead(); renderCtrl(); renderResults(); });
}
function init() {
  const r = loadChoices(); CH = r.ch; GIVEN = r.given; TOTAL = r.total;
  document.getElementById("banner").innerHTML = sourceBanner(GIVEN, TOTAL);
  bindSourceBanner(); renderHead(); renderCtrl(); renderResults();
  const go = getParam("go", "");
  const target = ["faq", "glossary", "example", "award-calculator"].includes(go) &&
    (document.getElementById(go) || document.getElementById("award-calculator"));
  if (target) {
    if (target.tagName === "DETAILS") target.open = true;
    target.scrollIntoView({ block: "start" });
  }
}
if (typeof document !== "undefined" && document.getElementById("results")) init();
