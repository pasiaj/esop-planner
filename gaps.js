"use strict";
/* Gap research: new decisions, risk ratings, clause text and explanations.
   Loaded right after engine.js. Sources: country research notes.
   Not legal or tax advice. */

/* ---------- 1. a new step "Plan rules" (index 5); Legal basics and Country terms move up by one ---------- */
FLOW.splice(5, 0, "Plan rules");
DECISIONS.forEach(d => { if (d.step >= 5) d.step++; });

/* ---------- 2. the new decisions ---------- */
const NO_SHARES_DELIVERED = "A cash bonus delivers no shares.";
const GAP_DECISIONS = {
  leavevest: { id: "leavevest", step: 2, by: ["vest"],
    title: () => "Does vesting continue during statutory leave (illness, parental, maternity)?",
    skip: ch => ch.instrument === "purchase" ? NO_VEST : ch.vlen === "milestones" ? "Milestones replace the time schedule." : null,
    std: () => "continue", main: () => ["continue", "pause"], other: () => ["silent"], otherLabel: "Another way",
    opts: {
      continue: O("Yes, it continues", "Statutory leave counts as service, so vesting carries on.",
        "Time on illness, parental or maternity leave still counts towards the award.",
        "Matches the law in all three markets; vesting never has to be tracked around leave.",
        "Almost always."),
      pause: O("It pauses during any unpaid leave", "Vesting stops while the employee is on unpaid leave and restarts afterwards.",
        "The award is delayed by the length of the leave, even leave the law protects.",
        "Fairer to those who stay at work, but it can be read as penalising people for taking family leave.",
        "Only for long, voluntary unpaid leave, and only if counsel confirms statutory leave is excluded."),
      silent: O("The contract does not say", "Nothing is written about leave.",
        "Unclear whether time on leave counts.",
        "Least drafting; any doubt is read against the company as the drafter.",
        "Rarely.")
    } },

  exitnotice: { id: "exitnotice", step: 3, by: ["exit"], noRec: true, noStd: true,
    title: () => "How long is the notice before awards must be used at an exit?",
    skip: ch => ch.instrument === "purchase" ? SHARE_SALE : (ch.exittreat === "assume" ? "The buyer must take the awards over, so no notice period is needed." : null),
    std: () => "days", main: () => ["days", "board"], other: () => [], otherLabel: "",
    opts: {
      days: Object.assign(O("A fixed number of days", "Participants get at least the notice you set with the slider before an exit.",
        "A known minimum time to decide and act before closing.",
        "A fixed minimum binds the company's deal timetable. The length is a drafting choice: the research gave no figure.",
        "Plans where staff should know the minimum notice in advance."), { slider: { key: "np", min: 1, max: 180, step: 1, def: 30, unit: " days" } }),
      board: O("Set by the Board for each event", "The Board gives reasonable notice and sets the period for each deal.",
        "Flexible, but the plan does not say how much notice you will get.",
        "Fits any deal timetable; the plan promises no minimum.",
        "Companies that cannot predict the deals they will face.")
    } },

  exittreat: { id: "exittreat", step: 3, by: ["exit"],
    title: () => "What happens to awards if the buyer takes over?",
    skip: ch => ch.instrument === "purchase" ? SHARE_SALE : null,
    std: () => "floor", main: () => ["board", "floor", "assume"], other: () => ["double"], otherLabel: "Extra protection for staff dismissed after a deal",
    opts: {
      board: O("The Board chooses", "The Board can have awards assumed, replaced, cashed out or exercised before closing.",
        "Earned awards take part in the deal; unearned awards depend on what the buyer and the Board agree.",
        "Maximum flexibility to meet a buyer's terms.",
        "When the type of deal cannot be predicted and you accept a challenge risk."),
      floor: O("The Board chooses, with a value floor and equal treatment", "As above, but a cash-out is never below the deal price less the price payable, and participants are treated like ordinary shareholders.",
        "A minimum value is guaranteed and nobody is treated worse than comparable participants.",
        "Still flexible, but the Board cannot cancel awards for nothing or favour some holders.",
        "A sensible default when you have no reason to choose otherwise."),
      assume: O("The buyer must assume or replace the awards", "If the buyer neither assumes nor replaces them, all awards vest in full.",
        "Value is protected: either the awards continue on equal terms or they are fully earned.",
        "A buyer who does not want to continue the plan pays for the whole award at once.",
        "Key staff, or when a deal is likely to end the plan."),
      double: O("As the value floor, and full vesting if dismissed after the deal", "Unearned awards vest in full if the employee is dismissed without Cause within 12 months after a deal.",
        "Protection for the unearned part exactly when the new owner ends the job.",
        "A buyer may resist and price it in.",
        "Teams that fear being let go after a sale.")
    } },

  admin: { id: "admin", step: 5, by: ["admin"],
    title: () => "How far do the Board's powers over the plan reach?",
    skip: () => null, std: () => "bounded", main: () => ["bounded", "expert"], other: () => ["final"], otherLabel: "Another way",
    opts: {
      bounded: O("Bounded: good faith, and no cutting of earned awards", "The Board runs the plan fairly; it cannot reduce an earned award without the employee's consent.",
        "Earned awards are protected and the Board must give reasons on request.",
        "Keeps control of grants, eligibility, administration and obvious errors.",
        "A sensible default when you have no reason to choose otherwise."),
      expert: O("Bounded, with an independent expert for two disputes", "As above; the employee can ask an independent expert to review a valuation or a Cause decision.",
        "A real second look at the two points most likely to be disputed.",
        "Fewer disputes reach court; expert fees and some delay.",
        "Plans where valuation and misconduct decisions are likely to be contested."),
      final: O("The Board's decisions are final and binding", "No review inside the plan.",
        "Little recourse if the Board reads the terms against you.",
        "Looks flexible, but it is likely partly unenforceable and invites a challenge.",
        "Rarely; not recommended.")
    } },

  reserve: { id: "reserve", step: 5, by: ["reserve"], noRec: true, noStd: true,
    title: ch => ch.instrument === "units" ? "How is the total number of notional units limited?" : "How is the share reserve for the plan set?",
    skip: () => null, std: () => "pct", main: () => ["pct", "undef"], other: () => [], otherLabel: "",
    opts: {
      pct: Object.assign(O("A percentage of the fully diluted shares", "Total awards are capped at the percentage you set with the slider.",
        "A visible ceiling on how many awards exist, so the size of the plan is known.",
        "Dilution is capped at the percentage you choose. The size is a business and investor decision, not a legal one, and this tool does not recommend a figure.",
        "Plans where shareholders or investors want the ceiling expressed as a share of the company."), { slider: { key: "rp", min: 1, max: 100, step: 1, def: 30, unit: "%" } }),
      undef: O("Not defined in the plan", "The plan states no limit on the total.",
        "The plan itself does not tell employees how large it can be.",
        "Flexible, but the plan promises nothing about size, so limits must come from shareholder approvals outside the plan.",
        "Companies that set the pool outside the plan document.")
    } },

  delivery: { id: "delivery", step: 5, by: ["reserve"],
    title: () => "How are shares delivered when an option is exercised?",
    skip: ch => ch.instrument === "units" ? NO_SHARES_DELIVERED : ch.instrument === "purchase" ? "Bought shares are issued when they are bought." : ch.instrument === "restricted" ? "Free shares are issued at grant." : null,
    std: () => "net", main: () => ["newonly", "net"], other: () => ["choice", "funded"], otherLabel: "Other ways",
    opts: {
      newonly: O("New shares only", "The company issues new shares and the employee pays the price in cash.",
        "Simple, but the employee must find the price and the tax in cash.",
        "No company cash needed; dilutes shareholders.",
        "When employees can fund the price."),
      net: O("New shares, and the employee may choose net settlement", "As above, and the employee may ask for fewer shares, with the rest of the value covering the price and the tax.",
        "No cash needed up front if they choose it.",
        "Fewer shares issued; no loan is made, so no financial-assistance issue.",
        "A sensible default when you have no reason to choose otherwise."),
      choice: O("The company chooses shares or cash", "The company decides case by case whether to deliver shares or pay cash.",
        "May get cash or shares; cash is taxed like pay, and shares can be taxed before they can be sold.",
        "Flexible on cash and on the share register, but a private company cannot use its own shares.",
        "When cash and the cap table must stay flexible."),
      funded: O("The company funds the exercise price (flagged)", "The company lends or pays the price for the employee.",
        "No cash needed at all.",
        "Not recommended: lending to buy its own shares is an offence unless a specific exception applies, and directors are excluded from one of them.",
        "Only if counsel has documented the permitted route.")
    } },

  eligible: { id: "eligible", step: 5, by: ["elig"],
    title: () => "Who can receive awards?",
    skip: () => null, std: () => "emp", main: () => ["emp", "officers"], other: () => ["subplan", "consult"], otherLabel: "Also consultants",
    opts: {
      emp: O("Employees only", "Only people employed by the company or a group company.",
        "Clear tax treatment as an employee.",
        "Simplest; excludes advisers and freelancers.",
        "A sensible default: the research rates it lowest risk in all three markets."),
      officers: O("Employees, officers and directors", "Adds officers and directors of the group.",
        "Directors who are not employees can take part.",
        "Fits the exemption for offers to insiders; more tax questions for non-employee directors.",
        "When board members or officers should share in the upside."),
      subplan: O("Plus consultants, under a separate sub-plan", "Individual consultants get their own letter with a tax warning and Board approval for each grant.",
        "Can take part without being employed, with the tax risk spelled out.",
        "Isolates the uncertain cases; more drafting and counsel review.",
        "A few key freelancers."),
      consult: O("Plus consultants, with no sub-plan", "Consultants get the same terms as employees.",
        "Same upside, but the tax treatment is unclear.",
        "Least drafting; real risk that a consultant is treated as an employee.",
        "Rarely; not recommended.")
    } },

  adjust: { id: "adjust", step: 5, by: ["adjust"],
    title: () => "How are awards adjusted for share splits and reorganisations?",
    skip: () => null, std: () => "formula", main: () => ["formula", "discretion"], other: () => ["none"], otherLabel: "Another way",
    opts: {
      formula: O("A fixed formula for splits, and a value-neutral Board adjustment for the rest", "Number and price change in proportion, so total value is unchanged.",
        "Predictable: a split changes nothing in value.",
        "Plain and defensible; the Board must work out the harder cases.",
        "A sensible default when you have no reason to choose otherwise."),
      discretion: O("The Board adjusts as it sees fit, without a formula", "No fixed formula; the Board decides what is fair.",
        "Less certain; relies on the Board acting fairly.",
        "Flexible, but open to challenge as one-sided.",
        "When you expect unusual reorganisations."),
      none: O("No adjustment", "Awards stay exactly as they are.",
        "A split could cut the value of the award.",
        "Simplest; unlikely to be accepted by staff.",
        "Rarely.")
    } },

  sharesterms: { id: "sharesterms", step: 5, by: ["rights"],
    title: () => "What terms apply to the shares once they are issued?",
    skip: ch => ch.instrument === "units" ? NO_SHARES_DELIVERED : null,
    std: () => "standard", main: () => ["standard", "plus"], other: () => ["discount"], otherLabel: "Another way",
    opts: {
      standard: O("Articles, drag and tag, pre-emption, and a call at FMV for every leaver", "The employee signs up to the articles and shareholder agreement; the company can buy shares back at fair value from anyone who leaves.",
        "Clear rules; leavers are paid fair value for shares they already own.",
        "One cap table process; drag-along works; needs cash or a buyer for the call.",
        "A sensible default when you have no reason to choose otherwise."),
      plus: O("As above, plus information and tag-along rights", "The employee also receives the annual accounts and can join a sale.",
        "Better protection as a minority holder.",
        "Little extra cost; slightly less flexibility.",
        "When shareholders-to-be expect to be kept informed."),
      discount: O("A call below fair value on any leaver (not recommended)", "The company can buy shares back at the lower of cost and fair value from any leaver.",
        "May lose value on shares already taxed.",
        "Cheaper retention, but legally exposed and often tax-inefficient for the employee.",
        "Rarely; not recommended.")
    } },

  withhold: { id: "withhold", step: 5, by: ["tax"],
    title: () => "How is tax collected on the award?",
    skip: () => null, std: () => "payout", main: () => ["payout", "shares"], other: () => ["anypay"], otherLabel: "Another way",
    opts: {
      payout: O("Only from the payout or the sale proceeds, never from wages", "Tax is taken from the award's own payout, not from salary or other pay.",
        "Pay is never touched.",
        "Lowest legal exposure; the company must fund the employer's tax charges.",
        "A sensible default when you have no reason to choose otherwise."),
      shares: O("From the payout, proceeds and shares; other pay only where lawful", "Adds sell-to-cover or net settlement on shares, and other recovery only as local law allows.",
        "Tax can be funded from shares; other pay is protected by the law.",
        "More flexible for real shares; tax must be settled before shares are delivered.",
        "Plans that deliver real shares."),
      anypay: O("From any pay or payment (flagged)", "The company may deduct tax and anything the employee owes from pay, bonus, expenses, proceeds or shares.",
        "Pay can be cut.",
        "Not recommended: deductions from wages are restricted or banned in all three markets.",
        "Only where counsel has cleared it for a specific country.")
    } },

  delay: { id: "delay", step: 5, by: ["tax"],
    title: () => "May settlement be delayed for tax and legal steps?",
    skip: () => null, std: () => "d30", main: () => ["d30", "none"], other: () => ["open"], otherLabel: "Another way",
    opts: {
      d30: O("Up to 30 days, then interest", "A short, fixed delay for valuation, tax and legal steps.",
        "Payment is predictable.",
        "A workable window; interest is owed after it.",
        "A sensible default when you have no reason to choose otherwise."),
      none: O("No delay", "Settlement happens as soon as it is due.",
        "Fastest payment.",
        "No time for valuation or legal steps; any statutory hold still applies.",
        "When payments are simple and rare."),
      open: O("Open-ended until the steps are done (flagged)", "No time limit while compliance steps are completed.",
        "Money can be held back while its value changes.",
        "Not recommended: it can look like withholding pay and is weak against default interest.",
        "Rarely.")
    } },

  mobility: { id: "mobility", step: 5, by: ["mobility"],
    title: () => "What happens if the employee moves to another country?",
    skip: () => null, std: () => "notify", main: () => ["notify", "tell"], other: () => ["ends"], otherLabel: "Another way",
    opts: {
      notify: O("The award continues; the employee informs the company; tax is split by days worked", "A move does not end the award; the employee gives a few facts for tax reporting.",
        "The award is kept; tax follows where the work was done.",
        "The company can file on time and withhold correctly; some admin.",
        "A sensible default when you have no reason to choose otherwise."),
      tell: O("The award continues; the employee only tells the company promptly", "A one-line duty to tell, with all tax left to the employee.",
        "Simple.",
        "Cheap, but the company may miss statutory filings and holdbacks.",
        "Very small teams."),
      ends: O("Moving ends participation (flagged)", "On a move the award is paid out or lapses.",
        "May lose value or be taxed early.",
        "Not recommended: harsh on mobile staff and, if earned awards lapse, hard to enforce.",
        "Rarely.")
    } },

  status: { id: "status", step: 5, by: ["wages"],
    title: () => "How does the award relate to pay and employment?",
    skip: () => null, std: () => "discretionary", main: () => ["discretionary", "absolute"], other: () => ["silent"], otherLabel: "Another way",
    opts: {
      discretionary: O("Discretionary and outside pay, to the extent the law allows; no right to a job", "The contract states its intent and respects the limits of the law.",
        "Honest wording; all statutory rights stay.",
        "The best protection the law allows without over-claiming.",
        "A sensible default when you have no reason to choose otherwise."),
      absolute: O("Absolutely excluded from pay for every purpose (flagged)", "The award is declared not to be pay, whatever the law says.",
        "Neutral if the clause is void.",
        "Not recommended: terms cutting statutory rights are void and the over-claim damages credibility.",
        "Rarely."),
      silent: O("The contract does not say (flagged)", "Only the plan's own terms are set out.",
        "No waiver of any right.",
        "No express position on notice pay, severance or benefits if challenged.",
        "Rarely.")
    } },

  accept: { id: "accept", step: 5, by: ["accept"],
    title: () => "How does the employee accept, and which documents bind?",
    skip: () => null, std: () => "esign", main: () => ["esign", "click"], other: () => ["wetink"], otherLabel: "Another way",
    opts: {
      esign: O("Verified e-signature on a short Grant Notice, with the Plan and Country Schedule attached", "A key-terms box, the full documents, and a review period before signing.",
        "Sees and keeps every document, with the hard terms highlighted.",
        "Best proof of acceptance and notice; needs a signing tool and version control.",
        "A sensible default when you have no reason to choose otherwise."),
      click: O("Click to accept on a web page", "One tick; the plan is linked.",
        "Quick, but easy to accept without reading.",
        "Cheap, with weak proof and a plan that may change after the click.",
        "Rarely."),
      wetink: O("Signed on paper, or as a deed", "Both sides sign in ink or execute a deed.",
        "Maximum solemnity.",
        "Strongest proof but slow for remote staff; mistakes in the formalities add risk.",
        "A few senior hires.")
    } },

  newcountry: { id: "newcountry", step: 5, by: ["other"],
    title: () => "May the company grant awards in a country that has no country schedule?",
    skip: () => null, std: () => "screen", main: () => ["screen", "cleared"], other: () => ["fix"], otherLabel: "Another way",
    opts: {
      screen: O("Only after a short local screen, as cash-settled units by default", "Tax, securities, exchange control, data, employment law and forum are checked first.",
        "Terms that can actually be paid and enforced.",
        "Scales across countries at moderate cost; a screening effort for each country.",
        "A sensible default when you have no reason to choose otherwise."),
      cleared: O("Not until it has been cleared in writing", "No award until local advice has signed it off.",
        "No award until cleared.",
        "Lowest legal risk; slow and may exclude staff.",
        "When local advice is easy to get."),
      fix: O("Yes, fix problems later (flagged)", "Use the general terms everywhere and deal with local issues at payout.",
        "Looks generous, but terms may be void or unpayable.",
        "Not recommended: cheapest now, most exposed later.",
        "Rarely.")
    } }
};

(function insertGapDecisions() {
  const at = id => DECISIONS.findIndex(d => d.id === id);
  DECISIONS.splice(at("vfreq") + 1, 0, GAP_DECISIONS.leavevest);
  DECISIONS.splice(at("unearned") + 1, 0, GAP_DECISIONS.exittreat);
  DECISIONS.splice(at("exittreat") + 1, 0, GAP_DECISIONS.exitnotice);
  const block = ["admin", "reserve", "delivery", "eligible", "adjust", "sharesterms", "withhold", "delay", "mobility", "status", "accept", "newcountry"].map(k => GAP_DECISIONS[k]);
  DECISIONS.splice(at("tax"), 0, ...block);
})();

/* ---------- 3. clause order and numbering ---------- */
CLAUSES.length = 0;
CLAUSES.push(
  ["def", "Definitions"], ["grant", "Awards and Grant Notices"], ["elig", "Eligibility"], ["admin", "Administration"], ["reserve", "Share reserve and delivery"],
  ["vest", "Vesting"], ["pay", "Exercise or payment"], ["settle", "Price and settlement"], ["exit", "Exit treatment"], ["adjust", "Adjustments"],
  ["leave", "Leaving the company"], ["rights", "Shareholder rights and transfers"], ["tax", "Taxes and withholding"], ["mobility", "Moves between countries"],
  ["wages", "Not part of employment"], ["accept", "Acceptance and documents"], ["law", "Governing law and courts"], ["changes", "Changes"],
  ["other", "Other countries"], ["fi", "Finland: employees of the Finnish subsidiary"], ["cn", "Mainland China: employees of the PRC subsidiary"]
);
renumberClauses();

/* ---------- 4. contract text ---------- */
const gAw = ch => ch.instrument ? NOUN[ch.instrument] + "s" : "awards";
const PL = (ch, o, u, p, r) => ({ options: o, units: u, purchase: p, restricted: r }[ch.instrument] || o);

const GAP_TEXT = {
  elig: ch => {
    const aw = gAw(ch), e = ch.eligible || "emp";
    const who = {
      emp: `Only individuals who are employees of the Company or of a group company when the Board makes the grant may receive ${aw}.`,
      officers: `Only employees, officers and directors of the Company or of a group company may receive ${aw}.`,
      subplan: `Employees, officers and directors of the Company or of a group company may receive ${aw}. An individual consultant may receive ${aw} only under a separate consultancy letter that the Board approves for each grant, that states the tax risk to the consultant and that may shorten the period for exercise or payment.`,
      consult: `Employees, officers, directors and individual consultants engaged under a written consultancy agreement may receive ${aw}, with Board approval of each grant. A consultant is responsible for their own tax.`
    }[e];
    return `${who} The Board decides who receives an award and how many, on documented, objective criteria such as role, level and performance, and without discrimination. No one is entitled to a grant, and a country schedule may narrow who is eligible there.`;
  },

  admin: ch => {
    const a = ch.admin || "bounded";
    const guard = "The Board may not reduce or change an award already earned, or its economic terms, without the Participant's written consent, except for the adjustments in the clause on Adjustments, the treatment on a Liquidity Event and changes the law requires. Nothing in this Plan limits mandatory rights under local law, including the right to go to a court.";
    const base = "The Board administers the plan and interprets this Plan. It acts in good faith, for the purposes of the plan and consistently between participants, and gives its reasons in writing on request. It may correct an obvious clerical or arithmetic error after telling the Participant.";
    if (a === "final") return `The Board administers the plan and interprets this Plan, and its decisions are final and binding on the Participant to the extent the law allows. ${guard}`;
    if (a === "expert") return `${base} If the Participant disputes the FMV or a finding of Cause, the Participant may ask for review by an independent expert chosen jointly, whose fees are paid by ${PH("who pays")}; the expert's review does not remove the right to go to a court. ${guard}`;
    return `${base} ${guard}`;
  },

  reserve: ch => {
    const r = ch.reserve || "pct", I = ch.instrument, d = ch.delivery || "net", pctv = reservePct();
    if (r === "undef") {
      const what = I === "units" ? "Units" : "Shares";
      const free = `The Plan states no limit on the total number of ${what} that may be awarded under it. The Board grants within the authority that the shareholders give from time to time, and states the number of ${what} in each Grant Notice.`;
      if (I !== "options") return free;
      ch = Object.assign({}, ch, { reserve: "pct" }); // the delivery wording below does not depend on the size
      var cap = free;
    }
    else {
      var cap = I === "units"
        ? `The total number of Units outstanding at any time may not exceed ${pctv}% of the Company's fully diluted share capital, counting each Unit as one Share. Units are a notional measure: this cap limits Units and does not issue or reserve any Shares. The Board states the number of Units in each Grant Notice.`
        : `The total number of Shares that may be issued under the plan, including under this Plan, may not exceed ${pctv}% of the Company's fully diluted share capital. Any increase needs a further shareholder resolution. The Board states the number of Shares in each Grant Notice.`;
      if (I === "units") return cap;
    }
    if (I !== "options") return cap;
    const way = {
      newonly: "Shares are delivered only by issuing new Shares within that authority.",
      net: "Shares are delivered by issuing new Shares within that authority. At exercise the Participant may elect in writing to receive fewer Shares, the Company keeping Shares to the value of the price and any tax; the Company lends no money.",
      choice: "On exercise the Company may deliver new Shares or pay cash of equal value, as it chooses; cash is paid after tax is withheld as the law requires.",
      funded: `The Company may pay or lend the Exercise Price for the Participant, but only where the law on financial assistance for employee share schemes allows it ${PH("counsel to confirm the route; not for directors without it")}.`
    }[d];
    return `${cap} ${way}`;
  },

  exit: ch => {
    const e = ch.exittreat || "floor", I = ch.instrument;
    const act = I === "units" ? "paid" : I === "restricted" ? "sold with the other Shares" : "exercised";
    const menu = `If a Liquidity Event occurs, the Board may have each award assumed or replaced by the buyer, cashed out, or ${I === "units" ? "paid out" : I === "restricted" ? "sold with the other Shares" : "exercised"} within ${ch.exitnotice === "board" ? "a reasonable notice period that the Board sets for that Liquidity Event" : "a notice period of at least " + sliderVal(GAP_DECISIONS.exitnotice.opts.days.slider) + " days"}. An award that is not assumed, replaced or cashed out may be ${act} before closing if vested, and an unvested award lapses unless this Plan says otherwise. Any cash-out is paid through the Participant's employer after tax is withheld as the law requires.`;
    const floor = " A cash-out pays at least the price per Share paid to shareholders less any price payable on the award, a replacement award keeps the same value and vesting terms, and participants are treated no worse than ordinary shareholders and no worse than comparable participants.";
    if (e === "board") return menu;
    if (e === "assume") return `If a Liquidity Event occurs, the buyer must assume each award or replace it with an award of equal value and vesting terms. If the buyer does neither, all unearned awards vest in full immediately before the Liquidity Event, and vested awards are paid at the price per Share paid to shareholders less any price payable. Any payment is made through the Participant's employer after tax is withheld as the law requires.`;
    if (e === "double") return `${menu}${floor} If an assumed or replacement award is followed within 12 months after the Liquidity Event by the Participant's dismissal without Cause, all unearned awards vest in full on the dismissal.`;
    return `${menu}${floor}`;
  },

  adjust: ch => {
    const a = ch.adjust || "formula", U = ch.instrument === "units" ? "Units" : "awards", price = ch.instrument === "units" ? "Strike Value" : "price payable";
    if (a === "none") return `No adjustment is made for a split, consolidation, bonus issue or other change in the Shares. The terms of ${U} change only by written agreement with the Participant.`;
    if (a === "discretion") return `If the Shares are split, consolidated or reorganised, or bonus Shares are issued, the Board adjusts the ${U} in the way it considers fair, in good faith and consistently between participants. The adjustment is not a new grant or a release of the award, no payment is made for fractions (round down), and an adjustment may not reduce an award already earned.`;
    return `If the Shares are split, consolidated or reorganised, or bonus Shares are issued, the number of ${U} and the ${price} are adjusted in proportion so that the total value and the total ${price} do not change. For any other change affecting the Shares, the Board makes a value-neutral adjustment in good faith. An adjustment is not a new grant or a release of the award, the original Grant Date is kept, no payment is made for fractions (round down), and no adjustment is made for new Shares issued at FMV.`;
  },

  rights: ch => {
    const I = ch.instrument, s = ch.sharesterms || "standard";
    if (I === "units") return `Units give no vote, dividend, information or other shareholder right and are not shares or securities. Units cannot be transferred, pledged or assigned, except by will or under the law of inheritance, and the estate is paid only on proof of the personal representative's authority.`;
    const before = I === "options" ? `Until Shares are issued the Participant has no vote, dividend or other shareholder right. Options cannot be transferred, pledged or assigned, except by will or under the law of inheritance; the estate may exercise vested Options within ${PH("12")} months after death, and only through the personal representative on proof of authority.` : `Awards cannot be transferred, pledged or assigned, except by will or under the law of inheritance.`;
    const terms = {
      standard: `As a condition of receiving Shares, the Participant signs a joinder to the articles and any shareholders' agreement, which include drag-along, tag-along, pre-emption and transfer limits. The Company, its nominee or another shareholder may buy Shares held under this Plan from any leaver at FMV within ${PH("12")} months after leaving.`,
      plus: `As a condition of receiving Shares, the Participant signs a joinder to the articles and any shareholders' agreement, which include drag-along, pre-emption and transfer limits. The Participant also has tag-along rights on a sale and receives the Company's annual accounts. The Company, its nominee or another shareholder may buy Shares held under this Plan from any leaver at FMV within ${PH("12")} months after leaving.`,
      discount: `As a condition of receiving Shares, the Participant signs a joinder to the articles and any shareholders' agreement, which include drag-along, tag-along, pre-emption and transfer limits. The Company, its nominee or another shareholder may buy Shares held under this Plan from any leaver at the lower of cost and FMV within ${PH("12")} months after leaving.`
    }[s];
    const cause = s === "discount" ? "" : I === "options" ? " The consequences of Cause in the clause on Leaving the company apply only to Options not yet exercised." : I === "purchase" ? " For Shares bought under this Plan this price applies to every leaver and prevails over any different price for Cause in the clause on Leaving the company." : " Unvested Shares are forfeited under the clause on Leaving the company; this price applies to vested Shares.";
    return `${before} ${terms}${cause}`;
  },

  mobility: ch => {
    const m = ch.mobility || "notify";
    if (m === "tell") return "The award continues if the Participant moves to another country or works abroad. The Participant must tell the Company promptly of any such move and bears all taxes in any country.";
    if (m === "ends") return "If the Participant moves to another country, participation ends and the award is paid out at its value on that date or lapses, as the Board decides, to the extent the law allows.";
    return `The award continues if the Participant moves to another country or works abroad. The Participant must tell the Company in writing before the move or, if that is not possible, within ${PH("30")} days, and give only what tax reporting and withholding need: the country of work, the days worked in each country and the country of tax residence. Tax on the award is split by the days the Participant worked in each country during vesting, as the law of those countries requires, and the Company may change only the payment route and withholding to follow local law. The Company uses this information for that purpose only.`;
  },

  wages: ch => {
    const w = ch.status || "discretionary";
    if (w === "absolute") return "The award is not remuneration for any purpose, and no compensation is due for it on any termination of employment. This Plan gives no right to continued employment.";
    if (w === "silent") return "This Plan gives no right to continued employment, and the plan's own terms are set out in this Plan.";
    return "The grant is discretionary and, to the extent the law allows, is not part of salary or wages and is not counted for notice pay, severance, long-service pay, holiday pay, social insurance or other benefits. No one is entitled to a future grant; each grant is a separate Board decision and is not promised in the employment contract. This Plan gives no right to continued employment and does not limit any right that the law gives and that cannot be waived.";
  },

  accept: ch => {
    const a = ch.accept || "esign";
    if (a === "click") return `The Participant accepts by ticking a box on a web page that links to the Plan and the Country Schedule. The Company keeps a record of the date and of the version of the documents shown. The offer lapses if it is not accepted within ${PH("30")} days.`;
    if (a === "wetink") return `The Participant and the Company sign the Grant Notice on paper, or as a deed, with the Plan and the Country Schedule attached. The offer lapses if it is not signed within ${PH("30")} days.`;
    return `The Participant accepts by verified e-signature on a short Grant Notice that sets out the key terms in a highlighted box, including forfeiture, Board discretion, changes, tax and where disputes go, and that attaches the Plan and the Country Schedule. The Participant receives all documents at least ${PH("14")} days before accepting and may ask questions. The offer lapses if it is not accepted within ${PH("30")} days; the Company keeps the signed Notice and a record of the version of the Plan. If the documents conflict, the applicable Country Schedule prevails where it differs, subject to mandatory law; otherwise the Grant Notice prevails over the general Plan rules.`;
  },

  other: ch => {
    const n = ch.newcountry || "screen";
    if (n === "cleared") return "The Company does not grant awards to a Participant in a country without a country schedule until local advice has cleared the grant in writing. Until then no award is made.";
    if (n === "fix") return "The Company may grant awards in a country without a country schedule on these terms and deal with local issues later. If a term cannot be applied there, the Board may adjust the payment route to follow local law.";
    return "The Company grants awards in a country without a country schedule only after a short local screen of tax and payroll, securities, exchange control, data protection, employment law and the forum for disputes, and records the result in writing. Unless the screen clears something else, the award in that country is a cash-settled Unit.";
  }
};

const GAP_APPEND = {
  vest: ch => {
    const d = byId("leavevest");
    if (d.skip(ch)) return "";
    const v = ch.leavevest || "continue";
    if (v === "pause") return "Vesting pauses during any period of unpaid leave and resumes afterwards, and the vesting dates move by the length of the pause.";
    if (v === "silent") return "";
    return "Vesting continues during statutory leave (illness, parental and maternity leave), which counts as service. Vesting does not pause or slow because of such leave, and no award is forfeited during it.";
  },
  tax: ch => {
    const w = ch.withhold || "payout", d = ch.delay || "d30";
    const guard = "Nothing in this Plan allows the Company to deduct any amount from wages or other sums due to the Participant beyond what local law allows.";
    const how = {
      payout: "Tax and employee charges are withheld only from the payout or the sale proceeds of the award, never from salary, wages or other pay.",
      shares: "Tax and employee charges are withheld from the payout, the sale proceeds or the Shares (by sell-to-cover or net settlement at the Participant's written election at exercise), and tax is settled before any Shares are delivered. Other recovery is made from other pay only where local law allows and after notice.",
      anypay: "The Company may deduct tax and any amount the Participant owes it from the payout, the sale proceeds, Shares, salary, bonus, expenses or other sums, to the extent the law allows."
    }[w];
    const wait = {
      d30: `The Company may delay settlement by up to 30 days for valuation, tax and legal steps, and pays interest at ${PH("rate")} on any delay beyond that; where the law requires a hold, it lasts only as long as the law requires.`,
      none: "Settlement is not delayed for tax or legal steps, apart from any hold the law requires.",
      open: "The Company may delay settlement until the tax, legal and compliance steps are complete, with no fixed time limit."
    }[d];
    return `${how} ${wait} ${guard}`;
  }
};

/* Wrap compose: the base text first, then the gap text. Cross-references added by the country terms (xref spans) are kept. */
const XREF_RE = / <span class="xref">[\s\S]*?<\/span>/g;
const baseCompose = compose;
compose = function (ch) {
  const t = baseCompose(ch);
  for (const k in GAP_TEXT) {
    const x = typeof t[k] === "string" ? (t[k].match(XREF_RE) || []).join("") : "";
    t[k] = GAP_TEXT[k](ch, t) + x;
  }
  for (const k in GAP_APPEND) {
    const add = GAP_APPEND[k](ch);
    if (!add) continue;
    const cur = t[k] || "", i = cur.search(/ <span class="xref">/);
    t[k] = i < 0 ? cur + " " + add : cur.slice(0, i) + " " + add + cur.slice(i);
  }
  return t;
};

/* ---------- 5. risk ratings ---------- */
function addRisk(decisionId, optionId, perMarket) {
  const d = RISK[decisionId] || (RISK[decisionId] = {});
  const o = d[optionId] || (d[optionId] = {});
  for (const m in perMarket) {
    if (o[m] === undefined) o[m] = perMarket[m];
    else if (Array.isArray(o[m]) && Array.isArray(perMarket[m])) o[m] = o[m].concat(perMarket[m]);
  }
}
const HKA = "Research notes", HKB = "Research notes", FIA = "Research notes", FIB = "Research notes", CNA = "Research notes", CNB = "Research notes";

addRisk("leavevest", "pause", {
  hk: [X("medium", "Slowing vesting for people on statutory maternity, paternity or sick leave risks being a discriminatory term; the discrimination ordinances were not read.", `${HKB} T12 item 8`)],
  fi: [X("medium", "Suspending vesting for family leave risks breaching the Equality Act (8 section); a bonus scheme that excluded long family leave was found contrary to it (TAS 301/2023).", `${FIB} T12 S8`)],
  cn: [X("medium", "Pausing vesting for statutory leave risks a discrimination claim; the rules were not checked in full.", `${CNB} T12 item 8`)]
});
addRisk("leavevest", "silent", {
  hk: [X("low", "The research advises that vesting continues during all statutory leave; saying nothing leaves the point open.", `${HKB} T12 item 8`)],
  fi: [X("low", "Vesting on continued employment continues unless the plan says active service; saying nothing leaves the point open.", `${FIB} T12 S8`)],
  cn: [X("low", "The research advises defining service to include statutory leave; saying nothing leaves the point open.", `${CNB} T12 item 8`)]
});

addRisk("exittreat", "board", {
  hk: [X("medium", "With no value floor the Board could cash out or let awards lapse at a low price; a court would still require good faith.", `${HKA} T4`)],
  fi: [X("medium", "If awards are not assumed or replaced, vested awards take part and unvested lapse with no promise of equal treatment; it reads one-sided.", `${FIA} T4`)],
  cn: [X("medium", "Open Board discretion at a deal is the least defensible form in China; the research rates full discretion medium-high, and this version cannot cancel awards for nothing.", `${CNA} T4`)]
});
addRisk("exittreat", "assume", {
  cn: [X("low", "Legally low risk, but vesting everything at one deal means a large single payout, which the research rates high commercially and for tax.", `${CNA} T4`)]
});

addRisk("admin", "final", {
  hk: [X("medium", "'Final and binding' wording does not remove the duty to act in good faith and rationally; it looks one-sided and invites a challenge.", `${HKA} T1`)],
  fi: [X("high", "Likely partly unenforceable and open to adjustment under section 36 of the Contracts Act; it cannot oust court review.", `${FIA} T1`)],
  cn: [X("high", "Final and binding interpretation is the least enforceable form in China and is likely to be read against the company.", `${CNA} T1`)]
});

addRisk("delivery", "choice", {
  hk: [X("medium", "Cash settlement is salary-like and a transfer attracts stamp duty; a private company cannot use its own shares from treasury.", `${HKA} T2`)],
  fi: [X("high", "Delivery in shares with no cash route creates tax on a benefit with no cash to pay it (dry income).", `${FIA} T2`)]
});
addRisk("delivery", "funded", {
  hk: [X("high", "Paying or lending the exercise price is financial assistance (Companies Ordinance s.275) unless s.280, 281 or 283 is met, and directors are excluded from s.281.", `${HKA} T2`)]
});

addRisk("eligible", "officers", {
  fi: [X("medium", "Non-employee directors are taxed as salary, with more tax questions, possible dry income and different leaver treatment.", `${FIA} T3`)]
});
for (const o of ["subplan", "consult"]) addRisk("eligible", o, {
  hk: [X("medium", "Consultant awards have unclear tax treatment in Hong Kong, and a consultant may be reclassified as an employee.", `${HKA} T3`)],
  fi: [X("high", "Contractors' awards fall outside the Finnish work-option regime, and the misclassification risk is real.", `${FIA} T3`)],
  cn: [X("medium", "Contractors need a separate commercial-form award with its own tax treatment, and dispatch workers are not eligible unless counsel clears it.", `${CNA} T3`)]
});

addRisk("adjust", "discretion", {
  fi: [X("high", "Board discretion over adjustments carries the same section 36 and contra proferentem exposure as open discretion over granted awards.", `${FIA} T5`)],
  cn: [X("medium", "Board discretion, final, is rated medium; a formula with an independent valuer for disputes is the low-risk form.", `${CNA} T5`)]
});
addRisk("adjust", "none", {
  hk: [X("medium", "A split would destroy value; the research judges this unlikely to be accepted by staff.", `${HKA} T5`)]
});

addRisk("sharesterms", "discount", {
  hk: [X("medium", "A call below FMV makes shares forfeitable, so they are taxed as a back-end award at vesting (DIPN 38 paras 59-61), and it may be challenged as a penalty.", `${HKA} T6`)],
  fi: [X("high", "A call below FMV on shares from exercised options leaves the employee taxed as earned income on value they never receive.", `${FIA} cross-cutting finding; T6`)]
});

addRisk("withhold", "shares", {
  fi: [X("low", "Sell-to-cover or net settlement is accepted practice, but tax must be settled before shares are delivered.", `${FIB} T7`)]
});
addRisk("withhold", "anypay", {
  hk: [X("high", "Deducting option tax from wages or other sums is likely void and an offence under section 32 of the Employment Ordinance; set-off is barred (Xu Yi Jun).", `${HKB} T7`)],
  fi: [X("high", "Deduction from salary or bonus is unlawful beyond the protected portion and cannot be agreed away (Employment Contracts Act 2:17).", `${FIB} T7`)],
  cn: [X("high", "General set-off and open-ended withholding conflict with the Wage Provisions and the Labour Contract Law if the payout is treated as wages.", `${CNB} T7`)]
});

addRisk("delay", "open", {
  hk: [X("medium", "An open-ended postponement is not supported; a payout that counts as wages must be paid within 7 days.", `${HKB} T7`)],
  fi: [X("medium", "Money is delayed while its value may fall, and the clause is weak against default interest.", `${FIB} T7`)],
  cn: [X("medium", "Open-ended postponement drifts toward withholding pay; it is low only if tied to the next payroll run with interest.", `${CNB} T7`)]
});

addRisk("mobility", "tell", {
  hk: [X("medium", "A bare duty to tell the company may be too vague for it to file the IR56G on time and apply the holdback.", `${HKB} T8`)],
  cn: [X("medium", "The PRC employer cannot apportion tax by work days without day counts.", `${CNB} T8`)]
});
addRisk("mobility", "ends", {
  hk: [X("medium", "Treating a move as a leaver event is harsh and may breach fairness principles if misapplied.", `${HKB} T8`)],
  fi: [X("high", "A hard stop on mobility penalises a lawful move (section 36, free movement and equal treatment arguments).", `${FIB} T8`)],
  cn: [X("high", "If earned units lapse on relocation, the clause is an enforceability problem.", `${CNB} T8`)]
});

addRisk("status", "absolute", {
  hk: [X("high", "A term cutting Employment Ordinance rights is void, and over-claiming damages credibility.", `${HKB} T9`)],
  fi: [X("high", "Mandatory pay rules and compensation under Employment Contracts Act 12:2 cannot be waived (section 36).", `${FIB} T9`)],
  cn: [X("medium", "A court looks at substance, and social insurance rules may still count the payout.", `${CNB} T9`)]
});
addRisk("status", "silent", {
  hk: [X("medium", "No express position on notice pay, severance or MPF if the award is challenged.", `${HKB} T9`)],
  cn: [X("high", "No express 'not wages' position if the award is challenged.", `${CNB} T9`)]
});

addRisk("accept", "click", {
  hk: [X("medium", "Weak proof of acceptance and of which version of the plan applied.", `${HKB} T10`)],
  fi: [X("medium", "Weak evidence, and onerous terms may not bind.", `${FIB} T10`)],
  cn: [X("high", "Weak proof of identity and intent, and no proof the onerous terms were explained (Civil Code Art. 496).", `${CNB} T10`)]
});

addRisk("newcountry", "fix", {
  cn: [X("high", "Terms may be void or unpayable where no screen was done; China shows the exchange-control and labour issues a screen would find.", `${CNB} T11`)]
});

/* ---------- 6. explanation texts for the explainer page ---------- */
const GAP_WHY = {
  elig: ["This clause says who may receive an award and who decides. It keeps grants tied to documented reasons rather than favour.", "Who is eligible also decides how the award is taxed and whether a securities exemption applies."],
  admin: ["Someone has to run the plan and read it when it is unclear. This clause says who, and how far that person's power goes.", "Courts expect a company's discretion over an employee's rights to be used in good faith, so the clause states that limit up front."],
  reserve: ["The reserve caps the plan, so everyone knows the most the company can promise. It also says how shares reach the employee without the company lending money to buy its own shares.", "Without a cap, grants can outrun what the shareholders approved."],
  exit: ["Awards are most valuable, and most contested, when the company is sold. This clause says what the Board and the buyer may do with them.", "It also protects employees against being cashed out for less than other holders get."],
  adjust: ["A share split or reorganisation changes the numbers without changing the value. This clause makes sure the award follows the shares.", "A fixed rule is more predictable than discretion."],
  rights: ["An award holder is not yet a shareholder. This clause says what that means, who may inherit, and the rules that apply once shares are issued.", "It also says how the company can buy shares back from a leaver."],
  mobility: ["Staff move between countries during a vesting period. This clause keeps the award alive and gets the company the facts it needs to tax and report correctly.", "It asks only for what tax reporting needs."],
  accept: ["A promise this valuable should be accepted clearly, with the hard terms in view. This clause says how, and which document wins if they differ.", "Good records of acceptance protect both sides."],
  other: ["The plan may one day reach staff in a country nobody has checked. This clause stops awards being made there until someone has looked at the local rules.", "Cash-settled units are the safer default."]
};
const GAP_TRADE = {
  "leavevest.continue": "Leave time still counts, so someone on long leave keeps earning.",
  "leavevest.pause": "Can be read as penalising people for family or medical leave.",
  "leavevest.silent": "Any doubt about leave is read against the company.",
  "exitnotice.days": "A fixed minimum binds the company's deal timetable.",
  "exitnotice.board": "Employees cannot tell in advance how much notice they will get.",
  "exittreat.board": "Unearned awards depend on the buyer and the Board, with no guaranteed value.",
  "exittreat.floor": "Limits creative deal terms.",
  "exittreat.assume": "A buyer who does not want to continue the plan pays for the whole award at once.",
  "exittreat.double": "A buyer may resist, and it may lower the price.",
  "admin.bounded": "The company cannot rebalance the plan later without consent.",
  "admin.expert": "Expert fees and some delay.",
  "admin.final": "Likely partly unenforceable and invites a challenge.",
  "reserve.pct": "A percentage hides the absolute number, which moves as shares are issued.",
  "reserve.undef": "Employees cannot check the size of the plan from the plan itself.",
  "delivery.newonly": "The employee must find the price and the tax in cash.",
  "delivery.net": "The company must write the election so that it never advances money.",
  "delivery.choice": "Cash is taxed like pay and shares may be taxed before they can be sold.",
  "delivery.funded": "Lending to buy its own shares is an offence unless an exception applies.",
  "eligible.emp": "Advisers and freelancers cannot take part.",
  "eligible.officers": "More tax questions for non-employee directors.",
  "eligible.subplan": "More drafting, and counsel must review each consultant grant.",
  "eligible.consult": "A consultant may be treated as an employee, with unclear tax.",
  "adjust.formula": "The Board must still work out the harder reorganisations.",
  "adjust.discretion": "Open to challenge as one-sided.",
  "adjust.none": "A split could cut the value of the award.",
  "sharesterms.standard": "The company needs cash or a buyer to complete a call.",
  "sharesterms.plus": "Slightly less flexibility for the company.",
  "sharesterms.discount": "The employee may be taxed on value they never receive.",
  "withhold.payout": "The company must fund the employer's tax charges for the whole payout.",
  "withhold.shares": "More text, and tax must be settled before shares are delivered.",
  "withhold.anypay": "Deductions from wages are restricted or banned in all three markets.",
  "delay.d30": "Interest is owed once the 30 days pass.",
  "delay.none": "No time for valuation or legal steps.",
  "delay.open": "It can look like withholding pay and is weak against default interest.",
  "mobility.notify": "Some admin for the employee and the company.",
  "mobility.tell": "The company may miss statutory filings and holdbacks.",
  "mobility.ends": "Harsh on mobile staff and hard to enforce if earned awards lapse.",
  "status.discretionary": "The wording only helps where the law is silent; the law still decides the pay bases.",
  "status.absolute": "A clause that cuts statutory rights is void.",
  "status.silent": "No express position if the award is challenged.",
  "accept.esign": "A signing tool and version control are needed.",
  "accept.click": "Weak proof, and the plan may change after the click.",
  "accept.wetink": "Slow for remote staff, and formalities can go wrong.",
  "newcountry.screen": "Screening effort for each new country.",
  "newcountry.cleared": "Slow, and may leave staff without an award.",
  "newcountry.fix": "Terms may be void or unpayable when the issue appears."
};
