const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("the employee and company boxes use the page's calm surface, not the loud teal fill", () => {
  const css = read("scenarios.css");
  assert.doesNotMatch(css, /--teal/, "no teal fill or heading in the scenario boxes");
  assert.match(css, /\.sc-views \.sc-b\s*\{[^}]*background:\s*var\(--surface\)/);
});

test("the two boxes can be told apart by a class, so one or both can be shown", () => {
  const js = read("scenarios.js");
  assert.match(js, /viewpoint\("For the employee", r\.emp, "emp"\)/);
  assert.match(js, /viewpoint\("For the company", r\.co, "co"\)/);
  assert.match(js, /class="sc-b sc-\$\{who\}"/);
});
