const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

for (const file of ["outcome.css", "explainer.css", "award-guide.css", "scenarios.css"]) {
  test(`${file} uses the shared palette`, () => {
    const css = fs.readFileSync(path.join(__dirname, "..", file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [declaration, value] of css.matchAll(/[;{]\s*[\w-]+\s*:\s*([^;{}]+)(?=[;}])/g)) {
      const withoutFallbacks = value.replace(/var\(\s*--[\w-]+\s*,(?:[^()]|\([^()]*\))*\)/gi, "");
      assert.doesNotMatch(withoutFallbacks, /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])|\b(?:rgba?|hsla?)\s*\(/i, declaration.slice(1).trim());
    }
  });
}
