const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-planner-plan";
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function page(hash = "", store = new Map()) {
  const location = { hash, pathname: "/builder.html", search: "" };
  const writes = [];
  const context = vm.createContext({
    URLSearchParams, location,
    history: {
      replaceState: (_state, _title, url) => {
        writes.push(url);
        location.hash = new URL(url, "https://planner.example/builder.html").hash;
      }
    },
    localStorage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: key => store.delete(key)
    },
    document: { querySelectorAll: () => [] }
  });
  const run = script => vm.runInContext(script, context);
  for (const file of ["engine.js", "gaps.js", "site.js", "builder-logic.js"]) run(read(file));
  run("readHash()");
  const value = source => JSON.parse(run(`JSON.stringify(${source})`));
  return { run, value, location, store, writes };
}

test("a new plan starts at instrument and can continue without recording the default", () => {
  const { run, value, store, writes } = page();
  run("const first = builderFlow(state.choice)");
  assert.equal(run("first.current.id"), "instrument");
  assert.equal(run("first.previous"), undefined);
  assert.equal(run("first.continueLabel"), "Use the default and continue");
  assert.equal(run("withDefaults(state.choice).instrument"), "options");
  assert.equal(run("first.next.id"), "price");

  run("const second = builderFlow(state.choice, first.next.id)");
  assert.equal(run("second.current.id"), "price");
  assert.equal(run("second.previous.id"), "instrument");
  assert.equal(run("second.continueLabel"), "Use the default and continue");
  assert.deepEqual(value("second.answered.map(d => d.id)"), []);
  assert.deepEqual(value("state.choice"), {});
  assert.equal(store.has(KEY), false);
  assert.deepEqual(writes, []);
});

test("choosing an option enables Next and only real choices enter answer history or storage", () => {
  const { run, value, store } = page();
  run('state.choice = applyBuilderChoice(state.choice, "instrument", "units"); writeHash()');
  run('const first = builderFlow(state.choice, "instrument"); const second = builderFlow(state.choice, first.next.id)');
  assert.equal(run("first.continueLabel"), "Next decision");
  assert.equal(run("second.current.id"), "price");
  assert.equal(run("second.continueLabel"), "Use the default and continue");
  assert.deepEqual(value("second.answered.map(d => d.id)"), ["instrument"]);
  assert.deepEqual(value("state.choice"), { instrument: "units" });
  assert.equal(store.get(KEY), "instrument=units&v=hk");
});

test("changing instruments drops cash exercise, keeps vesting and uses the standard on return", () => {
  const { run, value } = page();
  run('const options = { instrument: "options", paying: "cash", vlen: "y3" }');
  run('const units = applyBuilderChoice(options, "instrument", "units")');
  assert.deepEqual(value("units"), { instrument: "units", vlen: "y3" });
  assert.deepEqual(value("options"), { instrument: "options", paying: "cash", vlen: "y3" });

  run('const back = applyBuilderChoice(units, "instrument", "options")');
  assert.deepEqual(value("back"), { instrument: "options", vlen: "y3" });
  assert.equal(run("withDefaults(back).paying"), "deduct");
});

test("turning off a country drops only its now-inapplicable answers", () => {
  const { run, value } = page();
  run('const off = applyBuilderChoice({ instrument: "options", gateFI: "yes", gateCN: "yes", cnUnits: "yes", cnStaged: "yes" }, "gateCN", "no")');
  assert.deepEqual(value("off"), { instrument: "options", gateFI: "yes", gateCN: "no" });
  run('const back = applyBuilderChoice(off, "gateCN", "yes")');
  assert.equal(run("withDefaults(back).cnUnits"), "no");
  assert.equal(run("back.cnStaged"), undefined);
});

test("the progress count includes only applicable decisions", () => {
  const { run } = page();
  assert.equal(run('builderDecisions({ instrument: "options" }).length'), 34);
  assert.equal(run('builderDecisions({ instrument: "units" }).length'), 32);
  assert.equal(run('builderDecisions({ instrument: "options", gateFI: "yes", gateCN: "yes" }).length'), 46);
  assert.equal(run('builderDecisions({ instrument: "options", gateFI: "yes", gateCN: "yes", cnUnits: "yes" }).length'), 49);
  assert.equal(run('builderDecisions({ instrument: "units", gateFI: "yes", gateCN: "yes" }).length'), 46);
});

for (const [fill, expectedCount] of [["fillStandard", 34], ["fillRecommended", 45]]) {
  test(`${fill} answers every applicable decision and opens the review`, () => {
    const { run } = page();
    run(`${fill}(); const flow = builderFlow(state.choice)`);
    assert.equal(run("currentDecision(state.choice)"), undefined);
    assert.equal(run("flow.current"), undefined);
    assert.equal(run("flow.questions.length"), expectedCount);
    assert.equal(run("flow.answered.length"), expectedCount);
    assert.equal(run("flow.answered.every((answer, i) => answer === flow.questions[i])"), true);
    assert.equal(run("flow.previous.id"), run("flow.questions.at(-1).id"));
  });
}

test("continuing from the last question lets you review with unanswered decisions", () => {
  const { run } = page();
  run("const last = builderDecisions(state.choice).at(-1).id; const final = builderFlow(state.choice, last)");
  assert.equal(run("final.next"), undefined);
  assert.equal(run("final.continueLabel"), "Use the default and continue");
  assert.equal(run("builderFlow(state.choice, undefined, true).current"), undefined);
  assert.equal(run("builderFlow(state.choice, undefined, true).previous.id"), run("last"));
  assert.equal(run("builderFlow(state.choice, undefined, true).answered.length"), 0);
});

test("choices save through the shared history hook, restore on a bare page and yield to explicit links", () => {
  const first = page();
  first.run('state.choice = applyBuilderChoice(state.choice, "instrument", "options"); writeHash()');
  first.run('state.choice = applyBuilderChoice(state.choice, "exittreat", "assume"); writeHash()');
  assert.equal(new URLSearchParams(first.store.get(KEY)).get("exittreat"), "assume");
  assert.deepEqual(page("", first.store).value("state.choice"), { instrument: "options", exittreat: "assume" });
  assert.deepEqual(page("#instrument=units", first.store).value("state.choice"), { instrument: "units" });
});

test("Start over clears saved answers and returns to a new plan", () => {
  const store = new Map([[KEY, "instrument=units&v=fi&co=Example"]]);
  const first = page("", store);
  assert.deepEqual(first.value("state.choice"), { instrument: "units" });
  first.run("resetBuilderPlan(); writeHash()");
  assert.deepEqual(first.value("state.choice"), {});
  assert.equal(first.run("state.view"), "hk");
  assert.equal(first.run("currentDecision(state.choice).id"), "instrument");
  assert.equal(first.location.hash, "#v=hk");
  assert.equal(store.has(KEY), false);
  assert.deepEqual(page("", store).value("state.choice"), {});
});
