import test from 'node:test';
import assert from 'node:assert/strict';
import { receivePen } from '../server/local/pen.js';
import { matchResources } from '../src/backend/penResources.js';
const origin = 'http://127.0.0.1:4748';
test('companion files must match unambiguously; a chosen folder is path-specific', () => {
  const a = { name: 'a.png', webkitRelativePath: 'New/sub/a.png' },
    b = { name: 'a.png', webkitRelativePath: 'New/other/a.png' };
  const img = { path: 'sub/a.png' };
  assert.equal(matchResources([img], [a, b]).get('sub/a.png'), a);
  assert.equal(matchResources([img], [b]).size, 0);
  assert.equal(
    matchResources([img], [{ name: 'a.png' }, { name: 'a.png' }], {
      loose: true,
    }).size,
    0,
  );
  assert.equal(
    matchResources([img, { path: 'other/a.png' }], [{ name: 'a.png' }], {
      loose: true,
    }).size,
    0,
  );
  assert.equal(
    matchResources([img], [{ name: 'a.png' }], { loose: true }).size,
    1,
  );
});
test('local Pen endpoint accepts selected images and rejects traversal and wrong origins', async () => {
  const file = JSON.stringify({
    version: '2.28',
    children: [
      {
        id: 'p',
        type: 'page',
        children: [
          {
            id: 'r',
            type: 'rectangle',
            width: 200,
            height: 200,
            fill: { type: 'image', url: 'photos/icon.png' },
          },
        ],
      },
    ],
  });
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  const response = async (path, from = origin) => {
    const data = new FormData();
    data.set('document', new Blob([file]), 'design.pen');
    if (path)
      data.set(
        'file-' + encodeURIComponent(path),
        new Blob([png]),
        'companion',
      );
    return await receivePen(
      new Request(origin + '/api/pen-import', {
        method: 'POST',
        headers: { origin: from },
        body: data,
      }),
      origin,
    );
  };
  assert.equal(
    (await response('photos/icon.png', 'http://example.org')).status,
    403,
  );
  assert.equal((await response('../other/icon.png')).status, 422);
  const review = await (await response()).json();
  assert.equal(review.report.resources[0].path, 'photos/icon.png');
  const result = await (await response('photos/icon.png')).json();
  assert.equal(result.report.images, 1);
  assert.equal(Object.keys(result.pictures).length, 1);
  assert.match(result.pages[0].data, /facet:pen-picture/);
});

test('selected parent tree resolves sibling resources in scope, preserving collisions', () => {
  const x = { name: 'a.png', webkitRelativePath: 'Client/images/a.png' };
  const y = { name: 'a.png', webkitRelativePath: 'Client/layout/images/a.png' };
  const dep = { path: 'safe-1.png', relative: '../images/a.png' };
  const local = { path: 'images/a.png' };
  const site = { path: 'safe-2.png', remote: 'example.org/a.png' };
  const origin = { base: 'layout' };
  const found = matchResources([dep, local, site], [x, y], origin);
  assert.equal(found.size, 2);
  assert.equal(found.get(dep.path), x);
  assert.equal(found.get(local.path), y);
  assert.equal(matchResources([dep], [x, y], {}).size, 0);
  assert.equal(
    matchResources([dep, local], [{ name: 'a.png' }], { loose: true }).size,
    0,
  );
  assert.equal(
    matchResources([dep], [{ name: 'a.png' }], { loose: true }).size,
    1,
  );
  assert.equal(
    matchResources([site], [{ name: 'safe-2.png' }], { loose: true }).size,
    0,
  );
  assert.equal(
    matchResources(
      [{ path: 'safe3.png', relative: '../../images/a.png' }],
      [x],
      origin,
    ).size,
    0,
  );
});
