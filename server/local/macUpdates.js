// Optional, private Sparkle feed on the same loopback listener as Fil.
// No upload API, directory listing or user-selected paths. The Mac app
// verifies both the feed and archive with its own embedded public key.
import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';

const file = /^\/mac-updates\/(fil-mac-arm64\.xml|Fil-Mac-arm64-1\.1\.\d{1,9}\.zip)$/;

export async function macUpdate(req, res, path, dir) {
  function stop(code) {
    if (!res.headersSent) res.writeHead(code, { 'cache-control': 'no-store' });
    res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405);
  const name = file.exec(path)?.[1];
  if (!name) return stop(404);
  const folder = join(dir, 'updates');
  let stream;
  try {
    if (await realpath(folder) !== join(await realpath(dir), 'updates')) return stop(404);
    stream = await open(join(folder, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const meta = await stream.stat();
    if (!meta.isFile() || !meta.size || meta.nlink !== 1) return stop(404);
    const xml = name.endsWith('.xml');
    res.writeHead(200, {
      'content-type': xml ? 'application/xml' : 'application/zip',
      'content-length': meta.size,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    });
    if (req.method === 'HEAD') return res.end();
    await pipeline(stream.createReadStream({ autoClose: false }), res);
  } catch {
    if (res.headersSent) res.destroy();
    else stop(404);
  } finally {
    await stream?.close().catch(() => {});
  }
}
