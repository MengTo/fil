// Optional headless test. Run in the patched Fil checkout after building.
// Use a disposable loopback test server serving the fixture. The app code
// and CSS come from the local dist folder, never from a running user app.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import assert from "node:assert/strict";
const url = new URL(process.env.BOARD_URL);
assert(
  url.protocol === "http:" &&
    url.hostname === "127.0.0.1" &&
    url.port &&
    url.port !== "4747" &&
    /^#canvas\/[\w-]+\/design\/[\w-]+$/.test(url.hash),
);
const require = createRequire(
  path.join(process.env.PLAYWRIGHT_ROOT || process.cwd(), "package.json"),
);
const engine = process.argv[2] || "chromium";
const browser = await require("playwright-core")[engine].launch({
  headless: true,
});
try {
  const p = await browser.newPage({
    viewport: { width: 1540, height: 940 },
    acceptDownloads: false,
  });
  const assets = new Set();
  const root = path.resolve("dist");
  assert(fs.existsSync(path.join(root, "index.html")));
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (["blob:", "data:"].includes(u.protocol)) return r.continue();
    if (u.origin !== url.origin) return r.abort();
    if (
      u.pathname === "/" ||
      /^\/assets\/[\w.-]+\.(js|css)$/.test(u.pathname)
    ) {
      const name = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
      const file = path.resolve(root, name);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file))
        return r.abort();
      assets.add(name);
      return r.fulfill({ path: file });
    }
    return r.continue();
  });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message.slice(0,120)));
  await p.goto(url.href,{waitUntil:"domcontentloaded"});
  const sel = ".dz-stage.is-rows .dz-frame:not(.is-waking)";
  const el = p.locator(sel).first();
  await el.waitFor({ timeout: 18000 });
  await p.waitForTimeout(1250);
  assert(assets.has("index.html") && assets.size >= 4);
  assert((await el.getAttribute("class")).includes("is-dense-vector"));
  assert.equal(
    await el.locator("iframe").contentFrame().locator("svg rect").count(),
    10001,
  );
  const get = () =>
    el.evaluate((e) => {
      const r = e.getBoundingClientRect();
      return [
        r.x,
        r.y,
        r.width,
        e.offsetWidth,
        e.firstElementChild.offsetWidth,
      ];
    });
  const before = await get();
  const move = async (ctrl, n, delta) => {
    await el.evaluate(
      (e, { ctrl, n, delta }) => {
        const stage = e.closest(".dz-stage");
        for (let i = 0; i < n; ++i)
          stage.dispatchEvent(
            new WheelEvent("wheel", {
              clientX: 530,
              clientY: 457,
              deltaY: delta,
              ctrlKey: ctrl,
              bubbles: true,
              cancelable: true,
            }),
          );
      },
      { ctrl, n, delta },
    );
    await p.waitForTimeout(280);
    return get();
  };
  const a = await move(true, 5, -4);
  const b = await move(true, 5, 4);
  const c = await move(false, 5, 10);
  const d = await move(false, 5, -10);
  assert(Math.abs(a[2] / before[2] - Math.exp(0.2)) < 0.001);
  assert(Math.abs(b[1] - c[1] - 50) < 0.35);
  for (const step of [a, b, c, d])
    assert.deepEqual(step.slice(3), before.slice(3));
  assert(d.every((x, i) => Math.abs(x - before[i]) < 0.35));
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    engine,
    assets.size,
    "local resources, 10000 shapes, stable viewport, 5-step zoom, 50px pan, round trip",
  );
} finally {
  await browser.close();
}
