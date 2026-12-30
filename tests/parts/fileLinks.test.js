import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canvasRoute,
  canShowKeptCanvas,
} from '../../src/backend/canvasLinks.js';

test('a direct editor or preview loads current versions, canvas navigation may use the saved listing', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const base = '#canvas/' + id;
  for (const path of ['', base, base + '/chat', base + '/node/' + id])
    assert.equal(canShowKeptCanvas(canvasRoute(path)), true);
  for (const screen of ['view', 'edit', 'design', 'doc', 'video'])
    assert.equal(
      canShowKeptCanvas(canvasRoute(base + '/' + screen + '/' + id)),
      false,
    );
  assert.equal(
    canShowKeptCanvas(canvasRoute(base + '/view/' + id + '/' + id)),
    false,
  );
});
