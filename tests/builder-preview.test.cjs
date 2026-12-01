const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const builder = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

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
