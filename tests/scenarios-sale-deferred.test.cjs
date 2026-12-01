const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function loadPage({ answers = {}, market = "hk", search = "", stored } = {}) {
  const params = new URLSearchParams({ ...answers, v: market });
  const location = { hash: "#" + params, search };
  const elements = new Map();
  const storage = new Map(stored ? [["esop-planner-plan", stored]] : []);
  const document = {
    querySelectorAll: () => [],
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {});
      return elements.get(id);
    }
  };
  const context = vm.createContext({
    URLSearchParams, location, document,
    history: { replaceState: (_state, _title, url) => { location.hash = url; } },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  });
  const run = script => vm.runInContext(script, context);
  for (const file of ["engine.js", "gaps.js", "site.js", "scenario-facts.js", "scenarios.js"]) run(read(file));
  return { run, elements };
}

function deferredSale(answers, market) {
  const page = loadPage({ answers, market });
  const result = page.run('SCENARIOS.find(s => s.id === "sale_deferred").run(state.view)');
  assert.ok(result.ids.length, "the case links back to the draft");
  for (const id of result.ids) {
    assert.ok(page.run(`byId(${JSON.stringify(id)}) !== undefined`), `unknown decision: ${id}`);
  }
  return { ...result, text: [...result.emp, ...result.co].join(" "), draft: page.run("compose(PLAN)") };
}

for (const market of ["hk", "fi"]) {
  test(`the standard options exit treatment leaves instalment timing open in ${market}`, () => {
    const { level, text, draft } = deferredSale({ instrument: "options" }, market);
    assert.equal(level, "watch");
    assert.match(text, /treatment no worse than for ordinary shareholders/);
    assert.match(draft.exit, /participants are treated no worse than ordinary shareholders/);
    assert.match(text, /no instalment dates/);
  });
}

test("Board discretion and a whole-company sale have no cash-out floor", () => {
  const { level, text, draft } = deferredSale({ instrument: "options", exit: "full", exittreat: "board" });
  assert.equal(level, "watch");
  assert.match(draft.def, /sale of all the Shares to a single buyer/);
  assert.match(text, /only if one buyer buys all the shares/);
  assert.match(text, /assume or replace your award, or arrange a cash-out/);
  assert.match(draft.exit, /assumed or replaced by the buyer, cashed out/);
  assert.doesNotMatch(text, /must pay at least/);
});

test("assumption protects value, with no instalment dates for the fallback cash payment", () => {
  const { level, text, draft } = deferredSale({ instrument: "options", exit: "sale", exittreat: "assume" });
  assert.equal(level, "watch");
  assert.match(text, /more than half the shares.*asset sale or merger/);
  assert.doesNotMatch(text, /listing/);
  assert.match(draft.exit, /the buyer must assume each award or replace it with an award of equal value and vesting terms/);
  assert.match(text, /replace it with one of equal value and vesting terms/);
  assert.match(draft.exit, /all unearned awards vest in full immediately before the Liquidity Event/);
  assert.match(text, /unearned awards vest in full just before the exit/);
  assert.match(text, /no instalment dates/);
});

test("restricted shares reflect the sale route and dismissal protection", () => {
  const { level, text, draft } = deferredSale({ instrument: "restricted", exittreat: "double" });
  assert.equal(level, "watch");
  assert.match(draft.exit, /sold with the other Shares before closing if vested/);
  assert.match(text, /sold with the other shares before closing/);
  assert.match(draft.exit, /dismissal without Cause, all unearned awards vest in full on the dismissal/);
  assert.match(text, /dismissed without Cause within 12 months.*vest in full/);
  assert.match(text, /must pay at least the shareholder price per share/);
});

test("bought shares follow the articles and shareholders' agreement", () => {
  const { level, text, draft } = deferredSale({ instrument: "purchase" }, "cn");
  assert.equal(level, "watch");
  assert.match(draft.pay, /may sell Shares only as the articles and any shareholders' agreement allow/);
  assert.match(text, /may sell only as the articles and any shareholders' agreement allow/);
  assert.doesNotMatch(text, /the Board can|the buyer must assume/);
});

test("proportional units follow the shareholders' instalments and conditions", () => {
  const { level, text, draft } = deferredSale({ instrument: "units", timing: "proportional" });
  assert.equal(level, "good");
  assert.match(draft.settle, /same instalments and on the same conditions/);
  assert.match(text, /escrow or as an earn-out.*same instalments and on the same conditions/);
});

test("lump-sum units use the draft deadline and flag the funding question", () => {
  const { level, text, draft } = deferredSale({ instrument: "units", timing: "lump" });
  assert.equal(level, "watch");
  const deadline = /within 30 days after the Liquidity Event or the Participant's request, whichever is later/;
  assert.match(draft.settle, deadline);
  assert.match(text, deadline);
  assert.match(text, /fund the single payment if sale proceeds are still outstanding/);
});

test("the China schedule defines staged payments for cash units converted from options", () => {
  const { level, text, draft } = deferredSale({ instrument: "options", gateCN: "yes", cnUnits: "yes", cnStaged: "yes" }, "cn");
  assert.equal(level, "good");
  assert.match(draft.cn, /including escrow, earn-out and deferred consideration/);
  assert.match(draft.cn, /up to three calendar years and must pay everything within 36 months/);
  assert.match(text, /including escrow, earn-out and deferred consideration/);
  assert.match(text, /up to three calendar years and must be paid in full within 36 months/);
  assert.match(text, /interest rate on deferred instalments/);
});

test("China units converted from options have no instalment schedule when staging is off", () => {
  const { level, text, draft } = deferredSale({ instrument: "options", gateCN: "yes", cnUnits: "yes", cnStaged: "no" }, "cn");
  assert.equal(level, "watch");
  assert.match(draft.cn, /receive Units instead of any option or share award/);
  assert.match(draft.cn, /references to Options in the vesting, leaver and exit clauses mean Units/);
  assert.doesNotMatch(draft.cn, /Payout schedule/);
  assert.match(text, /applies the plan's exit treatment to them.*does not set an instalment schedule/);
});

test("staging takes precedence over general lump-sum timing in China", () => {
  const { level, text } = deferredSale({ instrument: "units", timing: "lump", gateCN: "yes", cnUnits: "yes", cnStaged: "yes" }, "cn");
  assert.equal(level, "good");
  assert.match(text, /schedule and proportions/);
  assert.doesNotMatch(text, /within 30 days/);
});

test("converting a share plan to China units leaves missing unit terms unresolved", () => {
  for (const instrument of ["purchase", "restricted"]) {
    const answers = { instrument, gateCN: "yes", cnUnits: "yes" };
    const { level, text, draft } = deferredSale(answers, "cn");
    assert.equal(level, "gap");
    assert.match(draft.cn, /Specify vesting, payment timing, expiry and leaver terms/);
    assert.match(text, /needs terms for vesting, payment timing, expiry and what happens when you leave/);
    const page = loadPage({ answers, market: "cn" });
    assert.match(page.elements.get("list").innerHTML, /A sale pays out in instalments/);
    assert.match(page.elements.get("list").innerHTML, /explainer\.html#[^"]+go=c-cn/);
  }
});

test("viewpoint defaults to both and ignores unknown URL values", () => {
  assert.equal(loadPage().run("VIEW"), "both");
  assert.equal(loadPage({ search: "?p=unknown" }).run("VIEW"), "both");
  assert.equal(loadPage({ answers: { p: "unknown" } }).run("VIEW"), "both");
});

for (const view of ["employee", "employer"]) {
  test(`the ${view} URL filter works in queries and legacy fragments`, () => {
    const page = loadPage({ search: `?p=${view}`, stored: "instrument=units&timing=lump" });
    assert.equal(page.run("VIEW"), view);
    assert.equal(page.run("CH.timing"), "lump");
    const html = page.elements.get("list").innerHTML;
    assert.match(html, view === "employee" ? /For the employee/ : /For the company/);
    assert.doesNotMatch(html, view === "employee" ? /For the company/ : /For the employee/);
    assert.equal(loadPage({ answers: { p: view }, search: "?p=unknown" }).run("VIEW"), view);
  });
}
