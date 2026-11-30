"use strict";
/* Country facts for each scenario, taken from country research notes.
   Each entry: [text, source]. Filled in after the gap research; scenarios without an entry show no country note. */
const FACTS = {
  resign2: {
    hk: ["Hong Kong tax follows the exercise date, not the resignation, so a Hong Kong employment stays taxable there even if the options are exercised later or abroad. Whether a resigner keeps vested options is a contract choice, not a legal right.", "DIPN 38 paras 38, 41, 50"],
    fi: ["Resignation is not Cause, so under the baseline the employee keeps the vested half and the unvested half lapses, which Finnish practice accepts. Tax arises only when vested units are paid or options exercised, and it stays salary even if that is after employment ends.", "Verohallinto 27.1.2026 (edilex 2026_0127) 2.1"],
    cn: ["The employee gives 30 days' written notice and no severance is due. The vested half is kept and the unvested half lapses, and the later payout is taxed as wages when paid, split by days worked in China if the person has left.", "LCL Art. 37; Announcement 2019 No. 35 s.1(2)"]
  },
  early: {
    hk: ["Nothing has vested, so nothing is taxable, and the plan may let the unvested options lapse. Hong Kong law gives no right to vesting on resignation.", "DIPN 38 para 33"],
    fi: ["Nothing has vested, so nothing is kept or taxed, and a normal service condition is lawful in Finland. Not settled: an argument of bad faith if the employer ends employment just before the cliff is only a weak one.", "Research notes"],
    cn: ["Nothing has vested, so nothing is owed, and a cliff is lawful in principle. The risk is a dismissal just before the cliff: if it is found unlawful the employee may seek reinstatement or double severance. Not settled: whether lost vesting can also be claimed as damages.", "LCL Arts. 48, 87"]
  },
  cause: {
    hk: ["Summary dismissal is allowed only on the grounds in Employment Ordinance s.9, so a wider plan definition of Cause invites a dispute. Not settled: whether forfeiting vested options for Cause holds up, and how much a wrongly dismissed employee could recover for lost options.", "EO s.9"],
    fi: ["Cause tied to a valid summary dismissal or person-related termination is defensible, and since 1.1.2026 the person-related threshold is lower, so more cases are caught. Not settled: forfeiting vested value for Cause is mild but may still be challenged under the unfair-terms rule OikTL 36 §.", "TSL 7-8; OikTL 36 §"],
    cn: ["Cause should follow LCL Art. 39 and a lawful procedure, and the employer must prove it in arbitration. Forfeiting vested units is the high-risk point because the labour law allows penalties only in narrow cases, and a later finding of unlawful dismissal should restore the units.", "LCL Arts. 25, 26, 39"]
  },
  redundancy: {
    hk: ["Severance pay is due after 24 months' service when dismissed for redundancy, and the award counts in it only if it is wages. Whether redundancy is a Good Leaver case is the plan's choice.", "Employment Ordinance (Labour Dept guide)"],
    fi: ["A redundancy dismissal is lawful only if the work really disappears and the employer follows its change-negotiation duties; it is not Cause, so vested units are kept. Not settled: Finnish law does not force acceleration, and whether lapse of a large unvested grant is fair under OikTL 36 § needs counsel.", "Co-operation Act 1333/2021; OikTL 36 §"],
    cn: ["Dismissal under LCL Arts. 40-41 is not Cause, so vested units are kept, and severance is one month's wage per year of service plus 30 days' notice or pay. Not settled: a payout in the prior 12 months might be counted in the severance base.", "LCL Arts. 40-42, 46, 47"]
  },
  sale: {
    hk: ["If the buyer swaps the options for its own with no cash, the tax authority generally accepts there is no taxable release and tax comes later on the new options. Cashed-out vested options are taxed on the spread at the deal price, and compensation for unvested options that lapse is taxable.", "DIPN 38 paras 31-32"],
    fi: ["A sale of the parent's shares does not change the Finnish company's employment contracts, and payouts, escrow and earn-out releases are salary taxed when paid. Not settled: whether a later escrow loss reduces tax already paid, and whether losing unassumed unvested value could be challenged under OikTL 36 §.", "edilex 2026_0127"],
    cn: ["A share sale does not change the labour contract, and PRC law does not force acceleration of unvested units, so it is a drafting choice. Not settled: whether a buyer taking over the units needs the employee's consent (general contract law only).", "LCL Arts. 33-34; Civil Code Art. 551"]
  },
  ipo: {
    hk: ["Tax is charged on exercise on the market value that day, using the closing price for listed shares. A Hong Kong listing would also bring Listing Rules Chapter 17 vesting and pricing rules.", "DIPN 38 para 22"],
    fi: ["A listing is a Liquidity Event and real options are taxed at exercise on the market price. Lock-up rules can leave the employee with tax but no cash unless sell-to-cover is allowed; the 2027 deferral proposal (HE 174/2026) says a listing does not trigger collection.", "edilex 2026_0127; HE 174/2026"],
    cn: ["Cash-settled units need no SAFE registration, but turning them into shares or RSUs after a listing does (SAFE Circular 7). The conversion needs the participant's written agreement.", "Research notes"]
  },
  death: {
    hk: ["Hong Kong has no estate duty, and vesting on death and the estate's exercise period are plan terms. Not settled: no tax authority ruling was found on whether an option gain realised after death is taxable, so counsel must check.", "Research notes"],
    fi: ["The employment ends, but Verohallinto says options can pass to heirs on the same terms, with tax when the estate or heir exercises. Not settled: a 2005 KHO decision reported in a search extract (capital income for an estate exercising after the death year) does not match the guidance and must be checked.", "edilex 2026_0127 s.10.1"],
    cn: ["The labour contract ends on death with no severance, and vested units can be paid to heirs under the plan. Not settled: whether the payout is wage-type income for the heirs, and heirs need an inheritance certificate.", "LCL Art. 44"]
  },
  leave: {
    hk: ["The law does not require vesting to continue or pause, but an employer may not dismiss someone on maternity leave or paid sick leave. Not settled: a plan that slows vesting only for statutory maternity or paternity leave may be discriminatory, but the discrimination laws were not read.", "EO; Sex Discrimination Ordinance Cap. 480"],
    fi: ["Employment continues during illness and family leave, so vesting continues unless the plan requires active work. Excluding family leave risks breaching the Equality Act (a bonus scheme doing so was found contrary to it, TAS 301/2023); not settled: no case found on equity awards.", "Equality Act 8 §; tasa-arvo.fi"],
    cn: ["The employer cannot dismiss under LCL Arts. 40-41 during the medical period, pregnancy, childbirth or nursing, and service continues so vesting should too. Not settled: pausing vesting for statutory leave risks a discrimination claim, but those laws were not checked.", "LCL Arts. 42, 45"]
  },
  noexit: {
    hk: ["Options that simply expire are not taxed, but compensation paid for letting them expire is taxable pay. The grant notice should state the long-stop date clearly.", "DIPN 38 paras 30-31"],
    fi: ["Vested units lapse at the 10-year long-stop with no tax. Not settled: a court may adjust a lapse of vested value with no chance to realise it under OikTL 36 §.", "OikTL 36 §"],
    cn: ["Vested units lapse at the 10-year long-stop unless a window opens. Not settled: lapse of earned value without payment risks a 'withheld pay' argument, and the one-year arbitration or three-year civil time limit runs from when the right falls due.", "Civil Code Art. 188"]
  },
  insolvency: {
    hk: ["Employees are mostly unsecured creditors, and the wage insolvency fund covers wages, notice and severance but not option value. Not settled: how an option claim ranks and whether it is postponed as a member claim was not verified, and the priority caps may have changed.", "CWUMPO s.265; Cap. 380"],
    fi: ["Units and options are unsecured claims and normally worth nothing in insolvency. Not settled: state wage security covers wages up to a cap, but no source says whether equity awards are covered, so assume not.", "yka.fi palkkaturva"],
    cn: ["In a WFOE bankruptcy wage arrears, social insurance and severance rank first, but equity-linked awards are not listed. Not settled: they would probably be ordinary claims against the Hong Kong parent, where the employee is an unsecured creditor.", "Enterprise Bankruptcy Law Art. 113"]
  },
  relocate: {
    hk: ["A Hong Kong employment stays fully taxable in Hong Kong unless all services in every vesting year were outside it (visits up to 60 days are ignored). Leaving also triggers the IR56G filing, the one-month holdback and the option to elect a notional exercise.", "DIPN 38 paras 38-42, 70-73; PAM 46"],
    fi: ["Finland taxes the part accrued while the person was fully liable there, and the Finnish employer withholds 35% source tax on a non-resident's Finnish-sourced benefit. Not settled: how the Finland-Hong Kong treaty applies, and work abroad for a foreign employer may be exempt under TVL 77 § only if extra conditions are met.", "KHO 2013:93; Verohallinto 2025_0516"],
    cn: ["Vesting continues if the person is still employed by the group; moving off PRC payroll ends employment, and China taxes the PRC-workday share of the payout.", "Announcement 2019 No. 35 s.1(2)"]
  },
  taxcash: {
    hk: ["Hong Kong has no payroll withholding, so the employee owes the tax personally on assessment, and the employer cannot deduct it from wages without written consent. The tax authority may allow instalments or a provisional-tax hold-over.", "EO s.32; DIPN 38 para 84"],
    fi: ["Phantom payouts are salary with tax withheld from the cash, so there is no shortfall. For real options the benefit is taxed even without cash, withholding is capped at the cash pay, and the rest is assessed on the employee's return.", "edilex 2026_0127 ss.5.1, 5.2, 5.6"],
    cn: ["Cash-settled units mostly avoid this because the WFOE deducts the tax from the same payment. A withholding shortfall on a lump payout is cleared at annual reconciliation by 30 June.", "IIT Law Arts. 9, 11, 14"]
  },
  dispute: {
    hk: ["The Labour Tribunal hears money claims under the employment contract or the Employment Ordinance. Not settled: a 2022 court held a deferred-shares claim was not a money claim and sent it to arbitration, but the Tribunal's own power to refer to arbitration is limited (law-firm summaries only).", "Mak v LA [2022] HKCFI 285; Arbitration Ordinance s.20"],
    fi: ["Within the EU a pre-dispute Hong Kong courts clause does not bind the employee against the Finnish company, and Finnish mandatory protections stay even under Hong Kong law. Not settled: jurisdiction against the Hong Kong parent follows national rules, and a Hong Kong judgment is not automatically enforceable in Finland.", "Brussels I recast Arts. 20-23; Rome I Art. 8"],
    cn: ["Labour disputes go to labour arbitration first, with a one-year time limit, and equity-award disputes are often treated as labour disputes. Not settled: enforcing a Hong Kong judgment against a PRC employee is untested under the 2024 Arrangement.", "Labour Dispute Mediation and Arbitration Law Arts. 5, 21, 27"]
  },
  change: {
    hk: ["Employment terms are generally changed only by agreement, and a unilateral change power must be in clear words. Not settled: no Hong Kong authority was found on binding a dissenting employee by majority vote of participants, and changes to vested rights are most exposed.", "Research notes"],
    fi: ["Essential employment terms cannot be changed unilaterally, and the sources show no Finnish way for a majority of participants to bind a dissenter. Not settled: advance consent to a closed list of changes is the realistic route, and reducing vested rights would likely fail.", "Co-operation Act 16 §; OikTL 36 §"],
    cn: ["A labour contract changes only by written agreement, and a majority vote cannot bind a dissenter on terms that affect their own rights. A majority vote suits only neutral, administrative changes that apply to everyone.", "LCL Arts. 4, 35"]
  },
  cashneed: {
    hk: ["If an employee exercises at a Board window, tax is on the spread at that date and the employee must fund it. Not settled: a company buyback from the employee needs a lawful route under the Companies Ordinance, which was not researched.", "DIPN 38 paras 16, 18"],
    fi: ["A phantom payment at a Board window is salary when paid, and early exercise of real options is earned income on market value minus strike with no cash. Not settled: the company has no duty to open a window, and the 2027 deferral is only a proposal that needs an exercise period starting 24 months after grant.", "edilex 2026_0127; HE 174/2026"],
    cn: ["PRC law gives no right to early payment; the plan sets the window, and an early payout is wage-type income taxed when paid. Not settled: repeated windows may create an expectation that supports a 'wages' argument.", "Research notes"]
  },
  exleaver: {
    hk: ["The gain stays taxable in Hong Kong at exercise even years after leaving. The employer reports it on IR56B for the exercise year, and the former employee reports it within 4 months after year-end.", "DIPN 38 paras 38, 50, 75-77; PAM 47"],
    fi: ["Payment after employment ends is still salary, taxed in Finland if the person lives there, or at 35% source tax on the Finnish-earned part if abroad. The company must still report to the Incomes Register and needs current contact and tax details.", "edilex 2026_0127 s.2.1; 2025_0516 s.6.4"],
    cn: ["Payment after leaving is still taxed as wages and withheld by the WFOE, split by PRC workdays if the person lives abroad. Unpaid tax can block exit under the Tax Collection Law, and the WFOE may have changed or closed.", "IIT Law Art. 9; Tax Collection Law Art. 44"]
  },
  fi_invalid: {
    fi: ["If a court finds a dismissal unlawful, the employee gets 3 to 24 months' pay in compensation but is not reinstated. The plan should say that an unlawful finding means no Cause and the award is restored; claims must be filed within 2 years.", "TSL 12:2"]
  },
  fi_window: {
    fi: ["Exercising in an annual window gives earned income tax on market value minus strike with no cash, and growth after exercise is capital income (30%, 34% above EUR 30,000). Not settled: the saving depends on a defensible market value, and the tax is not reduced if the value later falls.", "KHO 2019:26"]
  },
  cn_lowincome: {
    cn: ["A good leaver paid after leaving in a year with little other income uses the lower tax brackets: in the model, a RMB 210,000 payout is taxed about 6.2% instead of about 30%. This assumes ordinary wage tax, and the WFOE must still withhold for a former employee (withholding mechanics are less certain).", "Research notes"]
  },
  cn_staged: {
    cn: ["Splitting a large payout over up to three tax years can cut tax (in the model, RMB 2.1m saves about RMB 119,760 over three years) but saves little on small payouts. Not settled: if the employee chooses to delay, the tax bureau may treat it as received at the Event, so the schedule should be fixed at grant, tied to buyer proceeds, with a 36-month long-stop.", "Research notes"]
  },
  cn_ipo: {
    cn: ["Turning cash units into shares or RSUs after a listing needs SAFE Circular 7 registration through a domestic agent, a special account and quarterly filings. Not settled: the favourable separate tax computation for listed-company awards runs only to 31 Dec 2027, and no extension was found.", "Research notes"]
  },
  cn_arb: {
    cn: ["A claim goes to labour arbitration first, in the employer's place, with a one-year time limit, and PRC mandatory rules override a foreign-law clause. Not settled: many commissions decline equity disputes while courts treat them as labour disputes, and enforcing a Hong Kong judgment is untested.", "Labour Dispute Mediation and Arbitration Law"]
  },
  hk_leaveHK: {
    hk: ["Before an employee leaves Hong Kong for over a month, the employer files IR56G and must hold back money due to the employee for one month or until released (s.52(7)). The employee may elect a notional exercise at the departure value, which is irrevocable, covers all grants and ends later Hong Kong tax on the real exercise. Not settled: a refund if the value later falls is only 'favourably considered'.", "DIPN 38 paras 70-73; PAM 46"]
  },
  hk_rollover: {
    hk: ["If the buyer swaps the options for its own on a straight exchange with no money, the tax authority generally accepts it is not a release, and tax is deferred to the later exercise of the new options. Not settled: if cash is paid as well, the authority must be consulted and the treatment of the cash and share parts is unclear.", "DIPN 38 para 32"]
  }
};
