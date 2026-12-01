const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

// Load the real engine and Grant Notice code, plus grantNotices() from contract.js (without running the page).
function load() {
  const location = { hash: "", search: "" };
  const context = vm.createContext({
    URLSearchParams, location,
    history: { replaceState: (_s, _t, url) => { location.hash = url; } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { querySelectorAll: () => [], createElement: () => ({ set innerHTML(v) { this.textContent = v; } }) },
  });
  for (const file of ["engine.js", "gaps.js", "grant.js", "site.js"]) vm.runInContext(read(file), context);
  const contract = read("contract.js");
  vm.runInContext(contract.slice(contract.indexOf("function grantNotices"), contract.indexOf("function init")), context);
  return context;
}

// The set of markets each distinct notice covers, for a plan given as answers.
function noticesFor(answers) {
  const context = load();
  context.answers = answers;
  return JSON.parse(vm.runInContext("JSON.stringify(grantNotices(withDefaults(answers)).map(n => n.markets.join('+')))", context));
}

test("with no country terms every market shares one Grant Notice", () => {
  assert.deepEqual(noticesFor({ instrument: "options", gateFI: "no", gateCN: "no" }), ["hk+fi+cn"]);
});

test("Finland gets its own notice when the Finland schedule is on", () => {
  assert.deepEqual(noticesFor({ instrument: "options", gateFI: "yes", gateCN: "no" }), ["hk+cn", "fi"]);
});

test("China gets its own notice when its staff are paid cash units", () => {
  assert.deepEqual(noticesFor({ instrument: "options", gateFI: "no", gateCN: "yes", cnUnits: "yes" }), ["hk+fi", "cn"]);
});

test("all three markets get separate notices when both country schedules are on", () => {
  assert.deepEqual(noticesFor({ instrument: "options", gateFI: "yes", gateCN: "yes", cnUnits: "yes" }), ["hk", "fi", "cn"]);
});

test("a shared notice names every market it covers in its Country of work row", () => {
  const context = load();
  context.answers = { instrument: "options", gateFI: "no", gateCN: "no" };
  const html = vm.runInContext("grantNotices(withDefaults(answers))[0].html", context);
  assert.match(html, /<th>Country of work<\/th><td>Hong Kong, Finland and Mainland China<\/td>/);
});

function statusOf(answers, clause) {
  const context = load();
  context.answers = answers;
  return vm.runInContext(`clauseStatus(withDefaults(answers), ${JSON.stringify(clause)})`, context);
}

test("a clause is standard when every answer behind it is the standard answer", () => {
  assert.equal(statusOf({}, "vest"), "standard");
  assert.equal(statusOf({ vlen: "y4" }, "vest"), "standard");   // chosen, but the same as the standard
});

test("a clause is modified when a chosen answer differs from the standard, and only that clause", () => {
  assert.equal(statusOf({ vlen: "y3" }, "vest"), "modified");
  assert.equal(statusOf({ vlen: "y3" }, "law"), "standard");
});

test("the key terms box comes after the signature, and no acceptance wording refers to it", () => {
  for (const accept of ["esign", "click", "wetink"]) {
    const context = load();
    context.answers = { instrument: "options", accept };
    const html = vm.runInContext("grantNoticeHtml(withDefaults(answers))", context);
    assert.ok(html.indexOf('class="gn-sg"') < html.indexOf('class="gn-kt"'), accept + ": signature block before the key terms box");
    const acceptance = html.match(/<p class="gn-ac">.*?<\/p>/s)[0];
    assert.doesNotMatch(acceptance, /key terms/i, accept + ": the signature wording does not mention the key terms");
  }
});

test("a country schedule becomes one paragraph per rule, with lettered rules marked; other clauses stay one paragraph", () => {
  const context = load();
  const body = vm.runInContext('clauseBody("cn", "Intro text.<br>(a) First rule.<br>(b) Second rule.")', context);
  assert.equal((body.match(/<p class="cs/g) || []).length, 3);
  assert.equal((body.match(/class="cs item"/g) || []).length, 2);
  assert.equal(vm.runInContext('clauseBody("vest", "One.<br>Two.")', context), "<p>One.<br>Two.</p>");
});
