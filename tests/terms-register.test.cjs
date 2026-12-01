const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-planner-plan";
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function page(hash = "", store = new Map(), files = ["engine.js", "gaps.js", "site.js", "terms.js"]) {
  const elements = new Map();
  const location = { hash, search: "" };
  const context = vm.createContext({
    URLSearchParams, location,
    history: { replaceState: (_state, _title, url) => { location.hash = url; } },
    localStorage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: key => store.delete(key)
    },
    document: {
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, {});
        return elements.get(id);
      }
    },
    window: { scrollY: 0, scrollTo() {} }
  });
  const run = script => vm.runInContext(script, context);
  for (const file of files) run(read(file));
  return { run, elements, location, value: script => JSON.parse(run(`JSON.stringify(${script})`)) };
}

test("reviewStatus distinguishes inactive, pending, confirmed, changed and a moved slider", () => {
  const { run } = page("#instrument=options&vlen=y3&keep=keep&rp=40");
  assert.equal(run('reviewStatus(byId("cnUnits"))'), "inactive");
  assert.equal(run('reviewStatus(byId("price"))'), "pending");
  assert.equal(run('reviewStatus(byId("keep"))'), "confirmed");
  assert.equal(run('reviewStatus(byId("vlen"))'), "changed");
  assert.equal(run('reviewStatus(byId("reserve"))'), "changed");
  assert.equal(page("#reserve=pct&rp=30").run('reviewStatus(byId("reserve"))'), "confirmed");
});

test("rows show a single status badge and keep Standard on an explicitly chosen standard", () => {
  const untouched = page();
  const html = untouched.elements.get("main").innerHTML;
  assert.match(html, /class="oc on /);
  assert.doesNotMatch(html, /Draft default|term-current|>Chosen<|>Changed</);
  assert.match(html, />Standard<.*>★ Recommended</s);

  const { run } = page("#instrument=options&vlen=y3&gateCN=yes&cnUnits=yes&cnStaged=no");
  const award = run('generalRow(byId("instrument"))');
  assert.equal([...award.matchAll(/>Chosen</g)].length, 1);
  assert.match(award, />Chosen<\/span><span class="bg std">Standard</);
  const vesting = run('generalRow(byId("vlen"))');
  assert.equal([...vesting.matchAll(/>Changed</g)].length, 1);
  assert.doesNotMatch(vesting, />Chosen<|term-current|Draft default/);
  const staged = run('termRow(byId("cnStaged").term)');
  assert.equal([...staged.matchAll(/>Chosen</g)].length, 1);
  assert.match(staged, />Chosen<\/span><span class="bg std">Standard</);
});

test("Tags start enabled and an explicit off setting survives a decision change", () => {
  const terms = page();
  assert.equal(terms.run('FLAG("rec")'), true);
  assert.match(terms.elements.get("view").innerHTML, /id="frec" checked/);
  const hidden = page("#rec=0");
  assert.doesNotMatch(hidden.elements.get("view").innerHTML, /id="frec" checked/);
  assert.doesNotMatch(hidden.elements.get("main").innerHTML, />Standard<|>★ Recommended</);
  hidden.run('applyChoice({ vlen: "y3" })');
  assert.equal(hidden.run('FLAG("rec")'), false);
  assert.match(hidden.location.hash, /rec=0/);
  assert.match(hidden.elements.get("main").innerHTML, />Changed</);
});

test("the register keeps all sections and has no review filter", () => {
  assert.doesNotMatch(read("terms.html"), /term-review|Review decisions|terms-empty/);
  assert.match(read("terms.html"), /<h2 id="presets-title">Plan presets<\/h2>/);
  const html = page().elements.get("main").innerHTML;
  for (const section of ["General terms", "Finland: risk mitigation", "Finland: tax optimisation", "China: risk mitigation", "China: tax optimisation"]) {
    assert.ok(html.includes(`<h2>${section}</h2>`), section);
  }
});

test("applyChoice records only real answers and drops choices that stop applying", () => {
  const terms = page();
  terms.run('applyChoice({ vlen: "y3" })');
  assert.deepEqual(terms.value("state.choice"), { vlen: "y3" });

  const options = page("#instrument=options&paying=cash&vlen=y3");
  options.run('applyChoice({ instrument: "units" })');
  assert.deepEqual(options.value("state.choice"), { instrument: "units", vlen: "y3" });
});

for (const preset of ["standard", "simple", "risk", "tax"]) {
  test(`applying the ${preset} preset recognises it and saves valid answers`, () => {
    const { run, value } = page();
    run(`applyPreset("${preset}")`);
    assert.equal(run("activePreset()"), preset);
    assert.deepEqual(value("state.choice"), value(`PRESET_CH.${preset}`));
    assert.equal(run("Object.entries(state.choice).every(([id, answer]) => withDefaults(state.choice)[id] === answer)"), true);
  });
}

test("a Builder draft with skipped defaults is not recognised as a preset", () => {
  const builder = page("", new Map(), ["engine.js", "gaps.js", "site.js", "builder-logic.js"]);
  builder.run('state.choice = applyBuilderChoice(state.choice, "instrument", "options"); writeHash()');
  const terms = page(builder.location.hash);
  assert.equal(terms.run("keyOf(CH) === keyOf(PRESET_CH.standard)"), true);
  assert.deepEqual(terms.value("state.choice"), { instrument: "options" });
  assert.equal(terms.run("activePreset()"), "mine");
});

test("Terms choices and presets are restored on a separate page opened without answers", () => {
  const store = new Map();
  const terms = page("", store);
  terms.run('applyChoice({ vlen: "y3", exittreat: "assume" })');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(store.get(KEY))), { vlen: "y3", exittreat: "assume", v: "hk" });
  const files = ["engine.js", "gaps.js", "site.js"];
  assert.deepEqual(page("", store, files).value("(loadChoices(), state.choice)"), { vlen: "y3", exittreat: "assume" });

  terms.run('applyPreset("tax")');
  const other = page("", store, files);
  other.run("loadChoices()");
  assert.deepEqual(other.value("state.choice"), terms.value("state.choice"));
});
