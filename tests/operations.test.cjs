const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-ops-done";
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function page(store = new Map(), hash = "") {
  const context = vm.createContext({
    URL, URLSearchParams, location: { hash, search: "" },
    document: { getElementById: () => null },
    localStorage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value))
    }
  });
  const run = script => vm.runInContext(script, context);
  for (const file of ["engine.js", "gaps.js", "site.js", "operations-data.js", "operations.js"]) run(read(file));
  run('const plan = withDefaults({ instrument: "options", gateFI: "yes", gateCN: "yes" }); CH = plan');
  return { run, value: script => JSON.parse(run(`JSON.stringify(${script})`)) };
}

for (const [label, staff, setupTotal, applicableTotal, completed] of [
  ["Hong Kong", ["hk"], 9, 71, 2],
  ["Finland", ["fi"], 11, 64, 2],
  ["China", ["cn"], 12, 68, 2],
  ["all markets", ["hk", "fi", "cn"], 22, 141, 4],
  ["no markets", [], 0, 0, 0]
]) {
  test(`${label}: duties match the filters and hiding completed items keeps progress stable`, () => {
    const { run, value } = page();
    run(`const staff = ${JSON.stringify(staff)};
      const done = { "co-framework": 1, "hk-approval": 1, "fi-offer-doc": 1, "cn-board": 1, "co-gov-grant": 1 };
      const shown = operationsView(plan, staff, done, false);
      const hidden = operationsView(plan, staff, done, true);`);

    assert.equal(run("applicable(plan, staff).length"), applicableTotal);
    assert.deepEqual(value("shown.progress"), { completed, total: setupTotal });
    assert.deepEqual(value("hidden.progress"), { completed, total: setupTotal });

    const duties = value("applicable(plan, staff).map(({ id, trig }) => ({ id, trig }))");
    const groups = value("[shown.setup, ...shown.later]");
    assert.deepEqual(groups[0].visible.map(duty => duty.id).sort(), duties.filter(duty => duty.trig === "setup").map(duty => duty.id).sort());
    assert.deepEqual(groups.slice(1).flatMap(group => group.visible.map(duty => duty.id)).sort(), duties.filter(duty => duty.trig !== "setup").map(duty => duty.id).sort());
    assert.ok(groups.slice(1).every(group => group.key !== "setup" && group.visible.every(duty => duty.trig === group.key)));
    assert.equal(run("hidden.setup.visible.length"), setupTotal - completed);

    const counts = view => value(`[${view}.setup, ...${view}.later].map(({ key, completed, total }) => ({ key, completed, total }))`);
    assert.deepEqual(counts("hidden"), counts("shown"));
    assert.deepEqual(value("[hidden.setup, ...hidden.later].flatMap(group => group.visible.map(d => d.id)).filter(id => done[id])"), []);
    assert.equal(run("[hidden.setup, ...hidden.later].reduce((count, group) => count + group.visible.length, 0)"),
      applicableTotal - (staff.length ? completed + 1 : 0));
  });
}

test("all-complete and empty sections use different messages", () => {
  const { run } = page();
  run(`const done = Object.fromEntries(applicable(plan, ["hk"]).map(duty => [duty.id, 1]));
    const allDone = operationsView(plan, ["hk"], done, true);
    const empty = operationsView(plan, [], done, true);`);
  assert.equal(run('renderDuties(allDone.setup, done, "h3")'), '<p class="muted">All duties in this section are marked complete.</p>');
  assert.equal(run('renderDuties(allDone.later[0], done, "h4")'), '<p class="muted">All duties in this section are marked complete.</p>');
  assert.equal(run('renderDuties(empty.setup, done, "h3")'), '<p class="muted">No duties apply to these filters.</p>');
  assert.equal(run("empty.later.length"), 0);
});

test("completion round-trips through localStorage and corrupt values are cleared", () => {
  const store = new Map(), first = page(store);
  first.run('setDone("co-framework", true)');
  assert.deepEqual(page(store).value("doneMap()"), { "co-framework": 1 });
  page(store).run('setDone("co-framework", false)');
  assert.deepEqual(first.value("doneMap()"), {});
  for (const bad of ['{"unfinished":true}', "{", "null", "[]", "1"]) {
    store.set(KEY, bad);
    assert.deepEqual(first.value("doneMap()"), {}, bad);
  }
  first.run('setDone("fi-offer-doc", true)');
  assert.deepEqual(first.value("doneMap()"), { "fi-offer-doc": 1 });
});

test("the CSV exports every applicable duty and its full research and completion fields", () => {
  const { run, value } = page();
  run(`const staff = ["hk", "fi", "cn"];
    const done = { "co-framework": 1, "cn-board": 1 };
    const exportDuties = TRIG.flatMap(([key, title]) =>
      applicable(plan, staff).filter(duty => duty.trig === key).map(duty => ({ ...duty, trigger: title, market: CNAME[duty.c] || "Company" })));
  `);
  const parse = row => [...row.matchAll(/"((?:""|[^"])*)"(?:,|$)/g)].map(([, field]) => field.replace(/""/g, '"'));
  const [header, ...rows] = run("operationsCsv(plan, staff, done)").split("\n").map(parse);
  assert.deepEqual(header, ["Trigger", "Applies to", "Action", "What", "Who", "When", "Needed because", "Source", "Confidence", "Done", "Decisions"]);
  const expected = value("exportDuties");
  assert.equal(rows.length, 141);
  assert.deepEqual(rows, expected.map(duty => [
    duty.trigger, duty.market, duty.title, duty.what, duty.who, duty.when, duty.because || "", duty.src || "", duty.conf || "",
    ["co-framework", "cn-board"].includes(duty.id) ? "yes" : "no", (duty.ids || []).join(", ")
  ]));
  assert.equal(run("operationsCsv(plan, [], done)").split("\n").length, 1);
});

test("a duty leads with the checkbox and action, with research and the full source address in a closed disclosure", () => {
  const { run } = page(new Map(), "#instrument=options&v=hk");
  const html = run('card(OPS.find(d => d.id === "co-authorise"), {}, "h3")');
  const start = html.indexOf('<details class="ops-evidence">');
  assert.ok(start > 0);
  const visible = html.slice(0, start);
  const details = html.slice(start);
  assert.match(visible, /<input type="checkbox".*<h3>Authorise the plan and the share reserve<\/h3>/s);
  assert.match(visible, /Applies to<\/b> Company · <b>Owner<\/b>.* · <b>When<\/b>/);
  assert.match(visible, /The Board adopts the plan.*directors' power to allot\./);
  assert.doesNotMatch(visible, /Not settled|Needed because|Confidence/);
  assert.match(details, /<summary>Why and source<\/summary>/);
  assert.match(details, /Not settled.*<b>Needed because<\/b>/s);
  const builderHref = run('pageHref(PAGES.find(([, label]) => label === "Builder")[0])');
  assert.match(details, /<b>Decisions<\/b>/);
  assert.ok(details.includes(`href="${builderHref}"`));
  assert.match(details, /<a href="https:\/\/hkics\.org\.hk\/company-changes\/employee-share-option-pool\/">hkics\.org\.hk<\/a>/);
  assert.match(details, /class="ops-print-url"> \(https:\/\/hkics\.org\.hk\/company-changes\/employee-share-option-pool\/\)/);
  assert.match(details, /<b>Confidence<\/b> L/);
});
