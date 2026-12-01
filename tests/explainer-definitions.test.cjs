const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadPage(file, params) {
  const elements = new Map();
  const location = {
    hash: "#" + new URLSearchParams(params),
    replace(url) { this.redirect = url; }
  };
  const context = vm.createContext({
    URLSearchParams, location, window: {},
    setTimeout() {},
    document: {
      querySelectorAll: () => [],
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, { scrollIntoView() {} });
        return elements.get(id);
      }
    },
  });
  for (const script of ["engine.js", "gaps.js", "grant.js", "site.js", file]) {
    const source = fs.readFileSync(path.join(__dirname, "..", script), "utf8");
    vm.runInContext(source, context);
  }
  return { elements, location, run: source => vm.runInContext(source, context) };
}

function definitions(params) {
  const { elements } = loadPage("explainer.js", params);
  const html = elements.get("main").innerHTML;
  return html.match(/<section[^>]*id="c-def">([\s\S]*?)<\/section>/)[1];
}

test("Definitions shows three visible key terms and links to the full clause with the plan intact", () => {
  const html = definitions({ instrument: "options", v: "fi" });
  assert.equal((html.match(/<dt>/g) ?? []).length, 3);
  assert.match(html, /<dt>Fair market value \(FMV\)<\/dt>/);
  assert.match(html, /<dt>Exercise Price<\/dt>/);
  assert.match(html, /<dt>Liquidity Event<\/dt>/);
  assert.doesNotMatch(html, /<details>|<dt>Company<\/dt>|<dt>Participant<\/dt>/);
  assert.match(html, /href="contract\.html#instrument=options&v=fi&go=c-def"/);
});

function clauseDefinition(run, term) {
  const definitions = run("compose(loadChoices().ch).def").split("<br>");
  const definition = definitions.find(line => line.startsWith(`<b>"${term}"</b>`));
  assert.ok(definition, `missing contract definition for ${term}`);
  return definition.replace(/<[^>]+>/g, "");
}

for (const { name, params, term, clause, summary } of [
  {
    name: "zero price",
    params: { instrument: "units", price: "zero" },
    term: "Strike Value",
    clause: /is nil/,
    summary: /sets this at zero/
  },
  {
    name: "discounted options",
    params: { instrument: "options", price: "discount" },
    term: "Exercise Price",
    clause: /% below the FMV of a Share on the Grant Date/,
    summary: /discount to the share’s fair market value on the grant date.*needs the discount percentage/
  },
  {
    name: "shares bought at fair value",
    params: { instrument: "purchase", price: "fmv" },
    term: "Subscription Price",
    clause: /FMV of a Share on the Subscription Date/,
    summary: /fair market value on the subscription date/
  },
  {
    name: "shares bought at a discount",
    params: { instrument: "purchase", price: "discount" },
    term: "Subscription Price",
    clause: /% below the FMV of a Share on the Subscription Date/,
    summary: /discount to the share’s fair market value on the subscription date/
  }
]) {
  test(`the price summary agrees with the contract for ${name}`, () => {
    const { run } = loadPage("explainer.js", params);
    assert.match(clauseDefinition(run, term), clause);
    assert.match(run(`keyDefinitions(loadChoices().ch).find(([term]) => term === "${term}")[1]`), summary);
    if (params.instrument === "purchase") {
      assert.doesNotMatch(definitions(params), /<dt>Liquidity Event<\/dt>/);
    }
  });
}

for (const exit of ["sale_ipo", "sale", "full"]) {
  test(`the Liquidity Event summary agrees with the contract for ${exit}`, () => {
    const { run } = loadPage("explainer.js", { instrument: "options", exit });
    const clause = clauseDefinition(run, "Liquidity Event");
    const summary = run('keyDefinitions(loadChoices().ch).find(([term]) => term === "Liquidity Event")[1]');
    if (exit === "full") {
      assert.match(clause, /sale of all the Shares to a single buyer/i);
      assert.match(summary, /sale of all the shares to one buyer/i);
      assert.doesNotMatch(clause + summary, /merger|assets|IPO|listing|50%|half/i);
    } else {
      assert.match(clause, /sale of more than 50% of the Shares.*substantially all.*assets.*merger.*50% or less of the votes/i);
      assert.match(summary, /sale of more than half the shares.*substantially all.*assets.*merger.*half the votes or less/i);
      if (exit === "sale_ipo") {
        assert.match(clause, /IPO or direct listing/i);
        assert.match(summary, /IPO or direct listing/i);
      } else {
        assert.doesNotMatch(clause + summary, /IPO|listing/i);
      }
    }
  });
}

test("every Grant Notice row has an explanation across markets and instruments", () => {
  for (const v of ["hk", "fi", "cn"]) {
    for (const instrument of ["options", "units", "purchase", "restricted"]) {
      for (const cnUnits of (v === "cn" ? ["no", "yes"] : ["no"])) {
        const { elements, run } = loadPage("explainer.js", { v, instrument, gateFI: "yes", gateCN: "yes", cnUnits });
        const rows = run("composeGrantNotice(loadChoices().ch, state.view).rows");
        const notice = elements.get("main").innerHTML.split('id="grant-notice"')[1];
        const explanation = new Map(Array.from(notice.matchAll(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g),
          ([, term, text]) => [term, text]));
        for (const [term] of rows) {
          const label = `${v}/${instrument}/cnUnits=${cnUnits}: ${term}`;
          assert.ok(explanation.has(term), label);
          assert.notEqual(explanation.get(term), "Personal to this grant.", label);
        }
        assert.match(explanation.get("Country Schedule"), /schedule, if any, that applies to this participant/);
      }
    }
  }
});

test("What you sign remains last in the Explainer and its navigation", () => {
  const { elements } = loadPage("explainer.js", { instrument: "options" });
  const html = elements.get("main").innerHTML;
  assert.equal(Array.from(html.matchAll(/<section[^>]*id="([^"]+)"/g)).at(-1)[1], "grant-notice");
  assert.match(elements.get("nav").innerHTML, /data-explainer-section="grant-notice">What you sign<\/a>$/);
});

test("employee questions, FAQs, glossary and vesting example live on the award page", () => {
  const params = { instrument: "options", v: "hk", u: "1600" };
  const terms = loadPage("explainer.js", params).elements.get("main").innerHTML;
  assert.match(terms, /Understand the contract terms/);
  assert.doesNotMatch(terms, /What am I receiving\?|Cash, tax and dismissal|Glossary|Vesting timeline as a table/);

  const { elements } = loadPage("outcome.js", params);
  const guide = elements.get("award-guide").innerHTML;
  assert.match(guide, /What am I receiving\?.*You receive options/s);
  assert.match(guide, /When do I earn it\?/);
  assert.match(guide, /What happens if I leave\?/);
  assert.match(guide, /explainer\.html#instrument=options&v=hk&u=1600&go=c-grant/);
  assert.match(guide, /Cash, tax and dismissal/);
  assert.match(guide, /<summary>Glossary<\/summary>/);
  assert.doesNotMatch(guide, /Try the award calculator/);
  const results = elements.get("results").innerHTML;
  assert.match(results, /Vesting timeline as a table/);
  assert.match(results, /12 months<\/th><td>25%<\/td><td>400<\/td>/);
});

test("the award guide uses the selected China cash award and flags unresolved terms", () => {
  const cn = { gateCN: "yes", cnUnits: "yes", v: "cn" };
  const cash = loadPage("outcome.js", { ...cn, instrument: "options" }).elements;
  assert.match(cash.get("award-guide").innerHTML, /You receive cash-settled units/);

  const gap = loadPage("outcome.js", { ...cn, instrument: "restricted" }).elements;
  assert.match(gap.get("award-guide").innerHTML, /China schedule still needs vesting, payment, expiry and leaver terms/);
  assert.doesNotMatch(gap.get("results").innerHTML, /Vesting timeline as a table/);
});

test("old deep links to the employee guide preserve the plan on the award page", () => {
  const { location } = loadPage("explainer.js", { instrument: "units", v: "cn", go: "example" });
  assert.equal(location.redirect, "outcome.html#instrument=units&v=cn&go=example");
});
