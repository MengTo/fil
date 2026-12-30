import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { openFil, servePages } from './local/app.js';

/* npm start: Fil on this computer, at http://127.0.0.1:4747 (PORT changes
   it). The first start builds the app, and so does the first one after its
   code changes. Only what stops a build is shown here; npm run build shows
   the build tool's notices too. */

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT) || 4747;
const origin = `http://127.0.0.1:${port}`;
const built = root + 'dist/index.html';
/** When what `path` holds last changed. */
const changed = (path) => {
  const s = statSync(path);
  return s.isDirectory()
    ? Math.max(
        s.mtimeMs,
        ...readdirSync(path).map((n) => changed(`${path}/${n}`)),
      )
    : s.mtimeMs;
};
const first = !existsSync(built);
if (
  first ||
  // A sealed macOS bundle already includes the tested Vite distribution.
  // Never run a build inside the installed application.
  (process.env.FIL_BUNDLED !== '1' &&
    [
      'src',
      'server',
      'public',
      'index.html',
      'vite.config.js',
      'package.json',
    ].some((p) => changed(root + p) > statSync(built).mtimeMs))
) {
  console.log(
    first
      ? 'Building Fil for the first time. This can take a minute or two.'
      : 'Fil’s code changed: building it again.',
  );
  const made = spawnSync(
    process.execPath,
    [root + 'node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error'],
    { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  if (made.status !== 0) process.exit(made.status || 1);
}
// What fails with nobody waiting for it is said in the log, where no key
// gets through (keys.js guardLog), rather than printed whole by Node.
process.on('unhandledRejection', (e) =>
  console.error('Something failed in the background:', e),
);
process.on('uncaughtException', (e) => {
  console.error('Fil stopped:', e);
  process.exit(1);
});
console.log(first ? 'Getting its database ready.' : 'Starting Fil.');
const fil = await openFil({ origin });
const pages = servePages(root + 'dist');
const server = createServer((req, res) =>
  fil.handle(req, res, () => pages(req, res)),
);
server.on('upgrade', (req, socket, head) => {
  if (!fil.upgrade(req, socket, head)) socket.destroy();
});
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE'
      ? `Port ${port} is in use. Try PORT=${port + 1} npm start.`
      : e.message,
  );
  process.exit(1);
});
server.listen(port, '127.0.0.1', () =>
  console.log(`Fil is ready: ${origin}\nYour work is in ${fil.home.dir}`),
);
let closing = false;
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, async () => {
    if (closing) return;
    closing = true;
    server.close();
    server.closeAllConnections();
    await fil.close();
    process.exit(0);
  });
