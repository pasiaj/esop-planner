const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { assertPalette, readCss, rootRule, semanticHex } = require("./palette-helpers.cjs");

for (const file of ["outcome.css", "explainer.css", "award-guide.css", "scenarios.css", "terms.css", "site.css"]) {
  test(`${file} uses the shared palette`, () => {
    const css = readCss(file);
    if (file === "site.css") assertPalette(css.replace(rootRule, ""), semanticHex);
    else assertPalette(css);
  });
}

// Keep the existing status indicators, document markers and print colours in their own roles.
const builderColours = new Map([
  [".card.rec", ["#2e9e5b"]],
  [".recd", ["#2e9e5b"]],
  [".gn-kt", ["#e6c200", "#fffbe6"]],
  [".r-none i", ["#2e9e5b"]], [".lv.r-none i", ["#2e9e5b"]],
  [".r-low i", ["#e6c200"]], [".lv.r-low i", ["#e6c200"]],
  [".r-medium i", ["#ee8a1a"]], [".lv.r-medium i", ["#ee8a1a"]],
  [".r-high i", ["#d1303f"]], [".lv.r-high i", ["#d1303f"]],
  [".tab.g .dot", ["#2e9e5b"]], ['.tab[aria-selected="true"].g', ["#2e9e5b"]],
  [".tab.y .dot", ["#d6b400"]], ['.tab[aria-selected="true"].y', ["#d6b400"]],
  [".tab.r .dot", ["#d1303f"]], ['.tab[aria-selected="true"].r', ["#d1303f"]],
  [".tile.g", ["#e3f4ea", "#2e9e5b", "#0f5a31"]],
  [".tile.y", ["#fff6cf", "#d6b400", "#6b5400"]],
  [".tile.r", ["#fde6e9", "#d1303f", "#8a1626"]],
  [".vstrip .cl.warn", ["#8a5300"]],
  [".vstrip.tax", ["#e9f6ee", "#bfe0cb"]],
  [".vstrip.tax .vk", ["#0f5a31"]],
  [".vstrip .bar", ["#bfe0cb"]],
  [".vstrip .bar i.lo", ["#2e9e5b"]],
  [".vstrip .bar i.hi", ["#8fd0a8", "#c8e8d4"]],
  [".vstrip .tn2", ["#0f5a31"]],
  [".sub-h.tax", ["#eaf6ef", "#2e9e5b"]],
  [".vline.tax", ["#0f5a31"]],
  [".xref", ["#e3f4ea", "#0f5a31"]],
  [".mit", ["#0f5a31"]],
  [".ph", ["#fff4c2", "#5a4300"]]
]);
const inlineColours = new Map([
  ["index.html", builderColours],
  ["builder.html", builderColours],
  ["contract.html", new Map([
    [".ct-divider", ["#cfd5e1"]],
    [".ctc.standard", ["#d5dae4"]],
    ["@bottom-center", ["#555"]],
    ["body", ["#fff"]]
  ])]
]);

const root = path.join(__dirname, "..");
for (const file of fs.readdirSync(root, { recursive: true }).filter(file => file.endsWith(".html"))) {
  test(`${file} inline styles use the shared palette or existing semantic colours`, () => {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    for (const [, style] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
      const css = style.replace(/\/\*[\s\S]*?\*\//g, "");
      assertPalette(css, inlineColours.get(file), { allowFallbacks: false });
    }
  });
}

test("inline palette checks catch literals in nested rules and variable fallbacks", () => {
  assert.throws(() => assertPalette("@media print { .note { color: #abc } }"), /\.note uses #abc/);
  assert.throws(() => assertPalette("@page { color: #abc; @bottom-center { content: counter(page) } }"), /@page uses #abc/);
  assert.throws(() => assertPalette(".note { color: var(--ink, #abc) }", undefined, { allowFallbacks: false }), /\.note uses #abc/);
});
