const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const KEY = "esop-planner-plan";

// Load the real engine.js with a small stand-in for the browser: an address bar, history and localStorage.
function loadEngine({ hash = "", search = "", stored = null, storageThrows = false } = {}) {
  const location = { hash, search };
  const store = new Map(stored === null ? [] : [[KEY, stored]]);
  const localStorage = storageThrows
    ? { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } }
    : { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const history = { replaceState: (_s, _t, url) => { location.hash = url; } };
  const document = { querySelectorAll: () => [] };
  const context = vm.createContext({ URLSearchParams, location, history, localStorage, document });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "engine.js"), "utf8"), context);
  return { run: s => vm.runInContext(s, context), location, history, store };
}

test("a page opened without answers restores the saved plan, keeping its own extra parameters", () => {
  const saved = "instrument=units&gateCN=yes&cnUnits=yes&v=cn&co=Acme";
  const page = loadEngine({ hash: "#go=c-vest", stored: saved });
  const p = new URLSearchParams(page.location.hash.slice(1));
  assert.equal(p.get("instrument"), "units");
  assert.equal(p.get("cnUnits"), "yes");
  assert.equal(p.get("v"), "cn");
  assert.equal(p.get("co"), "Acme");
  assert.equal(p.get("go"), "c-vest");
});

test("a link that carries answers wins over the saved plan", () => {
  const page = loadEngine({ hash: "#instrument=options&v=hk", stored: "instrument=units&v=cn" });
  assert.equal(page.location.hash, "#instrument=options&v=hk");
  assert.equal(page.store.get(KEY), "instrument=units&v=cn");
});

test("changing the address through history saves the plan, and only the plan", () => {
  const page = loadEngine();
  page.history.replaceState(null, "", "#instrument=units&v=fi&co=Acme&job=resign&go=faq&u=500&det=1");
  const saved = new URLSearchParams(page.store.get(KEY));
  assert.equal(saved.get("instrument"), "units");
  assert.equal(saved.get("v"), "fi");
  assert.equal(saved.get("co"), "Acme");
  for (const transient of ["job", "go", "u", "det"]) assert.equal(saved.has(transient), false, transient);
});

test("an address with no answers never overwrites a saved plan", () => {
  const page = loadEngine({ stored: "instrument=units&v=cn" });
  page.history.replaceState(null, "", "#v=hk");
  assert.equal(page.store.get(KEY), "instrument=units&v=cn");
});

test("forgetting the plan clears it, so the next page opens with the standard answers", () => {
  const page = loadEngine({ stored: "instrument=units&v=cn" });
  page.run("forgetPlan()");
  assert.equal(page.store.has(KEY), false);
  const fresh = loadEngine({ hash: "" });
  assert.equal(fresh.location.hash, "");
});

test("blocked storage does not break the page, and the address still carries the plan", () => {
  const page = loadEngine({ hash: "#instrument=options&v=hk", storageThrows: true });
  assert.doesNotThrow(() => page.history.replaceState(null, "", "#instrument=units&v=hk"));
  assert.equal(page.location.hash, "#instrument=units&v=hk");
});

test("changing a sample contract's market leaves the working draft available in the Builder", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const samples = [...html.matchAll(/href="(contract\.html[^"]*#instrument=[^"]+)"/g)];
  assert.equal(samples.length, 2);
  const stored = "instrument=purchase&vlen=y3";
  for (const [, href] of samples) {
    const { hash, search } = new URL(href.replaceAll("&amp;", "&"), "https://planner.example/");
    const page = loadEngine({ hash, search, stored });
    page.run(fs.readFileSync(path.join(__dirname, "..", "site.js"), "utf8"));

    page.run('setParam("v", "fi")');
    assert.match(page.location.hash, /v=fi/);
    assert.equal(page.store.get(KEY), stored);
    assert.equal(page.run('pageHref("builder.html")'), "builder.html");
  }
});
