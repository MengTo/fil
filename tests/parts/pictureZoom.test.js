import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FITTED,
  ZOOM_MOST,
  keepView,
  zoomView,
} from '../../src/backend/imageTools.js';

for (const [width, height] of [
  [1150, 570],
  [380, 780],
  [670, 670],
]) {
  test(
    'Pointer stays over the same vector point at ' + width + ' by ' + height,
    () => {
      const stage = [width, height];
      const side = Math.min(...stage),
        fit = [side, side];
      for (const at of [
        [-side * 0.16, -side * 0.1],
        [side * 0.48, side * 0.4],
        [0, 0],
      ]) {
        let v = FITTED;
        for (let i = 0; i < 16; i++) {
          v = zoomView(v, Math.exp(0.24), at, fit, stage);
          assert(Math.abs(v.x + at[0] * v.z - at[0]) < 1e-8);
          assert(Math.abs(v.y + at[1] * v.z - at[1]) < 1e-8);
        }
        assert.equal(v.z, ZOOM_MOST);
        assert.deepEqual(zoomView(v, 0.01, at, fit, stage), FITTED);
      }
    },
  );
}
test('A dragged view stays within the picture and Fit always centers it', () => {
  const fit = [200, 500],
    stage = [950, 500];
  const moved = keepView({ z: 2, x: 1e6, y: -1e6 }, fit, stage);
  assert(moved.x > 0 && moved.x <= 100);
  assert(moved.y < 0 && moved.y >= -330);
  assert.deepEqual(keepView({ ...moved, z: 1 }, fit, stage), FITTED);
});
