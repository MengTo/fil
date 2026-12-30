import { useEffect, useRef, useState } from 'react';
import shotScript from 'modern-screenshot/dist/index.js?raw';
import { supabase as db } from './supabase.js';
import { pageText } from './media.jsx';
import { assetLinks, pageAssetIds, withLinks } from './pageAssets.js';
import { outsideFonts } from './pageFonts.js';
import { settled } from './pageSettle.js';
import { isDataAsset } from './siteData.js';
import { isPlanAsset } from './plans.js';
import { isPostAsset } from './posts.js';
import { isCustomAsset } from './customNode.js';
import {
  PAGE_THUMB,
  VIDEO_POSTER,
  PDF_COVER,
  isProseAsset,
} from '../../server/models.js';
import { PAGE_PICTURE, pastedFrom } from './pastedPage.js';
import { pdfPages } from './docs.js';
import { DRIVE_PICTURE, PICTURE_MOST, drivePicture } from './drive.js';
import { isLottieAsset } from './lottieFile.js';
import { isRiveAsset } from './riveFile.js';
import { driveBlob, driveReadLink } from './driveApi.js';
import { beginDraw, endDraw, stuckDraws } from './unfinishedDraws.js';

/* Pages' pictures: a still of each page a Code node made (a website, a
   component, slides, a 3D scene), saved beside its file at
   <path>.page.jpg, so menus, chats and cards show a picture instead of
   running the page. A studio tab draws them, one at a time, newest first,
   for pages that have none yet. The page loads in a frame of its own, as it shows at
   1280×800, and draws itself there with modern-screenshot 3 s after
   loading, past most loading screens (a 3D scene keeps its drawing
   readable for it), and once what's still fading in or out then has
   finished (pageSettle.js); the picture comes back as a JPEG. Fonts it takes from
   another site's stylesheet (Google Fonts) are read in for the drawing,
   which can't read them there itself (pageFonts.js).
   Videos get theirs the same way, a poster at <path>.jpg: a frame just
   past the start, so a tile that isn't playing shows it instead of
   holding a video (liveBudget.js). So do PDFs an agent sent (the MCP's
   upload_file), which come without the cover a dropped one has: their
   first page, at <path>.jpg (PDF_COVER). A Drive's files too, each by what
   it is, at <path>.jpg (drivePicture): they're stored as bytes, so each is
   read with its real type for the drawing. A Lottie or Rive animation's is
   four moments of it (motionSheet.js), for agents' look.
   A page pasted from the web gets a picture of all of it, top to bottom,
   at <path>.jpg (pastedPage.js), drawn the same way when a Code node is
   about to make a page from it, which the run sees it by
   (server/pastedPages.js). */

// The page's size as drawn, and the picture's.
const W = 1280,
  H = 800,
  SCALE = 0.5;
// How long a page has to settle (fonts, images, a scene's first frames,
// and the loading screen or intro many pages open with: at least 2 s), and
// to draw at all; all of a long page takes longer.
const SETTLE = 3000,
  TIMEOUT = 20000,
  WHOLE_TIMEOUT = 45000;
// How much longer a page still fading in or out then is waited for, at
// most (pageSettle.js).
const SETTLE_MORE = 5000;
// All of a page is drawn at most this tall, in its own pixels.
const WHOLE_MOST = 24000;
// Pictures a page waits for before all of it is drawn, at most.
const PICTURES_WAIT = 5000;
// How long the drawing waits for the page's pictures and videos to load,
// and for each it reads in, at most: modern-screenshot's own 30 s outlasted
// TIMEOUT on any page with a lazy picture below its first screen or a
// video still loading, which then never drew.
const MEDIA_WAIT = 5000;
// Drive files that couldn't be drawn here (a format this browser can't read,
// a broken file), each with when, so one isn't read again every visit. Tried
// again after a while.
const UNDRAWN = 'fil.pageThumbs.driveUndrawn';
const UNDRAWN_FOR = 7 * 24 * 3600 * 1000;
const readUndrawn = () => {
  try {
    const at = Date.now() - UNDRAWN_FOR;
    return new Map(
      Object.entries(JSON.parse(localStorage.getItem(UNDRAWN) || '{}')).filter(
        ([, t]) => t > at,
      ),
    );
  } catch {
    return new Map();
  }
};
const markUndrawn = (map, id) => {
  map.set(id, Date.now());
  try {
    localStorage.setItem(UNDRAWN, JSON.stringify(Object.fromEntries(map)));
  } catch {
    // Private windows: it's tried again next visit.
  }
};
// A page waits this long after the last before the next is drawn, so the
// backfill stays light while the studio is in use.
const PAUSE = 1500;

/** Whether `a` is a page that has a picture: code, not words or data
    (nor a calendar, a task list, a post or a Custom node, which runs at its
    own small size). */
export const isPageAsset = (a) =>
  a?.kind === 'code' &&
  !isProseAsset(a) &&
  !isDataAsset(a) &&
  !isPlanAsset(a) &&
  !isPostAsset(a) &&
  !isCustomAsset(a);

// Run in the page's frame before its own scripts: a WebGL scene keeps its
// last frame, so it can be read; then modern-screenshot; then the drawing,
// when the studio asks for it.
// Drawn at `w` × `h` (all of it at most `most` tall), at `scale`.
const shot = ({
  w = W,
  h = H,
  scale = SCALE,
  most = WHOLE_MOST,
  png = false,
  fit = Infinity,
} = {}) => `<script>(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    return get.call(this, type, /webgl/i.test(type) ? { ...(opts || {}), preserveDrawingBuffer: true } : opts);
  };
})();</script><script>${shotScript.replace(/<\/(script)/gi, '<\\/$1')}</script><script>
const outsideFonts = ${outsideFonts};
const settled = ${settled};
addEventListener('message', async (e) => {
  if (!e.data || e.data.fil !== 'page-shot') return;
  const say = (m) => parent.postMessage(Object.assign({ fil: 'page-shot', id: e.data.id }, m), '*');
  try {
    if (e.data.blank) {
      // A React app's error box isn't part of it (reactApp.js), and with
      // nothing else on the page there's nothing to draw.
      document.getElementById('fil-react-error')?.remove();
      if (document.body && !document.body.innerText.trim() && !document.body.querySelector('img,svg,canvas,video')) return say({ error: e.data.blank });
    }
    if (document.fonts) await document.fonts.ready;
    await outsideFonts();
    if (!(await settled(${SETTLE_MORE}))) return say({ error: 'The page was still loading, in a window drawing no frames.' });
    const root = document.documentElement;
    const bg = [document.body, root]
      .map((el) => el && getComputedStyle(el).backgroundColor)
      .find((c) => c && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c));
    let height = ${h};
    if (e.data.whole) {
      // All of it: its pictures below the first screen load first.
      const waiting = [];
      for (const img of document.images) {
        if (img.loading === 'lazy') img.loading = 'eager';
        if (!img.complete) waiting.push(new Promise((done) => { img.onload = img.onerror = done; }));
      }
      await Promise.race([Promise.all(waiting), new Promise((done) => setTimeout(done, ${PICTURES_WAIT}))]);
      height = Math.min(${most}, Math.max(${h}, root.scrollHeight, document.body ? document.body.scrollHeight : 0));
    }
    // modern-screenshot finds what an SVG <use> shows by the selector
    // 'svg #<id>', which can't name an id starting with a digit (Framer's
    // are), and the whole drawing fails: those ids get a letter first, and
    // what points at them follows.
    const renamed = new Set();
    for (const el of document.querySelectorAll('[id]'))
      if (/^[0-9-]/.test(el.id)) {
        renamed.add(el.id);
        el.id = 'fil-' + el.id;
      }
    if (renamed.size)
      for (const el of document.querySelectorAll('*'))
        for (const at of el.attributes)
          if (at.value.includes('#')) {
            const v = at.value.replace(/#([0-9-][^\\s)"',;]*)/g, (m, id) => (renamed.has(id) ? '#fil-' + id : m));
            if (v !== at.value) at.value = v;
          }
    root.style.setProperty('height', height + 'px', 'important');
    root.style.setProperty('overflow', 'hidden', 'important');
    const ctx = await modernScreenshot.createContext(root, {
      width: ${w},
      height,
      scale: Math.min(${scale}, ${fit} / height),
      type: '${png ? 'image/png' : 'image/jpeg'}',
      quality: ${png ? 1 : 0.82},
      backgroundColor: bg || '#ffffff',
      timeout: ${MEDIA_WAIT},
      // What's wholly outside the picture isn't copied or read in: a long
      // pasted page takes 8 s to copy for its first screen, under 2 s without
      // the rest.
      filter: (node) => {
        if (node.nodeType !== 1) return true;
        const r = node.getBoundingClientRect();
        return !(r.top > height || r.bottom < 0 || r.left > ${w} || r.right < 0);
      },
    });
    // Its own frame for telling default styles apart can't be reached in
    // this sandbox: it does without, keeping every style.
    ctx.sandbox = { contentWindow: null, remove() {} };
    const url = await modernScreenshot.${png ? 'domToPng' : 'domToJpeg'}(ctx);
    say({ url });
  } catch (err) {
    say({ error: String((err && err.message) || err) });
  }
});
</script>`;

/** `html` with the drawing script (`size`, shot's) first: in its head,
    else after its doctype, else before it. */
function withShot(html, size) {
  const SHOT = shot(size);
  if (/<head[^>]*>/i.test(html))
    return html.replace(/<head[^>]*>/i, (m) => m + SHOT);
  if (/^\s*<!doctype[^>]*>/i.test(html))
    return html.replace(/^\s*<!doctype[^>]*>/i, (m) => m + SHOT);
  return SHOT + html;
}

let seq = 0;
/** Page `html` drawn as a JPEG picture of its first screen, or with
    `whole` of all of it, top to bottom. It loads in a frame of its own
    (scripts on, an opaque origin, so it can't reach the studio), in the
    window but unseen, so its animations and scenes run. `width` and
    `height` are the window it's drawn in, `scale` the picture's pixels to
    the page's, `most` the tallest all of it is drawn, and `png` a PNG in
    place of the JPEG. `fit` is the longest a picture can be on its long
    side: a taller page is drawn at a lower scale. `ready` is for a page that
    runs after it loads (a React app): it hears what the page says, and gives
    true once it can be drawn, or words for why it can't be. `blank` is what
    to say if it shows nothing when it's drawn. */
export function drawPage(
  html,
  {
    whole = false,
    width = W,
    height = H,
    scale = SCALE,
    most = WHOLE_MOST,
    png = false,
    fit = Infinity,
    ready = null,
    blank = '',
    signal,
  } = {},
) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const id = ++seq;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.tabIndex = -1;
    Object.assign(frame.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: width + 'px',
      height: height + 'px',
      border: '0',
      opacity: '0',
      pointerEvents: 'none',
      zIndex: '-1',
    });
    let done = false;
    const finish = (err, blob) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(settleTimer);
      signal?.removeEventListener('abort', abort);
      removeEventListener('message', heard);
      frame.remove();
      if (err) reject(err);
      else resolve(blob);
    };
    const timer = setTimeout(
      () => finish(new Error('The page took too long to draw.')),
      whole ? WHOLE_TIMEOUT : TIMEOUT,
    );
    const abort = () => finish(signal.reason);
    signal?.addEventListener('abort', abort, { once: true });
    let settleTimer;
    const draw = () =>
      (settleTimer = setTimeout(
        () =>
          frame.contentWindow?.postMessage(
            { fil: 'page-shot', id, whole, blank },
            '*',
          ),
        SETTLE,
      ));
    let told = false;
    const heard = (e) => {
      if (e.source !== frame.contentWindow) return;
      if (ready && !told) {
        const said = ready(e.data);
        if (said === true) {
          told = true;
          draw();
        } else if (said) return finish(new Error(said));
      }
      if (e.data?.fil !== 'page-shot' || e.data.id !== id) return;
      // The page says what it drew, and a page can come from anywhere (a
      // Drive's): only ever its own picture, never an address to go and read.
      if (!/^data:image\//.test(e.data.url))
        return finish(new Error(e.data.error || 'The page couldn’t be drawn.'));
      fetch(e.data.url)
        .then((r) => r.blob())
        .then((blob) => finish(null, blob), finish);
    };
    addEventListener('message', heard);
    if (!ready) frame.addEventListener('load', draw);
    frame.srcdoc = withShot(html, {
      w: width,
      h: height,
      scale,
      most,
      png,
      fit,
    });
    document.body.appendChild(frame);
  });
}

// A poster's longest side, at most.
const POSTER = 800;
/** `source` (a video's frame, a picture), `w` by `h`, as a JPEG at most
    POSTER px on its longest side, on white where it's see-through. */
function stillOf(source, w, h) {
  const k = Math.min(1, POSTER / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(source, 0, 0, c.width, c.height);
  return new Promise((ok, bad) =>
    c.toBlob(
      (b) => (b ? ok(b) : bad(new Error('The poster couldn’t be made.'))),
      'image/jpeg',
      0.82,
    ),
  );
}

/** Video `url`'s frame just past its start (the very first can be blank),
    as a JPEG at most POSTER px on its longest side. */
export async function drawPoster(url) {
  const v = document.createElement('video');
  v.crossOrigin = 'anonymous';
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  try {
    await new Promise((done, fail) => {
      const timer = setTimeout(
        () => fail(new Error('The video took too long to load.')),
        TIMEOUT,
      );
      v.onloadeddata = () =>
        (v.currentTime = Math.min(0.1, (v.duration || 0) / 2));
      v.onseeked = () => {
        clearTimeout(timer);
        done();
      };
      v.onerror = () => {
        clearTimeout(timer);
        fail(new Error('The video didn’t load.'));
      };
      v.src = url;
    });
    return await stillOf(v, v.videoWidth, v.videoHeight);
  } finally {
    // Lets go of the download.
    v.removeAttribute('src');
    v.load();
  }
}

const wholePictures = new Map();
/** Pasted page `asset`'s picture of all of it (pastedPage.js), drawn and
    saved beside it unless it has one. Resolves to whether it has one now;
    each page is asked about once while the studio is open. */
export function wholePicture(asset) {
  if (!wholePictures.has(asset.id))
    wholePictures.set(
      asset.id,
      (async () => {
        const path = asset.storage_path + PAGE_PICTURE;
        const files = db.storage.from('library');
        const { data: there } = await files.info(path).catch(() => ({}));
        if (there) return true;
        const html = await pageText(asset);
        if (!html || !pastedFrom(html)) return false;
        const blob = await drawPage(html, { whole: true });
        const { error } = await files.upload(path, blob, {
          contentType: 'image/jpeg',
        });
        return !error || /exists|duplicate/i.test(error.message || '');
      })().catch(() => false),
    );
  return wholePictures.get(asset.id);
}

/** Page `asset`'s picture, drawn, or null when it has no text. */
async function drawPageOf(asset, signal) {
  let html = await pageText(asset);
  signal?.throwIfAborted();
  if (!html) return null;
  // Its library images, by the signed links a page is shown with, and its
  // empty spots as the stand-in they show as.
  const ids = pageAssetIds(html);
  if (ids.length) await assetLinks(asset.workspace_id, ids);
  signal?.throwIfAborted();
  html = withLinks(html, asset.workspace_id);
  return drawPage(html, { signal });
}

/** PDF `asset`'s cover, its first page as a JPEG, drawn as a dropped
    PDF's is (Workspace.jsx uploadFiles), or null when it has no pages. */
async function drawCover(asset) {
  const r = await fetch(asset.url);
  if (!r.ok) throw new Error('The PDF didn’t load.');
  const file = new File([await r.blob()], asset.name || 'document.pdf', {
    type: 'application/pdf',
  });
  return (await pdfPages(file, { max: 1, long: 1200 })).files[0] || null;
}

/** Drive file `asset`'s picture, by what it is (drivePicture), or null when
    it has nothing to draw. Read so that it isn't counted as a download. */
async function drawDriveFile(asset) {
  // A Lottie or Rive animation: four moments of it (motionSheet.js).
  if (isLottieAsset(asset) || isRiveAsset(asset)) {
    const { lottieSheet, riveSheet } = await import('./motionSheet.js');
    return isRiveAsset(asset) ? riveSheet(asset) : lottieSheet(asset);
  }
  const what = drivePicture(asset);
  if (what === 'pdf')
    return drawCover({ ...asset, url: await driveReadLink(asset) });
  if (what === 'page') {
    const html = await (await driveBlob(asset)).text();
    return html.trim() ? drawPage(html) : null;
  }
  if (what === 'video') {
    try {
      // Reads only its start.
      return await drawPoster(await driveReadLink(asset));
    } catch (e) {
      // Stored as bytes, a browser can refuse it by its link (Safari).
      if (asset.size_bytes > PICTURE_MOST) throw e;
    }
  }
  const url = URL.createObjectURL(await driveBlob(asset));
  try {
    if (what === 'video') return await drawPoster(url);
    const img = new Image();
    img.src = url;
    await img.decode();
    return img.naturalWidth
      ? await stillOf(img, img.naturalWidth, img.naturalHeight)
      : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws page, video, PDF or Drive file `asset` and saves the picture
    beside it. Resolves to whether it has one now (one saved meanwhile
    counts). */
async function drawAndSave(asset, signal) {
  let blob, path;
  if (asset.kind === 'file') {
    blob = await drawDriveFile(asset);
    if (!blob) return false;
    path = asset.storage_path + DRIVE_PICTURE;
  } else if (asset.kind === 'video') {
    blob = await drawPoster(asset.url);
    path = asset.storage_path + VIDEO_POSTER;
  } else if (asset.kind === 'pdf') {
    blob = await drawCover(asset);
    if (!blob) return false;
    path = asset.storage_path + PDF_COVER;
  } else {
    blob = await drawPageOf(asset, signal);
    if (!blob) return false;
    path = asset.storage_path + PAGE_THUMB;
  }
  const { error } = await db.storage.from('library').upload(path, blob, {
    contentType: 'image/jpeg',
  });
  return !error || /exists|duplicate/i.test(error.message || '');
}

/** Draws the pictures `assets`' pages, videos, PDFs and Drive files don't
    have yet, one at a time, newest first, while the tab is in view;
    `onSaved(asset)` hears of each. Only where the library can be added to
    (`can`). One that fails isn't tried again until the next visit; one
    whose drawing twice stopped the tab, not for a week
    (unfinishedDraws.js). */
export function usePageThumbs(assets, { can, onSaved, editing = false }) {
  const pageJob = useRef(null);
  useEffect(() => {
    if (editing) pageJob.current?.abort();
  }, [editing]);
  useEffect(() => () => pageJob.current?.abort(), []);
  const tried = useRef(new Set());
  const undrawn = useRef(null);
  const stuck = useRef(null);
  const busy = useRef(false);
  const [turn, setTurn] = useState(0);
  const saved = useRef(onSaved);
  saved.current = onSaved;
  useEffect(() => {
    if (!can || busy.current || editing) return;
    const newest = (a, b) => (a.created_at < b.created_at ? 1 : -1);
    undrawn.current ||= readUndrawn();
    stuck.current ||= stuckDraws();
    const next = assets
      .filter(
        (a) =>
          // A Drive's file once its link says it has no picture.
          (isPageAsset(a) ||
            a.kind === 'video' ||
            a.kind === 'pdf' ||
            ((drivePicture(a) || isLottieAsset(a) || isRiveAsset(a)) &&
              a.thumb === null &&
              !undrawn.current.has(a.id))) &&
          a.url &&
          !a.thumb &&
          !a.archived &&
          !tried.current.has(a.id) &&
          !stuck.current.has(a.id),
      )
      .sort(newest)[0];
    if (!next) return;
    // Pages draw only in a tab in view, where their frames run.
    if (document.visibilityState !== 'visible') {
      const back = () => setTurn((t) => t + 1);
      document.addEventListener('visibilitychange', back, { once: true });
      return () => document.removeEventListener('visibilitychange', back);
    }
    busy.current = true;
    tried.current.add(next.id);
    // Kept before it starts: a drawing that stops the tab never ends.
    beginDraw(next.id);
    const job = isPageAsset(next) ? new AbortController() : null;
    pageJob.current = job;
    drawAndSave(next, job?.signal)
      .then((ok) => {
        if (!ok && next.kind === 'file') markUndrawn(undrawn.current, next.id);
        if (ok) saved.current?.(next);
      })
      .catch(() => {
        if (job?.signal.aborted) tried.current.delete(next.id);
        else if (next.kind === 'file') markUndrawn(undrawn.current, next.id);
      })
      .finally(() => {
        endDraw(next.id);
        pageJob.current = null;
        busy.current = false;
        setTimeout(() => setTurn((t) => t + 1), PAUSE);
      });
  }, [assets, can, turn, editing]);
}
