import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { setServerSecret } from '../secret.js';
import { openHome } from './home.js';
import { macUpdate } from './macUpdates.js';
import { openDatabase, ownerOf } from './database.js';
import { restApi } from './rest.js';
import { storageApi } from './storage.js';
import { authApi } from './auth.js';
import { realtime } from './realtime.js';
import { readToken } from './tokens.js';
import { connectCosts } from '../helperRuns.js';
import { connectKeys, guardLog, redact } from '../keys.js';
import { connectFiles, outgoing } from '../outgoing.js';

/* Fil's own server, on this computer. It answers the app's requests, keeps
   its database and files (home.js), and runs the studio's server code
   (server/studio.js, server/mcp.js, server/files.js) in this process.

   What keeps it to its owner:
   - It listens on this computer only, and answers only when asked by one of
     this computer's own names (a page elsewhere can point a name of its own
     here, which would otherwise pass for this address).
   - A session is given only to Fil's own page. Nothing here lets another
     site read an answer, apart from files whose signed link it was given.
   - The server's own access (the service role) works only inside this
     process. Over the network it is refused, whatever a request says. */

// Your keys, if you keep them in a file: this one beside the code, and no
// other folder's, wherever Fil is started from.
const ENV = fileURLToPath(new URL('../../.env.local', import.meta.url));
const JSON_MOST = 48 * 1024 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.hdr': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};
const HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

const say = (res, status, text, headers = {}) => {
  res.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(text);
};

/** `response` with every key Fil holds taken out of it: answers in words
    only, a file goes as it is. */
async function hideKeys(response) {
  if (
    !response.body ||
    !/^(application\/([\w.-]+\+)?json|text\/)/i.test(
      response.headers.get('content-type') || '',
    )
  )
    return response;
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(redact(await response.text()), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** Opens Fil's home and starts its services. `origin`: where the browser
    finds it (http://127.0.0.1:<port>). `dir`: its folder; `memory` keeps
    the database in memory; `env`: the file of keys to read, null for none. */
export async function openFil({ origin, dir, memory = false, env = ENV } = {}) {
  const at = new URL(origin);
  const unguard = guardLog(); // no key ever reaches the log
  const home = openHome(dir);
  setServerSecret(home.secret);
  const service = randomBytes(32).toString('hex'); // for this run alone
  Object.assign(process.env, {
    SUPABASE_URL: at.origin,
    SUPABASE_ANON_KEY: 'local',
    SUPABASE_SERVICE_ROLE_KEY: service,
    SITE_URL: at.origin,
    FIL_DATA: home.dir,
  });
  const db = await openDatabase(memory ? null : home.at('db'));
  const owner = await ownerOf(db);
  const rest = restApi(db);
  const storage = storageApi(db, home);
  const auth = authApi(db, owner);
  const live = await realtime(db);
  await connectKeys({ db, vault: home.vault, owner, env });
  connectCosts({ db, owner });

  /** /auth, /rest and /storage. `inside`: asked by this process itself. */
  async function data(request, { inside = false, own = false } = {}) {
    const url = new URL(request.url);
    const token =
      request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1] ||
      request.headers.get('apikey');
    let who = 'anon';
    if (token === service) {
      if (!inside) return new Response('Forbidden', { status: 403 });
      who = 'service';
    } else if (token && token !== 'local') {
      const claims = readToken('session', token);
      if (claims) who = claims.sub;
      else if (
        !url.pathname.startsWith('/auth/v1/') &&
        !/^\/storage\/v1\/object\/(sign|public|upload\/sign)\//.test(
          url.pathname,
        )
      )
        return Response.json(
          { code: 'PGRST301', message: 'JWT expired' },
          { status: 401 },
        );
    }
    if (url.pathname.startsWith('/rest/v1/')) return rest(request, url, who);
    if (url.pathname.startsWith('/storage/v1/'))
      return storage(request, url, who);
    if (url.pathname.startsWith('/auth/v1/'))
      return auth(request, url, who, { own: own || inside });
    return new Response('Not found', { status: 404 });
  }
  const isData = (path) => /^\/(rest|storage|auth)\/v1\//.test(path);

  // The server's own requests to its database and files stay in this
  // process, never crossing the network. One to anyone else takes the files
  // it names with it (server/outgoing.js).
  const outside = globalThis.fetch;
  const inner = async (input, init) => {
    const to = typeof input === 'string' ? input : input?.url || String(input);
    if (!to.startsWith(at.origin + '/'))
      return outside(input, await outgoing(to, init));
    const request = new Request(input, {
      ...init,
      ...(init?.body && typeof init.body !== 'string'
        ? { duplex: 'half' }
        : {}),
    });
    const url = new URL(request.url);
    if (isData(url.pathname)) return data(request, { inside: true });
    return outside(input, init);
  };
  globalThis.fetch = inner;
  connectFiles({ origin: at.origin, read: inner });

  const { handleStudio } = await import('../studio.js');
  const { handleMcp } = await import('../mcp.js');
  const { MAX_UPLOAD } = await import('../mcpTools.js');
  const { handleFiles } = await import('../files.js');
  const { startUpkeep } = await import('./upkeep.js');

  const hostOk = (host) => {
    const m = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(
      String(host || '').toLowerCase(),
    );
    return !!m && HOSTS.has(m[1]) && (m[2] || '80') === (at.port || '80');
  };
  /** Whether a request came from a page of this address (or from no page:
      an address typed in, a program). */
  const fromOwnPage = (headers) => {
    const site = headers['sec-fetch-site'];
    const from = headers.origin;
    return (
      (!site || site === 'same-origin' || site === 'none') &&
      (!from || from === at.origin)
    );
  };

  const ROUTES = [
    [
      /^\/api\/local-agent\/(status|codex|google|claude)$/,
      async (request) => {
        if (
          at.origin !== 'http://127.0.0.1:4747' ||
          request.method !== 'POST' ||
          request.headers.get('origin') !== at.origin ||
          request.headers.get('sec-fetch-site') !== 'same-origin' ||
          request.headers.get('x-fil-agent') !== 'native'
        )
          return new Response(null, { status: 403 });
        const op = new URL(request.url).pathname.split('/').pop();
        return fetch('http://127.0.0.1:4751/' + op, {
          method: 'POST',
          headers: {
            origin: at.origin,
            'x-fil-agent': 'native',
            'sec-fetch-site': 'same-origin',
          },
          redirect: 'error',
          signal: AbortSignal.timeout(10000),
        }).catch(() => new Response(null, { status: 503 }));
      },
      256,
    ],
    [
      /^\/api\/vector-pdf$/,
      async (request) =>
        (await import('./pen.js')).receiveVector(request, at.origin),
      8 * 1024 * 1024,
    ],
    [
      /^\/api\/pen-import$/,
      async (request) =>
        (await import('./pen.js')).receivePen(request, at.origin),
      129 * 1024 * 1024,
    ],
    [
      /^\/(rest|storage|auth)\/v1\//,
      (request, own) => data(request, { own }),
      Infinity,
    ],
    [
      /^\/api\/studio$/,
      async (request) => hideKeys(await handleStudio(request)),
      JSON_MOST,
    ],
    [
      /^\/(mcp|oauth)(\/|$)|^\/\.well-known\/(oauth-protected-resource|oauth-authorization-server|openid-configuration)/,
      async (request) => hideKeys(await handleMcp(request)),
      MAX_UPLOAD + 200000,
    ],
    [
      /^\/(f|s|d)\//,
      (request) => handleFiles(request, { origin: at.origin }),
      200000,
    ],
  ];
  // Asked for by agents and other programs, or files a signed link opens.
  const ANYONE =
    /^\/(mcp|oauth|\.well-known|f|s|d)(\/|$)|^\/storage\/v1\/object\/(sign|public|upload\/sign)\//;

  /** Answers `req` when it's one of the server's own; else calls `next`. */
  async function handle(req, res, next) {
    if (!hostOk(req.headers.host))
      return say(res, 421, 'Open Fil at ' + at.origin);
    const path = (req.originalUrl || req.url || '/').split('?')[0];
    // One address, so the browser keeps one session and its files are Fil's own.
    if (
      req.headers.host.toLowerCase() !== at.host &&
      (req.method === 'GET' || req.method === 'HEAD')
    ) {
      res.writeHead(307, {
        location: at.origin + (req.originalUrl || req.url),
        'cache-control': 'no-store',
      });
      return res.end();
    }
    if (path.startsWith('/mac-updates/')) {
      if (!fromOwnPage(req.headers)) return say(res, 403, 'Local update only.');
      return macUpdate(req, res, path, home.dir);
    }
    const route = ROUTES.find(([on]) => on.test(path));
    if (!route) return next();
    const own = fromOwnPage(req.headers);
    if (!own && !ANYONE.test(path))
      return say(res, 403, 'Fil answers its own pages only.');
    try {
      const [, answer, most] = route;
      if (Number(req.headers['content-length']) > most)
        return say(res, 413, 'Too large');
      const reading = req.method === 'GET' || req.method === 'HEAD';
      let size = 0;
      const body = reading
        ? undefined
        : Readable.toWeb(
            Readable.from(
              (async function* () {
                for await (const part of req) {
                  size += part.length;
                  if (size > most)
                    throw Object.assign(new Error('Too large'), {
                      tooLarge: true,
                    });
                  yield part;
                }
              })(),
              { objectMode: false },
            ),
          );
      const gone = new AbortController();
      res.on('close', () => res.writableFinished || gone.abort());
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers))
        if (v != null && !k.startsWith(':'))
          headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      const response = await answer(
        new Request(at.origin + (req.originalUrl || req.url), {
          method: req.method,
          headers,
          body,
          ...(body ? { duplex: 'half' } : {}),
          signal: gone.signal,
        }),
        own,
      );
      const out = {};
      response.headers.forEach((v, k) => (out[k] = v));
      const cookies = response.headers.getSetCookie?.();
      if (cookies?.length) out['set-cookie'] = cookies;
      res.writeHead(response.status, {
        'x-content-type-options': 'nosniff',
        ...out,
      });
      if (!response.body || req.method === 'HEAD') return res.end();
      await pipeline(Readable.fromWeb(response.body), res);
    } catch (e) {
      if (e.tooLarge)
        return res.headersSent ? res.destroy() : say(res, 413, 'Too large');
      if (e.code === 'ERR_STREAM_PREMATURE_CLOSE' || e.name === 'AbortError')
        return;
      console.error(`${req.method} ${path} failed:`, e.message);
      if (res.headersSent) res.destroy();
      else {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(
          JSON.stringify({ error: 'Something went wrong on the server.' }),
        );
      }
    }
  }

  /** The live connection (WebSocket), from Fil's own page only. Whether it
      was one. */
  function upgrade(req, socket, head) {
    if (!(req.url || '').startsWith('/realtime/v1/websocket')) return false;
    if (!hostOk(req.headers.host) || req.headers.origin !== at.origin) {
      socket.end('HTTP/1.1 403 Forbidden\r\nconnection: close\r\n\r\n');
      return true;
    }
    live.connect(req, socket, head);
    return true;
  }

  const stopUpkeep = startUpkeep();
  return {
    db,
    home,
    owner,
    handle,
    upgrade,
    data,
    async close() {
      stopUpkeep();
      await live.close();
      if (globalThis.fetch === inner) globalThis.fetch = outside;
      await db.close();
      unguard();
    },
  };
}

/** The policy procWorker.js is served with. It runs code a model wrote, in
    a worker of this address, so the browser is told to refuse every request
    it makes: with one it could ask Fil for a session. A worker keeps the
    policy its own file came with. The built one is a single file; only the
    one of `npm run dev` has imports of its own to load. */
export const workerPolicy = (path) =>
  /\/procWorker[\w.-]*\.js(\?|$)/.test(path)
    ? {
        'content-security-policy': `default-src 'none'; script-src 'unsafe-eval'${path.startsWith('/assets/') ? '' : " 'self'"}; worker-src 'none'`,
      }
    : null;

/** What every file of the app is served with: no other site may frame Fil,
    so none can lay its own page over a button of Fil's. */
export const PAGE_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-frame-options': 'SAMEORIGIN',
  'cross-origin-opener-policy': 'same-origin-allow-popups',
};

/** Serves the built app from `dir`. */
export function servePages(dir) {
  const root = resolve(dir);
  return async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD')
      return say(res, 405, 'Method not allowed');
    let path;
    try {
      path = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
      return say(res, 400, 'Bad address');
    }
    let file = join(root, normalize(path));
    if (file !== root && !file.startsWith(root + sep))
      return say(res, 404, 'Not found');
    let info = await stat(file).catch(() => null);
    if (!info?.isFile()) {
      // A screen of the app; a missing file with an extension is just missing.
      if (extname(path)) return say(res, 404, 'Not found');
      file = join(root, 'index.html');
      info = await stat(file).catch(() => null);
      if (!info)
        return say(res, 503, 'Fil isn’t built yet. Run npm run build.');
    }
    res.writeHead(200, {
      ...PAGE_HEADERS,
      ...workerPolicy(path),
      'content-type':
        TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'content-length': info.size,
      'cache-control': file.includes(`${sep}assets${sep}`)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  };
}
