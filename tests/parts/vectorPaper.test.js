import test from 'node:test';
import assert from 'node:assert/strict';
import { fitWidthMm, paperHint } from '../../src/backend/design/vectorPaper.js';

test('physical hints require a unique explicit unit and the actual aspect ratio', () => {
  const box = { width: 850, height: 550, physical: false };
  assert.deepEqual(paperHint('Card 85×55 mm • front', box), {
    width: 85,
    height: 55,
  });
  assert.deepEqual(paperHint('Card 8,5 x 5,5 cm', box), {
    width: 85,
    height: 55,
  });
  assert.deepEqual(
    paperHint('Shop • 80 x 60 cm', { width: 400, height: 300 }),
    { width: 800, height: 600 },
  );
  for (const name of [
    '600 x 400 px',
    '85x55',
    '84×55mm',
    '85x55 mm / 170x110 mm',
    '   ',
    '0x0cm',
    '1085x55 mm',
    'a 55 x 85 mm',
  ])
    assert.equal(paperHint(name, box), null);
  assert.equal(paperHint('85x55 mm', { ...box, physical: true }), null);
});
test('a width applies to both dimensions and respects the PDF size limit', () => {
  const box = { width: 1, height: 2 };
  assert.deepEqual(fitWidthMm('15,5', box), { width: 15.5, height: 31 });
  assert.deepEqual(fitWidthMm(2540, box), { width: 2540, height: 5080 });
  for (const v of ['', '-1', '0', '2541', '5x8', '1e2', '1.2.3', Infinity])
    assert.equal(fitWidthMm(v, box), null);
});
