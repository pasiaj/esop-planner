const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const builder = fs.readFileSync(path.join(__dirname, "..", "builder.html"), "utf8");

test("the Builder preview has no copy, download or jump controls; the Contract page is the printable set", () => {
  for (const gone of ["Copy plan and notice", "Download plan", "Download notice", "Download both", "Jump to", "data-jump"]) {
    assert.ok(!builder.includes(gone), `the Builder should not contain "${gone}"`);
  }
});

test("the Builder still previews the plan and the Grant Notice and links to the Contract text", () => {
  assert.ok(builder.includes("Full plan and Grant Notice"));
  assert.ok(builder.includes("Open Contract text"));
  assert.match(builder, /grantNoticeHtml\(/);
});

test("the optional entity names start closed, so the first question is the first thing on screen", () => {
  assert.ok(!/namesOpen\s*=.*answered\.length === 0/.test(builder), "names must not open by default for a new plan");
  assert.match(builder, /const namesOpen = \$\("#left \.names"\)\?\.open \?\? false/);
});

test("the Builder loads the shared palette before its local layout styles", () => {
  const shared = builder.search(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="site\.css"/);
  const inline = builder.indexOf("<style>");
  assert.ok(shared >= 0 && shared < inline, "load site.css before the Builder styles");
  assert.doesNotMatch(builder, /:root\s*\{/);
});

test("the market scores are pinned at the top of the right column, with a copy above the questions on a phone", () => {
  assert.ok(!builder.includes('id="scorestrip"'), "no separate score bar above the page");
  const right = builder.slice(builder.indexOf("function renderRight"));
  assert.ok(right.indexOf('class="sticky-scores"') > 0 && right.indexOf('class="sticky-scores"') < right.indexOf('id="preview-title"'),
    "the scores come before the draft preview in the right column");
  assert.match(builder, /<div class="mobile-scores"/);
  assert.match(builder, /\.mobile-scores \{ display:none; \}/);
});
