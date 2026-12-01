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
  return { elements, location };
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

test("Definitions reflects the selected price and exit", () => {
  const html = definitions({ instrument: "units", price: "zero", exit: "full" });
  assert.match(html, /<dt>Strike Value<\/dt><dd>The draft sets this at zero/);
  assert.match(html, /A sale of all the shares to one buyer/);
  assert.doesNotMatch(html, /IPO/);
  const purchase = definitions({ instrument: "purchase", price: "discount" });
  assert.match(purchase, /<dt>Subscription Price<\/dt><dd>A discount .* subscription date/);
  assert.doesNotMatch(purchase, /<dt>Liquidity Event<\/dt>/);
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
