/* The image editor's tools beside Inpaint (ImageTools.jsx): crop, outpaint,
   camera angle, layers and grid. The sums and words behind them live here,
   apart from the screens, so they can be tested. Sizes and places are in
   the image's own pixels. */

import { imageSize } from '../../server/models.js';
import { fontCalled, fontStack } from '../data/fonts.js';
import { cssOf, effectsOf } from './effects.js';

/** The tools in the editor's rail, in order: id, rail label, menu label,
    icon and what each does. Crop, Effects and Grid run in the browser and
    cost nothing; the rest are runs. */
export const EDIT_TOOLS = [
  [
    'inpaint',
    'Inpaint',
    'Inpaint',
    'brush',
    'Mark an area and describe the change',
  ],
  [
    'outpaint',
    'Outpaint',
    'Outpaint',
    'outpaint',
    'Extend the picture past its edges',
  ],
  ['crop', 'Crop', 'Crop', 'crop', 'Trim it to a shape · free'],
  [
    'effects',
    'Effects',
    'Effects',
    'sliders',
    'Light, colour, grain, blur and more · free',
  ],
  [
    'angle',
    'Angle',
    'Change camera angle',
    'rotate3d',
    'See the scene from another viewpoint',
  ],
  [
    'relight',
    'Relight',
    'Relight',
    'sun',
    'The same picture under another light',
  ],
  ['text', 'Text', 'Edit text', 'type', 'Retype the words in a picture'],
  [
    'layers',
    'Layers',
    'Split into layers',
    'layers',
    'Subject, background and parts, each on its own',
  ],
  [
    'grid',
    'Grid',
    'Split into grid',
    'grid4',
    'Cut a grid of pictures apart · free',
  ],
];
export const toolOf = (id) =>
  EDIT_TOOLS.find((t) => t[0] === id) || EDIT_TOOLS[0];
/** The tools whose Generate starts a run the full view waits for, and
    moves onto once it's made. */
export const RUN_TOOLS = ['inpaint', 'outpaint', 'angle', 'relight', 'text'];
// About what a resolution comes to on a model other than GPT Image, whose
// sizes are exact (imageSize), and how much smaller is worth saying.
const RES_PIXELS = { '1k': 1048576, '2k': 4194304, '4k': 16777216 };
const SMALLER = 0.98;
/** The size a whole-picture edit of a `nat` picture comes back at, redrawn at
    `res`, when that's smaller than it: { w, h, exact }, else null. */
export function editShrinks(nat, { res, openai = false }) {
  if (!nat || !res || !RES_PIXELS[res]) return null;
  const [W, H] = nat;
  let w, h;
  if (openai) [w, h] = imageSize(`${W}:${H}`, res).split('x').map(Number);
  else {
    const k = Math.sqrt(RES_PIXELS[res] / (W * H));
    [w, h] = [Math.round(W * k), Math.round(H * k)];
  }
  return w < W * SMALLER ? { w, h, exact: openai } : null;
}
/** What a whole-picture edit's hint says when it comes back smaller. */
export const shrinkWords = (s) =>
  s
    ? `Comes back ${s.exact ? '' : 'about '}${s.w} × ${s.h}, smaller than your picture.`
    : '';
/** The two ways to double a picture: the id of each as a menu pick, the model
    it runs on, what it's called and what it does. */
export const UPSCALES = [
  {
    v: 'upscale',
    model: 'magnific-upscale',
    label: 'Upscale ×2',
    title: 'Upscale',
    name: 'upscale',
    says: 'Adds fine detail',
  },
  {
    v: 'upscale-faithful',
    model: 'magnific-upscale-faithful',
    label: 'Upscale ×2, faithful',
    title: 'Faithful upscale',
    name: 'faithful upscale',
    says: 'Keeps faces',
  },
];
export const upscaleOf = (v) => UPSCALES.find((u) => u.v === v);
export const isUpscale = (v) => !!upscaleOf(v);
/** What a menu says about an upscale: what it does and, when the picture's
    `size` is known, the size it'll make. */
export const upscaleSays = (u, size) =>
  size ? `${u.says} · ${size[0] * 2} × ${size[1] * 2}` : u.says;

/* ---------- marking: Select and Soften ---------- */

// Select reads the picture at most this long a side.
export const PICK_SIDE = 1024;
// How sure the model must be that a pixel is the object: under PICK_LO
// not at all, over PICK_HI wholly, soft between.
const PICK_LO = 0.35,
  PICK_HI = 0.65;
/** The object Select found where it was clicked, from the click-to-select
    model's confidence `masks` (a Float32Array a category, each `w` × `h`):
    the one surest at the click (`at`, in mask pixels) is the object (a
    lone mask that isn't sure there is read the other way round). Its alpha
    (0–255, soft at the edge) and the box it fills, or null when nothing's
    there. */
export function pickAlpha(masks, w, h, [x, y]) {
  if (!masks?.length) return null;
  const i =
    Math.min(h - 1, Math.max(0, Math.round(y))) * w +
    Math.min(w - 1, Math.max(0, Math.round(x)));
  const mask = masks.reduce((best, m) => (m[i] > best[i] ? m : best), masks[0]);
  const flip = masks.length === 1 && mask[i] < 0.5;
  if (!flip && mask[i] < 0.5) return null;
  const alpha = new Uint8ClampedArray(w * h);
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1;
  for (let k = 0; k < w * h; k++) {
    const v = flip ? 1 - mask[k] : mask[k];
    const a =
      v <= PICK_LO ? 0 : v >= PICK_HI ? 1 : (v - PICK_LO) / (PICK_HI - PICK_LO);
    alpha[k] = Math.round(a * 255);
    if (a > 0.5) {
      const px = k % w,
        py = (k - px) / w;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
  }
  return x1 < 0
    ? null
    : { alpha, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}
// Soften at its most lets a change blend this share of the picture's
// longer side past the marks.
export const SOFT_MOST = 0.04;
/** How far, in the picture's pixels, Soften at `soft` (0–100) lets a
    change blend past the marks of a `nat` picture. */
export const softPx = (soft, nat) =>
  nat
    ? (Math.max(0, Math.min(100, soft)) / 100) * SOFT_MOST * Math.max(...nat)
    : 0;
// A region blurred this much (its spread, over the distance) fades out by
// that distance, and under GROW_CUT of opaque it's gone: a straight edge's
// blur falls to 5% about 1.645 spreads out.
export const GROW_SPREAD = 1 / 1.645;
export const GROW_CUT = 13;
// Every mask's edge fades over this share of the picture's longer side, so
// no line shows where what's changed meets what's kept.
const EDGE = 0.004;
// A zone's gone once under this share of what it marked is left: cutting an
// object out with Select leaves stray pixels along its edge.
const ZONE_LEFT = 0.02;
/** Whether a zone that marked `had` pixels, `left` of them still marked, has
    been taken away. */
export const zoneEmptied = (had, left) => had > 0 && left < had * ZONE_LEFT;
/** How far, in the picture's pixels, a mask's edge fades at the least. */
export const edgePx = (nat) => (nat ? EDGE * Math.max(...nat) : 0);
// The most of a picture a subject is taken to cover: past this, what Select
// found is the background too.
const SUBJECT_MOST = 0.8;
/** Which of Select's sizes is the subject, from the share of the picture each
    covers: the largest that isn't most of it. */
export function subjectLevel(covers) {
  let best = -1;
  covers.forEach((c, i) => {
    if (c <= SUBJECT_MOST && (best < 0 || c > covers[best])) best = i;
  });
  return best < 0 ? covers.indexOf(Math.min(...covers)) : best;
}
// How far a Remove's marks grow, as a share of the longer side: a mark stopping
// just inside an object's edge leaves a rim of it behind.
const REMOVE_GROW = 0.005;
/** How far, in the picture's pixels, a Remove's marks grow. */
export const removeGrowPx = (nat) => (nat ? REMOVE_GROW * Math.max(...nat) : 0);
/** `values` (w × h of them) blurred in place by `spread` pixels: three boxes
    this wide spread as a blur that size does, and its edges carry on. */
function threeBoxes(values, w, h, spread) {
  const reach = Math.max(
    1,
    Math.floor((spread * 3 * Math.sqrt(2 * Math.PI)) / 4 / 2 + 0.25),
  );
  const line = new Float32Array(Math.max(w, h));
  const run = (start, step, len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) line[i] = values[start + i * step];
    for (let i = -reach; i <= reach; i++)
      sum += line[Math.min(len - 1, Math.max(0, i))];
    for (let i = 0; i < len; i++) {
      values[start + i * step] = sum / (2 * reach + 1);
      sum +=
        line[Math.min(len - 1, i + reach + 1)] - line[Math.max(0, i - reach)];
    }
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) run(y * w, 1, w);
    for (let x = 0; x < w; x++) run(x, w, h);
  }
}

/** Fades the alpha of `px` (RGBA, `w` × `h`) outward from what's on it, over
    about `r` pixels: what's there stays as solid as it was, and a blur of it
    (three box blurs, doubled so it's solid at the edge) spreads past it. */
export function softEdge(px, w, h, r) {
  if (!(r > 0)) return px;
  const n = w * h,
    blur = new Float32Array(n);
  for (let i = 0; i < n; i++) blur[i] = px[i * 4 + 3];
  threeBoxes(blur, w, h, r * GROW_SPREAD);
  for (let i = 0; i < n; i++) {
    const was = px[i * 4 + 3],
      faded = Math.min(255, blur[i] * 2);
    px[i * 4 + 3] =
      was || faded > GROW_CUT ? Math.round(Math.max(was, faded)) : 0;
  }
  return px;
}

/** A picture's pixels blurred in place by `spread` pixels, what a canvas's
    `filter` does where it has none (Safari). Colours count by how solid they
    are, so a see-through edge doesn't go dark. */
export function blurPixels(px, w, h, spread) {
  if (!(spread > 0)) return px;
  const n = w * h,
    solid = new Float32Array(n),
    colour = new Float32Array(n);
  for (let i = 0; i < n; i++) solid[i] = px[i * 4 + 3];
  threeBoxes(solid, w, h, spread);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) colour[i] = px[i * 4 + c] * px[i * 4 + 3];
    threeBoxes(colour, w, h, spread);
    for (let i = 0; i < n; i++)
      px[i * 4 + c] = solid[i]
        ? Math.min(255, Math.round(colour[i] / solid[i]))
        : 0;
  }
  for (let i = 0; i < n; i++) px[i * 4 + 3] = Math.round(solid[i]);
  return px;
}

/** `canvas` blurred by `spread` pixels where a canvas has no `filter`, drawn
    over itself. A wide blur is worked out smaller, which looks the same and
    is many times quicker. `small`: a canvas to work it out on. */
export function blurCanvas(
  canvas,
  spread,
  small = document.createElement('canvas'),
) {
  if (!(spread > 0)) return;
  const k = Math.min(1, 4 / spread);
  small.width = Math.max(1, Math.round(canvas.width * k));
  small.height = Math.max(1, Math.round(canvas.height * k));
  const s = small.getContext('2d');
  s.drawImage(canvas, 0, 0, small.width, small.height);
  const data = s.getImageData(0, 0, small.width, small.height);
  blurPixels(data.data, small.width, small.height, spread * k);
  s.putImageData(data, 0, 0);
  const g = canvas.getContext('2d');
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, canvas.width, canvas.height);
  g.restore();
}

/** The versions beside the edit tools of a full view: each picture its
    runs started from, then what each run made, in the order they ran.
    `runs` are { id, ref, from (the picture edited), label ('Edit',
    'Outpaint'…), at (when it started) }; `follow(ref)` says how one is going: { status ('gen',
    'done', 'failed' or 'gone'), outs (its pictures), name, error }. Each
    version is { key, asset (null while it's made, or when it failed),
    label, state ('ready', 'gen' or 'failed'), from (the picture it was
    made from; null for one it started from), run, error }. A run that's
    gone (its node removed, or never started) is left out. */
// The most earlier edits a picture lists when it's opened (its newest).
export const MOST_PAST_EDITS = 12;
export function editVersions(runs, follow) {
  const list = [],
    seen = new Set(),
    named = new Map();
  for (const run of runs) {
    const r = follow(run.ref) || { status: 'gone' };
    if (r.status === 'gone') continue;
    if (!seen.has(run.from.id)) {
      seen.add(run.from.id);
      list.push({
        key: run.from.id,
        asset: run.from,
        label: 'Original',
        state: 'ready',
        from: null,
        run: null,
      });
    }
    // A run without a name of its own is numbered by its kind: Edit,
    // Edit 2…
    const n = (named.get(run.label) || 0) + 1;
    named.set(run.label, n);
    const label = r.name || (n > 1 ? `${run.label} ${n}` : run.label);
    const outs =
      r.status === 'done' ? (r.outs || []).filter((a) => !seen.has(a.id)) : [];
    if (outs.length) {
      outs.forEach((a, i) => {
        seen.add(a.id);
        list.push({
          key: a.id,
          asset: a,
          label: outs.length > 1 ? `${label} · ${i + 1}` : label,
          state: 'ready',
          from: run.from,
          run: run.id,
        });
      });
    } else if (r.status !== 'done' || !r.outs?.length)
      list.push({
        key: run.id,
        asset: null,
        label,
        state: r.status === 'failed' ? 'failed' : 'gen',
        from: run.from,
        run: run.id,
        at: run.at,
        error: r.error || null,
      });
  }
  return list;
}

/** The model Inpaint runs on, from `models` (the marked-area editors
    first). With nothing marked, `whole`: the one it opened on, or the one
    picked then. With areas marked, the one picked while they were
    (`mark`), else `whole` when it changes just the marked areas, else the
    first `ready` model that does, so marks aren't ignored; `whole` when
    none can. */
export function inpaintModel(
  models,
  { marked, whole, mark, ready = () => true },
) {
  const of = (id) => models.find((m) => m.id === id);
  const start = of(whole) || models[0];
  if (!marked) return start;
  return (
    of(mark) ||
    (start?.masks ? start : models.find((m) => m.masks && ready(m)) || start)
  );
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- zooming in on the picture ---------- */

// How far in a picture goes, in times the size it fits the stage at, and how
// far past its edge it can be moved.
export const ZOOM_MOST = 12;
const ZOOM_PAST = 80;
/** A picture as it fits the stage: `z` times that size, its middle `x` and
    `y` screen pixels from the stage's. */
/** How a rail column `height` tall holds the tucked rail and two named versions
    under it: as they are (''), its buttons closer ('short'), or the versions'
    names left to their tooltips as well ('short tight'). */
export const railFit = (height) =>
  height <= 0 || height >= 516 ? '' : height >= 442 ? 'short' : 'short tight';

export const FITTED = { z: 1, x: 0, y: 0 };
// Keep the initial fitted area covered. A wide viewport can still fit
// one axis after zooming. Forcing it back to center on every tick loses
// the point under the cursor long before the image fills that axis.
export function keepView(v, fitted, stage) {
  const z = Math.max(1, v.z);
  if (z === 1) return FITTED;
  const most = (i) =>
    Math.max(
      (fitted[i] * (z - 1)) / 2,
      fitted[i] * z <= stage[i]
        ? 0
        : (fitted[i] * z - stage[i]) / 2 + ZOOM_PAST,
    );
  return {
    z,
    x: clamp(v.x, -most(0), most(0)),
    y: clamp(v.y, -most(1), most(1)),
  };
}
/** View `v` zoomed by `by` about a point (`at`, from the stage's middle),
    which stays where it is. */
export function zoomView(v, by, at, fitted, stage) {
  const z = clamp(v.z * by, 1, ZOOM_MOST);
  const f = z / v.z;
  return keepView(
    { z, x: at[0] - (at[0] - v.x) * f, y: at[1] - (at[1] - v.y) * f },
    fitted,
    stage,
  );
}

/* ---------- shapes ---------- */

/** The shapes Crop offers; Outpaint's are the same less Free. */
export const CROP_SHAPES = [
  'free',
  'original',
  '1:1',
  '4:5',
  '4:3',
  '3:4',
  '16:9',
  '9:16',
  '3:2',
  '2:3',
];
export const OUT_SHAPES = [
  'original',
  '1:1',
  '4:5',
  '4:3',
  '3:4',
  '16:9',
  '9:16',
  '3:2',
  '2:3',
  '21:9',
];
export const shapeLabel = (s) =>
  s === 'free' ? 'Free' : s === 'original' ? 'Original' : s;
/** Width over height for shape `s` of a `nat` image, or null for Free. */
export function ratioOf(s, nat) {
  if (s === 'free') return null;
  if (s === 'original') return nat ? nat[0] / nat[1] : null;
  const [w, h] = s.split(':').map(Number);
  return w / h;
}

/* ---------- crop ---------- */

/** The largest box of `ratio` inside a `W` × `H` image, centred on (`cx`,
    `cy`) as near as it fits; the whole image when there's no ratio. */
export function cropFit([W, H], ratio, cx = W / 2, cy = H / 2) {
  if (!ratio) return { x: 0, y: 0, w: W, h: H };
  let w = W,
    h = W / ratio;
  if (h > H) {
    h = H;
    w = H * ratio;
  }
  return {
    x: clamp(cx - w / 2, 0, W - w),
    y: clamp(cy - h / 2, 0, H - h),
    w,
    h,
  };
}

/** Box `r` after dragging `handle` ('move', an edge n/e/s/w or a corner
    such as 'nw') by (`dx`, `dy`), inside a `W` × `H` image, keeping
    `ratio` when there is one: the side or corner across from the handle
    stays put, and an edge's box grows about its middle. */
export function cropDrag(r, handle, dx, dy, [W, H], ratio, min = 16) {
  if (handle === 'move')
    return {
      ...r,
      x: clamp(r.x + dx, 0, W - r.w),
      y: clamp(r.y + dy, 0, H - r.h),
    };
  let l = r.x,
    t = r.y,
    R = r.x + r.w,
    B = r.y + r.h;
  const has = (c) => handle.includes(c);
  if (has('w')) l = clamp(l + dx, 0, R - min);
  if (has('e')) R = clamp(R + dx, l + min, W);
  if (has('n')) t = clamp(t + dy, 0, B - min);
  if (has('s')) B = clamp(B + dy, t + min, H);
  if (!ratio) return { x: l, y: t, w: R - l, h: B - t };
  let w = R - l,
    h = B - t;
  if (handle.length === 2) {
    // A corner: the larger of the two pulls, within the room it has.
    w = Math.max(w, h * ratio);
    const roomW = has('w') ? r.x + r.w : W - r.x,
      roomH = has('n') ? r.y + r.h : H - r.y;
    w = Math.min(w, roomW, roomH * ratio);
    h = w / ratio;
    const x = has('w') ? r.x + r.w - w : r.x,
      y = has('n') ? r.y + r.h - h : r.y;
    return { x, y, w, h };
  }
  // An edge: the other side follows, about the box's middle.
  if (has('e') || has('w')) {
    w = Math.min(w, H * ratio);
    h = w / ratio;
    const x = has('w') ? r.x + r.w - w : r.x;
    return { x, y: clamp(r.y + r.h / 2 - h / 2, 0, H - h), w, h };
  }
  h = Math.min(h, W / ratio);
  w = h * ratio;
  const y = has('n') ? r.y + r.h - h : r.y;
  return { x: clamp(r.x + r.w / 2 - w / 2, 0, W - w), y, w, h };
}
/** A box in whole pixels, inside the image. */
export function wholeBox(r, [W, H]) {
  const x = clamp(Math.round(r.x), 0, W - 1),
    y = clamp(Math.round(r.y), 0, H - 1);
  return {
    x,
    y,
    w: clamp(Math.round(r.w), 1, W - x),
    h: clamp(Math.round(r.h), 1, H - y),
  };
}

/* ---------- grid ---------- */

/** Where `n` equal parts of `size` meet: the gutters between them, each
    [from, to] (none wide). */
export const evenCuts = (size, n) =>
  Array.from({ length: Math.max(0, n - 1) }, (_, i) => {
    const at = (size * (i + 1)) / n;
    return [at, at];
  });
/** The parts of a side between its `cuts`, inside `trim` ([from, to], the
    side less any border): each [from, to]. */
export function partsOf(cuts, trim) {
  const out = [];
  let from = trim[0];
  for (const [a, b] of cuts) {
    out.push([from, a]);
    from = b;
  }
  out.push([from, trim[1]]);
  return out;
}
/** The pictures a grid makes: one box per part, row by row, in whole
    pixels. */
export function tilesOf(cols, rows, nat) {
  const tiles = [];
  for (const [y0, y1] of rows)
    for (const [x0, x1] of cols)
      tiles.push(wholeBox({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, nat));
  return tiles;
}

/** Which lines across an image are one flat colour, as the gutters and
    borders of a grid are: for each column (`axis` 'x') or row ('y') of
    the `w` × `h` RGBA pixels `px`, whether its brightness hardly varies. */
export function flatLines(px, w, h, axis, spread = 7) {
  const len = axis === 'x' ? w : h,
    across = axis === 'x' ? h : w;
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0,
      sq = 0;
    for (let j = 0; j < across; j++) {
      const p = (axis === 'x' ? j * w + i : i * w + j) * 4;
      const v = 0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2];
      sum += v;
      sq += v * v;
    }
    const mean = sum / across;
    out[i] = Math.sqrt(Math.max(0, sq / across - mean * mean)) < spread;
  }
  return out;
}
/** The runs of flat lines, each [from, to) in lines. */
function runsOf(flat) {
  const runs = [];
  for (let i = 0; i < flat.length; i++)
    if (flat[i]) {
      let j = i;
      while (j < flat.length && flat[j]) j++;
      runs.push([i, j]);
      i = j;
    }
  return runs;
}
/** A side of a grid, read from its flat lines: the border to leave off
    each end, and the most parts (up to 6) whose every gutter is a flat run
    near where equal parts would meet. Returns { trim, n, cuts } in lines. */
export function readSide(flat) {
  const len = flat.length;
  const runs = runsOf(flat);
  // A border: a flat run from an end, under a sixth of the side.
  let trim = [0, len];
  const first = runs[0],
    last = runs.at(-1);
  if (first && first[0] === 0 && first[1] < len / 6) trim = [first[1], trim[1]];
  if (last && last[1] === len && len - last[0] < len / 6)
    trim = [trim[0], last[0]];
  const inner = runs.filter(([a, b]) => a > trim[0] && b < trim[1]);
  const span = trim[1] - trim[0];
  for (let n = 6; n >= 2; n--) {
    const cuts = [];
    for (let i = 1; i < n; i++) {
      const at = trim[0] + (span * i) / n;
      const near = inner
        .filter(
          ([a, b]) =>
            b - a < span / n / 3 && Math.abs((a + b) / 2 - at) < span * 0.04,
        )
        .sort(
          (p, q) =>
            Math.abs((p[0] + p[1]) / 2 - at) - Math.abs((q[0] + q[1]) / 2 - at),
        )[0];
      if (!near) break;
      cuts.push(near);
    }
    if (cuts.length === n - 1) return { trim, n, cuts };
  }
  return { trim, n: 1, cuts: [] };
}
/** The grid in an image, from its RGBA pixels `px` (`w` × `h`, a small
    copy) scaled to `nat`: its columns and rows (n, cuts and trim, in the
    image's pixels), or null when it shows no grid. */
export function detectGrid(px, w, h, nat) {
  // Lines of the small copy to the image's pixels, its ends exactly. A
  // copy's line blends a gutter's edge with the picture beside it, so each
  // gutter and border grows by a line's width, keeping it out of the
  // pictures.
  const side = (s, len, size) => {
    const k = size / len,
      e = k > 1 ? Math.ceil(k) : 0;
    return {
      n: s.n,
      trim: [
        s.trim[0] ? s.trim[0] * k + e : 0,
        s.trim[1] >= len ? size : s.trim[1] * k - e,
      ],
      cuts: s.cuts.map(([a, b]) => [a * k - e, b * k + e]),
    };
  };
  const cols = side(readSide(flatLines(px, w, h, 'x')), w, nat[0]),
    rows = side(readSide(flatLines(px, w, h, 'y')), h, nat[1]);
  if (cols.n === 1 && rows.n === 1) return null;
  return { cols, rows };
}

/* ---------- outpaint ---------- */

/** An outpaint's frame for a `w` × `h` image: the smallest of `ratio` that
    holds it, `zoom` times as large. */
export function outFrame([w, h], ratio, zoom = 1) {
  let W = w,
    H = h;
  if (ratio && ratio > w / h) W = h * ratio;
  else if (ratio) H = w / ratio;
  return [W * zoom, H * zoom];
}
/** Where the image sits in the frame, from `at` (shares of the free space
    left and above it, 0 to 1). */
export const placeIn = ([w, h], [W, H], [ax, ay]) => [
  (W - w) * ax,
  (H - h) * ay,
];
/** The new space each side of the image, as shares of its width and height
    (left, top, right, bottom): what the server pads it with. */
export function padOf(nat, frame, at) {
  const [x, y] = placeIn(nat, frame, at);
  const round = (v) => Math.max(0, Math.round(v * 1e4) / 1e4);
  return [
    round(x / nat[0]),
    round(y / nat[1]),
    round((frame[0] - nat[0] - x) / nat[0]),
    round((frame[1] - nat[1] - y) / nat[1]),
  ];
}
/** What an outpaint asks for, with anything `extra` said about the new
    space. */
export const outpaintPrompt = (extra = '') =>
  'Extend this image outward to fill the empty space around it. Continue the scene naturally past its edges, with the same setting, perspective, lighting, colours, grain and style, so the whole frame reads as one seamless picture. Keep the original part exactly as it is.' +
  (extra.trim() ? ` In the new space: ${extra.trim()}` : '');

/* ---------- edit text ---------- */

// A line's mark goes this far past its letters, in shares of its height, and
// a line of longer words gets wider, up to this many times.
const TEXT_PAD = 0.3,
  TEXT_WIDEST = 1.8;
/** The part of a `nat` picture that changes for line `line` (shares), in its
    pixels: past its letters on every side, and wider if `words` are longer,
    since a mark cuts off whatever's drawn past it. */
export function textBox(line, words, nat, others = []) {
  const [W, H] = nat;
  const h = line.height * H,
    pad = h * TEXT_PAD;
  const was = Math.max(1, line.text.length),
    now = Math.max(1, String(words || '').trim().length);
  const w = line.width * W * Math.min(TEXT_WIDEST, Math.max(1, now / was));
  const cx = (line.x + line.width / 2) * W;
  const x = Math.max(0, cx - w / 2 - pad),
    right = Math.min(W, x + w + pad * 2);
  const own = line.y * H;
  let y = Math.max(0, own - pad),
    end = Math.min(H, own + h + pad);
  // It stops at a line above or below it, which would be redrawn too (on a real
  // run a small line touching the one changed came back different).
  for (const o of others) {
    if (o === line || (o.x + o.width) * W <= x || o.x * W >= right) continue;
    const top = o.y * H,
      bottom = (o.y + o.height) * H;
    if (top + bottom < own * 2 + h) y = Math.max(y, Math.min(bottom, own));
    else end = Math.min(end, Math.max(top, own + h));
  }
  return { x, y, w: right - x, h: end - y };
}
/** What's asked for a line of text: its words changed, in the same lettering,
    or taken out. */
export const textWords = (was, now) =>
  now
    ? `Change the words “${was}” to exactly “${now}”, spelled just like that, in the same lettering, size, colour and angle`
    : `Remove the words “${was}” and fill in what’s behind them, in the same style`;

/* ---------- relight ---------- */

/** The looks Relight offers: id, label, what's asked for and the colour of
    its rough look on the stage. */
export const RELIGHT_LOOKS = [
  ['golden', 'Golden hour', 'warm, low golden-hour sunlight', '#ffb060'],
  [
    'noon',
    'Noon sun',
    'hard, bright midday sunlight with crisp shadows',
    '#fff3d6',
  ],
  [
    'overcast',
    'Overcast',
    'soft, even, cool overcast daylight with gentle shadows',
    '#cbd9e8',
  ],
  ['blue', 'Blue hour', 'dim, cool blue-hour twilight', '#5c82d8'],
  [
    'studio',
    'Studio',
    'clean white studio light from a large softbox',
    '#ffffff',
  ],
  ['neon', 'Neon', 'vivid magenta and cyan neon light', '#ff4fd8'],
  [
    'candle',
    'Candlelight',
    'warm, flickering candlelight in a dark room',
    '#ff9838',
  ],
];
export const RELIGHT_STRENGTHS = [
  ['soft', 'Soft', ', subtle, with soft shadows'],
  ['clear', 'Clear', ''],
  ['bold', 'Bold', ', strong and dramatic, with deep shadows'],
];
export const relightColor = (look) =>
  (RELIGHT_LOOKS.find((l) => l[0] === look) || RELIGHT_LOOKS[0])[3];
/** How strongly the stage's rough look shows at a strength. */
export const relightGlow = (strength) =>
  ({ soft: 0.22, clear: 0.34, bold: 0.5 })[strength] ?? 0.34;
/** Where the light comes from, in words, for a lamp at `[x, y]` over the
    picture (shares). */
export function lampWords([x, y], behind = false) {
  const across = x < 0.35 ? 'left' : x > 0.65 ? 'right' : '';
  const down = y < 0.35 ? 'above' : y > 0.65 ? 'below' : '';
  const place =
    down && across
      ? `${down} and to the ${across}`
      : across
        ? `the ${across}`
        : down || 'the front';
  return behind
    ? place === 'the front'
      ? 'behind the subject'
      : `behind the subject, ${place}`
    : place;
}
/** What Relight asks for: the picture kept, its light changed, with anything
    `extra` said about it. */
export function relightPrompt({ look, strength, lamp, behind }, extra = '') {
  const said = (RELIGHT_LOOKS.find((l) => l[0] === look) ||
    RELIGHT_LOOKS[0])[2];
  const more = (RELIGHT_STRENGTHS.find((s) => s[0] === strength) ||
    RELIGHT_STRENGTHS[1])[2];
  return (
    'Relight this picture. Keep everything in it exactly as it is: the same subject, pose, expression, clothes, framing, background and detail, with nothing added, moved or removed. Change only the light. ' +
    `The new light: ${said}, coming from ${lampWords(lamp, behind)}${more}. ` +
    'Let shadows, highlights, reflections and colour fall the way that light would make them.' +
    (extra.trim() ? ` Also: ${extra.trim()}` : '')
  );
}

/* ---------- camera angle ---------- */

export const ZOOMS = [
  ['wide', 'Further'],
  ['same', 'Same'],
  ['close', 'Closer'],
];
/** Quick views around the subject, named for where the camera stands (as
    the stage shows it): label and turn. A turn turns the subject (right is
    positive), so the camera stands on the other side: Left is a turn of
    90°, the subject's right side toward the camera. */
export const AROUND_VIEWS = [
  ['Left', 90],
  ['¾ left', 45],
  ['Front', 0],
  ['¾ right', -45],
  ['Right', -90],
  ['Back', 180],
];
/** Quick heights: label and tilt (above is positive). */
export const HEIGHT_VIEWS = [
  ['Low', -30],
  ['Eye level', 0],
  ['High', 40],
  ['Top-down', 75],
];
/** A turn kept within -180° to 180°. */
export const wrapTurn = (az) => {
  const a = ((((az + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
};
/** Where the camera stands for turn `az`, said plainly: "45° left",
    "Front", "Behind" (it stands opposite the turn). */
export const camLabel = (az) =>
  az === 0
    ? 'Front'
    : Math.abs(az) >= 180
      ? 'Back'
      : `${Math.abs(az)}° ${az > 0 ? 'left' : 'right'}`;
/** How high it is: "30° above", "eye level". */
export const tiltLabel = (el) =>
  el === 0 ? 'Eye level' : `${Math.abs(el)}° ${el > 0 ? 'above' : 'below'}`;
/** The view a camera turned `az` and tilted `el` gives, in words: where
    it sees the subject from (`around`) and how high (`height`). */
export function viewName(az, el) {
  const side = az > 0 ? 'right' : 'left',
    a = Math.abs(az);
  const around =
    a === 0
      ? 'a front view'
      : a <= 30
        ? `a little to the ${side} of the front`
        : a <= 60
          ? `a three-quarter view from the ${side}`
          : a <= 120
            ? `the ${side} side, in profile`
            : a < 180
              ? `a three-quarter view from behind, on the ${side}`
              : 'a view from directly behind';
  const height =
    el >= 70
      ? 'straight down from overhead, top-down'
      : el >= 40
        ? 'from high above, looking down'
        : el > 0
          ? 'from a little above'
          : el === 0
            ? 'at eye level'
            : el > -30
              ? 'from a little below'
              : 'from low down, looking up';
  return { around, height };
}
/** Whether a view changes anything. */
export const sameView = ({ az, el, zoom }) =>
  az === 0 && el === 0 && zoom === 'same';
/** What a camera-angle run asks for. Image models keep a picture as it is
    unless told plainly that the camera moved, so it leads with the new shot
    and what changes in it (which side of the subject shows, how the
    perspective falls, how much of the frame they fill), says the framing
    must differ, and only then what stays: who and what is in it, and its
    look. Then anything `extra`. */
export function anglePrompt({ az, el, zoom }, extra = '') {
  // `az` turns the subject (right is positive), so the camera orbits the
  // other way: to see them turned right, it goes left. A camera moved left
  // sees their right side, and they face the right of the frame.
  const a = Math.abs(az),
    side = az > 0 ? 'left' : 'right',
    theirs = az > 0 ? 'right' : 'left',
    facing = az > 0 ? 'right' : 'left';
  const moves = [];
  if (a >= 180)
    moves.push('orbited 180° around the subject to stand behind them');
  else if (a) moves.push(`orbited ${a}° to the ${side} around the subject`);
  if (el > 0) moves.push(`raised to look down from ${el}° above`);
  if (el < 0) moves.push(`lowered to look up from ${-el}° below`);
  if (zoom === 'wide') moves.push('pulled back');
  if (zoom === 'close') moves.push('moved in closer');
  const { around, height } = viewName(-az, el);
  const changes = [];
  if (a >= 150)
    changes.push(
      'we now see the subject from behind: their back faces the camera',
    );
  else if (a >= 60)
    changes.push(
      `the subject is now seen in profile from their ${theirs} side, facing the ${facing} of the frame, their body turned about ${a}° from how it faced the old camera`,
    );
  else if (a)
    changes.push(
      `the subject is now turned about ${a}° toward the ${facing} of the frame, so more of their ${theirs} side shows and their other side turns away`,
    );
  if (a)
    changes.push(
      'the background, the floor and every object around them shift and turn with the new perspective, and things on that side of the frame come nearer',
    );
  if (el >= 40)
    changes.push(
      'we look down on the subject and see the top of their head and shoulders and more of the ground around them',
    );
  else if (el > 0)
    changes.push(
      'we look slightly down on the subject, the horizon higher in the frame',
    );
  else if (el <= -25)
    changes.push(
      'we look up at the subject, who towers over the camera, and see the undersides of things and more of what is above them',
    );
  else if (el < 0)
    changes.push(
      'we look slightly up at the subject, the horizon lower in the frame',
    );
  if (zoom === 'wide')
    changes.push(
      'the subject is smaller in the frame and much more of the surroundings show',
    );
  if (zoom === 'close')
    changes.push(
      'the subject fills more of the frame, closer and more detailed',
    );
  const shot = moves.length
    ? `Reshoot this scene with the camera ${moves.join(', then ')}. The new shot: ${around}, ${height}.`
    : 'Reshoot this scene from where the camera is.';
  const what = changes.length
    ? ` Because the camera has really moved, the picture changes: ${changes.join('; ')}. The composition must clearly differ from the original; do not return the same framing.`
    : '';
  return (
    shot +
    what +
    ' Keep the same subject (identity, face, build, clothing, gear and pose), the same setting and objects, the same lighting and time of day, and the same colours and art style.' +
    (extra.trim() ? ` Also: ${extra.trim()}` : '')
  );
}
/* The picture on Camera angle's stage turns in 3D to show the view: a card
   turned `az` (right is positive: its face turns to the right, as the
   subject will) and seen from `el` above, nearer or further. */
const CARD_SCALE = { wide: 0.72, same: 0.86, close: 1 };
/** The card's CSS transform for a view. */
export const cardTransform = ({ az, el, zoom }) =>
  `scale(${CARD_SCALE[zoom] || CARD_SCALE.same}) rotateX(${-el || 0}deg) rotateY(${az || 0}deg)`;

/* Camera angle's stage: the picture stands in a small 3D scene, seen from
   in front, to the right and a little above, and the camera that takes
   the new shot moves around it: around on a ring, up and down on an arc,
   nearer or further. Points are in the scene's pixels: x right, y down,
   z toward the front, the picture's middle at the origin. */

/** How far the camera stands for each distance, against the stage's
    reach (its ring and arc go with it). */
export const CAM_DIST = { wide: 1, same: 0.88, close: 0.76 };
/** How much of the picture each distance takes in. */
export const FRAME_SCALE = { wide: 1.32, same: 1, close: 0.66 };
/** Where the stage is seen from: degrees to the right, and above. */
export const SCENE_VIEW = { yaw: 45, pitch: 26 };
/** The camera's place for turn `az`, tilt `el` and distance `dist` (a
    CAM_DIST) on an orbit of radius `r`: on the far side of the turn. */
export function camPos({ az, el, dist = 1 }, r) {
  const d = r * dist,
    p = (-az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return [
    d * Math.sin(p) * Math.cos(e),
    -d * Math.sin(e),
    d * Math.cos(p) * Math.cos(e),
  ];
}
/** Scene point `p` on screen, as CSS draws a card turned
    rotateX(-pitch) rotateY(-yaw) under perspective `P`: [x, y] from the
    picture's middle, and its depth (positive is nearer). */
export function sceneToScreen(
  [x, y, z],
  P = 1200,
  { yaw, pitch } = SCENE_VIEW,
) {
  const a = (-yaw * Math.PI) / 180,
    b = (-pitch * Math.PI) / 180;
  const x1 = x * Math.cos(a) + z * Math.sin(a),
    z1 = -x * Math.sin(a) + z * Math.cos(a);
  const y2 = y * Math.cos(b) - z1 * Math.sin(b),
    z2 = y * Math.sin(b) + z1 * Math.cos(b);
  const k = P / (P - z2);
  return [x1 * k, y2 * k, z2];
}
/** How far apart two turns are, the short way round. */
export const turnApart = (a, b) => Math.abs(wrapTurn(a - b));
/** A turn as a small picture of the view shows it: a side view a little
    short of edge-on (where a card can't be seen), then on round to the
    back. */
export const turnShown = (az) => {
  const a = Math.abs(az);
  return Math.sign(az) * (a <= 90 ? a * 0.6 : 54 + ((a - 90) * 126) / 90);
};
/** A tilt as a small picture shows it: a top-down view short of flat. */
export const tiltShown = (el) => el * 0.78;
/* ---------- layers ---------- */

/* The Layers editor (LayerEditor.jsx) keeps a composition on the image's
   node: its size and its layers, bottom to top. An image layer is a file
   in a frame (x, y, w, h, in the composition's pixels); a text layer is
   words at a place and size. Runs it started (a split, a new element, a
   changed layer) wait in `runs` until their files arrive. */

/** A new composition of the image `asset`, `nat` in size: the image as its
    only layer. */
export const newComp = (asset, [w, h]) => ({
  of: asset.id,
  w,
  h,
  items: [
    {
      id: 'original',
      type: 'image',
      asset: asset.id,
      name: 'Original',
      x: 0,
      y: 0,
      w,
      h,
    },
  ],
  runs: [],
});
/** The layers a split's files make, bottom to top, each filling the frame
    (the server placed each where it sits): the scene behind them first. */
export const splitItems = (files, { w, h }, uid) =>
  files.map((a, i) => ({
    id: uid(),
    type: 'image',
    asset: a.id,
    name: i === 0 ? 'Background' : String(a.name || `Layer ${i}`).slice(0, 60),
    x: 0,
    y: 0,
    w,
    h,
  }));
/** Composition `comp` with a finished run's files in it: a split's layers
    above the original (hidden now, kept below them), a new element on top,
    a changed layer's new file in its place. */
export function landRun(comp, run, files, uid) {
  const runs = comp.runs.filter((r) => r.job !== run.job);
  if (!files.length) return { ...comp, runs };
  if (run.kind === 'split') {
    const items = comp.items.map((it) =>
      it.id === 'original' ? { ...it, hidden: true } : it,
    );
    const at = items.findIndex((it) => it.id === 'original') + 1;
    items.splice(at, 0, ...splitItems(files, comp, uid));
    return { ...comp, items, runs, split: run.job };
  }
  if (run.kind === 'change')
    return {
      ...comp,
      runs,
      items: comp.items.map((it) =>
        it.id === run.target ? { ...it, asset: files[0].id } : it,
      ),
    };
  return {
    ...comp,
    runs,
    items: [
      ...comp.items,
      {
        id: uid(),
        type: 'image',
        asset: files[0].id,
        name: run.name || 'Element',
        x: 0,
        y: 0,
        w: comp.w,
        h: comp.h,
      },
    ],
  };
}
/** The box of a picture's pixels that show (alpha above `cut`), from its
    RGBA `px` (`w` × `h`), as shares of its size: [x0, y0, x1, y1]. The
    whole of it when nothing shows. */
export function alphaBox(px, w, h, cut = 8) {
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > cut) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return [0, 0, 1, 1];
  return [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h];
}
/** Where a layer shows, in the composition's pixels: its frame's `box`
    share (alphaBox), or the whole frame. */
export function seenBox(item, box = [0, 0, 1, 1]) {
  return {
    x: item.x + box[0] * item.w,
    y: item.y + box[1] * item.h,
    w: (box[2] - box[0]) * item.w,
    h: (box[3] - box[1]) * item.h,
  };
}
/** A layer moved by (`dx`, `dy`). */
export const moveItem = (item, dx, dy) => ({
  ...item,
  x: item.x + dx,
  y: item.y + dy,
});
/** A layer stretched by `kx` across and `ky` down about point (`ox`, `oy`);
    text, which can't stretch, by the larger. */
export function stretchItem(item, kx, ky, ox, oy) {
  if (item.type === 'text') return scaleItem(item, Math.max(kx, ky), ox, oy);
  return {
    ...item,
    x: ox + (item.x - ox) * kx,
    y: oy + (item.y - oy) * ky,
    w: item.w * kx,
    h: item.h * ky,
  };
}
/** A layer scaled by `k` about point (`ox`, `oy`), its shape kept; text by
    its size. */
export function scaleItem(item, k, ox, oy) {
  const x = ox + (item.x - ox) * k,
    y = oy + (item.y - oy) * k;
  if (item.type === 'text')
    return { ...item, x, y, size: Math.max(4, item.size * k) };
  return { ...item, x, y, w: item.w * k, h: item.h * k };
}
/** Layers `items` with the one at `from` moved to `to` (indices, bottom up). */
export function reorder(items, from, to) {
  const next = items.slice();
  const [it] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, it);
  return next;
}

/* A layer's look, as an image editor gives it: turned (`rot`, degrees),
   flipped, blended with what's below (`blend`), and its effects (`fx`,
   effects.js: what a layer kept before Effects, adjustments and a
   `shadow`, read as effects). The stage draws it with CSS (and a picture's
   pixel effects on a canvas) and the flattened picture with a canvas,
   alike. */
export const BLENDS = [
  ['normal', 'Normal'],
  ['multiply', 'Multiply'],
  ['screen', 'Screen'],
  ['overlay', 'Overlay'],
  ['darken', 'Darken'],
  ['lighten', 'Lighten'],
  ['color-dodge', 'Color dodge'],
  ['color-burn', 'Color burn'],
  ['hard-light', 'Hard light'],
  ['soft-light', 'Soft light'],
  ['difference', 'Difference'],
  ['exclusion', 'Exclusion'],
  ['hue', 'Hue'],
  ['saturation', 'Saturation'],
  ['color', 'Color'],
  ['luminosity', 'Luminosity'],
];
/** Colour `c` (#rgb, #rrggbb, #rrggbbaa, rgb() or rgba()) at `a` more
    opacity, as rgba(); black when it can't be read. */
export function rgba(c, a = 1) {
  const s = String(c || '').trim();
  let r = 0,
    g = 0,
    b = 0,
    o = 1,
    m;
  if ((m = /^#?([0-9a-f]{3})$/i.exec(s)))
    [r, g, b] = [...m[1]].map((x) => parseInt(x + x, 16));
  else if ((m = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s))) {
    const n = parseInt(m[1], 16);
    [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
    if (m[2]) o = parseInt(m[2], 16) / 255;
  } else if (
    (m =
      /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(
        s,
      ))
  ) {
    [r, g, b] = [m[1], m[2], m[3]].map(Number);
    if (m[4]) o = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : Number(m[4]);
  }
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+(o * a).toFixed(3)})`;
}
/** A layer's CSS filter at `k` screen pixels to each of its own: its
    effects, or '' when it has none. `pixels`: whether a picture's pixel
    effects are drawn on a canvas instead (else those CSS can draw are
    written too). */
export const filterOf = (it, k = 1, { pixels = false } = {}) =>
  cssOf(effectsOf(it), { k, pixels });
/** A layer's turn and flips, as a CSS transform about its middle. */
export const turnOf = (it) =>
  [
    it.rot ? `rotate(${it.rot}deg)` : '',
    it.flipX || it.flipY
      ? `scale(${it.flipX ? -1 : 1}, ${it.flipY ? -1 : 1})`
      : '',
  ]
    .filter(Boolean)
    .join(' ') || 'none';
/** Where a picture's pixels show (alphaBox `box`) once it's flipped. */
export const flipBox = ([x0, y0, x1, y1], it) => [
  it.flipX ? 1 - x1 : x0,
  it.flipY ? 1 - y1 : y0,
  it.flipX ? 1 - x0 : x1,
  it.flipY ? 1 - y0 : y1,
];
/** Point `p` ([x, y]) in a layer's own unturned frame: turned back about the
    middle of `f`, its frame. */
export function unturn([x, y], f, rot = 0) {
  if (!rot) return [x, y];
  const cx = f.x + f.w / 2,
    cy = f.y + f.h / 2,
    a = (-rot * Math.PI) / 180;
  const dx = x - cx,
    dy = y - cy;
  return [
    cx + dx * Math.cos(a) - dy * Math.sin(a),
    cy + dx * Math.sin(a) + dy * Math.cos(a),
  ];
}
/** Point `p` turned `rot` degrees about the middle of frame `f` (where a
    point of a turned layer shows). */
export const turnAbout = (p, f, rot = 0) => unturn(p, f, -rot);
/** The frame a `iw` × `ih` picture takes when it replaces layer `it`'s, `box`
    where the old one's pixels show: as large as fits in it, its shape kept, its
    middle where that one's was (turned with the layer). */
export function swapFrame(it, box, iw, ih) {
  const k = Math.min(box.w / iw, box.h / ih);
  const w = iw * k,
    h = ih * k;
  const [x, y] = turnAbout(
    [box.x + box.w / 2, box.y + box.h / 2],
    it,
    it.rot || 0,
  );
  return { x: x - w / 2, y: y - h / 2, w, h };
}
/** Box `b` of a layer turned `rot` degrees about the middle of its frame
    `f`, as the upright box around it. */
export function turnedBox(b, f, rot = 0) {
  if (!rot) return { x: b.x, y: b.y, w: b.w, h: b.h };
  const pts = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h],
  ].map((p) => turnAbout(p, f, rot));
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** How far to move a turned layer whose frame went from `f0` to `f1` (a
    resize about point `o` of its own, upright frame) so `o` stays where it
    showed: [dx, dy]. */
export function keepPoint(o, f0, f1, rot = 0) {
  if (!rot) return [0, 0];
  const a = turnAbout(o, f0, rot),
    b = turnAbout(o, f1, rot);
  return [a[0] - b[0], a[1] - b[1]];
}
/** Layer `it` (its frame `f`) turned to `rot` degrees about point `c` of
    its own upright frame (the middle of where its pixels show), as an
    editor turns a layer about its middle: a layer turns about its frame's
    middle, so it also moves to keep `c` where it showed. */
export function spinAbout(it, f, c, rot) {
  const a = turnAbout(c, f, it.rot || 0),
    b = turnAbout(c, f, rot);
  return {
    ...it,
    rot: wrapDeg(rot) || undefined,
    x: it.x + a[0] - b[0],
    y: it.y + a[1] - b[1],
  };
}
/** A turn in degrees, from -180 to 180. */
export const wrapDeg = (a) => {
  // (Kept to a millionth, so 20.9 stays 20.9 and not 20.899999999999977.)
  const r = Math.round((((((a + 180) % 360) + 360) % 360) - 180) * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
};
/** A picture's see-through mask `m` ({ w, h, a }: alpha, a small copy) at
    shares (`u`, `v`) of it: the most opaque pixel within `r` of there. */
export function alphaAt(m, u, v, r = 1) {
  if (u < 0 || v < 0 || u > 1 || v > 1) return 0;
  const cx = Math.min(m.w - 1, Math.floor(u * m.w)),
    cy = Math.min(m.h - 1, Math.floor(v * m.h));
  let best = 0;
  for (let y = Math.max(0, cy - r); y <= Math.min(m.h - 1, cy + r); y++)
    for (let x = Math.max(0, cx - r); x <= Math.min(m.w - 1, cx + r); x++)
      best = Math.max(best, m.a[y * m.w + x]);
  return best;
}
/** How far to move a layer whose pixels show at box `b` to line it up with
    the picture's `how` (left, center, right, top, middle or bottom). */
export function alignBy(b, comp, how) {
  return {
    left: [-b.x, 0],
    center: [comp.w / 2 - (b.x + b.w / 2), 0],
    right: [comp.w - (b.x + b.w), 0],
    top: [0, -b.y],
    middle: [0, comp.h / 2 - (b.y + b.h / 2)],
    bottom: [0, comp.h - (b.y + b.h)],
  }[how];
}
/** Layers `items` with layer `id` brought to the front or one up
    ('forward'), or sent one down ('backward') or to the back; the original
    picture stays at the bottom. */
export function arrange(items, id, how) {
  const i = items.findIndex((it) => it.id === id);
  if (i < 0) return items;
  const floor = items[0]?.id === 'original' && id !== 'original' ? 1 : 0;
  const to = {
    front: items.length - 1,
    forward: i + 1,
    backward: i - 1,
    back: floor,
  }[how];
  return reorder(items, i, Math.max(floor, Math.min(items.length - 1, to)));
}
/** A copy of a layer, a little down and to the right. */
export const copyOf = (it, uid, by = 20) => ({
  ...it,
  id: uid(),
  name: `${it.name || 'Layer'} copy`,
  x: it.x + by,
  y: it.y + by,
});

/* Groups: layers kept together under a name, as in Figma (`comp.groups`,
   each { id, name, shut, hidden, locked }; a layer's group is its `g`).
   A group's layers sit next to each other in the stack and show, hide,
   lock and move together. A group holds two or more layers, and groups
   don't nest; the original picture isn't grouped. */

/** Layer `it`'s group in `comp`, or null. */
export const groupOf = (comp, it) =>
  (it?.g && comp.groups?.find((g) => g.id === it.g)) || null;
/** Whether a layer is hidden, or locked: itself or by its group. */
export const isHidden = (comp, it) =>
  !!(it.hidden || groupOf(comp, it)?.hidden);
export const isLocked = (comp, it) =>
  !!(it.locked || groupOf(comp, it)?.locked);
/** The layers of group `gid`, bottom to top. */
export const membersOf = (comp, gid) => comp.items.filter((it) => it.g === gid);
const dropG = ({ g, ...it }) => it;
/** `comp` with its groups in order: a group with fewer than two layers
    let go, and each group's layers together, where its top layer is. */
export function tidyGroups(comp) {
  const groups = (comp.groups || []).filter(
    (g) => comp.items.filter((it) => it.g === g.id).length >= 2,
  );
  const ids = new Set(groups.map((g) => g.id));
  let items = comp.items.map((it) => (it.g && !ids.has(it.g) ? dropG(it) : it));
  for (const g of groups) {
    const top = items.map((it) => it.g).lastIndexOf(g.id);
    const members = items.filter((it) => it.g === g.id),
      rest = items.filter((it) => it.g !== g.id);
    const before = items.slice(0, top + 1).filter((it) => it.g !== g.id).length;
    items = [...rest.slice(0, before), ...members, ...rest.slice(before)];
  }
  const { groups: _, ...out } = comp;
  return groups.length ? { ...out, items, groups } : { ...out, items };
}
/** `comp` with layers `ids` in a new group (`uid` names it), where the top
    one of them is; any of them in other groups leave those. Null when
    fewer than two can be grouped. */
export function groupLayers(comp, ids, uid, name) {
  const pick = new Set(ids);
  const members = comp.items.filter(
    (it) => pick.has(it.id) && it.id !== 'original',
  );
  if (members.length < 2) return null;
  const id = uid();
  const n =
    Math.max(
      0,
      ...(comp.groups || []).map(
        (g) => Number(/^Group (\d+)$/.exec(g.name)?.[1]) || 0,
      ),
    ) + 1;
  const top = comp.items.map((it) => members.includes(it)).lastIndexOf(true);
  const rest = comp.items.filter((it) => !members.includes(it));
  const before = comp.items
    .slice(0, top + 1)
    .filter((it) => !members.includes(it)).length;
  const items = [
    ...rest.slice(0, before),
    ...members.map((it) => ({ ...it, g: id })),
    ...rest.slice(before),
  ];
  return {
    comp: tidyGroups({
      ...comp,
      items,
      groups: [...(comp.groups || []), { id, name: name || `Group ${n}` }],
    }),
    id,
  };
}
/** `comp` with groups `gids` let go, their layers kept where they are. */
export function ungroupLayers(comp, gids) {
  const out = new Set(gids);
  return tidyGroups({
    ...comp,
    items: comp.items.map((it) => (out.has(it.g) ? dropG(it) : it)),
    groups: (comp.groups || []).filter((g) => !out.has(g.id)),
  });
}
/** Layers `items` with layers `ids` moved together in the stack: to the
    front or back, or one step forward or backward past the next layer (or
    the next whole group). Kept within their group when they're all in one
    and not the whole of it; the original picture stays at the bottom. */
export function arrangeLayers(items, ids, how) {
  const pick = new Set(ids);
  const mine = items.filter((it) => pick.has(it.id));
  if (!mine.length) return items;
  const gs = new Set(mine.map((it) => it.g || ''));
  const inside =
    gs.size === 1 &&
    mine[0].g &&
    items.some((it) => it.g === mine[0].g && !pick.has(it.id))
      ? mine[0].g
      : null;
  const lo = inside
    ? items.findIndex((it) => it.g === inside)
    : items[0]?.id === 'original' && !pick.has('original')
      ? 1
      : 0;
  const hi = inside
    ? items.map((it) => it.g).lastIndexOf(inside)
    : items.length - 1;
  const rest = items.filter((it) => !pick.has(it.id));
  const first = items.indexOf(mine[0]),
    last = items.indexOf(mine.at(-1));
  const others = items.slice(lo, hi + 1).filter((it) => !pick.has(it.id));
  if (!others.length) return items;
  // Where the block goes in `rest`.
  let at;
  if (how === 'front') at = rest.indexOf(others.at(-1)) + 1;
  else if (how === 'back') at = rest.indexOf(others[0]);
  else if (how === 'forward') {
    const next = items.slice(last + 1, hi + 1).find((it) => !pick.has(it.id));
    if (!next) return items;
    // (Past a whole group, unless they're moving inside it.)
    const end =
      next.g && next.g !== inside
        ? rest.map((it) => it.g).lastIndexOf(next.g)
        : rest.indexOf(next);
    at = end + 1;
  } else {
    const prev = items
      .slice(lo, first)
      .reverse()
      .find((it) => !pick.has(it.id));
    if (!prev) return items;
    at =
      prev.g && prev.g !== inside
        ? rest.findIndex((it) => it.g === prev.g)
        : rest.indexOf(prev);
  }
  return [...rest.slice(0, at), ...mine, ...rest.slice(at)];
}
/** Layers `items` with layers `ids` (one, or a whole group) dropped on the
    layer at `to`: into its place, above it when they came from below and
    below it when from above, as a list reorders. In group `g` (none when
    null; their own when undefined). */
export function moveRows(items, ids, to, g) {
  const pick = new Set(ids);
  const target = items[to];
  if (!target || pick.has(target.id)) return items;
  const block = items
    .filter((it) => pick.has(it.id))
    .map((it) => (g === undefined ? it : g ? { ...it, g } : dropG(it)));
  const rest = items.filter((it) => !pick.has(it.id));
  const up = items.findIndex((it) => pick.has(it.id)) < to;
  const at = rest.indexOf(target) + (up ? 1 : 0);
  return [...rest.slice(0, at), ...block, ...rest.slice(at)];
}
/** The box around boxes `bs` ({ x, y, w, h }), or null. */
export function unionBox(bs) {
  if (!bs.length) return null;
  const x = Math.min(...bs.map((b) => b.x)),
    y = Math.min(...bs.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...bs.map((b) => b.x + b.w)) - x,
    h: Math.max(...bs.map((b) => b.y + b.h)) - y,
  };
}

/* Smart guides: a layer being moved snaps its edges and middle to the
   picture's edges and middle and to the other layers', within `tol`
   composition pixels, and the lines it snapped to are drawn. */

/** What a moved layer can line up with: the picture, and each other layer
    shown (`boxes`, where each shows), as boxes. */
export const snapTargets = (comp, boxes) => [
  { x: 0, y: 0, w: comp.w, h: comp.h, frame: true },
  ...boxes,
];
const lines = (b, axis) =>
  axis === 'x'
    ? [b.x, b.x + b.w / 2, b.x + b.w]
    : [b.y, b.y + b.h / 2, b.y + b.h];
/** The nearest line of `targets` to any of `own` (positions on `axis`),
    within `tol`: { d (how far to move), at } or null. */
function nearest(own, targets, axis, tol) {
  let best = null;
  for (const t of targets)
    for (const at of lines(t, axis))
      for (const e of own) {
        const d = at - e;
        if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d)))
          best = { d, at };
      }
  return best;
}
/** The guide lines for a box `b` lined up at `at` on `axis`: one line,
    from the furthest of it and every target meeting that line. */
function guideAt(b, targets, axis, at) {
  const other = axis === 'x' ? 'y' : 'x',
    size = axis === 'x' ? 'h' : 'w';
  let from = b[other],
    to = b[other] + b[size];
  for (const t of targets)
    if (lines(t, axis).some((v) => Math.abs(v - at) < 0.5)) {
      from = Math.min(from, t[other]);
      to = Math.max(to, t[other] + t[size]);
    }
  return { axis, at, from, to };
}
/** Box `b` (where a moved layer shows) snapped to `targets`: how far to
    move it (`dx`, `dy`) and the guides to draw. */
export function snapMove(b, targets, tol) {
  const sx = nearest(lines(b, 'x'), targets, 'x', tol),
    sy = nearest(lines(b, 'y'), targets, 'y', tol);
  const dx = sx?.d || 0,
    dy = sy?.d || 0;
  const moved = { ...b, x: b.x + dx, y: b.y + dy };
  const guides = [];
  if (sx) guides.push(guideAt(moved, targets, 'x', sx.at));
  if (sy) guides.push(guideAt(moved, targets, 'y', sy.at));
  return { dx, dy, guides };
}
/** A scale `k` about corner `o` of box `b0` (the dragged corner starting at
    `c0`), snapped so the dragged corner meets a target line on one axis:
    the scale to use and its guides. */
export function snapScale(b0, k, o, c0, targets, tol) {
  const c = { x: o.x + (c0.x - o.x) * k, y: o.y + (c0.y - o.y) * k };
  const sx =
      Math.abs(c0.x - o.x) > 1 ? nearest([c.x], targets, 'x', tol) : null,
    sy = Math.abs(c0.y - o.y) > 1 ? nearest([c.y], targets, 'y', tol) : null;
  const pick =
    sx && (!sy || Math.abs(sx.d) <= Math.abs(sy.d))
      ? ['x', sx]
      : sy
        ? ['y', sy]
        : null;
  if (!pick) return { k, guides: [] };
  const [axis, s] = pick;
  const k2 = (s.at - o[axis]) / (c0[axis] - o[axis]);
  if (!(k2 > 0.05)) return { k, guides: [] };
  const box = {
    x: o.x + (b0.x - o.x) * k2,
    y: o.y + (b0.y - o.y) * k2,
    w: b0.w * k2,
    h: b0.h * k2,
  };
  return { k: k2, guides: [guideAt(box, targets, axis, s.at)] };
}

/** What a split asks for, given what to separate (blank: everything). */
export const splitPrompt = (what) =>
  what.trim() ? `Separate: ${what.trim()}` : '';
/** What a new element asks for: drawn on transparency, as it would look in
    the reference image's scene. */
export const elementPrompt = (what) =>
  `Draw only ${what.trim()}, as it would look in the scene of the reference image: the same art style, lighting, colours and perspective, at a size and place in the frame where it would sit in that scene. Nothing else: a fully transparent background.`;
/** What changing a layer asks for. */
export const changePrompt = (what) =>
  `Change this element: ${what.trim()}. Keep its style, and keep it at the same place and size in the frame, on a fully transparent background.`;
/** What a composition run asks for: one finished picture of the layers as
    placed, then anything `extra`. */
export const composePrompt = (extra = '') =>
  'Turn this layered composition into one finished, seamless image. Keep every element where it is placed and as large as it is, and keep its look; blend them into one scene with matching light, shadows, reflections, perspective, colour and grain, filling any gaps naturally. Any text stays exactly as written.' +
  (extra.trim() ? ` Also: ${extra.trim()}` : '');

/* Text layers' fonts: any on Fil's list (src/data/fonts.js) or on this
   computer, by name. A layer from before names one of four looks instead,
   each its font's. */
const LOOK_FONT = {
  sans: 'Inter',
  serif: 'Playfair Display',
  display: 'Bebas Neue',
  mono: 'JetBrains Mono',
};
/** The font text layer font `f` (a name, or a look) is set in. */
export const fontName = (f) => fontCalled(LOOK_FONT[f] || f)?.name || 'Inter';
/** Its CSS stack. */
export const fontOf = (f) => fontStack(fontCalled(fontName(f)));
/** Composition `comp` with its text layers in font `from` in `to`. */
export const replaceFont = (comp, from, to) => ({
  ...comp,
  items: comp.items.map((it) =>
    it.type === 'text' && fontName(it.font) === from ? { ...it, font: to } : it,
  ),
});

/* ---------- files ---------- */

/** What a tool's result is called, after `source` (its node's name, or its
    picture's), a prompt-long one cut at its first clause or a word:
    "A heroine in a ruined cathedral · crop". */
export function toolName(source, what) {
  const base = String(source || 'Image')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[\\/*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  let name = base;
  if (name.length > 48) {
    const clause = name.slice(16, 60).search(/[,;:.–—]/);
    name =
      clause >= 0
        ? name.slice(0, 16 + clause)
        : name
            .slice(0, 49)
            .replace(/\s+\S*$/, '')
            // …and not on a word that leads on.
            .replace(
              /(?:\s+(?:a|an|the|of|in|on|by|with|and|for|to|at))+$/i,
              '',
            );
  }
  name = name
    .replace(/[:]/g, ' ')
    .replace(/[\s,.;:–—-]+$/, '')
    .replace(/\s+/g, ' ');
  return `${name || 'Image'} · ${what}`;
}
/** A file name for a picture made from `asset`'s (its name, or prompt):
    "A heroine in a ruined cathedral · crop.png". */
export const madeName = (asset, what, ext) =>
  `${toolName(asset?.name || asset?.prompt, what)}.${ext}`;
/** File `file` (named by madeName) named after `source` instead: a canvas's
    node, rather than the picture on it. */
export function madeFrom(file, source) {
  const m = source && /· ([^·]+)\.(\w+)$/.exec(file.name);
  return m
    ? new File([file], madeName({ name: source }, m[1], m[2]), {
        type: file.type,
      })
    : file;
}
