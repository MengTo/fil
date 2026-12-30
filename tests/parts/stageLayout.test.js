import test from 'node:test';
import assert from 'node:assert/strict';
import {
  layoutParts,
  layoutSite,
  frameAt,
  rowView,
  frameView,
  revealView,
  fitView,
  frameResize,
  PART_GAP,
  COL_GAP,
  ROW_GAP,
  SIDE_GAP,
  FRAME_MIN,
  FRAME_MAX,
} from '../../src/backend/design/stageLayout.js';

const at = (out, key) => out.parts.find((p) => p.key === key);

test('a site page’s parts: system and data beside it, components under it', () => {
  const out = layoutParts({
    fw: 1440,
    fh: 900,
    parts: [
      { key: 'sys', kind: 'system', w: 680, h: 510 },
      { key: 'data:a', kind: 'data', w: 840, h: 300 },
      { key: 'comp:nav', kind: 'comp', w: 1440, h: 70 },
      { key: 'comp:card', kind: 'comp', w: 430, h: 100 },
      { key: 'comp:btn', kind: 'comp', w: 160, h: 48 },
    ],
  });
  assert.deepEqual([at(out, 'sys').x, at(out, 'sys').y], [1440 + PART_GAP, 0]);
  assert.deepEqual(
    [at(out, 'data:a').x, at(out, 'data:a').y],
    [1440 + PART_GAP, 510 + PART_GAP],
  );
  assert.deepEqual(
    [at(out, 'comp:nav').x, at(out, 'comp:nav').y],
    [0, 900 + PART_GAP],
  );
  const row2 = 900 + PART_GAP + 70 + PART_GAP;
  assert.deepEqual([at(out, 'comp:card').x, at(out, 'comp:card').y], [0, row2]);
  assert.deepEqual(
    [at(out, 'comp:btn').x, at(out, 'comp:btn').y],
    [430 + PART_GAP, row2],
  );
  assert.deepEqual(out.box, [0, 0, 1440 + PART_GAP + 840, row2 + 100]);
});

test('a component wider than the page starts under the column', () => {
  const out = layoutParts({
    fw: 390,
    fh: 844,
    parts: [
      { key: 'sys', kind: 'system', w: 680, h: 510 },
      { key: 'data', kind: 'data', w: 840, h: 600 },
      { key: 'comp:wide', kind: 'comp', w: 1200, h: 70 },
    ],
  });
  assert.equal(at(out, 'comp:wide').y, 510 + PART_GAP + 600 + PART_GAP);
});

test('no parts: the box is the frame', () => {
  assert.deepEqual(layoutParts({ fw: 390, fh: 844 }), {
    parts: [],
    box: [0, 0, 390, 844],
  });
});

test('nothing overlaps, at any frame size', () => {
  for (const [fw, fh] of [
    [1440, 900],
    [810, 1080],
    [390, 844],
    [300, 300],
  ]) {
    const { parts } = layoutParts({
      fw,
      fh,
      parts: [
        { key: 's', kind: 'system', w: 680, h: 510 },
        { key: 'd', kind: 'data', w: 840, h: 900 },
        { key: 'c1', kind: 'comp', w: Math.min(fw, 1440), h: 70 },
        { key: 'c2', kind: 'comp', w: 200, h: 90 },
        { key: 'c3', kind: 'comp', w: 260, h: 40 },
        { key: 'c4', kind: 'comp', w: 1440, h: 60 },
      ],
    });
    const boxes = [[0, 0, fw, fh], ...parts.map((p) => [p.x, p.y, p.w, p.h])];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const apart =
          a[0] + a[2] <= b[0] ||
          b[0] + b[2] <= a[0] ||
          a[1] + a[3] <= b[1] ||
          b[1] + b[3] <= a[1];
        assert.ok(
          apart,
          `${fw}: ${JSON.stringify(a)} and ${JSON.stringify(b)} overlap`,
        );
      }
  }
});

test('fitView: the frame alone opens as it always has', () => {
  const v = fitView([900, 800], [0, 0, 1440, 900]);
  assert.equal(v.z, (900 - 80) / 1440);
  assert.equal(v.x, Math.round((900 - 1440 * v.z) / 2));
  assert.equal(v.y, Math.round(Math.max(60, (800 - 900 * v.z) / 2)));
  assert.equal(fitView([2000, 2000], [0, 0, 390, 844]).z, 1);
});

test('fitView: the whole box shows', () => {
  const box = [0, 0, 2440, 1400];
  const v = fitView([900, 800], box);
  assert.ok(v.x >= 40 - 0.5 && v.x + box[2] * v.z <= 900 - 40 + 0.5);
  assert.ok(v.y >= 60 && v.y + box[3] * v.z <= 800 - 40 + 0.5);
});

test('frameResize: right and bottom edges, the top left stays', () => {
  assert.deepEqual(frameResize({ w0: 1440, h0: 900, handle: 'e', dx: -240 }), {
    w: 1200,
    h: 900,
    ox: 0,
    oy: 0,
  });
  assert.deepEqual(frameResize({ w0: 1440, h0: 900, handle: 's', dy: 100 }), {
    w: 1440,
    h: 1000,
    ox: 0,
    oy: 0,
  });
  assert.deepEqual(
    frameResize({ w0: 1440, h0: 900, handle: 'se', dx: 10, dy: -20 }),
    { w: 1450, h: 880, ox: 0, oy: 0 },
  );
});

test('frameResize: left and top edges move, the opposite ones stay', () => {
  const r = frameResize({ w0: 1440, h0: 900, handle: 'nw', dx: 100, dy: 50 });
  assert.deepEqual(r, { w: 1340, h: 850, ox: 100, oy: 50 });
  assert.equal(r.ox + r.w, 1440);
  assert.equal(r.oy + r.h, 900);
});

test('frameResize: ⌥ from the centre, ⇧ keeps the shape', () => {
  assert.deepEqual(
    frameResize({ w0: 1000, h0: 800, handle: 'e', dx: 50, alt: true }),
    { w: 1100, h: 800, ox: -50, oy: 0 },
  );
  const s = frameResize({
    w0: 1000,
    h0: 500,
    handle: 'se',
    dx: 200,
    dy: 10,
    shift: true,
  });
  assert.deepEqual([s.w, s.h], [1200, 600]);
  const e = frameResize({
    w0: 1000,
    h0: 500,
    handle: 'e',
    dx: -500,
    shift: true,
  });
  assert.deepEqual([e.w, e.h], [500, 250]);
  const w = frameResize({
    w0: 1000,
    h0: 500,
    handle: 'w',
    dx: 200,
    shift: true,
  });
  assert.deepEqual([w.w, w.h, w.ox, w.oy], [800, 400, 200, 0]);
});

test('frameResize: within its limits, and the width snaps to a breakpoint', () => {
  const small = frameResize({
    w0: 400,
    h0: 400,
    handle: 'nw',
    dx: 1000,
    dy: 1000,
  });
  assert.deepEqual([small.w, small.h], FRAME_MIN);
  assert.equal(small.ox + small.w, 400);
  const big = frameResize({
    w0: 2000,
    h0: 3000,
    handle: 'se',
    dx: 5000,
    dy: 5000,
  });
  assert.deepEqual([big.w, big.h], FRAME_MAX);
  assert.equal(
    frameResize({
      w0: 1440,
      h0: 900,
      handle: 'e',
      dx: -626,
      widths: [1440, 810, 390],
      within: 10,
    }).w,
    810,
  );
  assert.equal(
    frameResize({
      w0: 1440,
      h0: 900,
      handle: 'e',
      dx: -600,
      widths: [1440, 810, 390],
      within: 10,
    }).w,
    840,
  );
});

const bps = (h) => [
  { bp: 'base', w: 1440, h: h[0] },
  { bp: 'tablet', w: 810, h: h[1] },
  { bp: 'phone', w: 390, h: h[2] },
];

test('layoutSite: each page a row of its breakpoints, top-aligned, rows under the tallest', () => {
  const out = layoutSite({
    rows: [
      { key: 'home', frames: bps([2000, 2600, 4100]) },
      { key: 'about', frames: bps([900, 1100, 1700]) },
    ],
  });
  const f = (key, bp) => out.frames.find((x) => x.key === key && x.bp === bp);
  assert.deepEqual(
    [f('home', 'base').x, f('home', 'tablet').x, f('home', 'phone').x],
    [0, 1440 + COL_GAP, 1440 + 810 + COL_GAP * 2],
  );
  assert.deepEqual(
    [f('home', 'base').y, f('home', 'tablet').y, f('home', 'phone').y],
    [0, 0, 0],
  );
  assert.equal(f('about', 'base').y, 4100 + ROW_GAP);
  assert.equal(f('about', 'phone').x, f('home', 'phone').x);
  assert.deepEqual(out.rows[1], {
    key: 'about',
    y: 4100 + ROW_GAP,
    h: 1700,
    x0: 0,
    x1: 1440 + 810 + 390 + COL_GAP * 2,
  });
  assert.deepEqual(out.box, [
    0,
    0,
    1440 + 810 + 390 + COL_GAP * 2,
    4100 + ROW_GAP + 1700,
  ]);
  for (const a of out.frames)
    for (const b of out.frames)
      if (a !== b)
        assert.ok(
          a.x + a.w <= b.x ||
            b.x + b.w <= a.x ||
            a.y + a.h <= b.y ||
            b.y + b.h <= a.y,
          `${a.key}/${a.bp} and ${b.key}/${b.bp}`,
        );
});

test('layoutSite: a frame made wider moves the columns after it, in every row', () => {
  const out = layoutSite({
    rows: [
      {
        key: 'a',
        frames: [
          { bp: 'base', w: 1600, h: 900 },
          ...bps([0, 900, 900]).slice(1),
        ],
      },
      { key: 'b', frames: bps([900, 900, 900]) },
    ],
  });
  const xs = (key) => out.frames.filter((x) => x.key === key).map((x) => x.x);
  assert.deepEqual(xs('a'), [0, 1600 + COL_GAP, 1600 + 810 + COL_GAP * 2]);
  assert.deepEqual(xs('b'), xs('a'));
});

test('layoutSite: the site’s parts in a column left of the pages, right-aligned', () => {
  const out = layoutSite({
    rows: [{ key: 'home', frames: bps([900, 1080, 844]) }],
    parts: [
      { key: 'sys', kind: 'system', w: 680, h: 510 },
      { key: 'data:a', kind: 'data', w: 840, h: 300 },
      { key: 'comp:nav', kind: 'comp', w: 1440, h: 70 },
    ],
  });
  const p = (k) => out.parts.find((x) => x.key === k);
  for (const k of ['sys', 'data:a', 'comp:nav'])
    assert.equal(p(k).x + p(k).w, -SIDE_GAP);
  assert.deepEqual(
    [p('sys').y, p('data:a').y, p('comp:nav').y],
    [0, 510 + PART_GAP, 510 + PART_GAP + 300 + PART_GAP],
  );
  assert.equal(out.box[0], -SIDE_GAP - 1440);
  assert.equal(out.frames[0].x, 0);
  assert.deepEqual(
    layoutSite({ parts: [{ key: 's', kind: 'system', w: 10, h: 10 }] }).frames,
    [],
  );
});

test('frameAt: the frame under a world point', () => {
  const { frames } = layoutSite({
    rows: [{ key: 'a', frames: bps([900, 900, 900]) }],
  });
  assert.equal(frameAt(frames, [100, 100]).bp, 'base');
  assert.equal(frameAt(frames, [1440 + COL_GAP + 5, 10]).bp, 'tablet');
  assert.equal(frameAt(frames, [1440 + 10, 10]), null);
  assert.equal(frameAt(frames, [10, 950]), null);
});

test('rowView: a page opens as wide as the stage, from its top, never past 100%', () => {
  const row = { y: 1220, h: 4000, x0: 0, x1: 2880 };
  const v = rowView([860, 760], row, { pad: 40, top: 28 });
  assert.equal(v.z, (860 - 80) / 2880);
  assert.equal(v.x, Math.round((860 - 2880 * v.z) / 2));
  assert.equal(Math.round(v.y + row.y * v.z), 68);
  assert.equal(rowView([4000, 2000], row).z, 1);
});

test('frameView: a size picked fills the stage, never past 100%, from its top', () => {
  const { frames } = layoutSite({
    rows: [
      {
        key: 'home',
        frames: [
          { bp: 'desktop', w: 1440, h: 900 },
          { bp: 'tablet', w: 810, h: 1100 },
          { bp: 'phone', w: 390, h: 4000 },
        ],
      },
    ],
  });
  const at = (bp) => frames.find((f) => f.bp === bp);
  const phone = at('phone');
  const v = frameView([1000, 800], phone, { pad: 40, top: 28 });
  assert.equal(v.z, 1);
  assert.equal(v.x + phone.x * v.z, (1000 - 390) / 2);
  assert.equal(v.y + phone.y * v.z, 68);
  const d = frameView([1000, 800], at('desktop'), { pad: 40, top: 28 });
  assert.equal(d.z, 920 / 1440);
  assert.equal(d.x + at('desktop').x * d.z, 40);
});

test('rowView: the site’s parts are in view whole or not at all', () => {
  const row = { y: 0, h: 3000, x0: 0, x1: 2880 };
  const plain = rowView([392, 700], row, { pad: 40, top: 28 });
  assert.ok(plain.x + -320 * plain.z > 0);
  const v = rowView([392, 700], row, { pad: 40, top: 28, side: [-700, -320] });
  assert.equal(v.z, plain.z);
  assert.ok(v.x + -320 * v.z <= 0);
  assert.ok(v.x > 0);
  const wide = rowView([1200, 700], row, {
    pad: 40,
    top: 28,
    side: [-700, -320],
  });
  assert.deepEqual(wide, rowView([1200, 700], row, { pad: 40, top: 28 }));
});

test('revealView: the least move that shows a box, or none', () => {
  const view = { z: 0.5, x: 0, y: 0 };
  assert.equal(revealView(view, [800, 600], [100, 100, 200, 200]), view);
  const down = revealView(view, [800, 600], [100, 2000, 200, 100], 48);
  assert.deepEqual(down, { z: 0.5, x: 0, y: 600 - 48 - 1050 });
  const tall = revealView(view, [800, 600], [100, 2000, 200, 4000], 48);
  assert.equal(tall.y + 2000 * 0.5, 48);
});

test('Imported artboards fit their own previews even beside a wide poster', () => {
  const row = (key, w, artboard = true) => ({
    key, artboard, frames: [
      { bp: 'base', w, h: 500 },
      { bp: 'phone', w: Math.min(w, 390), h: 300 },
    ],
  });
  const result = layoutSite({
    rows: [row('poster', 10991), row('site', 1440), row('component', 265),
      row('a', 1000, false), row('b', 1300, false)],
    colGap: 80,
  });
  assert.deepEqual(result.rows.map((r) => r.x1), [11461, 1910, 610, 1770, 1770]);
  assert.deepEqual(result.frames.filter(f => f.bp === 'phone').map(f => f.x),
    [11071, 1520, 345, 1380, 1380]);
  assert.equal(result.box[2], 11461);
  for (const r of result.rows) {
    const view = rowView([860, 710], r, { pad: 40, top: 28, min: 0.05 });
    assert.ok(view.x + r.x1 * view.z <= 821);
    assert.ok(Math.abs(view.y + r.y * view.z - 68) <= 0.51);
  }
});
