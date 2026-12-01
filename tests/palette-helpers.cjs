const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const readCss = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rootRule = /:root\s*\{([^{}]*)\}/;

// These existing status colours keep the same meaning and appearance in every theme.
const semanticHex = new Map([
  [".ph", ["#fff4c2", "#5a4300"]],
  [".xref", ["#0f5a31"]],
  [".bg.rec", ["#2e9e5b"]],
  [".mkd.r-low", ["#fff6cf", "#6b5400"]],
  [".mkd.r-medium", ["#ffe6c9", "#8a4300"]],
  [".vl.tax", ["#0f5a31"]],
  [".ps.g", ["#0f5a31"]],
  [".ps.y", ["#fff6cf", "#6b5400"]],
  [".ps.r", ["#8a1626"]],
  [".tile.g", ["#2e9e5b", "#0f5a31"]],
  [".tile.y", ["#fff6cf", "#d6b400", "#6b5400"]],
  [".tile.r", ["#d1303f", "#8a1626"]]
]);

function assertPalette(css, allowlist = new Map(), { allowFallbacks = true } = {}) {
  const rules = [];
  let chunk = "";
  const checkDeclaration = () => {
    const value = chunk.match(/^\s*[\w-]+\s*:\s*([\s\S]+)$/)?.[1];
    if (!value || !rules.length) return;
    const selector = rules.at(-1), allowed = allowlist.get(selector) || [];
    const checked = allowFallbacks ? value.replace(/var\(\s*--[\w-]+\s*,(?:[^()]|\([^()]*\))*\)/gi, "") : value;
    const colours = checked.match(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])|\b(?:rgba?|hsla?)\s*\(/gi) || [];
    for (const colour of colours) {
      assert.ok(allowed.includes(colour.toLowerCase()), `${selector} uses ${colour} in ${value.trim()}`);
    }
  };
  // Keep quoted strings together so a semicolon in generated content does not end a declaration.
  for (const token of css.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^{};"']+/g) || []) {
    if (token === "{") {
      rules.push(chunk.trim());
      chunk = "";
    } else if (token === "}" || token === ";") {
      checkDeclaration();
      chunk = "";
      if (token === "}") rules.pop();
    } else {
      chunk += token;
    }
  }
}

module.exports = { assertPalette, readCss, rootRule, semanticHex };
