const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Pull the pure helper out of explainer.js without running the page.
function loadHelper() {
  const source = fs.readFileSync(path.join(__dirname, "..", "explainer.js"), "utf8");
  const start = source.indexOf("function definitionItems");
  const end = source.indexOf("const sectionLink");
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  return context;
}

const parse = html => JSON.parse(vm.runInContext(`JSON.stringify(definitionItems(${JSON.stringify(html)}))`, loadHelper()));

test("each '\"Term\" means ...' line becomes one term and meaning", () => {
  const items = parse('"Company" means <span class="ph">[Company name]</span>.<br>"Share" means an ordinary share in the Company.');
  assert.equal(items.length, 2);
  assert.equal(items[0].term, "Company");
  assert.match(items[0].text, /^means <span class="ph">\[Company name\]<\/span>\.$/);
  assert.equal(items[1].term, "Share");
});

test("a term wrapped in bold, as the real clause writes it, is still found", () => {
  const items = parse('<b>"Award Agreement"</b> means the Plan and the Grant Notice.');
  assert.equal(items[0].term, "Award Agreement");
  assert.equal(items[0].text, "means the Plan and the Grant Notice.");
});

test("a line that is not in the term-means form is kept whole, not dropped", () => {
  const items = parse('"Plan" means this document.<br>All other words have their ordinary meaning.');
  assert.equal(items.length, 2);
  assert.equal(items[1].term, "");
  assert.equal(items[1].text, "All other words have their ordinary meaning.");
});

test("blank lines are ignored", () => {
  assert.equal(parse('"A" means one.<br><br> <br>"B" means two.').length, 2);
});

test("the real Definitions clause of the default plan parses into term and meaning pairs", () => {
  const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const location = { hash: "", search: "" };
  const context = vm.createContext({
    URLSearchParams, location, history: { replaceState() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { querySelectorAll: () => [], createElement: () => ({ set innerHTML(v) { this.textContent = v; } }) },
  });
  for (const f of ["engine.js", "gaps.js", "grant.js", "site.js"]) vm.runInContext(read(f), context);
  const source = read("explainer.js");
  vm.runInContext(source.slice(source.indexOf("function definitionItems"), source.indexOf("const sectionLink")), context);
  const out = JSON.parse(vm.runInContext("JSON.stringify(definitionItems(compose(withDefaults({})).def))", context));
  assert.ok(out.length >= 10, "at least ten definitions");
  assert.ok(out.every(i => i.term && /^means /.test(i.text)), "every definition has a term and starts with 'means'");
});
