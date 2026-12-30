// Run from the Fil checkout. Playwright is a separate development-only tool.
import { createRequire } from "node:module";
import path from "node:path";
import assert from "node:assert/strict";
const source = process.cwd();
const require = createRequire(
  path.join(process.env.PLAYWRIGHT_ROOT || source, "package.json"),
);
const pw = require("playwright");
const { rolldown } = await import(
  source + "/node_modules/rolldown/dist/index.mjs"
);
const build = await rolldown({
  input: source + "/src/backend/design/findText.js",
});
const { output } = await build.generate({ format: "iife", name: "SearchTool" });
await build.close();
const tag = process.argv[2] || "candidate";
assert(["before", "candidate"].includes(tag));
const cases =
  process.argv.length > 3 ? process.argv.slice(3).map(Number) : [2500, 10000];
assert(cases.every((n) => Number.isSafeInteger(n) && n >= 1 && n <= 20000));
const browser = await pw.chromium.launch({ headless: true });
try {
  const p = await browser.newPage();
  await p.route("**/*", (r) => r.abort());
  await p.addScriptTag({ content: output[0].code });

  for (const n of cases) {
    const r = await p.evaluate((n) => {
      const html =
        '<main data-fil-id="1">' +
        Array.from(
          { length: n },
          (_, i) =>
            '<span data-name="Cell ' +
            i +
            '" data-fil-id="t' +
            i +
            '" data-pen-id="source' +
            i +
            '">Anchor ' +
            i +
            "</span>",
        ).join("") +
        "</main>";
      const root = new DOMParser().parseFromString(html, "text/html").body;
      const { findOnPage, searchOf, replaceAllOps } = SearchTool;
      const times = {},
        measure = (k, cb) => {
          const t = performance.now();
          const data = cb();
          times[k] = Math.round(100 * (performance.now() - t)) / 100;
          return data;
        };
      const byId = findOnPage(root, searchOf("#source" + (n - 1)));
      const hits = measure("search", () =>
        findOnPage(root, searchOf("Anchor")),
      );
      const named = measure("name", () => findOnPage(root, searchOf("Cell")));
      const changes =
        n <= 2500
          ? measure("replace", () =>
              replaceAllOps(root, searchOf("Anchor"), "After"),
            )
          : null;
      return {
        n,
        times,
        paths: hits.every((h, i) => h.path === "0." + i),
        names: named.length,
        found: hits.length,
        byId: byId.map((h) => h.id).slice(0, 5),
        changes: changes?.ops.length,
      };
    }, n);
    console.log(JSON.stringify(r));
    assert.equal(r.found, n);
    assert.equal(r.names, n);
    assert(r.paths);
    if (tag !== "before") assert.deepEqual(r.byId, ["t" + (n - 1)]);
  }
} finally {
  await browser.close();
}
