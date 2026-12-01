const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const root = "https://planner.example/tools/esop/";

function redirect(file, address) {
  const url = new URL(address, root);
  let replacement;
  const inline = read(file).match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inline);
  vm.runInNewContext(inline, {
    URL, URLSearchParams,
    location: {
      href: url.href,
      search: url.search,
      hash: url.hash,
      replace: next => { replacement = new URL(next, url).href; }
    }
  });
  return replacement;
}

test("the directory and index open the introduction without redirecting", () => {
  for (const address of ["", "index.html", "index.html#workflow", "index.html?intro=1#instrument=units"]) {
    assert.equal(redirect("index.html", address), undefined);
  }
  assert.match(read("index.html"), /<h1[^>]*>Building an ESOP/);
  assert.match(read("builder.html"), /<script src="builder-logic\.js"><\/script>/);
});

test("old Builder links carry their query and plan to the dedicated Builder", () => {
  const fragment = "#price=zero&exittreat=assume&co=Example+Ltd&v=fi";
  for (const address of ["", "index.html"]) {
    assert.equal(
      redirect("index.html", address + "?from=old" + fragment),
      root + "builder.html?from=old" + fragment
    );
  }
});

test("old Start links preserve their anchor or the explicit introduction with a plan", () => {
  assert.equal(redirect("start.html", "start.html#workflow"), root + "index.html#workflow");
  assert.equal(
    redirect("start.html", "start.html?from=old#instrument=options&v=hk"),
    root + "index.html?from=old&intro=1#instrument=options&v=hk"
  );
});

function introduction(hash, saved) {
  const label = {};
  const links = Array.from(read("index.html").matchAll(/href="([^"]*)" data-plan-link/g), ([, href]) => ({
    href, getAttribute: () => href
  }));
  vm.runInNewContext(read("start.js"), {
    URLSearchParams, location: { hash },
    localStorage: { getItem: () => saved },
    document: {
      querySelectorAll: () => links,
      querySelector: selector => selector === "[data-builder-label]" ? label : { addEventListener() {} }
    },
    window: { addEventListener() {} }
  });
  return { label: label.textContent, links: links.map(link => link.href) };
}

test("the introduction links to the Builder with the plan and offers to resume a partial saved plan", () => {
  const fresh = introduction("#workflow", null);
  assert.equal(fresh.label, "Start with the Builder");
  assert.ok(fresh.links.includes("builder.html"));
  assert.ok(fresh.links.includes("index.html?intro=1"));

  const partial = introduction("", "price=zero&v=hk");
  assert.equal(partial.label, "Continue in the Builder");
  assert.ok(partial.links.includes("builder.html"));

  const shared = introduction("#instrument=options&v=fi", null);
  assert.equal(shared.label, "Continue in the Builder");
  assert.ok(shared.links.includes("builder.html#instrument=options&v=fi"));
  assert.ok(shared.links.includes("index.html?intro=1#instrument=options&v=fi"));
});
