const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function example(market = "hk", answers = {}, inputs = {}) {
  const elements = new Map();
  const context = vm.createContext({
    URLSearchParams, market,
    location: { hash: "#" + new URLSearchParams({ instrument: "options", ...answers, ...inputs, v: market }) },
    document: {
      querySelectorAll: () => [],
      getElementById: id => elements.get(id) ?? null
    }
  });
  const run = script => vm.runInContext(script, context);
  for (const file of ["engine.js", "gaps.js", "site.js", "outcome.js"]) run(read(file));
  run(`
    const plan = loadChoices().ch;
    const award = awardForMarket(plan, market);
    const input = inputs();
    const outcome = compute(plan, market, input);
  `);
  const summary = () => run("moneySummary(award, market, outcome)");
  const format = value => run(`money(TAXC[market].cur, ${value})`);
  const render = () => {
    elements.set("results", {});
    run("CH = plan; state.view = market; renderResults()");
    return elements.get("results").innerHTML;
  };
  return { run, summary, format, render };
}

function rows(html) {
  return Object.fromEntries([...html.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(([, label, value]) => [label, value]));
}

test("the navigation label and browser title match the How it applies to me H1", () => {
  const menu = read("site.js").match(/\["outcome\.html", "([^"]+)"\]/)?.[1];
  const html = read("outcome.html");
  const heading = html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];
  assert.equal(heading, "How it applies to me");
  assert.equal(menu, heading);
  assert.equal(html.match(/<title>([^<]+)<\/title>/)?.[1], heading);
  assert.match(html, /<h2 id="award-calculator"[^>]*>Try an award example<\/h2>/);
});

test("Hong Kong default options show the gain, tax and net of 1,000 options", () => {
  const { run, summary, format } = example();
  const tax = run("TAXC.hk.gainTax(234000, 1200000)");
  assert.equal(run("outcome.gross"), 234000);
  assert.equal(run("outcome.tax"), tax);
  assert.equal(run("outcome.net"), 234000 - tax);
  assert.deepEqual(rows(summary()), {
    "Option gain before tax": "HK$ 234,000",
    "Estimated tax": format(tax),
    "Value after estimated tax": format(234000 - tax)
  });
});

for (const market of ["hk", "fi", "cn"]) {
  const instrument = market === "cn" ? "units" : "options";
  const gainLabel = market === "cn" ? "Unit payout before tax" : "Option gain before tax";

  test(`${market}: assumptions state the award, inputs and timing`, () => {
    const { run, format } = example(market, { instrument }, { job: "resign", lm: 24 });
    assert.deepEqual(rows(run("assumptions(market, award.instrument, input)")), {
      "Market and award": run('JUR[market] + " · " + (award.instrument === "options" ? "Share options" : "Cash units")'),
      "Award size": "1,000",
      "Share value at grant": format(run("input.gp")),
      "Share value at exit": format(run("input.xp")),
      "Annual salary": format(run("input.sal")),
      "Timing": "I resign in month 24. Exit in month 60."
    });
  });

  test(`${market}: company-paid tax shows gross only and explains the gross-up limitation`, () => {
    const { run, summary, format } = example(market, { instrument, tax: "company" });
    const html = summary();
    assert.deepEqual(rows(html), { [gainLabel]: format(run("outcome.gross")) });
    assert.match(html, /The contract provides for company-paid tax\. This calculator cannot estimate the gross-up or the resulting take-home amount\./);
  });

  test(`${market}: expiry before the exit suppresses monetary figures`, () => {
    const { run, summary } = example(market, { instrument, expiry: "y5" }, { xm: 61 });
    assert.equal(run("outcome.expired"), true);
    assert.equal(summary(), '<p class="say warn">The award expires before the exit in this example.</p>');
  });

  test(`${market}: no gain means no payout`, () => {
    const { run, summary } = example(market, { instrument }, { xp: 1 });
    assert.equal(run("outcome.gross"), 0);
    assert.equal(summary(), "<p>No payout in this example.</p>");
  });

  test(`${market}: departure at or after the exit is treated as staying`, () => {
    for (const lm of [60, 61]) {
      const { run, render } = example(market, { instrument }, { job: "resign", lm });
      assert.equal(run("outcome.leaves"), false);
      assert.match(render(), /The departure is at or after the assumed exit, so the example treats the employee as staying through the exit\./);
    }
    const before = example(market, { instrument }, { job: "resign", lm: 59 });
    assert.doesNotMatch(before.render(), /departure is at or after the assumed exit/);
  });

  test(`${market}: units deduct strike value without a cash-exercise row`, () => {
    const { run, summary, format } = example(market, { instrument: "units", paying: "cash" });
    const html = summary();
    assert.equal(rows(html)["Unit payout before tax"], format(run("(input.xp - input.gp) * input.units")));
    assert.doesNotMatch(html, /Exercise price if you pay cash|you pay the exercise price in cash|allows cashless exercise/);
  });

  test(`${market}: the Finland early-exercise warning appears only for eligible Finnish options`, () => {
    const warning = /The Finland schedule allows early exercise\. This example does not calculate the cash needed, tax timing or later sale proceeds for that path\./;
    const enabled = example(market, { gateFI: "yes", fiWindow: "yes" }).render();
    if (market === "fi") assert.match(enabled, warning);
    else assert.doesNotMatch(enabled, warning);
    assert.doesNotMatch(example(market, { gateFI: "yes", fiWindow: "no" }).render(), warning);
    assert.doesNotMatch(example(market, { instrument: "units", gateFI: "yes", fiWindow: "yes" }).render(), warning);
  });
}

for (const market of ["hk", "fi"]) {
  test(`${market}: cash and deduct notes agree with the generated settlement clause`, () => {
    const cash = example(market, { paying: "cash" });
    assert.match(cash.run("compose(plan).settle"), /^The Participant pays the Exercise Price in cash on exercise, and the Company then issues the Shares\. At a Liquidity Event the Company may instead settle by sale-proceeds settlement or cash settlement of the gain\./);
    const cashHtml = cash.summary();
    assert.match(cashHtml, /you pay the exercise price in cash when you exercise, under Price and settlement\. The option gain above already subtracts the exercise price\./);
    assert.doesNotMatch(cashHtml, /may allow sale proceeds/);
    const exercise = cash.run("outcome.strike * outcome.kept * outcome.units");
    assert.equal(rows(cashHtml)["Exercise price if you pay cash"], cash.format(exercise));
    assert.equal(cash.run("outcome.gross"), cash.run("input.xp * outcome.kept * outcome.units") - exercise);

    const deduct = example(market, { paying: "deduct" });
    assert.match(deduct.run("compose(plan).settle"), /^On exercise the Company settles by cashless exercise, net settlement, sale-proceeds settlement or, where issuing Shares is not practical, cash settlement of the gain\. The Participant never has to fund the Exercise Price from personal cash\./);
    const deductHtml = deduct.summary();
    assert.match(deductHtml, /Price and settlement allows cashless exercise or net settlement\. You do not fund the exercise price from personal cash\./);
    assert.doesNotMatch(deductHtml, /Exercise price if you pay cash/);
    assert.match(deduct.render(), /href="explainer\.html#[^"]+go=c-settle">Price and settlement<\/a>/);
    assert.equal(deduct.run("outcome.gross"), cash.run("outcome.gross"));
  });

  test(`${market}: an options buyback shows no cash-exercise cost`, () => {
    const { run, summary } = example(market, { paying: "cash", keep: "buyback" }, { job: "resign", lm: 24 });
    assert.equal(run("outcome.paidAtLeave"), true);
    const html = summary();
    assert.match(html, /This example assumes a buyback in month 24\./);
    assert.doesNotMatch(html, /Exercise price if you pay cash|you pay the exercise price in cash/);
  });

  test(`${market}: a zero-price option has no exercise cost`, () => {
    const { run, summary, format } = example(market, { price: "zero", paying: "cash" });
    assert.equal(run("outcome.strike"), 0);
    const html = summary();
    assert.equal(rows(html)["Option gain before tax"], format(run("input.xp * input.units")));
    assert.doesNotMatch(html, /Exercise price if you pay cash|you pay the exercise price in cash/);
  });

  test(`${market}: a fair-value share purchase shows cost and net gain separately`, () => {
    const { run, summary, format } = example(market, { instrument: "purchase" });
    const cost = run("input.gp * input.units");
    const proceeds = run("input.xp * input.units");
    const tax = run("outcome.tax");
    assert.deepEqual(rows(summary()), {
      "Sale proceeds before tax": format(proceeds),
      "Cash paid to buy shares": format(cost),
      "Estimated tax": format(tax),
      "Net gain after estimated tax": format(proceeds - cost - tax)
    });
  });

  test(`${market}: a discounted share purchase gives a warning instead of figures`, () => {
    const { summary, render } = example(market, { instrument: "purchase", price: "discount" });
    assert.equal(summary(), '<p class="say warn">This calculator cannot estimate a discounted share purchase. It needs the actual subscription price.</p>');
    assert.doesNotMatch(render(), /class="example-money"|This example assumes a 20% discount/);
  });

  test(`${market}: discounted options use an 80% strike and state the 20% discount`, () => {
    const { run, render } = example(market, { price: "discount" });
    assert.equal(run("outcome.strike"), 0.8 * run("input.gp"));
    assert.match(render(), /This example assumes a 20% discount\. Confirm the price in the Grant Notice\./);
    assert.doesNotMatch(example(market).render(), /This example assumes a 20% discount/);
  });
}

test("China share awards without a cash-unit route show a blocked payout", () => {
  for (const instrument of ["options", "purchase", "restricted"]) {
    const { run, summary, render } = example("cn", { instrument, gateCN: "yes", cnUnits: "no" });
    assert.ok(run("outcome.blocked"));
    assert.equal(summary(), '<p class="say warn">This calculator cannot estimate a payout for this award in the selected country. Review the country schedule and settlement terms.</p>');
    assert.doesNotMatch(render(), /class="example-money"/);
  }
});

test("China units from a share plan without their own terms show the unresolved warning", () => {
  for (const instrument of ["purchase", "restricted"]) {
    const { run, render } = example("cn", { instrument, gateCN: "yes", cnUnits: "yes" });
    assert.equal(run("outcome.unmodelled"), true);
    const html = render();
    assert.match(html, /The China schedule must specify vesting, payment timing, expiry and leaver terms for these cash units\./);
    assert.doesNotMatch(html, /class="example-money"/);
  }
});

test("China options converted to units use the grant-date value instead of the general options discount", () => {
  const { run, render } = example("cn", { price: "discount", gateCN: "yes", cnUnits: "yes" });
  assert.equal(run("outcome.strike"), run("input.gp"));
  assert.match(render(), /Unit payout before tax<\/dt><dd>RMB 210,000/);
  assert.doesNotMatch(render(), /This example assumes a 20% discount|Exercise price if you pay cash/);
});

test("China staged units show three equal instalments and omit them for company-paid tax", () => {
  const answers = { instrument: "units", gateCN: "yes", cnUnits: "yes", cnStaged: "yes" };
  const page = example("cn", answers);
  const partTax = page.run("TAXC.cn.gainTax(70000, 600000)");
  const html = page.render();
  assert.equal(page.run("outcome.tax"), 3 * partTax);
  assert.equal(rows(page.summary())["Estimated tax"], page.format(3 * partTax));
  assert.equal([...html.matchAll(/<div class="yr"><b>Year \d<\/b>/g)].length, 3);
  for (const year of [1, 2, 3]) {
    assert.ok(html.includes(`<b>Year ${year}</b>RMB 70,000 gross, ${page.format(partTax)} estimated tax`));
  }
  assert.doesNotMatch(example("cn", { ...answers, tax: "company" }).render(), /Illustrative instalments|class="yr"|<dt>Estimated tax/);
  assert.doesNotMatch(example("cn", { ...answers, cnStaged: "no" }).render(), /Illustrative instalments|class="yr"/);
});
