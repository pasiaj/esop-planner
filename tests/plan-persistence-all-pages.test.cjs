const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-planner-plan";
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

// A page as the browser builds it: engine.js, then gaps.js (which adds more decisions), then site.js.
// All pages share one localStorage.
function page(store, hash = "") {
  const location = { hash, search: "" };
  const context = vm.createContext({
    URLSearchParams, location,
    history: { replaceState: (_s, _t, url) => { location.hash = url; } },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { querySelectorAll: () => [], createElement: () => ({}) },
  });
  for (const f of ["engine.js", "gaps.js", "site.js"]) vm.runInContext(read(f), context);
  return { run: s => vm.runInContext(s, context), location };
}

test("answers to decisions that gaps.js adds are saved and restored, not only the ones in engine.js", () => {
  const store = new Map();
  const first = page(store, "#instrument=options");
  // exittreat, accept and adjust are defined in gaps.js, not engine.js
  const gapIds = JSON.parse(first.run('JSON.stringify(["exittreat", "accept", "adjust"].filter(id => byId(id)))'));
  assert.deepEqual(gapIds, ["exittreat", "accept", "adjust"], "these are real decisions on a full page");
  first.run('history.replaceState(null, "", "#instrument=options&exittreat=assume&accept=wetink&adjust=none&v=fi")');

  const saved = new URLSearchParams(store.get(KEY));
  assert.equal(saved.get("exittreat"), "assume");
  assert.equal(saved.get("accept"), "wetink");
  assert.equal(saved.get("adjust"), "none");

  const other = page(store, "");   // another page, opened with an empty address
  const restored = new URLSearchParams(other.location.hash.slice(1));
  assert.equal(restored.get("exittreat"), "assume");
  assert.equal(restored.get("accept"), "wetink");
  assert.equal(restored.get("adjust"), "none");
});

test("every decision on a full page is covered by the saved keys", () => {
  const p = page(new Map());
  const missing = JSON.parse(p.run("JSON.stringify(DECISIONS.map(d => d.id).filter(id => !planKeys().includes(id)))"));
  assert.deepEqual(missing, []);
});
