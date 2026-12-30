import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseShader,
  resolveShader,
  formatShader,
  shaderFallback,
} from '../src/backend/shaders.js';
import { receivePen, receiveVector } from '../server/local/pen.js';
const origin = 'http://127.0.0.1:4748';
test('Local mesh points round trip and invalid points stay out', () => {
  const points = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  const s = resolveShader(formatShader('mesh', { points }));
  assert.deepEqual(s.points, points);
  assert.match(shaderFallback(s.colors, s.points), /10% 20%/);
  assert.equal(parseShader('mesh; points: 2 3').own.points, undefined);
  assert.equal(
    parseShader('mesh; points: 0 0 1 1 0 0 1 2').own.points,
    undefined,
  );
});
test('Pen and physical SVG endpoints reject foreign origins', async () => {
  for (const route of [receivePen, receiveVector])
    assert.equal(
      (
        await route(
          new Request(origin, {
            method: 'POST',
            headers: { origin: 'https://example.com' },
          }),
          origin,
        )
      ).status,
      403,
    );
});
test('Vector PDF rejects linked images', async () => {
  const r = await receiveVector(
    new Request(origin, {
      method: 'POST',
      headers: { origin, 'Content-type': 'application/json' },
      body: JSON.stringify({
        svg: '<svg><image href="file:///not-allowed"/></svg>',
        width: 100,
        height: 100,
      }),
    }),
    origin,
  );
  assert.equal(r.status, 422);
});
import { editGrid, drawGrid } from '../src/backend/meshGrid.js';
test('Insert and remove a mesh line, keep originals, roundtrip colours and dimensions', () => {
  const s = resolveShader('mesh; points: 0 0 1 0 0 1 1 1');
  const wide = editGrid(s, 0, 0, true),
    both = editGrid(wide, 1, 1, true);
  assert.deepEqual(both.grid, [3, 3]);
  assert.deepEqual(both.points.slice(8, 10), [0.5, 0.5]);
  both.colors[4] = '#00ff00';
  const result = resolveShader(formatShader('mesh', both));
  assert.deepEqual(result.colors, both.colors);
  assert.deepEqual(
    editGrid(editGrid(result, 1, 4, false), 0, 1, false).points,
    s.points,
  );
  assert.equal(
    resolveShader('mesh; grid: 3 2; points: 0 0 1 0 0 1 1 1').points,
    undefined,
  );
  const ctx = {
    canvas: { width: 91, height: 91 },
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(im) {
      this.data = im.data;
    },
  };
  drawGrid(
    ctx,
    result.grid,
    result.points,
    result.colors.map((c, i) => (i === 4 ? [0, 1, 0] : [1, 0, 0])),
    0,
  );
  assert.deepEqual([...ctx.data.slice(4140 * 4, 4141 * 4)], [0, 255, 0, 255]);
  assert.ok(ctx.data.every((v, i) => i % 4 !== 3 || v === 255));
});
import { withDom } from '../server/siteDom.js';
import {
  syncPage,
  instanceMarkup,
  mainsOf,
} from '../src/backend/design/components.js';
import { buildSystem } from '../src/backend/designSystem.js';
test('Updating a Pen card and nested button keeps the local label and both version markers', () => {
  withDom();
  const comp = (key, markup) => ({ key, name: key, markup, css: '' });
  const button = comp(
    'button',
    '<div class="fc-button" data-fil-component="button" data-pen-id="button"><span data-fil-part="label">Default</span></div>',
  );
  const child =
    '<div class="fc-button" data-fil-component="button" data-pen-id="b1" data-pen-ref="button"><span data-fil-part="label">Default</span></div>';
  const card = comp(
    'card',
    '<div class="fc-card" data-fil-component="card" data-pen-id="card">' +
      child +
      '</div>',
  );
  const sys = buildSystem({ components: [card, button] });
  const [a, b] = mainsOf(sys);
  const instance = instanceMarkup(a)
    .replace('data-pen-id="card"', 'data-pen-ref="card" data-pen-id="c1"')
    .replace(
      child,
      instanceMarkup(b)
        .replace(
          'data-pen-id="button"',
          'data-pen-id="b1" data-pen-ref="button"',
        )
        .replace('>Default<', ' data-fil-o="text">Mine<'),
    );
  const html =
    '<!doctype html><html><head></head><body>' + instance + '</body></html>';
  const changed = sys
    .replace('class="fc-card"', 'class="fc-card" title="Card"')
    .replace('data-pen-id="button"', 'data-pen-id="button" title="New button"');
  const after = syncPage(html, changed, 'test');
  assert.match(after, /title="New button"/);
  assert.match(after, />Mine</);
  assert.equal(after.match(/data-fil-ch=/g)?.length, 2);
  assert.equal(syncPage(after, changed, 'test'), after);
});

import { physicalSize } from '../src/backend/design/physicalSvg.js';
test('the SVG editor keeps physical dimensions, falls back to CSS px and rejects bad boxes', () => {
  const size = (width, height, viewBox) =>
    physicalSize({ getAttribute: (key) => ({ width, height, viewBox })[key] });
  assert.deepEqual(size('85mm', '55mm', '0 0 850 550'), {
    width: 85,
    height: 55,
    physical: true,
  });
  assert.deepEqual(size('80cm', '600mm'), {
    width: 800,
    height: 600,
    physical: true,
  });
  assert.deepEqual(size('2in', null, '0 0 2 1'), {
    width: 50.8,
    height: 25.4,
    physical: true,
  });
  assert.deepEqual(size('96px', '96', '0 0 3 2'), {
    width: 25.4,
    height: 25.4,
    physical: false,
  });
  assert.equal(size(null, '100%', '0 0 foo 12'), null);
  assert.equal(size('7000mm', '7000mm'), null);
});
import { meshControls } from '../src/backend/meshGrid.js';
test('four independent Bézier controls survive edits, line insertion, and serialization', () => {
  const points = [
    0, 0, 0.5, 0, 1, 0, 0, 0.5, 0.5, 0.5, 1, 0.5, 0, 1, 0.5, 1, 1, 1,
  ];
  const colors = Array(9).fill('#3273dd');
  const handles = [
    4, 0, -0.2, 0.1, 4, 1, 0.2, -0.12, 4, 2, 0.07, -0.19, 4, 3, -0.08, 0.2,
  ];
  const s = resolveShader(
    formatShader('mesh', { grid: [3, 3], points, colors, handles }),
  );
  assert.deepEqual(s.handles, handles);
  for (const axis of [0, 1]) {
    const split = editGrid(s, axis, 4, true);
    const old = meshControls(s.grid, s.points, s.handles),
      next = meshControls(split.grid, split.points, split.handles);
    const id = axis ? 4 : 5,
      step = axis ? 3 : 1;
    function bezier(m, i, k, t) {
      const ps = [
        m.point(i),
        m.control(i, axis * 2 + 1),
        m.control(i + k, axis * 2),
        m.point(i + k),
      ];
      while (ps.length > 1) {
        for (let j = 0; j < ps.length - 1; j++)
          ps[j] = ps[j].map((x, z) => x * (1 - t) + ps[j + 1][z] * t);
        ps.pop();
      }
      return ps[0];
    }
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        p = bezier(old, 4, axis ? 3 : 1, t),
        q = bezier(
          next,
          t < 0.5 ? id : id + step,
          step,
          t < 0.5 ? 2 * t : 2 * t - 1,
        );
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-10);
    }
    assert.deepEqual(
      next.offset(id, axis ? 0 : 3),
      old.offset(4, axis ? 0 : 3),
    );
  }
  for (const invalid of [
    [2, 0, 1],
    [4, 0, 0, 0, 4, 0, 1, 1],
    [9, 0, 0, 0],
    [4, 1, -Infinity, 0],
    [8, 4, 0, 0],
    [1, 0.5, 0, 0],
    [-1, 0, 0, 0],
  ]) {
    assert.equal(
      resolveShader(formatShader('mesh', { ...s, handles: invalid })).handles,
      undefined,
    );
  }
  const ctx = {
    canvas: { width: 160, height: 128 },
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(im) {
      this.data = im.data;
    },
  };
  const rgb = colors.map((c, i) => (i === 4 ? [0, 1, 0] : [1, 0, 0]));
  drawGrid(ctx, s.grid, points, rgb, 0);
  const orig = ctx.data;
  drawGrid(ctx, s.grid, points, rgb, 0, handles);
  const changed = ctx.data;
  assert.ok(orig.filter((v, k) => Math.abs(v - changed[k]) > 2).length > 700);
  assert.ok(changed.every((v, k) => k % 4 !== 3 || v === 255));
  drawGrid(ctx, s.grid, points, rgb, 0, [4, 1, 0, 0]);
  assert.notDeepEqual(ctx.data, orig);
});
