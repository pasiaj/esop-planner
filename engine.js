"use strict";

const FLOW = ["What employees get", "Price", "Vesting", "Cashing in", "Leaving", "Legal basics", "Country terms"];
const PH = t => `<span class="ph">[${t}]</span>`;
const val = (x, ch) => typeof x === "function" ? x(ch) : x;
const O = (label, gist, emp, co, best, ref) => ({ label, gist, emp, co, best, ref });

const NOUN = { options: "Option", units: "Unit", purchase: "Share", restricted: "Restricted Share" };
const isShares = ch => ch.instrument === "purchase" || ch.instrument === "restricted";

// Resolve a participant's award without changing the group plan or its scores.
function awardForMarket(ch, market) {
  const instrument = ch.instrument || "options";
  const chinaPayroll = market === "cn" && ch.gateCN === "yes" && ch.cnUnits === "yes";
  if (!chinaPayroll || instrument === "units") return { ...ch, instrument, chinaPayroll };
  return {
    ...ch,
    instrument: "units",
    price: instrument === "restricted" || ch.price === "zero" ? "zero" : "fmv",
    chinaPayroll,
    needsUnitTerms: isShares(ch)
  };
}
const hasExercise = ch => ch.instrument === "options" || ch.instrument === "units";
const NO_VEST = "Bought shares are owned from the start; the buy-back right replaces vesting.";
const SHARE_SALE = "Shares are sold only as the articles and any shareholders' agreement allow.";
const BOUGHT = "Bought shares are handled by the buy-back right.";

/* ---------- the questions, in order ---------- */
const DECISIONS = [
  { id: "instrument", step: 0, by: ["def","grant","pay","settle","vest","leave"],
    title: () => "How should employees share in the company's success?",
    skip: () => null, std: () => "options", main: () => ["options", "units"], other: () => ["purchase", "restricted"], otherLabel: "Two other ways",
    opts: {
      options: O("Share options", "The right to buy company shares later, at today's price.",
        "If the company becomes more valuable, the employee can buy shares at the old price and keep the difference. If it doesn't, the options are worth nothing.",
        "Must be able to issue shares, and agree how shares are valued and handled at an exit.",
        "Staff who should think like owners, in a company that is comfortable having employees on the share register."),
      units: O("Cash bonus tied to share value", "A promise of a cash payment based on how much the shares have grown.",
        "At an exit the employee receives cash equal to the growth in the share value, without ever owning a share.",
        "Must have the cash at the exit. No shares are issued, so the share register stays untouched.",
        "A simple plan, or staff who do not need to hold shares."),
      purchase: O("Buy real shares at today's price", "The employee buys shares at their current value from day one.",
        "Real shares. All later growth is the employee's, but the employee puts their own money at risk.",
        "Shares are issued immediately. With no vesting, people are kept by a right to buy shares back when they leave.",
        "Senior people who can afford to invest and want a real stake."),
      restricted: O("Free shares that vest over time", "The employee is given real shares and earns them by staying.",
        "Real shares for no payment, earned over time. The employee may owe tax on shares received even though no cash arrives.",
        "Shares are issued immediately and must be taken back from anyone who leaves early.",
        "Small teams that want real ownership without asking people to pay.")
    } },

  { id: "price", step: 1, by: ["def","settle"],
    title: ch => ch.instrument === "purchase" ? "At what price do employees buy the shares?" : "What price is the employee's gain measured from?",
    skip: ch => ch.instrument === "restricted" ? "Free shares have no price." : null,
    std: () => "fmv", main: ch => ch.instrument === "purchase" ? ["fmv"] : ["fmv", "zero"], other: () => ["discount"], otherLabel: "Another way",
    opts: {
      fmv: O("Today's value", ch => ch.instrument === "purchase" ? "Employees pay what the shares are worth on the day they buy." : "Gain counts only from growth after the grant.",
        ch => ch.instrument === "purchase" ? "Shares bought at a fair price set by an independent valuer. All later growth is theirs; a fall in value is their loss." : "Only the growth after the grant is rewarded. If the value does not rise, the award is worth nothing.",
        "Needs a defensible valuation on the grant date, usually by an independent valuer.",
        "A sensible default: easy to explain, and to defend to staff, auditors and tax authorities."),
      zero: O("No price (full value)", "The employee receives the whole value, not just the growth.",
        "Worth something even if the company's value stays flat or falls.",
        "Costs much more at an exit than growth-only awards; fewer awards give the same retention.",
        "When you want a strong reason to stay and the company's value is hard to predict."),
      discount: O("Discounted price", ch => ch.instrument === "purchase" ? "Employees pay a set percentage below today's value." : "Gain is measured from a set percentage below today's value.",
        "A head start: the award is worth something before the value has grown by the amount of the discount.",
        "Costs more than today's-value pricing, and needs a fixed discount percentage.",
        "When the employee should get a head start over investors who paid full price.")
    } },

  { id: "vlen", step: 2, by: ["vest"],
    title: () => "How long does it take to earn the award?",
    skip: ch => ch.instrument === "purchase" ? NO_VEST : null, std: () => "y4", main: () => ["y4", "y3"], other: () => ["milestones"], otherLabel: "Another way",
    opts: {
      y4: O("4 years", "The full award is earned over four years.", "Must stay four years to earn everything.", "Strongest retention; slowest payoff for staff.", "When retention matters more than the speed of reward."),
      y3: O("3 years", "The full award is earned over three years.", "Reaches the full award sooner.", "Weaker retention; staff are fully earned earlier.", "Later-stage companies, or when staff are hard to hire."),
      milestones: O("On milestones", "Earned when targets are met, not with time.", "Value depends on hitting targets, not just staying.", "Needs clear, measurable targets written into the contract.", "Roles with a clear deliverable, such as a launch.")
    } },

  { id: "cliff", step: 2, by: ["vest"],
    title: () => "Is there a waiting period before anything is earned?",
    skip: ch => ch.instrument === "purchase" ? NO_VEST : ch.vlen === "milestones" ? "Milestones replace the time schedule." : null,
    std: () => "cliff", main: () => ["cliff", "none"], other: () => [], otherLabel: "",
    opts: {
      cliff: O("1-year cliff", "Nothing is earned in the first year; then the first part is earned at once.", "Leaving within the first year means getting nothing.", "Protects against short stays.", "A sensible default when you have no reason to choose otherwise."),
      none: O("No waiting period", "Earning starts from the first period.", "Something is earned even after a few months.", "A short stay still costs the company a little.", "Senior hires who negotiate for it.")
    } },

  { id: "vfreq", step: 2, by: ["vest"],
    title: () => "After that, how often is more earned?",
    skip: ch => ch.instrument === "purchase" ? NO_VEST : ch.vlen === "milestones" ? "Milestones replace the time schedule." : null,
    std: () => "quarterly", main: () => ["quarterly", "monthly"], other: () => ["annual"], otherLabel: "Another way",
    opts: {
      quarterly: O("Every quarter", "A slice is earned every three months.", "Steady progress; smaller step each time.", "Moderate admin.", "A sensible default when you have no reason to choose otherwise."),
      monthly: O("Every month", "A slice is earned every month.", "Smoothest progress; a leaver is closer to fully paid up to date.", "More installments to track.", "Companies that want leavers' entitlements to be close to exact."),
      annual: O("Every year", "A slice is earned once a year.", "Big steps; leaving just before an anniversary costs a lot.", "Least admin; strongest pull to stay until each anniversary.", "Small companies that want the simplest schedule.")
    } },

  { id: "when", step: 3, by: ["pay"],
    title: () => "When can employees cash in?",
    skip: ch => isShares(ch) ? SHARE_SALE : null, std: () => "windows", main: () => ["exit", "windows"], other: () => ["free"], otherLabel: "Another way",
    opts: {
      exit: O("Only at an exit", "Cashing in happens only when the company is sold or listed.", "Must wait for an exit; nothing before.", "No cash drain before an exit; simplest to run.", "Companies that cannot pay out before an exit."),
      windows: O("At an exit, or in windows the Board opens", "The Board can also open set periods for cashing in.", "A chance to cash in before an exit.", "Needs a valuation and cash at each window.", "Longer-lived private companies."),
      free: O("Whenever they like once earned", "No fixed moments; the employee decides.", "Full control over timing.", "Hardest to manage: constant valuation and cash outflow.", "Rarely; only well-funded companies.")
    } },

  { id: "exit", step: 3, by: ["def"],
    title: () => "What counts as an exit?",
    skip: ch => ch.instrument === "purchase" ? SHARE_SALE : null, std: () => "sale_ipo", main: () => ["sale_ipo", "sale"], other: () => ["full"], otherLabel: "Another way",
    opts: {
      sale_ipo: O("Sale, merger or listing", "A sale of the company or its assets, a merger, or a stock-market listing.", "More ways to be paid.", "Broadest trigger.", "A sensible default when you have no reason to choose otherwise."),
      sale: O("Sale or merger only", "A stock-market listing does not count.", "No payout from a listing until a sale happens.", "Avoids paying out at a listing where shares become tradable anyway.", "When a listing would give staff another way to cash in."),
      full: O("Sale of the whole company", "Only a sale of all shares to one buyer counts.", "Narrowest: partial sales never pay out.", "Smallest trigger; staff may feel shut out.", "Rarely.")
    } },

  { id: "unearned", step: 3, by: ["vest"],
    title: () => "At an exit, what happens to awards not yet earned?",
    skip: ch => ch.instrument === "purchase" ? NO_VEST : null, std: () => "continue", main: () => ["continue", "accelerate"], other: () => ["board"], otherLabel: "Another way",
    opts: {
      continue: O("They keep vesting on the same schedule", "The exit changes nothing about the schedule.", "Must keep working for the buyer to earn the rest.", "Buyers like it: staff stay committed after the deal.", "A sensible default when you have no reason to choose otherwise."),
      accelerate: O("All are earned at the exit", "Everything is fully earned when the exit happens.", "The full award, at once.", "Buyers may dislike it because staff can leave right after.", "Key people, or companies where the exit ends the employees' roles."),
      board: O("The Board decides at the time", "No fixed rule; decided when the exit comes.", "Uncertain until the exit.", "Flexibility to agree terms with the buyer.", "When you cannot predict the kind of exit.")
    } },

  { id: "expiry", step: 3, by: ["pay"],
    title: () => "How long can an earned award be kept?",
    skip: ch => isShares(ch) ? "Shares do not expire." : null, std: () => "y10", main: () => ["y10", "y5"], other: () => ["exit"], otherLabel: "Another way",
    opts: {
      y10: O("10 years", "It lapses on the tenth anniversary of the grant.", "A long time to wait for an exit.", "Long-lived claims on the books.", "A sensible default when you have no reason to choose otherwise."),
      y5: O("5 years", "It lapses on the fifth anniversary of the grant.", "Risk of losing earned value if the exit takes longer.", "Cleaner books.", "Companies expecting an exit within a few years."),
      exit: O("Until an exit", "It never lapses before an exit has taken place.", "No risk of expiry.", "Claims can stay open indefinitely.", "Rarely.")
    } },

  { id: "paying", step: 3, by: ["settle"],
    title: () => "Does the employee pay the price out of pocket?",
    skip: ch => ch.instrument === "units" ? "A cash bonus has no price to pay; it is deducted from the gain." : ch.instrument === "purchase" ? "Buyers pay the price in cash, as set out for share purchases." : ch.instrument === "restricted" ? "No price is payable." : ch.price === "zero" ? "There is no price to pay." : null,
    std: () => "deduct", main: () => ["deduct", "cash"], other: () => [], otherLabel: "",
    opts: {
      deduct: O("No: it comes out of the proceeds", "The price is deducted from what the employee receives.", "No money needed up front.", "More complex settlement at an exit.", "Almost always."),
      cash: O("Yes: in cash when exercising", "The employee pays the price, then receives the shares.", "Needs personal cash, and the risk is the employee's.", "Simpler settlement; real money at stake for the employee.", "When you want employees to have their own money in the game.")
    } },

  { id: "timing", step: 3, by: ["settle"],
    title: () => "How is the payout timed at an exit?",
    skip: ch => ch.instrument !== "units" ? "This applies to cash bonuses only." : null,
    std: () => "proportional", main: () => ["proportional", "lump"], other: () => [], otherLabel: "",
    opts: {
      proportional: O("In step with what shareholders receive", "If the sellers are paid in instalments or part is held back, so is the employee.", "Paid when the shareholders are paid.", "The company is never paying out money it has not received.", "A sensible default when you have no reason to choose otherwise."),
      lump: O("In one payment", "One payment soon after the exit, whatever the sellers receive.", "Certain and quick.", "The company may pay money it has not yet received.", "When the exit price is paid in full at once.")
    } },

  { id: "keep", step: 4, by: ["leave"],
    title: () => "What happens to earned awards when someone leaves?",
    skip: ch => ch.instrument === "purchase" ? BOUGHT : null, std: () => "keep", main: () => ["keep", "buyback"], other: () => [], otherLabel: "",
    opts: {
      keep: O("They keep them", "A leaver keeps what was earned until an exit.", "The value stays theirs; for options, they need not exercise on leaving.", "Former staff stay on the books for years.", "A sensible default when you have no reason to choose otherwise."),
      buyback: O("The company buys them back", "At fair value, soon after leaving.", "Cash soon after leaving, at the valuation of that day.", "Needs cash at the time of each departure.", "Companies that do not want former staff holding awards.")
    } },

  { id: "cause", step: 4, by: ["leave"],
    title: () => "What happens to awards if someone is dismissed for serious misconduct?",
    skip: ch => ch.instrument === "purchase" ? BOUGHT : null, std: () => "all", main: () => ["all", "unearned"], other: () => ["fraud"], otherLabel: "Another way",
    opts: {
      all: O("They lose everything", "Earned and unearned awards are both lost.", "Strongest deterrent; the whole award is at risk.", "Easy to explain; hardest to enforce in some countries.", "A sensible default when you have no reason to choose otherwise."),
      unearned: O("They lose only what is not yet earned", "Earned awards are kept.", "Earned value is safe whatever happens.", "Weaker deterrent.", "When earned awards should count as pay already earned."),
      fraud: O("Earned awards are lost only for fraud-type conduct", "Fraud, theft or breach of confidentiality costs earned awards; other misconduct does not.", "Earned value is safe except for the gravest conduct.", "A middle path that is easier to defend.", "When you want a deterrent that is easier to enforce.")
    } },

  { id: "causedef", step: 4, by: ["leave"],
    title: () => "What counts as serious misconduct (Cause)?",
    skip: () => null, std: () => "list", main: () => ["list", "law"], other: () => [], otherLabel: "",
    opts: {
      list: O("A listed set of serious conduct", "Fraud, theft, conviction, serious or repeated breach, breach of confidentiality.", "Clear in advance what is covered.", "The company must prove the listed conduct.", "A sensible default when you have no reason to choose otherwise."),
      law: O("Grounds for dismissal without notice under the law", "Whatever the employment law treats as grounds for immediate dismissal.", "Same standard as the employment contract.", "No separate definition to maintain; the standard varies by country.", "When employees are in several countries.")
    } },

  { id: "death", step: 4, by: ["leave"],
    title: () => "What happens if an employee dies?",
    skip: ch => ch.instrument === "purchase" ? "Shares pass to the estate as owned shares." : null, std: () => "estate", main: () => ["estate", "lapse"], other: () => ["board"], otherLabel: "Another way",
    opts: {
      estate: O("The estate keeps what was earned", "Earned awards pass to the estate.", "The family is protected.", "Awards stay on the books after death.", "A sensible default when you have no reason to choose otherwise."),
      lapse: O("Awards lapse", "Nothing passes on.", "The family receives nothing.", "Cleanest for the company.", "Rarely."),
      board: O("The Board decides", "No fixed rule.", "Uncertain for the family.", "Flexibility.", "When you prefer case-by-case.")
    } },

  { id: "tax", step: 5, by: ["tax"],
    title: () => "Who bears the tax on the award?",
    skip: () => null, std: () => "employee", main: () => ["employee", "company"], other: () => [], otherLabel: "",
    opts: {
      employee: O("The employee", "The company deducts tax where the law requires but does not top it up.", "Receives the award net of tax.", "No extra cost.", "Almost always."),
      company: O("The company pays it on top", "A gross-up: the employee receives the full amount after tax.", "Receives the full headline amount.", "Costs much more: the company pays tax on the tax too.", "Rarely; only for key people.")
    } },

  { id: "law", step: 5, by: ["law"],
    title: () => "Which law and courts apply?",
    skip: () => null, std: () => "hkcourts", main: () => ["hkcourts", "hkarb"], other: () => ["local"], otherLabel: "Another way",
    opts: {
      hkcourts: O("Hong Kong law and courts", "The parent company's home law and courts.", "Disputes are heard in Hong Kong.", "One legal home for every participant.", "A group whose parent is in Hong Kong and that wants one legal home."),
      hkarb: O("Hong Kong law, arbitration in Hong Kong", "A private tribunal instead of a court.", "Private and usually faster; a decision can be enforced in many countries.", "Judgments of Hong Kong courts are harder to enforce abroad than arbitration awards.", "Staff in several countries."),
      local: O("The employee's local law and courts", "Each employee's own country decides.", "Disputes at home, in their own language.", "Many legal systems to deal with.", "A few staff in one country.")
    } },

  { id: "changes", step: 5, by: ["changes"],
    title: () => "Can the company change the agreement later?",
    skip: () => null, std: () => "consent", main: () => ["consent", "law"], other: () => ["majorityAwards", "majorityPeople"], otherLabel: "Change by a majority vote of participants",
    opts: {
      consent: O("Only with the employee's written agreement", "Any change needs both signatures.", "Nothing can be taken away without consent.", "Hard to change a plan for everyone.", "A sensible default when you have no reason to choose otherwise."),
      law: O("The company may change it to follow the law", "Never cutting earned awards.", "Earned value is protected; other terms may change.", "Can react to new rules.", "Plans that must stay compliant across countries."),
      majorityAwards: O("A majority of the awards can change it", "Participants holding more than half of all awards can approve a change for everyone.", "The plan can be updated without chasing every person; a change can be forced on you if the larger holders agree. Earned awards stay protected.", "One update covers the whole plan; needs a register of holders and a voting process.", "Larger plans with many participants."),
      majorityPeople: O("A majority of the people can change it", "More than half of the participants, one vote each, can approve a change for everyone.", "Every participant counts equally, so large holders cannot outvote small ones; a change can still be forced on a minority.", "One update covers the whole plan; needs a voting process and is harder to pass if people disagree.", "Plans where staff should have an equal say.")
    } }
];

/* ---------- state ---------- */
const state = { choice: {}, view: "hk" };
const byId = id => DECISIONS.find(d => d.id === id);
const optIds = (d, ch) => val(d.main, ch).concat(val(d.other, ch));

/* Walk the questions in order. Returns the list on the page: each {d, skipped}; stops after the first unanswered one. */
function walk(ch) {
  const out = [];
  for (const d of DECISIONS) {
    const reason = d.skip(ch);
    out.push({ d, reason });
    if (!reason && ch[d.id] === undefined) break;
  }
  return out;
}
/* Drop answers that are no longer valid or are hidden by an earlier unanswered question. */
function sanitize() {
  const ch = state.choice;
  let blocked = false;
  for (const d of DECISIONS) {
    const reason = d.skip(ch);
    if (reason || blocked || !optIds(d, ch).includes(ch[d.id])) delete ch[d.id];
    if (!reason && ch[d.id] === undefined) blocked = true;
  }
}
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (["hk", "fi", "cn"].includes(p.get("v"))) state.view = p.get("v");
  for (const d of DECISIONS) { const v = p.get(d.id); if (v) state.choice[d.id] = v; }
  // validate in order so each answer is checked against the answers before it
  const raw = state.choice; state.choice = {};
  for (const d of DECISIONS) { if (d.skip(state.choice)) continue; if (raw[d.id] && optIds(d, state.choice).includes(raw[d.id])) state.choice[d.id] = raw[d.id]; }  // a missing answer (for example a question added after the link was made) does not drop the answers after it
}
/* The names the user fills in (company, Finnish subsidiary, PRC subsidiary) live in the URL so every page shares them. */
const NAME_KEYS = ["co", "fisub", "cnsub"];
function nameParam(k) { const v = new URLSearchParams(location.hash.slice(1)).get(k); return v && v.trim() ? v.trim() : null; }
/* The share reserve percentage the user sets with a slider; it lives in the URL (rp) and defaults to 30. */
function sliderVal(sp) { const v = parseFloat(new URLSearchParams(location.hash.slice(1)).get(sp.key)); return isFinite(v) && v >= sp.min && v <= sp.max ? Math.round(v) : sp.def; }
function reservePct() { return sliderVal({ key: "rp", min: 1, max: 100, def: 30 }); }
function fillNames(s) {
  const nm = (k, ph) => { const v = nameParam(k); return v ? v.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) : PH(ph); };
  // a name that already ends in a full stop (for example "Ltd.") must not get a second one from the sentence
  const withStop = (k, ph) => { const v = nameParam(k); return v && v.endsWith(".") ? nm(k, ph) : nm(k, ph) + "."; };
  s = s.replace(/⟦CO⟧\./g, () => withStop("co", "Company name")).replace(/⟦FI⟧\./g, () => withStop("fisub", "Finnish subsidiary name")).replace(/⟦CN⟧\./g, () => withStop("cnsub", "PRC subsidiary name"));
  return s.replace(/⟦CO⟧/g, () => nm("co", "Company name")).replace(/⟦FI⟧/g, () => nm("fisub", "Finnish subsidiary name")).replace(/⟦CN⟧/g, () => nm("cnsub", "PRC subsidiary name"));
}
function writeHash() {
  const old = new URLSearchParams(location.hash.slice(1)), p = new URLSearchParams();
  for (const k in state.choice) p.set(k, state.choice[k]);
  p.set("v", state.view);
  for (const k of NAME_KEYS.concat("doc", "rp", "np")) if (old.get(k)) p.set(k, old.get(k));
  history.replaceState(null, "", "#" + p.toString());
}
function fillStandard() {
  const ch = state.choice;
  for (const d of DECISIONS) { if (d.skip(ch)) continue; if (ch[d.id] === undefined) ch[d.id] = d.std(ch); }
}

/* ---------- contract text ---------- */
const CLAUSES = [
  ["def", "1. Definitions"], ["grant", "2. Awards and Grant Notices"], ["vest", "3. Vesting"], ["pay", "4. Exercise or payment"], ["settle", "5. Price and settlement"],
  ["leave", "6. Leaving the company"], ["tax", "7. Taxes"], ["wages", "8. Not part of employment"], ["law", "9. Governing law and courts"], ["changes", "10. Changes"],
  ["fi", "11. Finland: employees of the Finnish subsidiary"], ["cn", "12. Mainland China: employees of the PRC subsidiary"]
];
/* Which questions shape a clause (looked up when drawing, because the country questions are added later in the file). */
const clauseBy = id => DECISIONS.filter(d => d.by.includes(id)).map(d => d.id);

const LE = {
  sale_ipo: '"Liquidity Event" means a sale of more than 50% of the Shares, a sale of substantially all of the Company\'s assets, a merger after which the existing shareholders hold 50% or less of the votes, or an IPO or direct listing of the Shares.',
  sale: '"Liquidity Event" means a sale of more than 50% of the Shares, a sale of substantially all of the Company\'s assets, or a merger after which the existing shareholders hold 50% or less of the votes.',
  full: '"Liquidity Event" means a sale of all the Shares to a single buyer.'
};
const pct = x => String(Math.round(x * 100) / 100);

function pricing(ch) {
  const I = ch.instrument, P = ch.price || "fmv";
  const term = I === "options" ? "Exercise Price" : I === "units" ? "Strike Value" : I === "purchase" ? "Subscription Price" : null;
  const date = I === "purchase" ? "the Subscription Date" : "the Grant Date";
  const cert = I === "purchase" ? ", certified by an independent valuer" : "";
  const zero = P === "zero" && I !== "purchase";
  const body = P === "discount" ? `${PH("●")}% below the FMV of a Share on ${date}${cert}` : `the FMV of a Share on ${date}${cert}`;
  return { term, zero, defn: zero ? `"${term}" is nil` : `"${term}" means ${body}` };
}

function vestingText(ch) {
  const I = ch.instrument, noun = I ? NOUN[I] + "s" : "awards";
  if (I === "purchase") return "Not applicable. The Shares are fully owned from subscription; retention is provided by the buy-back right in the clause on leaving the company.";
  const exit = { continue: "If a Liquidity Event occurs, unearned awards continue to vest on the same schedule.", accelerate: "If a Liquidity Event occurs, all unearned awards vest in full immediately before it.", board: "If a Liquidity Event occurs, the Board decides in good faith how unearned awards are treated, treating the Participant no worse than comparable participants." }[ch.unearned || "continue"];
  if (ch.vlen === "milestones") return `${noun} are earned when the milestones stated in the Grant Notice are met ${PH("describe milestones")}, if the Participant is still employed on the date each milestone is met. ${exit}`;
  const L = ch.vlen === "y3" ? 3 : 4, cliff = (ch.cliff || "cliff") === "cliff", f = ch.vfreq || "quarterly";
  const per = { quarterly: 3, monthly: 1, annual: 12 }[f], word = { quarterly: "quarterly", monthly: "monthly", annual: "annual" }[f];
  const months = cliff ? 12 * L - 12 : 12 * L, n = months / per;
  const firstPct = cliff ? 100 / L : 0;
  const each = (100 - firstPct) / n;
  const head = cliff
    ? `${pct(firstPct)}% is earned on the first anniversary of the Vesting Start Date (the cliff), and the rest in ${n} equal ${word} installments of ${pct(each)}% each`
    : `${noun} are earned in ${n} equal ${word} installments of ${pct(each)}% each over ${L} years from the Vesting Start Date`;
  return `${head}, if the Participant is still employed on each date (the last installment adjusts for rounding). ${exit}`;
}

function leaveText(ch) {
  const I = ch.instrument;
  const causeDef = (ch.causedef || "list") === "list"
    ? '"Cause" means that the Company ends the Participant\'s employment because of fraud, theft or serious dishonesty; conviction of a serious crime; serious or repeated breach of duties that is not corrected within 14 days of written notice; or serious breach of confidentiality.'
    : '"Cause" means that the Company ends the Participant\'s employment on grounds that justify dismissal without notice under the law that governs the employment.';
  if (I === "purchase") return `${causeDef} Shares are not forfeited. On leaving, the Company may buy back the Participant's Shares at FMV (any reason except Cause) or at the lower of cost and FMV (Cause).`;
  const noun = I ? NOUN[I] + "s" : "awards";
  const keep = ch.keep || "keep";
  let good;
  if (keep === "keep") good = `A Participant who leaves for any reason other than Cause keeps the ${noun} earned by the leaving date${I === "options" ? " and need not exercise them on leaving" : ""}. Unearned ${noun} lapse.`;
  else good = `When a Participant leaves for any reason other than Cause, the Company buys back the ${noun} earned by the leaving date at fair value on the leaving date (the FMV of a Share, less any price the award requires), within 90 days. Unearned ${noun} lapse.`;
  const lost = I === "restricted" ? " Shares lost go back to the Company for no payment." : "";
  const bad = { all: `A Participant who leaves for Cause loses all ${noun}, earned or not.`, unearned: `A Participant who leaves for Cause loses ${noun} not yet earned; earned ${noun} are kept.`, fraud: `A Participant who leaves for Cause loses ${noun} not yet earned. Earned ${noun} are also lost if the Cause is fraud, theft or serious breach of confidentiality.` }[ch.cause || "all"] + lost;
  const death = { estate: `If the Participant dies, earned ${noun} pass to the Participant's estate and are settled as if the Participant were alive.`, lapse: `If the Participant dies, all ${noun} lapse.`, board: `If the Participant dies, the Board decides in good faith what happens to the earned ${noun}.` }[ch.death || "estate"];
  return `${causeDef} ${good} ${bad} ${death}`;
}

function payText(ch) {
  const I = ch.instrument;
  const when = { exit: "only at a Liquidity Event", windows: "only at a Liquidity Event or in a window the Board announces in writing", free: "at any time on the Participant's written request" }[ch.when || "windows"];
  const exp = { y10: "lapse on the tenth anniversary of the Grant Date", y5: "lapse on the fifth anniversary of the Grant Date", exit: "remain valid until a Liquidity Event has taken place" }[ch.expiry || "y10"];
  if (I === "options") return `A vested Option can be exercised ${when}, by written notice. Vested Options ${exp}.`;
  if (I === "units") return `Vested Units are paid ${when}, on the Participant's written request or automatically at a Liquidity Event. Vested Units ${exp}.`;
  if (I === "purchase") return "There is no exercise or payment right. The Participant becomes a shareholder on subscription and may sell Shares only as the articles and any shareholders' agreement allow.";
  if (I === "restricted") return "The Participant may sell vested Shares only as the articles and any shareholders' agreement allow. There is no exercise or payment right.";
  return DEFAULTS.pay;
}

function settleText(ch) {
  const I = ch.instrument, p = pricing(ch);
  if (I === "options") {
    if (p.zero) return "On exercise the Company settles by cashless exercise, net settlement, sale-proceeds settlement or, where issuing Shares is not practical, cash settlement of the value of the Shares. No price is payable.";
    return (ch.paying || "deduct") === "cash"
      ? `The Participant pays the ${p.term} in cash on exercise, and the Company then issues the Shares. At a Liquidity Event the Company may instead settle by sale-proceeds settlement or cash settlement of the gain.`
      : `On exercise the Company settles by cashless exercise, net settlement, sale-proceeds settlement or, where issuing Shares is not practical, cash settlement of the gain. The Participant never has to fund the ${p.term} from personal cash.`;
  }
  if (I === "units") {
    const timing = (ch.timing || "proportional") === "proportional"
      ? "If the shareholders receive their price in instalments, or part of it is held back (escrow, earn-out), the Participant is paid in the same instalments and on the same conditions."
      : "The Company pays the amount in one payment within 30 days after the Liquidity Event or the Participant's request, whichever is later.";
    return `Only cash settlement applies. The Company pays the cash after withholding any tax due.${p.zero ? "" : " The Participant never pays the Strike Value; it is deducted from the gain."} ${timing}`;
  }
  if (I === "purchase") return "The Subscription Price is paid in full in cash by the Participant.";
  if (I === "restricted") return "No price is payable.";
  return DEFAULTS.settle;
}

const DEFAULTS = {
  def: `"Share" means an ordinary share in ⟦CO⟧ (the "Company"). "FMV" means the value of one Share determined in good faith by the Board. ${LE.sale_ipo} ${PH("Instrument and price terms: steps 1 and 2")}`,
  grant: `The Board may grant awards under this Plan by a Grant Notice. ${PH("instrument chosen in step 1")}`,
  pay: "Value can be realised only at a Liquidity Event or in a Board-approved window.",
  settle: "Settlement is by cashless exercise, net settlement, sale-proceeds settlement or cash settlement, as the Company chooses."
};
/* The definitions, one entry per term; the clause shows each on its own line with the term in bold. */
const commonDefs = ch => [
  `"Company" means ⟦CO⟧.`,
  `"Group" means the Company and its subsidiaries.`,
  `"Plan" means this document, including the Country Schedules, as amended.`,
  `"Grant Notice" means the notice, in the form the Board approves, by which an award is granted to the Participant. It states the Participant, the Group company that employs them, the number of awards, the Grant Date, the Vesting Start Date and the price.`,
  `"Participant" means the person named in a Grant Notice.`,
  `"Grant Date" means the date stated as such in the Grant Notice.`,
  `"Vesting Start Date" means the date stated as such in the Grant Notice; unless the Grant Notice says otherwise it is the Grant Date.`,
  `"Award Agreement" means the Plan, the Grant Notice and any Country Schedule together.`,
  `"Share" means an ordinary share in the Company.`,
  `"FMV" means the value of one Share determined in good faith by the Board on the advice of an independent valuer.`,
  LE[ch.exit || "sale_ipo"]
];
function defsHtml(list) {
  const term = s => s.match(/^"([^"]+)"/)[1].toLowerCase();
  return list.slice().sort((x, y) => term(x).localeCompare(term(y))).map(s => s.replace(/^"([^"]+)"/, '<b>"$1"</b>')).join("<br>");
}

/* The country schedule: the applied terms as lettered paragraphs, or a line saying the general terms apply. */
function schedule(ch, c, intro) {
  const n = COUNTRY_NAME[c];
  if (ch[c === "fi" ? "gateFI" : "gateCN"] !== "yes") return `No country-specific terms: the general terms apply to employees in ${n}.`;
  const parts = TERMS.filter(t => t.c === c && ch[t.id] === "yes").map((t, i) => `(${String.fromCharCode(97 + i)}) ${val(t.clause, ch)}`);
  return `${intro}<br>${parts.length ? parts.join("<br>") : PH("No " + n + " terms applied yet")}`;
}

function compose(ch) {
  const I = ch.instrument, p = pricing(ch), t = {};
  if (I === "options") { t.def = defsHtml([`"Option" means the right to buy one Share at the ${p.term}.`, p.defn + ".", ...commonDefs(ch)]); t.grant = `The Board may grant Options under this Plan by a Grant Notice, for no payment. Options are not shares and carry no vote or dividend until Shares are issued. Options are personal and may not be transferred.`; }
  else if (I === "units") { t.def = defsHtml([`"Unit" means a notional unit that tracks one Share; it is not a share, option or security.`, p.defn + ".", `"Settlement Value" means the FMV on the payment date or, at a Liquidity Event, the price per Share paid to shareholders.`, ...commonDefs(ch)]); t.grant = `The Board may grant Units under this Plan by a Grant Notice. Each vested Unit gives a right to a cash payment equal to the Settlement Value${p.zero ? "" : " minus the Strike Value, if positive"}. No Shares or options are delivered, and Units carry no vote or dividend. Units are personal and may not be transferred.`; }
  else if (I === "purchase") { t.def = defsHtml([p.defn + ".", `"Subscription Date" means the date stated in the Grant Notice.`, ...commonDefs(ch)]); t.grant = `The Board may offer the right to subscribe for Shares at the Subscription Price by a Grant Notice. A Participant is not obliged to subscribe.`; }
  else if (I === "restricted") { t.def = defsHtml([`"Restricted Share" means a Share issued to the Participant for no payment, subject to the vesting and forfeiture terms of this Plan.`, ...commonDefs(ch)]); t.grant = `The Board may issue Restricted Shares under this Plan by a Grant Notice, for no payment. The Participant is a shareholder from issue.`; }
  else { t.def = defsHtml(commonDefs(ch)) + "<br>" + PH("Instrument and price terms: steps 1 and 2"); t.grant = DEFAULTS.grant; }
  t.vest = vestingText(ch);
  t.pay = payText(ch);
  t.settle = settleText(ch);
  t.leave = leaveText(ch);
  t.tax = (ch.tax || "employee") === "employee" ? "The Participant bears all taxes. The Company may withhold taxes as the law requires. No gross-up is paid." : "The Company pays the tax on the award as well, so that the Participant receives the full amount net of tax (a gross-up), and may withhold the tax as the law requires.";
  t.wages = "The grant is discretionary and, to the extent the law allows, is not part of salary or wages and is not counted for notice, severance or benefits.";
  t.law = { hkcourts: "Hong Kong law governs and the courts of Hong Kong have jurisdiction.", hkarb: "Hong Kong law governs. Disputes are settled by arbitration in Hong Kong under the HKIAC rules, before one arbitrator, in English.", local: "The law and courts of the country where the Participant works govern this Plan." }[ch.law || "hkcourts"];
  const SAFE = "No such change may reduce an award already earned, raise the price payable for it, or treat the Participant worse than other participants, unless the Participant agrees in writing.";
  t.changes = {
    consent: "The Company may amend this Plan for awards granted after the amendment. An amendment that affects an award already granted needs the written agreement of the Participant concerned.",
    law: "The Company may amend this Plan for awards granted after the amendment. For an award already granted it may amend the Plan only to follow the law, and never so as to reduce awards already earned. Any other amendment of an award already granted needs the written agreement of the Participant concerned.",
    majorityAwards: `The Company may amend this Plan for awards granted after the amendment. It may amend the Plan for awards already granted with the written approval of participants who together hold more than ${PH("50")}% of the awards then outstanding, and the amendment then binds every participant. ${SAFE} The Company gives each participant written notice of the amendment before it takes effect.`,
    majorityPeople: `The Company may amend this Plan for awards granted after the amendment. It may amend the Plan for awards already granted with the written approval of more than ${PH("50")}% of the participants, each participant having one vote whatever the size of the award, and the amendment then binds every participant. ${SAFE} The Company gives each participant written notice of the amendment before it takes effect.`
  }[ch.changes || "consent"];
  // point from each general clause to the country paragraph that overrides it
  t._x = new Set();
  for (const c of ["fi", "cn"]) {
    if (ch[c === "fi" ? "gateFI" : "gateCN"] !== "yes") continue;
    TERMS.filter(x => x.c === c && ch[x.id] === "yes").forEach((x, i) => {
      for (const cl of AFFECTS[x.id] || []) { t[cl] += ` <span class="xref">${COUNTRY_NAME[c]} staff: see clause ${SCHEDULE_NO[c]}(${String.fromCharCode(97 + i)}).</span>`; t._x.add(cl); }
    });
  }
  t.fi = schedule(ch, "fi", 'This clause applies to Participants employed by ⟦FI⟧ (the "Finnish Employer"). Where it differs from the general terms, it prevails for those Participants.');
  t.cn = schedule(ch, "cn", 'This clause applies to Participants employed by ⟦CN⟧ (the "PRC Employer"). Where it differs from the general terms, it prevails for those Participants.');
  for (const k of Object.keys(t)) if (typeof t[k] === "string") t[k] = fillNames(t[k]);
  return t;
}

/* ---------- jurisdiction vetting ----------
   Every option is vetted for Hong Kong (hk), Finland (fi) and mainland China (cn) using only the research notes behind this tool.
   An option with no entry has no problem found in the research; that is not a legal clearance. */
const JUR = { hk: "Hong Kong", fi: "Finland", cn: "China" };
const RISK_LABEL = { none: "No risk", low: "Low risk", medium: "Medium risk", high: "High risk" };
const PENALTY = { none: 0, low: 3, medium: 10, high: 30 };
const X = (r, t, ref) => ({ r, t, ref });
const MILESTONE = X("low", "Targets must be objective and measurable so that forfeiture can be defended. Not examined in the research; ask counsel.", "not examined in the research");
const SECOND_PAYOUT = "A single large payout in one tax year is taxed at higher PRC rates; staging it over up to three years saved RMB 119,760 on a RMB 2.1m gain.";
const RISK = {
  instrument: {
    options: {
      hk: [X("low", "Needs a shareholder ordinary resolution (Companies Ordinance s.141), non-assignable options and the statutory warning statement; no profits-tax deduction when settled in new shares.", "Research notes")],
      fi: [X("medium", "Taxed as earned income at exercise even when no cash arrives (dry income) unless settled cashless through payroll; needs the EU employee-offer information document.", "Research notes")],
      cn: [X("high", "No clear lawful route to deliver or sell shares of an unlisted parent to PRC individuals: SAFE Circular 7 covers only overseas listed companies.", "Research notes")]
    },
    units: {
      hk: [X("low", "Taxed as salary when paid, like an option exercised at exit; no route to untaxed capital growth.", "Research notes")],
      fi: [X("low", "Taxed as earned income when paid, like options; the parent must fund the Finnish employer's payout and withholding.", "Research notes")],
      cn: [X("medium", "The parent's recharge to the PRC subsidiary has open VAT, withholding and deductibility questions.", "Research notes"),
           X("low", "Taxed as wages at 3-45%; separate computation is probably unavailable for an unlisted overseas parent.", "Research notes")]
    },
    purchase: {
      hk: [X("medium", "An IRD class ruling is advised; a below-market price or reverse vesting is taxed as an award, and the offer needs a prospectus exemption.", "Research notes")],
      fi: [X("medium", "Capital income only if bought at FMV with no right to buy below FMV later (KHO 2019:26); no Group loans or guarantees (KHO 2014:66 risk).", "Research notes")],
      cn: [X("high", "Needs SAFE Circular 37 registration that banks rarely give for unlisted structures, and individuals have no lawful FX route to fund the purchase.", "Research notes")]
    },
    restricted: {
      hk: [X("medium", "Taxed on the full value as a perquisite (s.9(1)(a)) with no cash unless shares can be sold.", "Research notes")],
      fi: [X("medium", "Expected earned income on the full value with no cash (not analysed in detail; low confidence).", "Research notes")],
      cn: [X("high", "Same delivery problem as options: no lawful route to hold or sell shares of an unlisted parent.", "Research notes")]
    }
  },
  price: {
    zero: {
      hk: [X("low", "The whole value is taxed as salary, not only the growth, so the employee pays more tax.", "Research notes")],
      fi: [X("medium", "A price below FMV raises the taxable benefit, and a price under 50% of FMV risks social contributions.", "Research notes")],
      cn: [X("low", "The wage-taxed amount is the full value. No PRC legal bar found.", "Research notes")]
    },
    discount: {
      hk: ch => ch.instrument === "purchase"
        ? [X("high", "Shares bought below market value are taxed on the discount as a perquisite, which removes the tax advantage of buying shares.", "IRD DIPN 38 paras 11-12")]
        : [X("low", "The taxed spread is larger by the discount.", "Research notes")],
      fi: ch => ch.instrument === "purchase"
        ? [X("medium", "A discounted purchase is taxed as earned income on the discount unless the staff share issue rule (TVL 66 a §) applies, which is uncertain for an unlisted Hong Kong parent.", "Research notes")]
        : [X("medium", "A price below FMV raises the taxable benefit, and a price under 50% of FMV risks social contributions.", "Research notes")],
      cn: [X("low", "Raises the wage-taxed amount. No PRC legal bar found.", "Research notes")]
    }
  },
  vlen: { milestones: { hk: [MILESTONE], fi: [MILESTONE], cn: [MILESTONE] } },
  when: {
    exit: {
      hk: [X("low", "The whole spread is taxed at the exit in one year; annual exercise windows cut Hong Kong tax by 62% in the research example.", "Research notes")],
      fi: [X("low", "Exercise and sale at the exit make the whole gain earned income (about 46%); an early-exercise window turns later growth into capital income.", "Research notes")],
      cn: [X("low", SECOND_PAYOUT, "Research notes")]
    }
  },
  unearned: { board: { fi: [X("low", "Open discretion over employees' rights is hard to defend as a clear contract term (section 36 of the Contracts Act).", "Research notes")] } },
  expiry: { exit: { cn: [X("medium", "Indefinite deferral can look like withheld pay; keep a long-stop date.", "Research notes")] } },
  paying: {
    cash: {
      hk: [X("low", "The employee needs personal cash for the price; a deferred full-recourse payment is the alternative.", "Research notes")],
      fi: [X("low", "The employee needs personal cash for the price and the tax before any proceeds.", "Research notes")]
    }
  },
  timing: { lump: { cn: [X("low", SECOND_PAYOUT, "Research notes")] } },
  keep: {
    keep: {
      hk: [X("low", "A leaver who exercises after leaving Hong Kong stays taxable in Hong Kong, with filing duties (IR56G).", "Research notes")],
      fi: [X("low", "The Finnish employer stays the payer and withholder for former employees, so it needs their contact and bank details.", "Research notes")]
    }
  },
  cause: {
    all: {
      hk: [X("low", "Forfeiting vested awards for Cause is the most legally exposed term in Hong Kong contract law (penalty and unconscionability rules).", "Research notes")],
      fi: [X("medium", "Forfeiting earned awards has weak support in Finnish law (no case law found); a court may adjust it under section 36 of the Contracts Act.", "Research notes")],
      cn: [X("high", "Courts and labour arbitrators may refuse to enforce forfeiture of vested awards; this is the main enforceability risk in China.", "Research notes")]
    },
    fraud: {
      fi: [X("low", "Narrow grounds are easier to defend, but still need a valid dismissal under Finnish law.", "Research notes")],
      cn: [X("low", "Narrow grounds are the most defensible form of forfeiting vested awards, but must follow Article 39 of the Labour Contract Law.", "Research notes")]
    }
  },
  causedef: {
    list: {
      fi: [X("medium", "Finnish law allows dismissal only on set grounds; a free-standing list that does not match them may not hold.", "Research notes")],
      cn: [X("medium", "Should track Article 39 of the Labour Contract Law; a broader list may not be enforced.", "Research notes")]
    }
  },
  changes: {
    majorityAwards: {
      hk: [X("low", "A power to change terms by majority must be clearly written and must not unfairly bind a minority; not examined in the research.", "not examined in the research")],
      fi: [X("medium", "Reducing an employee's rights without that employee's consent is not supported: the research advises no unilateral reduction of granted rights. A majority vote binds people who did not agree.", "Research notes")],
      cn: [X("medium", "Changing the terms of an employee's arrangement generally needs that employee's agreement under mandatory PRC labour law; a majority vote may not bind a dissenting employee. Article 35 of the Labour Contract Law was not checked in the research.", "Research notes")]
    },
    majorityPeople: {
      hk: [X("low", "A power to change terms by majority must be clearly written and must not unfairly bind a minority; not examined in the research.", "not examined in the research")],
      fi: [X("medium", "Reducing an employee's rights without that employee's consent is not supported: the research advises no unilateral reduction of granted rights. A majority vote binds people who did not agree.", "Research notes")],
      cn: [X("medium", "Changing the terms of an employee's arrangement generally needs that employee's agreement under mandatory PRC labour law; a majority vote may not bind a dissenting employee. Article 35 of the Labour Contract Law was not checked in the research.", "Research notes")]
    }
  },
  tax: {
    company: {
      hk: [X("low", "A gross-up costs the company about 1.2 times the tax in the Hong Kong example.", "Research notes")],
      fi: [X("low", "A gross-up is itself taxable income, taxed again at about 46%.", "Research notes")],
      cn: [X("medium", "Net-pay (gross-up) promises are costly (roughly 55-80% more) and are listed as an aggressive position.", "Research notes")]
    }
  },
  law: {
    hkcourts: {
      fi: [X("medium", "Exclusive Hong Kong courts cannot bind a Finnish employee before a dispute arises (Brussels I recast Art. 23), and there is no treaty route to enforce Hong Kong judgments in Finland.", "Research notes")],
      cn: [X("medium", "Employment-type disputes may have to start in PRC labour arbitration, and recognition of Hong Kong judgments under Cap. 645 is uncertain for them.", "Research notes")]
    },
    local: {
      fi: [X("low", "Not examined in the research: the plan would need checking against Finnish contract and employment law, and the parent loses one legal home for all staff.", "not examined in the research")],
      cn: [X("low", "Not examined in the research: the plan would need checking against PRC contract and labour law, and the parent loses one legal home for all staff.", "not examined in the research")]
    },
    hkarb: {
      fi: [X("low", "Mandatory Finnish employee protections still apply; arbitration with employees needs a counsel check.", "Research notes")],
      cn: [X("low", "PRC labour arbitration may still come first; HKIAC arbitration is the research's suggested alternative to Hong Kong courts.", "Research notes")]
    }
  }
};
const NONE_FOUND = "No problem found in the research (not a legal clearance).";
const OPEN_ITEMS = {
  hk: [{ id: "hk-res", t: "Shareholder ordinary resolution (s.141) and board resolutions per grant." }, { id: "hk-pdpo", t: "Personal Data (Privacy) Ordinance notice; IR56B reporting where the employer reports." }, { id: "hk-warn", t: "Statutory warning statement for the prospectus exemption." }],
  fi: [{ id: "fi-summary", t: "Finnish summary of the key terms before signing." }, { id: "fi-scc", t: "EU standard contractual clauses for transfers of employee data to Hong Kong." }, { id: "fi-info", t: "Employee-offer information document for real options or shares." }, { id: "fi-ruling", t: "Advance ruling (ennakkoratkaisu) on whether the 2027 deferral and staff-share rules apply to an unlisted Hong Kong parent." }],
  cn: [{ id: "cn-chinese", t: "Chinese-language version that prevails, signed by the employee." }, { id: "cn-pipl", t: "PIPL notice and consent for sending data to Hong Kong." }, { id: "cn-separate", t: "Separate award agreement outside the labour contract, with 'not wages' wording." }, { id: "cn-recharge", t: "Written recharge agreement between the parent and the PRC subsidiary." }, { id: "cn-bureau", t: "Pre-filing view from the local tax bureau on the tax computation method." }]
};

/* ---------- country-specific terms (step 7) ----------
   Each term is its own yes/no question. A term can lower named risks (mitigates: the decision and option that created the
   risk, and the level it drops to), add a risk of its own (adds), and cover open items. "tax" marks a term that lowers tax. */
const GATE_OFF = { fi: "You chose no Finland-specific terms.", cn: "You chose no China-specific terms." };
const NOT_UNITS_YET = "China staff need cash-settled units first: apply the units term above.";
const TERMS = [
  { id: "fiPayroll", c: "fi", kind: "risk", q: "Settle through the Finnish employer's payroll?", label: "Pay through the Finnish employer's payroll",
    gist: "Proceeds go through Finnish payroll in euros, and the parent funds the tax withholding.",
    benefit: "Tax is withheld at source and the employee receives net cash, so no tax falls due on a benefit with no cash to pay it (dry income).",
    cost: "The parent must fund the Finnish employer in time, and the employer runs the payment and the reporting.",
    best: "Any plan with Finnish staff.",
    noEmp: "Option gains can be taxed (about 46%) before any cash arrives.",
    clause: () => "Settlement through payroll. Any payment or share-sale proceeds are paid to the Participant through the Finnish Employer's payroll in euros, after withholding Finnish tax. The Company pays the Finnish Employer, no later than the settlement date, the amount to be withheld. Amounts in other currencies are converted at the ECB reference rate on the exercise or payment date.",
    mitigates: [{ d: "instrument", opt: "options", to: "low" }, { d: "instrument", opt: "units", to: "none" }],
    skip: ch => ch.instrument === "purchase" ? "Bought shares are paid for by the employee; there is no payroll settlement." : null,
    ref: "Research notes" },
  { id: "fiWindow", c: "fi", q: "Add an annual early-exercise window?", label: "Annual early-exercise window", kind: "tax",
    save: { cur: "€", base: 13851, lo: 4528, hi: 4528, ex: "tax on a €30,000 gain falls from €13,851 to €9,323", cond: "The employee must fund the price and the tax, and holds an illiquid share." },
    gist: "Vested options can be exercised once a year, not only at an exit.",
    benefit: "Growth after exercise is capital income (30%, 34% above €30,000) instead of earned income (about 46%): tax of €9,323 instead of €13,851 on a €30,000 gain in the research example, a saving of €4,528.",
    cost: "An annual valuation, more small shareholders and a call right to buy shares back from leavers. The employee needs cash for the price and the tax and holds an illiquid share.",
    best: "Employees who can fund the price and want to start the capital-gain clock early.",
    noEmp: "All growth up to the exit is taxed as earned income.",
    clause: () => `Annual window. In addition to the dates in the clause on exercise or payment, vested Options may be exercised in an annual window of at least 30 days opened by the Board, from ${PH("12")} months after the Grant Date ${PH("counsel to confirm: the final 2027 deferral bill reportedly says 12 months, the draft said 24")}. Shares from such an exercise are ordinary Shares subject to the shareholders' agreement. The Company may buy them back from any leaver at FMV; a leaver dismissed for Cause loses only the awards not yet exercised. The Participant pays the Exercise Price and the tax from own funds; the Group gives no loan or guarantee.`,
    mitigates: [{ d: "when", opt: "exit", to: "none" }],
    skip: ch => ch.instrument !== "options" ? "Only share options can be exercised early." : null,
    ref: "Research notes" },
  { id: "fiCause", c: "fi", kind: "risk", q: "Define Cause as a valid Finnish dismissal?", label: "Cause means a valid Finnish dismissal",
    gist: "Forfeiture applies only after a lawful dismissal, and the awards come back if it is overturned.",
    benefit: "Forfeiture is much easier to defend in a Finnish court, and an employee dismissed wrongly keeps their awards.",
    cost: "The company cannot treat conduct as Cause unless it also supports a valid dismissal under the Employment Contracts Act.",
    best: "Any plan where leavers can lose awards.",
    noEmp: "Forfeiture rests on a contract list that may not match Finnish dismissal grounds, so it may not hold.",
    clause: () => 'Cause in Finland. "Cause" means that the Finnish Employer has validly ended the employment, in compliance with the Employment Contracts Act, by summary dismissal or by termination for serious breach, dishonesty or breach of confidentiality, after the Participant has been heard. Redundancy, illness and lack of ability without breach are not Cause. If a court finds the dismissal invalid, the awards are restored.',
    mitigates: [{ d: "causedef", opt: "list", to: "none" }, { d: "cause", opt: "all", to: "low" }, { d: "cause", opt: "fraud", to: "none" }],
    ref: "Research notes" },
  { id: "fiForum", c: "fi", kind: "risk", q: "Let employees keep the Finnish courts?", label: "Employee keeps the Finnish courts",
    gist: "A Hong Kong courts clause binds the employee only if agreed after a dispute arises.",
    benefit: "The employee can always sue in Finland, in their own language, and Finnish mandatory employment protections are expressly kept.",
    cost: "The company may face Finnish court proceedings despite the Hong Kong courts clause.",
    best: "Any plan with Finnish employees.",
    noEmp: "The Hong Kong courts clause is unlikely to bind them anyway (Brussels I recast Art. 23), so its wording promises more than it delivers.",
    clause: () => "Forum. The Participant may always bring claims in the Finnish courts that have jurisdiction over the employment; a Hong Kong jurisdiction clause binds the Participant only if agreed after the dispute has arisen. Nothing removes the protection of mandatory Finnish employment law.",
    mitigates: [{ d: "law", opt: "hkcourts", to: "low" }, { d: "law", opt: "hkarb", to: "none" }],
    ref: "Research notes" },
  { id: "fiTax", c: "fi", q: "Add tax deferral and tax-correction support?", label: "Tax deferral and tax correction", kind: "tax",
    save: { cur: "€", base: 13851, lo: 1288, hi: 1288, ex: "paying tax later is worth about €1,288 over two years at 5%", cond: "Only if the 2027 deferral reaches an unlisted Hong Kong parent (unconfirmed)." },
    gist: "Defer tax on option gains to the sale where Finnish law allows, and correct tax if awards lapse.",
    benefit: "Tax on an option gain can wait until the shares are sold (about €1,288 in the example when shares are held two years after exercise). If awards lapse or shares are returned, tax already paid can be corrected.",
    cost: "The parent and the Finnish employer give annual confirmations and report share transfers. Whether the 2027 deferral reaches an unlisted Hong Kong parent is unconfirmed.",
    best: "Plans with options, and staff who may hold shares after exercise.",
    noEmp: "Tax is due at exercise, and lapsed awards may leave tax paid with no relief unless asked for.",
    clause: () => "Tax. If Finnish law lets the Participant defer payment of tax on an option benefit, the Finnish Employer reports the Participant's request and does not withhold on that part, and the Company supplies the annual confirmations and disposal data needed. If awards lapse or Shares are returned after tax has been paid, the Company and the Finnish Employer give the Participant the documents and corrected reports needed to reduce or reverse that tax.",
    mitigates: [{ d: "keep", opt: "keep", to: "none" }],
    ref: "Research notes" },
  { id: "fiDocs", c: "fi", kind: "risk", q: "Provide a Finnish summary and GDPR transfer clauses?", label: "Finnish summary and GDPR transfer clauses",
    gist: "A Finnish summary of the key terms, and standard clauses for sending data to Hong Kong.",
    benefit: "The employee understands what they sign, and the transfer of their data to Hong Kong is lawful.",
    cost: "Translation of a short summary and signing the EU standard contractual clauses.",
    best: "Any plan with Finnish staff.",
    noEmp: "Terms may not be understood, and transfers of data to Hong Kong lack a lawful basis.",
    clause: () => "Language and data. The Participant receives a Finnish summary of the key terms (vesting, exercise or payment, tax, leaver rules and forum) before signing and confirms having understood them; if the summary and the English text differ, the text more favourable to the Participant applies. Transfers of the Participant's personal data from the Finnish Employer to the Company are covered by the EU standard contractual clauses and a privacy notice.",
    covers: ["fi-summary", "fi-scc"],
    ref: "Research notes" },
  { id: "fiBuy", c: "fi", q: "Offer an optional share purchase at fair value?", label: "Optional share purchase at fair value", kind: "tax", rec: false,
    save: { cur: "€", base: 13851, lo: 4851, hi: 4851, ex: "net €21,000 instead of €16,149 on a €30,000 gain", cond: "The employee funds the purchase (no Group loans or guarantees)." },
    gist: "Employees who can fund it may also buy shares at their independently valued price.",
    benefit: "All growth on bought shares is capital income: net €21,000 instead of €16,149 on a €30,000 gain in the research example (a saving of €4,851).",
    cost: "Needs the employee's own money or a bank loan (no Group loans or guarantees), an annual valuation and a call right for leavers.",
    best: "Senior staff who want a real stake and can afford it.",
    noEmp: "All growth stays earned income.",
    clause: () => "Optional share purchase. The Company may offer the Participant ordinary Shares at their independently valued FMV, paid from the Participant's own funds or a third-party bank loan. The Group gives no loan, guarantee or interest subsidy. The Participant is not obliged to buy.",
    adds: [{ r: "medium", t: "Capital income only if the shares are bought at FMV with no right to buy below FMV later (KHO 2019:26); no Group loans or guarantees; staff-share-issue rules may apply to an unlisted Hong Kong parent (open).", ref: "Research notes" }],
    skip: ch => ch.instrument === "purchase" ? "The plan already sells shares at fair value." : null,
    ref: "Research notes" },

  { id: "cnUnits", c: "cn", kind: "risk", q: "Pay China staff in RMB through the PRC subsidiary?", label: "Cash-settled units paid in RMB by the PRC subsidiary",
    gist: ch => ch.instrument === "units" ? "Units are paid in RMB through payroll, funded by the parent under a written recharge agreement." : "China staff get cash-settled units instead of shares, paid in RMB through payroll.",
    benefit: "A lawful way to take part: cash in RMB through payroll with tax withheld, because shares of an unlisted parent cannot lawfully be delivered to PRC individuals.",
    cost: "The parent funds the PRC subsidiary under a recharge agreement; VAT, withholding and deductibility on that recharge are open points.",
    best: "Any plan with China staff.",
    noEmp: ch => ch.instrument === "units" ? "Payment arrangements are not set out for China." : "The award cannot lawfully be delivered or sold in China.",
    clause: ch => {
      const award = awardForMarket(ch, "cn");
      const payroll = "Units are paid in RMB by the PRC Employer through payroll after withholding individual income tax, at the People's Bank of China central parity rate on the payment date. The Company funds the PRC Employer under a written recharge agreement and is liable to the Participant if payment is not made on time.";
      if (ch.instrument === "units") return "Payment in RMB. " + payroll;
      const value = award.price === "zero" ? "the value of one Share at the payment date" : "the positive difference between the value of one Share at the payment date and its grant-date FMV (the Strike Value)";
      const rules = award.needsUnitTerms
        ? PH("Specify vesting, payment timing, expiry and leaver terms for the China Units before grant")
        : payText(award) + " For these Units, references to Options in the vesting, leaver and exit clauses mean Units. References to exercise in those clauses mean payment. Provisions requiring the delivery or purchase of Shares do not apply.";
      return `Cash-settled units. The PRC Employer's Participants receive Units instead of any option or share award. Each vested Unit gives a right to a cash payment equal to ${value}; no Shares are delivered. ${rules} ${payroll}`;
    },
    mitigates: [{ d: "instrument", opt: "options", to: "medium" }, { d: "instrument", opt: "restricted", to: "medium" }, { d: "instrument", opt: "purchase", to: "medium" }, { d: "instrument", opt: "units", to: "low" }],
    covers: ["cn-recharge"],
    ref: "Research notes" },
  { id: "cnStaged", c: "cn", q: "Stage the payout over up to three years?", label: "Staged payout, up to three years", kind: "tax",
    save: { cur: "RMB", base: 885120, lo: 119760, hi: 119760, ex: "on a RMB 2.1m gain paid over three tax years", cond: "Large payouts only: on a RMB 210,000 gain it saves about RMB 540." },
    gist: "At an exit the payout follows the sellers' schedule and may run up to three tax years, within 36 months.",
    benefit: "Spreading a RMB 2.1m payout over three tax years saves about RMB 119,760 of RMB 885,120 tax in the research example.",
    cost: "The company carries a payment liability for up to 36 months, and later instalments carry credit risk for the employee.",
    best: "Plans with large payouts.",
    noEmp: "The whole payout is taxed in one year at the highest rates.",
    clause: () => `Payout schedule. At a Liquidity Event, payment follows the schedule and proportions of the amounts the shareholders receive (including escrow, earn-out and deferred consideration), fixed by the Company at or before the Liquidity Event for all holders; the Participant cannot elect to delay. The Company may pay in up to three calendar years and must pay everything within 36 months after the Liquidity Event. Deferred instalments carry interest at ${PH("●")}% a year, paid through payroll.`,
    mitigates: [{ d: "when", opt: "exit", to: "none" }, { d: "timing", opt: "lump", to: "none" }],
    skip: ch => ch.instrument !== "units" && ch.cnUnits !== "yes" ? NOT_UNITS_YET : null,
    ref: "Research notes" },
  { id: "cnLeaver", c: "cn", q: "Pay leavers on the normal schedule?", label: "Leavers are paid on the normal schedule", kind: "tax",
    save: { cur: "RMB", base: 63540, lo: 50460, hi: 50460, ex: "tax on a RMB 210,000 gain falls from RMB 63,540 to RMB 13,080", cond: "Only for a leaver with little other income in the payment year." },
    gist: "A Good Leaver's earned units are paid on the same schedule as everyone else, after leaving.",
    benefit: "A leaver paid in a year with little other income pays far less tax: RMB 13,080 (6.2%) instead of RMB 63,540 (30.3%) on a RMB 210,000 gain in the research example.",
    cost: "The company tracks former employees and keeps withholding duties for years.",
    best: "Plans where leavers keep their earned awards until an exit.",
    noEmp: "Payment at departure is taxed together with that year's other income.",
    clause: () => "Leavers. A Good Leaver's earned Units are paid on the same schedule as other holders, after leaving.",
    skip: ch => ch.instrument !== "units" && ch.cnUnits !== "yes" ? NOT_UNITS_YET : ch.keep === "buyback" ? "Earned awards are bought back when someone leaves, so there is no later payout to time." : null,
    ref: "Research notes" },
  { id: "cnCause", c: "cn", kind: "risk", q: "Narrow forfeiture and tie Cause to Article 39?", label: "Narrow forfeiture, tied to Article 39",
    gist: "Unearned awards lapse on Cause; earned awards only for fraud, serious loss or breach of confidentiality.",
    benefit: "Forfeiting vested awards is the weakest term in China; this version is much more likely to be enforced, and employees dismissed wrongly get their awards back.",
    cost: "Less protection for the company: earned awards survive most misconduct.",
    best: "Any plan with China staff.",
    noEmp: "Courts or labour arbitrators may refuse to enforce losing earned awards.",
    clause: () => `Cause in China. "Cause" means that the PRC Employer has lawfully ended the employment on a ground in Article 39 of the PRC Labour Contract Law ${PH("counsel to confirm the list")}. Unearned awards lapse on Cause. Earned awards lapse only for fraud, a serious breach of duty causing the Group a significant loss, or serious breach of confidentiality, after a lawful termination for those reasons. If a tribunal or court finds the termination unlawful, the awards are restored.`,
    mitigates: [{ d: "cause", opt: "all", to: "low" }, { d: "causedef", opt: "list", to: "none" }, { d: "cause", opt: "fraud", to: "none" }],
    ref: "Research notes" },
  { id: "cnForum", c: "cn", kind: "risk", q: "Recognise PRC labour arbitration and mandatory law?", label: "Labour arbitration route and PRC mandatory law",
    gist: "The employee may use PRC labour arbitration, and mandatory PRC law is expressly kept.",
    benefit: "The employee keeps the route that PRC law gives them, which is likely to apply whatever the contract says.",
    cost: "A dispute may be heard in China despite the Hong Kong courts clause.",
    best: "Any plan with China staff.",
    noEmp: "The Hong Kong courts clause may be overridden by mandatory labour arbitration.",
    clause: () => "Disputes. The Participant may use PRC labour dispute arbitration in the place where the PRC Employer is located. Nothing removes mandatory PRC law, including the Labour Contract Law.",
    mitigates: [{ d: "law", opt: "hkcourts", to: "low" }, { d: "law", opt: "hkarb", to: "none" }],
    ref: "Research notes" },
  { id: "cnDocs", c: "cn", kind: "risk", q: "Use a Chinese text, a separate award agreement and a data notice?", label: "Chinese text, separate award agreement, data notice",
    gist: "Bilingual with the Chinese text prevailing, separate from the labour contract, with a PIPL notice.",
    benefit: "The award is understandable and valid, outside the labour contract and pay bases, and data transfers to Hong Kong are lawful.",
    cost: "A professional Chinese translation and a separate signed agreement.",
    best: "Any plan with China staff.",
    noEmp: "The award may be treated as wages (counted for severance and social insurance), and data transfers lack notice and consent.",
    clause: () => "Documents and data. This schedule is made in English and Chinese and the Chinese text prevails. The award is separate from the labour contract, is discretionary, and is outside salary, severance, social insurance and housing fund bases to the extent the law allows. The Participant receives a PIPL notice, and gives separate consent where the law requires it, for transfers of data to the Company in Hong Kong.",
    covers: ["cn-chinese", "cn-pipl", "cn-separate"],
    ref: "Research notes" },
  { id: "cnTax", c: "cn", q: "Leave the tax method to the tax bureau and add a change-in-law clause?", label: "Tax method per the tax bureau, with change-in-law clause", kind: "tax",
    save: { cur: "RMB", base: 63540, lo: 22950, hi: 38460, ex: "tax on a RMB 210,000 gain would be RMB 25,080 to 40,590 instead of RMB 63,540", cond: "Only if the tax bureau accepts a lower-tax method for an unlisted overseas parent; the research rates that as unlikely (about 30%)." },
    gist: "No tax method is promised, a written view from the tax authority is applied, and the plan can follow new rules.",
    benefit: "Keeps open a lower-tax computation (RMB 25,080 to 40,590 instead of 63,540 in the example, if accepted) and lets the plan follow new rules without cutting earned awards.",
    cost: "The company seeks a bureau view first and cannot promise the employee a particular outcome.",
    best: "Any plan with China staff.",
    noEmp: "A lower-tax method may be missed, or promised and later refused.",
    clause: () => "Tax. The PRC Employer withholds and files under the individual income tax category and method the tax authority requires. The Company promises no particular computation method; where it obtains a written view from the tax authority it applies it to all Participants. A Participant not domiciled in the PRC gives workday records, and the Company may apportion the taxable part by PRC workdays where the law allows. The Company may amend this schedule to follow new tax, foreign-exchange or labour rules, but never reduces earned awards without the Participant's consent.",
    covers: ["cn-bureau"],
    ref: "Research notes" },
  { id: "cnIpo", c: "cn", q: "Allow conversion at an IPO under Circular 7?", label: "Conversion at an IPO under Circular 7", kind: "tax",
    save: { cur: "RMB", base: 63540, lo: 38460, hi: 38460, ex: "tax on a RMB 210,000 gain would be RMB 25,080 instead of RMB 63,540", cond: "Only if the exit is an IPO by 31 December 2027 and the rule is not withdrawn." },
    gist: "If the exit is a listing, units may convert into RSUs or options registered under SAFE Circular 7.",
    benefit: "At a listing the favourable separate computation can apply: RMB 25,080 (11.9%) instead of RMB 63,540 on the example, if the event is by 31 December 2027.",
    cost: "A SAFE filing after listing and accounting for the conversion.",
    best: "Companies that may list.",
    noEmp: "At a listing the units stay cash-only, with wage tax of up to 45%.",
    clause: () => "Listing conversion. If the exit is an IPO, the Board may convert Units into RSUs or options, or keep them cash-settled. Any conversion follows SAFE Circular 7, with the PRC Employer as the domestic agent, and the Participant gives the information needed for registration.",
    skip: ch => ch.instrument !== "units" && ch.cnUnits !== "yes" ? NOT_UNITS_YET : null,
    ref: "Research notes" }
];

/* Within each country: risk mitigation first, then tax optimisation. The schedule letters follow this order. */
const rank = t => (t.c === "fi" ? 0 : 10) + (t.kind === "risk" ? 0 : 1);
TERMS.sort((a, b) => rank(a) - rank(b));
const TERM_BY_ID = Object.fromEntries(TERMS.map(t => [t.id, t]));
const fmtN = n => Math.round(n).toLocaleString("en-US");
const SUB_NAME = { risk: "Risk mitigation", tax: "Tax optimisation" };
const SUB_LINE = {
  risk: "Lowers legal and practical risk for staff in this country. Each choice shows its value as points on that country's compatibility score.",
  tax: "Lowers the employee's tax. Each choice shows its saving as a share of the tax in the research example; the saving varies with the employee's situation."
};

/* What a risk term is worth right now: score points, risk levels it lowers, open requirements it closes. */
function termValue(t, ch) {
  const on = Object.assign({}, ch, { [t.id]: "yes" }), off = Object.assign({}, ch, { [t.id]: "no" });
  const sc = x => assess(x, t.c).score;
  const lowered = rawItems(ch, t.c).flatMap(it => (t.mitigates || []).filter(m => m.d === it.id && m.opt === it.optId && PENALTY[m.to] < PENALTY[it.r]).slice(0, 1).map(m => ({ from: it.r, to: m.to })));
  return { delta: (sc(on) ?? 0) - (sc(off) ?? 0), lowered, closes: (t.covers || []).length, addedPoints: (t.adds || []).reduce((s, a) => s + PENALTY[a.r], 0) };
}
const word = r => r === "none" ? "None" : RISK_LABEL[r].split(" ")[0];
function riskStrip(t, ch) {
  const v = termValue(t, ch);
  const moves = v.lowered.map(m => `<span class="mv"><span class="lv r-${m.from}"><i></i>${word(m.from)}</span> → <span class="lv r-${m.to}"><i></i>${word(m.to)}</span></span>`).join("");
  const closes = v.closes ? `<span class="cl">Closes ${v.closes} open requirement${v.closes === 1 ? "" : "s"}</span>` : "";
  const none = !v.lowered.length && !v.closes ? '<span class="cl">No change to the score right now</span>' : "";
  return `<span class="vstrip risk"><span class="vk">Risk value</span><span class="pts">${v.delta > 0 ? "+" : ""}${v.delta} points</span>${moves}${closes}${none}</span>`;
}
const tierOf = p => p >= 50 ? "Large" : p >= 20 ? "Medium" : "Small";
function taxStrip(t) {
  const s = t.save, lo = Math.round(s.lo / s.base * 100), hi = Math.round(s.hi / s.base * 100);
  const tl = tierOf(lo), th = tierOf(hi), tier = tl === th ? tl : `${tl} to ${th}`;
  const amount = s.lo === s.hi ? `${s.cur} ${fmtN(s.lo)}` : `${s.cur} ${fmtN(s.lo)}–${fmtN(s.hi)}`;
  const share = lo === hi ? `${lo}%` : `${lo}–${hi}%`;
  const addPts = (t.adds || []).reduce((n, a) => n + PENALTY[a.r], 0);
  return `<span class="vstrip tax"><span class="vk">Tax saving potential: <b>${tier}</b></span>
    <span class="bar" aria-hidden="true"><i class="lo" style="width:${lo}%"></i><i class="hi" style="width:${hi - lo}%"></i></span>
    <span class="tn2"><b>Saves ${amount}</b> of ${s.cur} ${fmtN(s.base)} (${share})</span>
    <span class="cl">${esc(s.ex)}</span><span class="cl cond">${esc(s.cond)}</span>
    ${addPts ? `<span class="cl warn">Risk cost: adds a risk (−${addPts} points)</span>` : ""}</span>`;
}
/* One line for the compatibility panel's list of applied terms. */
function valueLine(t, ch) {
  if (t.kind === "tax") { const s = t.save, lo = Math.round(s.lo / s.base * 100), hi = Math.round(s.hi / s.base * 100); return `Tax optimisation: saves ${s.lo === s.hi ? s.cur + " " + fmtN(s.lo) : s.cur + " " + fmtN(s.lo) + "–" + fmtN(s.hi)} of ${s.cur} ${fmtN(s.base)} (${lo === hi ? lo + "%" : lo + "–" + hi + "%"}) in the research example`; }
  const v = termValue(t, ch);
  return `Risk mitigation: ${v.delta > 0 ? "+" : ""}${v.delta} points${v.closes ? `, closes ${v.closes} open requirement${v.closes === 1 ? "" : "s"}` : ""}`;
}

/* The general clauses each term overrides for that country's staff; the contract points to the schedule paragraph from there. */
const AFFECTS = {
  fiPayroll: ["settle"], fiWindow: ["pay"], fiCause: ["leave"], fiForum: ["law"], fiTax: ["tax"], fiDocs: [], fiBuy: ["grant"],
  cnUnits: ["grant", "pay", "settle"], cnStaged: ["settle"], cnLeaver: ["leave"], cnCause: ["leave"], cnForum: ["law"], cnDocs: ["wages"], cnTax: ["tax"], cnIpo: ["pay"]
};
/* The clause number of each country schedule, looked up from the clause order so it stays right when clauses are added. */
const SCHEDULE_NO = { get fi() { return CLAUSES.findIndex(c => c[0] === "fi") + 1; }, get cn() { return CLAUSES.findIndex(c => c[0] === "cn") + 1; } };
function renumberClauses() { CLAUSES.forEach((c, i) => { c[1] = (i + 1) + ". " + c[1].replace(/^\d+\.\s*/, ""); }); }

/* Build the questions: a gate per country, then one yes/no question per term. */
const COUNTRY_NAME = { fi: "Finland", cn: "China" };
function gateDecision(c) {
  const n = COUNTRY_NAME[c], who = c === "fi" ? "Finnish subsidiary" : "PRC subsidiary";
  return { id: c === "fi" ? "gateFI" : "gateCN", step: 6, group: n, by: [c], gate: true,
    title: () => `Do you want country-specific terms for employees in ${n}?`,
    skip: () => null, std: () => "no", rec: () => "yes", main: () => ["yes", "no"], other: () => [], otherLabel: "",
    opts: {
      yes: O(`Yes, add ${n} terms`, `You decide each ${n} term separately below.`, `Each term is either risk mitigation or tax optimisation for ${n} staff; you choose which ones to apply.`, `More drafting: a ${n} section in the contract for staff of the ${who}.`, `${n} staff employed by a ${who}.`),
      no: O("No, the general terms apply", `${n} staff get the same terms as everyone.`, `The ${n} risks and tax costs in the compatibility score stay as they are.`, "One set of terms, nothing extra to run.", `No ${n} staff, or you prefer one set of terms.`)
    } };
}
function termDecision(t) {
  const n = COUNTRY_NAME[t.c];
  return { id: t.id, step: 6, group: n, sub: t.kind, by: [t.c], term: t,
    title: () => `${n}: ${t.q}`,
    skip: ch => ch[t.c === "fi" ? "gateFI" : "gateCN"] !== "yes" ? GATE_OFF[t.c] : (t.skip ? t.skip(ch) : null),
    std: () => "no", rec: () => t.rec === false ? "no" : "yes", main: () => ["yes", "no"], other: () => [], otherLabel: "",
    opts: {
      yes: O(`Apply: ${t.label}`, t.gist, t.benefit, t.cost, t.best, t.ref),
      no: O("Don't apply", `The general terms apply to ${n} staff on this point.`, t.noEmp, "Nothing extra to draft or run.", "When this point does not matter to you.")
    } };
}
DECISIONS.push(gateDecision("fi"), ...TERMS.filter(t => t.c === "fi").map(termDecision), gateDecision("cn"), ...TERMS.filter(t => t.c === "cn").map(termDecision));

/* Issues for one decision's chosen option in one market; an option with none gets a single no-risk entry. */
function issuesOf(d, optId, jur, ch) {
  const spec = (RISK[d.id] || {})[optId] || {};
  const list = val(spec[jur], ch) || [];
  return list.length ? list : [X("none", NONE_FOUND, "")];
}
function worstOf(list) { return ["high", "medium", "low", "none"].find(r => list.some(x => x.r === r)); }
/* Risks created by the general answers, before any country term is applied. */
function rawItems(ch, jur) {
  const items = [];
  for (const d of DECISIONS) {
    if (d.term || d.gate || ch[d.id] === undefined) continue;
    for (const it of issuesOf(d, ch[d.id], jur, ch)) items.push(Object.assign({ id: d.id, optId: ch[d.id], num: DECISIONS.indexOf(d) + 1, q: val(d.title, ch), opt: d.opts[ch[d.id]].label }, it));
  }
  return items;
}
/* How many risks a term would lower right now. */
function loweredCount(t, ch) {
  const items = rawItems(ch, t.c);
  return items.filter(it => (t.mitigates || []).some(m => m.d === it.id && m.opt === it.optId && PENALTY[m.to] < PENALTY[it.r])).length;
}
/* The score for one market: general risks, with the country terms the user applied lowering or adding risks. */
function assess(ch, jur) {
  const items = rawItems(ch, jur), applied = [], covered = new Set();
  for (const d of DECISIONS) {
    if (!d.term || d.term.c !== jur || ch[d.id] !== "yes") continue;
    const t = d.term, num = DECISIONS.indexOf(d) + 1;
    applied.push({ id: d.id, num, label: t.label, benefit: t.benefit, ref: t.ref });
    (t.covers || []).forEach(c => covered.add(c));
    for (const m of t.mitigates || []) for (const it of items) {
      if (it.id === m.d && it.optId === m.opt && PENALTY[m.to] < PENALTY[it.r]) { it.was = it.was || it.r; it.r = m.to; (it.mit = it.mit || []).push({ id: d.id, num, label: t.label }); }
    }
    for (const a of t.adds || []) items.push(Object.assign({ id: d.id, optId: "yes", num, q: val(d.title, ch), opt: "Apply" }, a));
  }
  if (!items.length) return { score: null, color: "n", label: "Not scored", items, applied, covered };
  const score = Math.max(0, 100 - items.reduce((s, x) => s + PENALTY[x.r], 0));
  const has = r => items.some(x => x.r === r);
  const color = has("high") || score < 50 ? "r" : has("medium") || score < 80 ? "y" : "g";
  return { score, color, label: { g: "Compatible", y: "Needs care", r: "Problematic" }[color], items, applied, covered };
}

/* Recommended option: lowest combined risk across the three markets, given the earlier answers; the standard answer wins ties. */
function recommended(d, ch) {
  if (d.noRec) return null;   // some answers are the user's own figure, not a recommendation
  if (d.rec) return d.rec(ch);
  const ids = optIds(d, ch);
  const pen = id => Object.keys(JUR).reduce((s, j) => s + issuesOf(d, id, j, ch).reduce((t, x) => t + PENALTY[x.r], 0), 0);
  const best = Math.min(...ids.map(pen)), tied = ids.filter(id => pen(id) === best);
  return tied.includes(d.std(ch)) ? d.std(ch) : tied[0];
}
function fillRecommended() {
  const ch = state.choice;
  for (const d of DECISIONS) { if (d.skip(ch)) continue; if (ch[d.id] === undefined) ch[d.id] = recommended(d, ch) || d.std(ch); }
}

/* ---------- helpers shared by every page ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- vesting schedule from the answers ---------- */
function vestSchedule(ch) {
  if (ch.instrument === "purchase") return { kind: "owned" };
  if (ch.vlen === "milestones") return { kind: "milestones" };
  const L = ch.vlen === "y3" ? 3 : 4, cliff = (ch.cliff || "cliff") === "cliff", per = { quarterly: 3, monthly: 1, annual: 12 }[ch.vfreq || "quarterly"];
  const end = 12 * L, first = cliff ? 1 / L : 0, start = cliff ? 12 : 0, steps = [];
  if (cliff) steps.push({ m: 12, f: first });
  for (let m = start + per; m <= end; m += per) steps.push({ m, f: first + ((m - start) / (end - start)) * (1 - first) });
  steps[steps.length - 1].f = 1;
  return { kind: "schedule", L, cliff, steps, months: end };
}
function vestedFraction(s, month) {
  if (s.kind === "owned") return 1;
  if (s.kind !== "schedule") return 0;
  let f = 0; for (const st of s.steps) if (st.m <= month + 1e-9) f = st.f; return f;
}

function vestPhrase(ch) {
  const s = vestSchedule(ch);
  if (s.kind === "owned") return "You own the shares from the day you buy them, so there is no vesting";
  if (s.kind === "milestones") return "Your award is earned when the agreed milestones are met";
  const first = s.steps[0], per = { quarterly: "every quarter", monthly: "every month", annual: "every year" }[ch.vfreq || "quarterly"];
  const p = x => String(Math.round(x * 1000) / 10);
  return s.cliff
    ? `Nothing vests in the first year; after 12 months ${p(first.f)}% vests, and the rest vests ${per} until month ${s.months}`
    : `Your award vests ${per} over ${s.L} years, starting from the first period`;
}

/* ---------- remembering the plan ----------
   The answers live in the URL so a link carries a whole plan. A page opened without them (the menu on a fresh tab,
   a bookmark, the start page) would otherwise show the standard answers, so the plan is also kept in this browser's
   localStorage and restored when the address has no answers. Nothing leaves the browser. */
const PLAN_KEY = "esop-planner-plan";
/* The parameters that make up a plan. Computed when it is needed, not once at load: gaps.js adds more decisions
   to DECISIONS after this file has run, and their answers must be saved too. */
function planKeys() {
  const sliders = DECISIONS.flatMap(d => Object.values(d.opts || {}).map(o => o.slider && o.slider.key).filter(Boolean));
  return [...new Set(DECISIONS.map(d => d.id).concat(["v"], NAME_KEYS, ["rp", "np"], sliders))];
}
const hasAnswers = p => DECISIONS.some(d => p.get(d.id));
const isExampleDraft = () => new URLSearchParams(location.search).get("example") === "1";
function savePlan() {
  if (isExampleDraft()) return;
  try {
    const p = new URLSearchParams(location.hash.slice(1)), keep = new URLSearchParams();
    if (!hasAnswers(p)) return;                       // never overwrite a saved plan with an empty page
    for (const k of planKeys()) if (p.get(k)) keep.set(k, p.get(k));
    localStorage.setItem(PLAN_KEY, keep.toString());
  } catch (e) { /* storage unavailable or blocked: the URL still carries the plan */ }
}
function savedPlan() { try { return localStorage.getItem(PLAN_KEY) || ""; } catch (e) { return ""; } }
function forgetPlan() { try { localStorage.removeItem(PLAN_KEY); } catch (e) { /* ignore */ } }
function restorePlan() {
  if (isExampleDraft()) return;
  const cur = new URLSearchParams(location.hash.slice(1)), saved = savedPlan();
  if (hasAnswers(cur) || !saved) return;              // a link with answers always wins
  for (const [k, v] of new URLSearchParams(saved)) if (!cur.get(k)) cur.set(k, v);
  history.replaceState(null, "", "#" + cur.toString());
}
/* Every page changes the answers through history.replaceState (the builder, the terms table, names, sliders),
   so saving there covers them all without touching each page. */
if (typeof history !== "undefined" && history.replaceState) {
  const replace = history.replaceState.bind(history);
  history.replaceState = function () { replace.apply(history, arguments); savePlan(); };
}
restorePlan();
