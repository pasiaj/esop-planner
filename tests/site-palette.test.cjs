const assert = require("node:assert/strict");
const test = require("node:test");
const { assertPalette, readCss, rootRule, semanticHex } = require("./palette-helpers.cjs");

const css = readCss("site.css");
const root = css.match(rootRule);
assert.ok(root, "site.css defines a shared :root palette");
const variables = new Map(Array.from(root[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g), ([, key, value]) => [key, value.trim()]));

function luminance(token) {
  const value = token.startsWith("--") ? variables.get(token) : token;
  assert.match(value ?? "", /^#(?:[\da-f]{3}|[\da-f]{6})$/i, token);
  const hex = value.slice(1);
  const rgb = hex.length === 3 ? [...hex].map(ch => ch.repeat(2)) : hex.match(/../g);
  // WCAG relative luminance from linearised sRGB.
  const [r, g, b] = rgb.map(ch => {
    const normalized = parseInt(ch, 16) / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const [foreground, background, minimum] of [
  ["--ink", "--bg", 4.5],
  ["--ink", "--panel", 4.5],
  ["--muted", "--bg", 4.5],
  ["--muted", "--panel", 4.5],
  ["#fff", "--accent", 4.5],
  ["--panel", "--accent", 4.5],
  ["--accent", "--panel", 4.5],
  ["--accent", "--accent-soft", 4.5],
  ["--warn", "--warn-bg", 4.5],
  ["--bad", "--bad-bg", 4.5],
  ["--good", "--good-bg", 4.5],
  ["--focus", "--bg", 3],
  ["--focus", "--panel", 3]
]) {
  test(`${foreground} on ${background} has at least ${minimum}:1 contrast`, () => {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    const ratio = (light + 0.05) / (dark + 0.05);
    assert.ok(ratio >= minimum, `actual contrast is ${ratio.toFixed(2)}:1`);
  });
}

test("only the existing semantic colours may be literal outside the shared palette", () => {
  assertPalette(css.replace(rootRule, ""), semanticHex);
  assert.throws(() => assertPalette(".card { color: #0f5a31; }", semanticHex), /\.card uses #0f5a31/);
  assert.throws(() => assertPalette(".card { background: rgb(0, 0, 255); }", semanticHex), /\.card uses rgb/);
  assert.doesNotThrow(() => assertPalette(".card { color: var(--ink, #000); }", semanticHex));
});
