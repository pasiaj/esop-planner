const test = require("node:test");
const { assertPalette, readCss, rootRule, semanticHex } = require("./palette-helpers.cjs");

for (const file of ["outcome.css", "explainer.css", "award-guide.css", "scenarios.css", "site.css"]) {
  test(`${file} uses the shared palette`, () => {
    const css = readCss(file);
    if (file === "site.css") assertPalette(css.replace(rootRule, ""), semanticHex);
    else assertPalette(css);
  });
}
