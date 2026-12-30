// Read local .fig copies with the same Kiwi decoder and layer converter
// as an ordinary Figma paste. Keep every page's component definitions.
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { archiveChunks, unpack, readSchema, readMessage } from './figmaClip.js';
import { figmaPage } from './figmaPaste.js';

const MB = 1024 * 1024;

// All top-level objects retain their offsets relative to the upper-left
// of their visible bounds, even if the source canvas uses negative x/y.
export function pageBounds(nodes, canvas) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const n of nodes) {
    const g = n.parentIndex?.guid;
    if (
      !g ||
      g.sessionID !== canvas.guid.sessionID ||
      g.localID !== canvas.guid.localID ||
      n.visible === false ||
      n.mask ||
      n.phase === 'REMOVED' ||
      !n.size
    )
      continue;
    const {
      m00 = 1,
      m01 = 0,
      m02 = 0,
      m10 = 0,
      m11 = 1,
      m12 = 0,
    } = n.transform || {};
    for (const u of [0, n.size.x])
      for (const v of [0, n.size.y]) {
        const a = m00 * u + m01 * v + m02,
          d = m10 * u + m11 * v + m12;
        x = Math.min(x, a);
        y = Math.min(y, d);
        r = Math.max(r, a);
        b = Math.max(b, d);
      }
  }
  const width = Math.ceil(r - x),
    height = Math.ceil(b - y);
  if (!(width > 0 && height > 0 && width <= 16384 && height <= 100000))
    throw Error('This page is empty or outside the supported canvas size.');
  return { x, y, width, height };
}
export function filePages(message, files = {}) {
  const nodes = (message?.nodeChanges || []).filter(
    (n) => n?.guid && n.phase !== 'REMOVED',
  );
  const pages = nodes.filter((n) => n.type === 'CANVAS' && !n.internalOnly);
  if (!pages.length) throw Error('This file has no design pages.');
  return {
    names: pages.map((p, i) => p.name || 'Page ' + (i + 1)),
    render(index) {
      const chosen = Number.isInteger(index) && pages[index];
      if (!chosen) throw Error('Choose a page.');
      const nodeChanges = nodes.map((n) =>
        n.type === 'CANVAS' && n !== chosen ? { ...n, internalOnly: true } : n,
      );
      const bounds = pageBounds(nodes, chosen);
      const page = figmaPage(
        { ...message, nodeChanges },
        { images: files, bounds },
      );
      if (page.big)
        throw Error('This page exceeds the 4,000 layer import limit.');
      if (!page.html) throw Error('No supported visible layers on this page.');
      return { ...page, bounds, name: chosen.name || page.name || 'Figma' };
    },
  };
}
export async function readFig(bytes) {
  if (!bytes?.length || bytes.length > 32 * MB)
    throw Error('Choose a .fig file up to 32 MB.');
  const zipped = bytes[0] === 80 && bytes[1] === 75;
  let files = Object.create(null),
    total = 0;
  if (zipped)
    files = unzipSync(bytes, {
      filter: (entry) => {
        if (!/^(?:canvas\.fig|images\/[0-9a-f]{40,64})$/.test(entry.name))
          return false;
        total += entry.originalSize;
        if (total > 64 * MB) throw Error('The unpacked design is too large.');
        return true;
      },
    });
  const data = zipped ? files['canvas.fig'] : bytes;
  if (!data) throw Error('No canvas.fig in this archive.');
  const { chunks } = archiveChunks(data);
  if (chunks.length < 2) throw Error('The design data is incomplete.');
  const schema = readSchema(await unpack(chunks[0], 4 * MB));
  const payload = await unpack(chunks[1], 64 * MB);
  const message = readMessage(schema, payload);
  return filePages(message, files);
}
