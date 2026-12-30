import test from 'node:test';
import assert from 'node:assert/strict';
import { combineCurves } from '../src/backend/design/curveBoolean.js';
import {
  nodesPath,
  pathNodes,
  shapeNodes,
} from '../src/backend/design/pathData.js';

const circle = (cx, r = 10) => ({
  subs: shapeNodes('circle', (key) => ({ cx, cy: 0, r })[key]),
});
const box = { subs: pathNodes('M0 -20H20V20H0Z') };
for (const op of ['union', 'subtract', 'intersect', 'exclude']) {
  test(op + ' keeps the cubic segments of a clipped circle', () => {
    const result = combineCurves(op, [circle(0), box]);
    const d = nodesPath(result);
    assert.match(d, /C/);
    assert.ok(result.every((s) => s.closed && s.nodes.length <= 8));
    const xs = result.flatMap((s) => s.nodes.map((n) => n.p[0]));
    assert.equal(Math.round(Math.min(...xs)), op === 'intersect' ? 0 : -10);
    assert.equal(
      Math.round(Math.max(...xs)),
      op === 'intersect' ? 10 : op === 'subtract' ? 0 : 20,
    );
  });
}
test('subtract multiple curved holes, preserve the fill rule and handle empty results', () => {
  const ring = combineCurves('subtract', [
    circle(0),
    circle(-4, 2),
    circle(4, 2),
  ]);
  assert.equal(ring.length, 3);
  const nested = [...circle(0).subs, ...circle(0, 6).subs];
  for (const evenOdd of [true, false]) {
    const result = combineCurves('intersect', [
      { subs: nested, evenOdd },
      circle(0, 3),
    ]);
    assert.equal(result.length, evenOdd ? 0 : 1);
  }
  assert.deepEqual(combineCurves('intersect', [circle(0), circle(50)]), []);
});
