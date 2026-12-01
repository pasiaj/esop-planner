const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadPlanner(hash) {
  const location = { hash };
  const links = [];
  const context = vm.createContext({
    URLSearchParams,
    location,
    history: { replaceState: (_state, _title, url) => { location.hash = url; } },
    document: {
      querySelectorAll: selector => selector === ".sitenav [data-page]" ? links : [],
    },
  });
  const run = script => vm.runInContext(script, context);
  for (const file of ["engine.js", "gaps.js", "site.js", "terms.js"]) {
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    // Run the real state and link code with a small stand-in for the page DOM.
    run(file === "terms.js" ? source.replace(/\ninit\(\);\s*$/, "") : source);
  }
  for (const match of run('siteHeader("terms.html")').matchAll(/href="([^"]*)" data-page="([^"]*)"/g)) {
    links.push({ href: match[1], dataset: { page: match[2] } });
  }
  return { run, location, links };
}

test("a Terms preset updates the Contract link from the prior plan", () => {
  const planner = loadPlanner("#instrument=options&gateFI=no&gateCN=no&v=hk");
  const contract = planner.links.find(link => link.dataset.page === "contract.html");
  assert.ok(contract);
  assert.match(contract.href, /gateCN=no/);

  planner.run("state.choice = PRESET_BUILD.tax(); sanitize(); persist()");
  assert.equal(contract.href, "contract.html" + planner.location.hash);
  assert.match(contract.href, /gateFI=yes/);
  assert.match(contract.href, /cnUnits=yes/);
});

test("shared page controls keep navigation in sync with the current fragment", () => {
  const planner = loadPlanner("#instrument=options&v=hk");
  planner.run('setParam("v", "fi"); setParam("job", "resign")');

  assert.equal(planner.links.length, 8);
  assert.ok(planner.links.every(link => link.href === link.dataset.page + planner.location.hash));
  assert.equal(planner.location.hash, "#instrument=options&v=fi&job=resign");
});
