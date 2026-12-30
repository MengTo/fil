// Optional Playwright smoke check for the editor-only sheet optimization.
// Run from a Fil checkout containing paperLayers.js. No server is used.
import { createRequire } from "node:module";
import path from "node:path";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const require = createRequire(
  path.join(process.env.PLAYWRIGHT_ROOT || process.cwd(), "package.json"),
);
const { paperLayers } = await import(
  pathToFileURL(path.resolve("src/backend/design/paperLayers.js")).href
);
const browser = await require("playwright-core")[
  process.argv[2] || "chromium"
].launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 800 },
  });
  await page.route("**/*", (r) => r.abort());
  await page.addScriptTag({
    content: "window.sheetGroups=(" + paperLayers.toString() + ")",
  });
  const results = await page.evaluate(async () => {
    const check = (ok, name) => {
      if (!ok) throw Error(name);
      return name;
    };
    const results = [];
    const frame = document.createElement("div");
    frame.dataset.penFrame = "3200 4400";
    frame.style.cssText = "position:relative;width:3200px;height:4400px";
    document.body.style.margin = 0;
    document.body.append(frame);
    frame.innerHTML = Array.from(
      { length: 6000 },
      (_, i) =>
        '<div data-pen-id="cell' +
        i +
        '" data-pen-type="rectangle" style="position:absolute;background:royalblue;left:' +
        (i % 100) * 32 +
        "px;top:" +
        Math.floor(i / 100) * 22 +
        'px;width:27px;height:17px"></div>',
    ).join("");
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const original = frame.innerHTML,
      target = frame.children[101];
    const hit = () => document.elementFromPoint(38, 25) === target;
    results.push(check(hit(), "original hit"));
    window.sheetGroups(document);
    const shadow = frame.shadowRoot;
    results.push(
      check(
        shadow?.childElementCount === 4 && target.parentElement === frame,
        "four groups and unchanged parent",
      ),
    );
    results.push(
      check(hit() && frame.innerHTML === original, "markup and hit testing"),
    );
    const copy = target.cloneNode();
    copy.dataset.penId = "last";
    frame.append(copy);
    await tick();
    results.push(
      check(
        shadow.childElementCount === 5 &&
          document.elementFromPoint(38, 25) === copy,
        "insertion and overlap",
      ),
    );
    frame.prepend(copy);
    await tick();
    results.push(check(hit(), "restore stacking by reordering"));
    copy.remove();
    await tick();
    results.push(
      check(
        hit() && shadow.childElementCount === 4 && frame.innerHTML === original,
        "delete and restore",
      ),
    );
    target.style.width = "50%";
    await tick();
    results.push(
      check(
        target.getBoundingClientRect().width === 1600 &&
          shadow.firstChild.style.display === "contents",
        "percentage fallback",
      ),
    );
    target.style.width = "27px";
    frame.lastChild.remove();
    await tick();
    results.push(
      check(shadow.firstChild.tagName === "SLOT" && hit(), "below threshold"),
    );
    frame.append(copy);
    await tick();
    results.push(
      check(
        shadow.firstChild.tagName === "DIV",
        "regroup after compatible edit",
      ),
    );
    frame.style.position = "static";
    await tick();
    results.push(
      check(
        shadow.firstChild.style.display === "contents",
        "host layout change",
      ),
    );
    frame.remove();
    for (const mode of ["small", "unsupported", "flow"]) {
      const next = frame.cloneNode(false);
      next.style.position = "relative";
      next.innerHTML = original;
      if (mode === "small") next.dataset.penFrame = "3200 100";
      if (mode === "unsupported")
        next.firstChild.style.transform = "rotate(1deg)";
      if (mode === "flow") next.firstChild.style.position = "relative";
      document.body.append(next);
      window.sheetGroups(document);
      results.push(check(!next.shadowRoot, mode + " fallback"));
      next.remove();
    }
    return results;
  });
  assert.equal(results.length, 13);
  console.log("PASS", browser.browserType().name(), results);
} finally {
  await browser.close();
}
