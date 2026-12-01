const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-planner-plan";
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

// A stand-in for one browser page: its own address bar, sharing localStorage with the other pages.
function page(store, hash, files) {
  const location = { hash };
  const context = vm.createContext({
    URLSearchParams, location,
    history: { replaceState: (_s, _t, url) => { location.hash = url; } },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { querySelectorAll: () => [] },
  });
  for (const file of files) vm.runInContext(file === "terms.js" ? read(file).replace(/\ninit\(\);\s*$/, "") : read(file), context);
  return { run: s => vm.runInContext(s, context), location };
}

test("a Terms preset is saved, and a page opened later with no address answers shows it", () => {
  const store = new Map();
  const terms = page(store, "#instrument=options&gateFI=no&gateCN=no&v=hk", ["engine.js", "gaps.js", "site.js", "terms.js"]);
  terms.run("state.choice = PRESET_BUILD.tax(); sanitize(); persist()");

  const saved = new URLSearchParams(store.get(KEY));
  assert.equal(saved.get("gateFI"), "yes");
  assert.equal(saved.get("cnUnits"), "yes");

  // another page in the same browser, opened with an empty address (the menu in a new tab, a bookmark)
  const other = page(store, "", ["engine.js"]);
  assert.match(other.location.hash, /gateFI=yes/);
  assert.match(other.location.hash, /cnUnits=yes/);
});

test("a single answer changed in the Terms table is saved on top of the plan", () => {
  const store = new Map();
  const terms = page(store, "#instrument=options&vlen=y4&v=hk", ["engine.js", "gaps.js", "site.js", "terms.js"]);
  terms.run('state.choice.vlen = "y3"; persist()');
  assert.equal(new URLSearchParams(store.get(KEY)).get("vlen"), "y3");
  assert.equal(new URLSearchParams(page(store, "", ["engine.js"]).location.hash.slice(1)).get("vlen"), "y3");
});
