import test from 'node:test';
import assert from 'node:assert/strict';
import { macAutomatic } from '../../src/backend/approvals.js';
import { PAID, TOOL_SPECS } from '../../server/mcpCatalog.js';
import { requiresPaidAPI } from '../../src/backend/macBilling.js';
import {
  readEditRoute,
  setEditRoute,
  onEditRoute,
} from '../../src/backend/subscriptionEdit.js';
import { mirrorPalette } from '../../src/backend/vectorColors.js';

test('Automatic honors account limits and refuses missing prices or a changed canvas', () => {
  const pref = { mode: 'api', auto: true, cap: 250, task: 100 };
  const run = (price, changes = {}, name = 'generate', canvas = 'a') =>
    macAutomatic(
      name,
      { canvas_id: canvas, max_cents: price },
      'a',
      { ...pref, ...changes },
      true,
    );
  assert.equal(run(100), true);
  assert.equal(run(100, { mode: 'subscription' }), false);
  assert.equal(run(100, { mode: undefined }), false);
  assert.equal(run(50, {}, 'edit_image_text'), false);
  assert.equal(
    macAutomatic(
      'edit_image',
      { canvas_id: 'a', max_cents: 50, areas: [{ find: 'bag' }] },
      'a',
      pref,
      false,
    ),
    false,
  );
  assert.equal(run(100, { cap: 50 }), false);
  assert.equal(run(101), false);
  assert.equal(run(100, { auto: false }), false);
  assert.equal(run(100, {}, 'edit_image'), true);
  assert.equal(run(100, {}, 'generate', 'b'), false);
  assert.equal(run(1, {}, 'install_skill'), false);
  for (const price of [0, null, -1, Infinity, NaN, 0.5, '1', undefined])
    assert.equal(run(price), false);
});
test('Trash requires the active canvas, permission and the exact affected page count', () => {
  const node = { canvas_id: 'a', node_id: 'b' };
  assert.equal(macAutomatic('remove_node', node, 'a', {}, true), true);
  assert.equal(macAutomatic('remove_node', node, 'a', {}, false), false);
  assert.equal(macAutomatic('remove_node', node, 'c', {}, true), false);
  assert.equal(
    macAutomatic('remove_node', { ...node, forever: true }, 'a', {}, true),
    false,
  );
  const page = { canvas_id: 'a', page: 'Cover', remove: true };
  assert.equal(macAutomatic('update_canvas_page', page, 'a', {}, true), false);
  assert.equal(
    macAutomatic(
      'update_canvas_page',
      { ...page, nodes_to_trash: 3 },
      'a',
      {},
      true,
    ),
    true,
  );
});
test('Reflected paint changes selected regions only, including in an offset design', () => {
  const grid = {
    size: 8,
    ids: new Uint16Array(64),
    left: 1,
    right: 6,
    top: 2,
    bottom: 6,
    entries: ['#449900', '#466ADD', '#da3099', '#000042'].map((color) => ({
      color,
      attr: 'fill',
    })),
    items: new Map(),
  };
  for (let i = 0; i < 4; i++) {
    grid.items.set(i + 1, { count: 4 });
    const n = 1 + (i % 2) * 4 + (i < 2 ? 2 : 5) * 8;
    for (const k of [0, 1, 8, 9]) grid.ids[n + k] = i + 1;
  }
  const match = (ids, vertical = false) =>
    mirrorPalette(grid, new Set(ids), vertical);
  assert.deepEqual(match([2]), { 1: '#449900' });
  assert.deepEqual(match([1, 3]), { 0: '#466ADD', 2: '#000042' });
  assert.deepEqual(match([1], true), { 0: '#da3099' });
  assert.equal(match([1, 2]), null);
  grid.entries[1].attr = 'stroke';
  assert.equal(match([1]), null);
  grid.entries[1].attr = 'fill';
  grid.ids[21] = 0;
  assert.equal(match([1]), null);
});

test('Subscription tools exclude priced calls, including provider helpers and mixed edits', () => {
  const paid = TOOL_SPECS.filter((t) => t.annotations === PAID);
  assert.ok(paid.length >= 10);
  for (const tool of paid)
    assert.equal(requiresPaidAPI(tool.name), true, tool.name);
  assert.equal(requiresPaidAPI('split_gear'), true);
  assert.equal(requiresPaidAPI('update_node', { max_cents: 1 }), true);
  assert.equal(requiresPaidAPI('edit_video', { max_cents: 0 }), false);
  for (const name of [
    'list_canvases',
    'get_canvas',
    'create_canvas',
    'remove_node',
    'create_vector',
    'codex_image',
  ])
    assert.equal(requiresPaidAPI(name), false, name);
});

test('The Mac selector persists both strings and refreshes only the relevant windows', () => {
  const keys = ['window', 'localStorage'];
  const old = keys.map((k) => Object.getOwnPropertyDescriptor(globalThis, k));
  const values = new Map();
  try {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: new EventTarget(),
    });
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => values.get(k),
        setItem: (k, v) => values.set(k, v),
      },
    });
    const seen = [];
    const off = onEditRoute(() => seen.push(readEditRoute()));
    assert.equal(readEditRoute(), 'subscription');
    setEditRoute('api');
    assert.equal(values.get('fil.editRoute'), 'api');
    setEditRoute('subscription');
    assert.equal(values.get('fil.editRoute'), 'subscription');
    setEditRoute(true);
    setEditRoute(undefined);
    const storage = (key) =>
      window.dispatchEvent(Object.assign(new Event('storage'), { key }));
    storage('unrelated');
    values.set('fil.editRoute', 'api');
    storage('fil.editRoute');
    values.clear();
    storage(null);
    off();
    setEditRoute('api');
    storage('fil.editRoute');
    assert.deepEqual(seen, ['api', 'subscription', 'api', 'subscription']);
  } finally {
    keys.forEach((key, i) => {
      if (old[i]) Object.defineProperty(globalThis, key, old[i]);
      else delete globalThis[key];
    });
  }
});
