import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { mkdir, mkdtemp, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { publicIp, linkUrl } from '../server/fetchLink.js';

/* What keeps Fil to the person at this computer (server/local/app.js), asked
   over a real connection as another page or program would. */

let fil;
let server;
let dir;
let port;
/** Asks over the network: { status, headers, text }. */
const ask = (path, { method = 'GET', headers = {}, body } = {}) =>
  new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        path,
        method,
        headers: { host: `127.0.0.1:${port}`, ...headers },
      },
      (res) => {
        const parts = [];
        res.on('data', (d) => parts.push(d));
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            text: Buffer.concat(parts).toString('utf8'),
          }),
        );
      },
    );
    req.on('error', reject);
    req.end(body);
  });
const own = () => ({
  origin: `http://127.0.0.1:${port}`,
  'sec-fetch-site': 'same-origin',
  'content-type': 'application/json',
});
const session = async () =>
  JSON.parse(
    (
      await ask('/auth/v1/local', {
        method: 'POST',
        headers: own(),
        body: '{}',
      })
    ).text,
  ).access_token;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'fil-test-'));
  server = createServer((req, res) =>
    fil.handle(req, res, () => res.writeHead(404).end()),
  );
  server.on(
    'upgrade',
    (req, socket, head) => fil.upgrade(req, socket, head) || socket.destroy(),
  );
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  port = server.address().port;
  const { openFil } = await import('../server/local/app.js');
  fil = await openFil({ origin: `http://127.0.0.1:${port}`, dir, env: null });
});
after(async () => {
  server.close();
  server.closeAllConnections();
  await fil.close();
  await rm(dir, { recursive: true, force: true });
});

test('another site’s page gets nothing', async () => {
  for (const headers of [
    { origin: 'https://example.com', 'content-type': 'application/json' },
    { origin: 'null', 'content-type': 'application/json' },
    { 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
    {
      origin: `http://localhost:${port + 1}`,
      'content-type': 'application/json',
    },
  ])
    for (const path of ['/auth/v1/local', '/api/studio', '/rest/v1/canvases']) {
      const r = await ask(path, { method: 'POST', headers, body: '{}' });
      assert.equal(r.status, 403, `${path} from ${JSON.stringify(headers)}`);
      assert.equal(r.headers['access-control-allow-origin'], undefined);
    }
});

test('a name pointed at this computer from elsewhere isn’t answered', async () => {
  for (const host of [
    `evil.example:${port}`,
    'evil.example',
    `127.0.0.1.evil.example:${port}`,
    `127.0.0.1:${port + 1}`,
  ])
    assert.equal(
      (
        await ask('/auth/v1/local', {
          method: 'POST',
          headers: { ...own(), host },
          body: '{}',
        })
      ).status,
      421,
      host,
    );
});

test('data needs a session, and one that Fil signed', async () => {
  const none = await ask('/rest/v1/provider_keys?select=*', { headers: own() });
  assert.ok(none.status >= 400 || none.text === '[]', none.text);
  const forged = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: fil.owner, exp: 9e9 })).toString('base64url')}.`;
  for (const token of [forged, process.env.SUPABASE_SERVICE_ROLE_KEY])
    assert.ok(
      [401, 403].includes(
        (
          await ask('/rest/v1/canvases?select=id', {
            headers: { ...own(), authorization: `Bearer ${token}` },
          })
        ).status,
      ),
    );
  const token = await session();
  assert.equal(
    (
      await ask('/rest/v1/canvases?select=id', {
        headers: { ...own(), authorization: `Bearer ${token}` },
      })
    ).status,
    200,
  );
});

test('saved keys can’t be read, even sealed, by the page', async () => {
  const token = await session();
  const body = JSON.stringify({
    action: 'keys',
    op: 'save',
    id: 'openai',
    key: 'sk-pretend-' + 'q'.repeat(30),
  });
  await ask('/api/studio', {
    method: 'POST',
    headers: { ...own(), authorization: `Bearer ${token}` },
    body,
  });
  const r = await ask('/rest/v1/provider_keys?select=*', {
    headers: { ...own(), authorization: `Bearer ${token}` },
  });
  assert.ok(r.status >= 400 || r.text === '[]', r.text);
});

test('the live connection is for Fil’s own page', async () => {
  const upgrade = (origin) =>
    new Promise((resolve) => {
      const req = request({
        host: '127.0.0.1',
        port,
        path: '/realtime/v1/websocket?vsn=1.0.0',
        headers: {
          host: `127.0.0.1:${port}`,
          connection: 'Upgrade',
          upgrade: 'websocket',
          'sec-websocket-version': '13',
          'sec-websocket-key': Buffer.alloc(16, 1).toString('base64'),
          ...(origin ? { origin } : {}),
        },
      });
      req.on('response', (r) => resolve(r.statusCode));
      req.on(
        'upgrade',
        (r, socket) => (socket.destroy(), resolve(r.statusCode)),
      );
      req.on('error', () => resolve(0));
      req.end();
    });
  assert.equal(await upgrade('https://example.com'), 403);
  assert.equal(await upgrade(null), 403);
  assert.equal(await upgrade(`http://127.0.0.1:${port}`), 101);
});

test('a stored page can’t act as Fil', async () => {
  const token = await session();
  const { rows } = await fil.db.query(
    'select workspace_id from public.memberships where user_id = $1',
    [fil.owner],
  );
  const name = `${rows[0].workspace_id}/${crypto.randomUUID()}/page.html`;
  const auth = { ...own(), authorization: `Bearer ${token}` };
  for (const type of ['text/html', 'image/svg+xml']) {
    const put = await ask(`/storage/v1/object/library/${name}`, {
      method: 'POST',
      headers: { ...auth, 'content-type': type, 'x-upsert': 'true' },
      body: '<script>1</script>',
    });
    assert.equal(put.status, 200, put.text);
    const got = await ask(`/storage/v1/object/authenticated/library/${name}`, {
      headers: auth,
    });
    assert.equal(got.status, 200, got.text);
    assert.match(
      got.headers['content-security-policy'] || '',
      /^sandbox(?!.*allow-same-origin)/,
    );
    assert.equal(got.headers['x-content-type-options'], 'nosniff');
  }
});

test('Fil’s folder is its owner’s alone', async () => {
  assert.equal((await stat(dir)).mode & 0o077, 0);
  for (const f of ['server.key', 'vault.key'])
    assert.equal((await stat(join(dir, f))).mode & 0o077, 0, f);
});

test('a pasted link can’t reach this computer or its network', () => {
  for (const ip of [
    '127.0.0.1',
    '10.0.0.4',
    '192.168.1.1',
    '172.20.0.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    'fe80::1',
    'fd00::1',
    '::ffff:127.0.0.1',
    '2002:7f00:1::',
  ])
    assert.equal(publicIp(ip), false, ip);
  assert.equal(publicIp('93.184.216.34'), true);
  for (const url of [
    'http://localhost/',
    'http://127.0.0.1/',
    'http://[::1]/',
    'http://2130706433/',
    'file:///etc/passwd',
    'http://user:pw@example.com/',
    'http://example.com:8080/',
  ])
    assert.throws(() => linkUrl(url), undefined, url);
});

test('the private Mac update channel only serves its two fixed file formats', async () => {
  const d = join(dir, 'updates');
  const xml = '/mac-updates/fil-mac-arm64.xml';
  const zip = '/mac-updates/Fil-Mac-arm64-1.1.100.zip';
  assert.equal((await ask(xml)).status,404);
  await mkdir(d);
  await writeFile(join(d,'fil-mac-arm64.xml'),'<rss/>');
  await writeFile(join(d,'Fil-Mac-arm64-1.1.100.zip'),'sample');
  await symlink(join(d,'fil-mac-arm64.xml'),join(d,'Fil-Mac-arm64-1.1.101.zip'));
  assert.equal((await ask(xml)).text,'<rss/>');
  assert.equal((await ask(zip)).text,'sample');
  assert.equal((await ask(zip,{method:'HEAD'})).headers['content-length'],'6');
  assert.equal((await ask(xml,{method:'POST'})).status,405);
  assert.equal((await ask(xml,{headers:{origin:'https://example.org'}})).status,403);
  for (const p of ['/mac-updates/Fil-Mac-arm64-1.1.101.zip','/mac-updates/other','/mac-updates/a/b.zip'])
    assert.equal((await ask(p)).status,404);
});
