const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadPlanner() {
  const box = vm.createContext({ URLSearchParams, location: { hash: "" } });
  const run = script => vm.runInContext(script, box);
  for (const file of ["engine.js", "gaps.js", "site.js", "grant.js", "outcome.js"]) {
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    run(file === "outcome.js" ? source.replace(/\ninit\(\);\s*$/, "") : source);
  }
  run(`
    const plan = overrides => withDefaults({ instrument: "options", gateCN: "yes", cnUnits: "yes", ...overrides });
    const row = (ch, market, key) => composeGrantNotice(ch, market).rows.find(([k]) => k === key)?.[1];
    const cnInput = { units: 1000, gp: 70, xp: 280, sal: 600000, job: "stay", lm: 30, xm: 60 };
  `);
  return run;
}

test("a China cash schedule changes the notice and model together", () => {
  const run = loadPlanner();
  assert.equal(run('row(plan({ price: "discount" }), "cn", "Award")'), "Cash-settled Units");
  assert.match(run('row(plan({ price: "discount" }), "cn", "Strike Value")'), /FMV of a Share on the Grant Date/);
  assert.match(run('compose(plan({ price: "discount" })).cn'), /positive difference.*grant-date FMV/);
  assert.match(run('compose(plan({ price: "discount" })).cn'), /Vested Units are paid/);
  assert.equal(run('compute(plan({ price: "discount" }), "cn", cnInput).gross'), 210000);
  assert.equal(run('compute(plan({ price: "zero" }), "cn", cnInput).gross'), 280000);
  assert.equal(run('row(plan({ price: "discount" }), "hk", "Award")'), "Options over Shares");
  assert.equal(run('row(plan({ gateCN: "no" }), "cn", "Award")'), "Options over Shares");
});

test("a share plan leaves missing China unit terms visibly unresolved", () => {
  const run = loadPlanner();
  for (const instrument of ["purchase", "restricted"]) {
    const choices = `plan({ instrument: "${instrument}" })`;
    assert.equal(run(`row(${choices}, "cn", "Award")`), "Cash-settled Units");
    assert.match(run(`row(${choices}, "cn", "Vesting")`), /China schedule/);
    assert.match(run(`compose(${choices}).cn`), /Specify vesting, payment timing, expiry and leaver terms/);
    assert.equal(run(`compute(${choices}, "cn", cnInput).unmodelled`), true);
  }
});

test("a timely leaver buyback is evaluated on its payment date", () => {
  const run = loadPlanner();
  assert.equal(run(`compute(plan({ keep: "buyback", expiry: "y5" }), "fi",
    { units: 1000, gp: 10, xp: 40, sal: 80000, job: "resign", lm: 24, xm: 72 }).gross`), 5000);
});

test("country forfeiture is not estimated from an ambiguous dismissal", () => {
  const run = loadPlanner();
  assert.equal(run('compute(plan({ cnCause: "yes" }), "cn", { ...cnInput, job: "cause" }).unmodelled'), true);
});
