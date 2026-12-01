"use strict";
/* The Grant Notice: the short per-person document. Everything that changes from employee to employee lives here;
   the plan rules (compose()) are written once and reused for every grant. Loaded after engine.js and gaps.js. */

const DOCS = { plan: "Plan rules (write once)", grant: "Grant Notice (one per employee)" };

function composeGrantNotice(plan, market = state.view) {
  const ch = awardForMarket(plan, market);
  const I = ch.instrument, p = pricing(ch);
  const award = { options: "Options over Shares", units: "Cash-settled Units", purchase: "Right to subscribe for Shares", restricted: "Restricted Shares" }[I];
  const rows = [
    ["Participant", PH("full name")],
    ["Employing company", ch.chinaPayroll ? "⟦CN⟧" : PH("the Group company that employs the Participant")],
    ["Country of work", market === "cn" ? "Mainland China" : JUR[market]],
    ["Country Schedule", market === "cn" && plan.gateCN === "yes" ? "Mainland China" : market === "fi" && plan.gateFI === "yes" ? "Finland" : "General plan terms"],
    ["Award", award],
    ["Number", PH("number")],
    ["Grant Date", PH("date")]
  ];
  if (I === "purchase") rows.push(["Subscription Date", PH("date")]);
  else rows.push(["Vesting Start Date", `${PH("date")}: the Grant Date unless stated otherwise`]);
  if (I === "options" || I === "units" || I === "purchase") {
    const when = I === "purchase" ? "Subscription Date" : "Grant Date";
    const price = p.zero ? "Nil" : (ch.price || "fmv") === "discount" ? `The FMV of a Share on the ${when} less the discount stated in the Plan: ${PH("amount per Share")}` : `The FMV of a Share on the ${when}: ${PH("amount per Share")}`;
    rows.push([p.term, price]);
    if (!p.zero) rows.push(["Valuation relied on", PH("independent valuation dated …")]);
  }
  const sched = vestSchedule(ch);
  rows.push(["Vesting", ch.needsUnitTerms ? PH("vesting terms in the China schedule") : I === "purchase" ? "None: the Shares are owned from subscription; the Company's buy-back right applies on leaving" : sched.kind === "milestones" ? `Earned when these milestones are met: ${PH("milestones")}` : vestPhrase(ch)]);
  if (I === "options" || I === "units") rows.push(["Expiry", ch.needsUnitTerms ? PH("expiry in the China schedule") : { y10: "Lapses on the tenth anniversary of the Grant Date", y5: "Lapses on the fifth anniversary of the Grant Date", exit: "Does not lapse before a Liquidity Event has taken place" }[ch.expiry || "y10"]]);

  const noun = { options: "options", units: "units", purchase: "shares", restricted: "restricted shares" }[I];
  const cash = I === "purchase" || I === "restricted" ? "You can sell shares only as the articles of association and any shareholders' agreement allow." : ({ exit: "You can cash in only when the company is sold or listed.", windows: "You can cash in when the company is sold or listed, or in a window the Board opens. A window is not guaranteed.", free: "You can cash in at any time on your written request once the award is earned." }[ch.when || "windows"]);
  const leave = I === "purchase" ? "If you leave, the Company may buy your shares back at fair value (at the lower of cost and fair value if you are dismissed for Cause)." : ((ch.keep || "keep") === "keep" ? `If you leave for any reason except Cause, you keep the ${noun} you have earned and lose the rest.` : `If you leave for any reason except Cause, the Company buys back the ${noun} you have earned, at fair value, and you lose the rest.`);
  const chinaCause = market === "cn" && ch.gateCN === "yes" && ch.cnCause === "yes";
  const cause = chinaCause
    ? "Earned awards are lost only on the grounds stated in the China Schedule, following lawful termination. If the termination is found unlawful, awards are restored."
    : I === "purchase" ? "" : { all: `If you are dismissed for Cause, you lose all your ${noun}, earned or not.`, unearned: `If you are dismissed for Cause, you lose the ${noun} you have not earned; what you earned is kept.`, fraud: `If you are dismissed for Cause, you lose the ${noun} you have not earned, and what you earned only if the Cause is fraud, theft or serious breach of confidentiality.` }[ch.cause || "all"];
  const keyTerms = [
    ["What you receive", { options: "Options: the right to buy Shares later at the price above. They are not shares and carry no vote or dividend.", units: p.zero ? "Units: a cash payment based on the full Share value. You do not receive Shares." : "Units: a cash payment that follows the growth in Share value. You do not receive Shares.", purchase: "The right to buy Shares at the price above, with your own money.", restricted: "Shares you receive for no payment and earn over time." }[I]],
    ch.chinaPayroll ? ["How you are paid", "The PRC employer pays in RMB through payroll and withholds tax. No exercise price is payable by you."] : null,
    ["When you can cash in", ch.needsUnitTerms ? "See the payment terms to be completed in the China Schedule." : cash],
    ["If you leave", ch.needsUnitTerms ? "See the leaver terms to be completed in the China Schedule." : leave],
    cause ? ["If you are dismissed for Cause", cause] : null,
    ["Board powers", { bounded: "The Board decides how the Plan applies, in good faith. It may not reduce what you have earned without your consent.", expert: "The Board decides how the Plan applies, with an independent expert for valuation and Cause disputes. It may not reduce what you have earned without your consent.", final: "The Board's decisions on the Plan are final and binding on you to the extent the law allows." }[ch.admin || "bounded"]],
    ["Changes to the Plan", { consent: "A change that affects your existing award needs your written agreement.", law: "The Company can change the Plan to follow the law, but never cuts what you have earned. Other changes to your award need your agreement.", majorityAwards: "A majority of the awards can approve a change that binds you. Your earned awards stay protected.", majorityPeople: "A majority of the participants can approve a change that binds you. Your earned awards stay protected." }[ch.changes || "consent"]],
    ["Tax", (ch.tax || "employee") === "employee" ? "Tax on the award is yours. The Company withholds where the law requires and does not top it up." : "The Company pays the tax on the award on top, so you receive the full amount net of tax."],
    ["Where disputes go", { hkcourts: "The courts of Hong Kong, subject to any right your local law gives you.", hkarb: "Arbitration in Hong Kong, subject to any right your local law gives you.", local: "The law and courts of the country where you work." }[ch.law || "hkcourts"]]
  ].filter(Boolean);

  const a = ch.accept || "esign";
  const acceptance = a === "wetink"
    ? "The Company and the Participant sign this Grant Notice, on paper or as a deed, with the Plan and any Country Schedule attached."
    : a === "click"
      ? "The Participant accepts by ticking the acceptance box next to this Grant Notice, which links to the Plan and any Country Schedule."
      : `By accepting this Grant Notice by verified e-signature, the Participant agrees to the Plan and any Country Schedule attached, confirms having received them at least ${PH("14")} days before accepting, and confirms having read the key terms above. The offer lapses if it is not accepted within ${PH("30")} days.`;
  return { title: "Grant Notice", intro: `This Grant Notice is issued under the ⟦CO⟧ equity plan (the "Plan"). The rules of the Plan are in the Plan document; this Notice contains only the terms that are personal to the Participant. Capitalised words have the meanings given in the Plan.`, rows, keyTerms, acceptance, sign: a === "wetink" ? ["For the Company", "Participant"] : ["Accepted by the Participant"] };
}

function grantNoticeHtml(ch) {
  const g = composeGrantNotice(ch), h = s => fillNames(s);
  return `<div class="gn"><h3 class="gn-t">${esc(g.title)}</h3><p>${h(g.intro)}</p>
    <table class="gn-tab"><tbody>${g.rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${h(v)}</td></tr>`).join("")}</tbody></table>
    <div class="gn-kt"><b>Key terms in plain words</b><ul>${g.keyTerms.map(([k, v]) => `<li><b>${esc(k)}.</b> ${esc(v)}</li>`).join("")}</ul></div>
    <p class="gn-ac"><b>Acceptance.</b> ${h(g.acceptance)}</p>
    <div class="gn-sg">${g.sign.map(s => `<div><span>${esc(s)}</span><i></i><small>Name, date</small></div>`).join("")}</div></div>`;
}
function grantNoticeText(ch) {
  const g = composeGrantNotice(ch), plain = s => { const d = document.createElement("div"); d.innerHTML = fillNames(s.replace(/<br>/g, "\n")); return d.textContent; };
  return `# ${g.title}\n\n${plain(g.intro)}\n\n` + g.rows.map(([k, v]) => `- **${k}:** ${plain(v)}`).join("\n") + `\n\n## Key terms in plain words\n\n` + g.keyTerms.map(([k, v]) => `- **${k}.** ${v}`).join("\n") + `\n\n## Acceptance\n\n${plain(g.acceptance)}\n\n` + g.sign.map(s => `${s}: ______________________  Name, date: ____________`).join("\n") + "\n";
}
