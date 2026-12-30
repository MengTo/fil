import test from 'node:test';
import assert from 'node:assert/strict';
import {
  describePalette,
  family,
  planColors,
} from '../../src/backend/vectorColors.js';
import {
  parseColor,
  rgbToHsl,
  toHex,
  hslToRgb,
} from '../../src/backend/design/cssValues.js';

const change = (source, target = '#2D88DC', shades = true) => ({
  source,
  target,
  shades,
});
const plan = (palette, ...edits) => planColors(palette, { edits });

test('families cover the hue wheel and repeated fills map uniformly', () => {
  const names = new Set();
  for (let h = 0; h < 360; h++) {
    const swatches = [0.35, 0.5, 0.65].map(
      (l) => '#' + toHex(hslToRgb(h, 1, l)),
    );
    const [a, b, c] = swatches,
      source = family(b);
    names.add(source);
    const palette = { 2: a, 3: b, 4: c, 12: b, 13: '#222222' };
    const out = plan(palette, change(source, '#887766'));
    assert.equal(out[12], out[3]);
    assert.equal(out[13], undefined);
    for (const [id, value] of Object.entries(palette))
      assert.equal(id in out, family(value) === source);
    const levels = [2, 3, 4]
      .filter((i) => out[i])
      .map((i) => rgbToHsl(parseColor(out[i])).l);
    assert.deepEqual(
      levels,
      [...levels].sort((a, b) => a - b),
    );
  }
  assert(names.size >= 10);
});

test('muted, neutral and neighboring colors stay out of saturated families', () => {
  const palette = [
    '#FF6935',
    '#F44923',
    '#FF9650',
    '#9D302B',
    '#F6C9A1',
    '#151B35',
    '#FFF2DA',
    '#2DD4BF',
  ];
  assert.deepEqual(Object.keys(plan(palette, change('orange'))), [
    '0',
    '1',
    '2',
  ]);
  const grays = [
    '#000000',
    '#121212',
    '#404040',
    '#999999',
    '#FFFFFF',
    '#00CC33',
  ];
  assert.deepEqual(plan(grays, change('gray', '#9999AA', false)), {
    2: '#9999AA',
    3: '#9999AA',
  });
});

test('a two-family edit includes crimson across the hue seam and preserves pink', () => {
  const palette = [
    '#AE1330',
    '#FFDA36',
    '#006ED1',
    '#E82424',
    '#FFD400',
    '#313131',
    '#DB2777',
    '#FF69B4',
    '#DC143C',
    '#EE3399',
  ];
  const result = plan(
    palette,
    change('red', '#974CE5', false),
    change('yellow', '#00665B', false),
  );
  assert.deepEqual(result, {
    0: '#974CE5',
    1: '#00665B',
    3: '#974CE5',
    4: '#00665B',
    8: '#974CE5',
  });
});

test('exact source, multiple simultaneous targets, flat and marked selections', () => {
  const palette = { 1: '#66CC11', 8: '#cc1133', 9: '#cc1133' };
  assert.deepEqual(
    plan(palette, change('#66CC11', '#CC1133'), change('red', '#66CC11')),
    { 1: '#CC1133', 8: '#66CC11', 9: '#66CC11' },
  );
  assert.deepEqual(plan({ 8: '#cc1133' }, change('all', '#ABCDEF')), {
    8: '#ABCDEF',
  });
  assert.deepEqual(describePalette(palette), {
    green: ['#66CC11'],
    red: ['#CC1133'],
  });
});

test('a malformed, missing, overlapping or no-op replacement never applies a subset', () => {
  const palette = ['#0011EE', '#DD4433'];
  for (const entry of [
    change('green'),
    change('#0000FF'),
    change('constructor'),
    change('red', 'url(x)'),
    change('red', '#ED4433', 1),
    null,
    {},
  ]) {
    assert.throws(() => plan(palette, change('blue'), entry));
  }
  assert.throws(() => plan(palette, change('all'), change('blue')));
  assert.throws(() => plan(palette, change('blue', palette[0])));
  assert.throws(() => planColors(palette, { edits: [] }));
  assert.deepEqual(palette, ['#0011EE', '#DD4433']);
});

test('A direct location affects only the named occurrence of a repeated color', () => {
  const palette = { 0: '#2578DE', 1: '#67AD63', 2: '#2578DE', 3: '#2578DE' };
  const edit = { edits: [change('#2578DE', '#994AC0', false)] };
  assert.deepEqual(planColors(palette, { ...edit, parts: [3] }), {
    2: '#994AC0',
  });
  assert.deepEqual(planColors(palette, edit), {
    0: '#994AC0',
    2: '#994AC0',
    3: '#994AC0',
  });
  assert.deepEqual(
    planColors(palette, {
      edits: [change('all', '#D4A300', false)],
      parts: [1, 4],
    }),
    { 0: '#D4A300', 3: '#D4A300' },
  );
});

test('Invalid, stale and out-of-scope locations do not expand to the full palette', () => {
  const palette = { 0: '#FE56AA', 2: '#007DC2' };
  for (const parts of [
    [],
    [0],
    [1, 1],
    [1, 2],
    ['1'],
    [1.2],
    null,
    {},
    [65],
    [3],
  ]) {
    assert.throws(() =>
      planColors(palette, {
        edits: [change('#FE56AA', '#E3AB1F', false)],
        parts,
      }),
    );
  }
});
