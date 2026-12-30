import { useImageZoom, ZoomStep } from './ImageZoom.jsx';
import ShapePicker from './ShapePicker.jsx';
import { useEditRoute, readEditRoute, vectorEdit } from './subscriptionEdit.js';
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { Icon, useUI, Boundary, PartTrouble, lazyPart } from './ui.jsx';
import {
  canUpscale,
  nearestRatio,
  isSvgAsset,
  isProseAsset,
} from '../../server/models.js';
import {
  Lightbox,
  canCutout,
  useImageSize,
  downloadHref,
  downloadClick,
  creditsFor,
  creditRange,
  fmtRange,
  fmtRes,
  makersFor,
  MakerMark,
  makeItems,
  modelItems,
  settingsFor,
  unavailable,
} from './media.jsx';
import { saveLastModels, startModelFor } from './lastModels.js';
import {
  MOST_PICTURES,
  REMOVE_NOTE,
  placeOf,
  promptOf,
  titleOf,
} from './editPrompt.js';
import { showUrl, svgDataUrl, svgViewBox } from './svg.js';
import { MAKE_MEDIA, feedOf, frameCanvas, showing } from './makeFrom.js';
import VersionMenu from './design/VersionMenu.jsx';
import { versionWhen } from './design/DesignHistory.jsx';
import { restoreWithSite } from './design/siteRestore.js';
import { SYSTEM_MIME } from './designSystem.js';
import { isDataAsset } from './siteData.js';
import { isPlanAsset } from './plans.js';
import { isPostAsset } from './posts.js';
import { isCustomAsset } from './customNode.js';
import {
  EDIT_TOOLS,
  FITTED,
  RUN_TOOLS,
  GROW_CUT,
  GROW_SPREAD,
  blurCanvas,
  editVersions,
  edgePx,
  inpaintModel,
  keepView,
  subjectLevel,
  removeGrowPx,
  shrinkWords,
  editShrinks,
  softEdge,
  softPx,
  zoneEmptied,
  zoomView,
} from './imageTools.js';
import { selectAt, selectLoaded, warmSelect } from './selectObject.js';
import {
  videoTools,
  firstVideoTool,
  VIDEO_ACTIONS,
  trimClock,
} from './video/videoTools.js';
import { frameWord } from './video/frames.js';
import { ExportVideo, siteOfPage } from './MotionExport.jsx';
import {
  ToolRail,
  TOOL_VIEWS,
  VersionStrip,
  fileOf,
  followed,
} from './ImageTools.jsx';

// Design and the Layers tool load when a full view that has them opens, not
// with the studio, and show once they have.
const loadDesign = () => import('./design/DesignStudio.jsx');
const loadLayers = () => import('./LayerEditor.jsx');
// The 3D editor (three.js and its tools), only once a model's Edit opens.
const loadModel = () => import('./model3d/ModelEditor.jsx');
// A video's Edit (eye contact, light, colour and effects), once it opens.
const loadLook = () => import('./video/VideoLook.jsx');
// Its Trim and Crop, once its Edit opens on them.
const loadVideoTools = () => import('./video/VideoTools.jsx');
const Design = lazyPart(loadDesign);
const Layers = lazyPart(loadLayers);
const Model = lazyPart(loadModel);
const Look = lazyPart(loadLook);
const VIDEO_VIEWS = {
  trim: lazyPart(() =>
    loadVideoTools().then((m) => ({ default: m.VideoTrim })),
  ),
  crop: lazyPart(() =>
    loadVideoTools().then((m) => ({ default: m.VideoCrop })),
  ),
};
/** A video's Trim or Crop (`id`), video/VideoTools.jsx. */
function VideoTool({ id, ...props }) {
  const View = VIDEO_VIEWS[id];
  const what = id === 'trim' ? 'Trimming the video' : 'Cropping the video';
  return (
    <Boundary
      name={`the video's ${id}`}
      fallback={(error) => (
        <PartTrouble what={what} error={error} onClose={props.onClose} />
      )}
    >
      <Suspense fallback={null}>
        <View {...props} />
      </Suspense>
    </Boundary>
  );
}
function VideoLook(props) {
  return (
    <Boundary
      name="the video's Edit"
      fallback={(error) => (
        <PartTrouble
          what="Editing the video"
          error={error}
          onClose={props.onClose}
        />
      )}
    >
      <Suspense fallback={null}>
        <Look {...props} />
      </Suspense>
    </Boundary>
  );
}
function ModelEditor(props) {
  // A failure in the 3D editor shows here, with its cause, not over Fil.
  return (
    <Boundary
      name="the 3D editor"
      fallback={(error) => (
        <PartTrouble
          what="The 3D editor"
          error={error}
          onClose={props.onClose}
        />
      )}
    >
      <Suspense fallback={null}>
        <Model {...props} />
      </Suspense>
    </Boundary>
  );
}
function DesignStudio(props) {
  return (
    <Suspense fallback={null}>
      <Design {...props} />
    </Suspense>
  );
}
function LayerEditor(props) {
  return (
    <Suspense fallback={null}>
      <Layers {...props} />
    </Suspense>
  );
}
/** Loads Design (with the tools it loads on first use) and Layers ahead,
    while the studio's idle (Workspace). */
export const preloadEditors = () =>
  Promise.all([loadDesign().then((m) => m.prefetchDesign()), loadLayers()]);

// Each edit tool's screen beside Inpaint's (ImageEditor).
const VIEWS = { ...TOOL_VIEWS, layers: LayerEditor };

/* The image editor: one image full screen, to mark the areas to change
   (paint, lasso or box them, or click an object to select it; erase to
   take some back) and say what each should become; or, inverted, to mark
   what to keep and say what the rest becomes. Soften lets a change blend
   past the marks. A mark in a new place starts a zone, numbered on the
   image, and asks what should change there; marks touching a zone join it.
   Each zone's note adds a line to the prompt, after which comes anything
   for the whole image. Generate sends the prompt with a mask of the marked
   areas (WorkspaceCanvas runEdit, Workspace editImage). An SVG made in code
   is edited in code: it runs again on a Code model as an SVG, from its
   markup, with the marked changes told by where they are.
   Marks are kept as strokes and shapes in the image's own pixels, so undo
   replays them and the mask is drawn at the image's full size. */

const DE_TOOLS = {
  whole: 'Ganze Grafik',
  brush: 'Pinsel',
  pick: 'Auswählen',
  lasso: 'Lasso',
  box: 'Rechteck',
  erase: 'Radierer',
  hand: 'Hand',
};
const TOOLS = [
  ['brush', 'Brush', 'B', 'brush'],
  ['pick', 'Select', 'W', 'wand'],
  ['lasso', 'Lasso', 'L', 'lasso'],
  ['box', 'Box', 'M', 'box-select'],
  ['erase', 'Eraser', 'E', 'eraser'],
  ['hand', 'Hand', 'H', 'hand'],
];
const SVG_TOOLS = [['whole', 'Whole graphic', 'V', 'pointer'], ...TOOLS];
// The marks are shown on a canvas at most this long a side; the mask itself
// is drawn at the image's size.
const SHOWN = 2048;
// Brush sizes, in screen pixels.
const MIN_SIZE = 6,
  MAX_SIZE = 240;
// A mark this close to a zone (a share of the image's longer side) joins it.
const NEAR = 0.02;
// A Select click this close to the last one (the same share, or these screen
// pixels with the picture where it was) is on the same thing: it takes the
// next size. A first mark refits the picture, which moves it under the pointer.
const SAME_SPOT = 0.015,
  SAME_SPOT_PX = 12;

/** Mask canvas `mask` with its soft edge made solid and a little wider, so
    taking an object out takes all of it, with no faint line left round it. */
function solid(mask) {
  const ctx = mask.getContext('2d');
  const data = ctx.getImageData(0, 0, mask.width, mask.height);
  for (let i = 3; i < data.data.length; i += 4)
    if (data.data[i]) data.data[i] = 255;
  ctx.putImageData(data, 0, 0);
  const copy = document.createElement('canvas');
  copy.width = mask.width;
  copy.height = mask.height;
  copy.getContext('2d').putImageData(data, 0, 0);
  for (const [x, y] of [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    ctx.drawImage(copy, x, y);
  return mask;
}
// A selected object's mask in each colour it's been drawn in.
const tints = new WeakMap();
/** Mask canvas `mask` (white where the object is) in `color`. */
function tinted(mask, color) {
  if (!tints.has(mask)) tints.set(mask, new Map());
  const by = tints.get(mask);
  if (!by.has(color)) {
    const c = document.createElement('canvas');
    c.width = mask.width;
    c.height = mask.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    by.set(color, c);
  }
  return by.get(color);
}
/** Draws mark `op` (in image pixels) onto `ctx` in `color`: strokes,
    shapes and selected objects add to the marked area, erasing (or an
    object taken out) takes from it, and clear empties it. */
function drawOp(ctx, op, color) {
  if (op.t === 'clear' || op.replace) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!op.replace) return;
  }
  if (op.t === 'pick') {
    ctx.globalCompositeOperation = op.cut ? 'destination-out' : 'source-over';
    ctx.drawImage(tinted(op.mask, color), 0, 0, op.w, op.h);
    return;
  }
  ctx.globalCompositeOperation =
    op.t === 'erase' ? 'destination-out' : 'source-over';
  ctx.fillStyle = ctx.strokeStyle = color;
  if (op.t === 'box') {
    ctx.fillRect(op.x, op.y, op.w, op.h);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(...op.pts[0]);
  for (const p of op.pts.slice(1)) ctx.lineTo(...p);
  if (op.t === 'lasso') {
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (op.pts.length === 1) {
    ctx.arc(op.pts[0][0], op.pts[0][1], op.size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.lineWidth = op.size;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
}
/** Repaints `canvas` with what changes: `ops` drawn at `scale` (canvas px
    per image px), or everything else when `inverted`, and, with `soft`
    (canvas px), how far the change blends past that, fading. A removed
    zone's marks are left out. */
function paint(canvas, ops, scale, color, { inverted = false, soft = 0 } = {}) {
  const gone = goneZones(ops);
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  for (const op of ops)
    if (op.t !== 'drop' && !gone.has(op.zone)) drawOp(ctx, op, color);
  ctx.restore();
  if (inverted) {
    // Over what's there, opaque: what was marked clears, the rest fills.
    ctx.save();
    ctx.globalCompositeOperation = 'xor';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  if (soft > 0) {
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    // Safari's canvas has no filter.
    if ('filter' in ctx) ctx.filter = `blur(${soft * GROW_SPREAD}px)`;
    else blurCanvas(copy, soft * GROW_SPREAD);
    ctx.drawImage(copy, 0, 0);
    ctx.restore();
  }
}
/** Whether anything on `canvas` is marked, from every few pixels. */
function anyMarked(canvas) {
  const { data } = canvas
    .getContext('2d')
    .getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 16) if (data[i]) return true;
  return false;
}
/** The mask the edits endpoint takes, as a PNG blob: the image's size,
    opaque where it stays and transparent where it changes: the marks, or
    everything else when `inverted`, fading out over `soft` pixels past them.
    The server cuts it hard for the model, then uses the fade to lay the
    result over the original (server/openai.js keepOutside). */
function maskOf(
  ops,
  [w, h],
  { inverted = false, soft = 0, removing = null } = {},
) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas, ops, 1, '#fff', { inverted });
  const ctx = canvas.getContext('2d');
  const marks = ctx.getImageData(0, 0, w, h);
  // What's to be removed, a little past its marks.
  if (removing?.size && !inverted) {
    const part = document.createElement('canvas');
    part.width = w;
    part.height = h;
    paint(
      part,
      ops.filter((o) => !o.zone || removing.has(o.zone)),
      1,
      '#fff',
    );
    const { data } = part.getContext('2d').getImageData(0, 0, w, h);
    softEdge(data, w, h, removeGrowPx([w, h]));
    for (let i = 3; i < data.length; i += 4)
      if (data[i] > GROW_CUT) marks.data[i] = 255;
  }
  softEdge(marks.data, w, h, Math.max(soft, edgePx([w, h])));
  ctx.putImageData(marks, 0, 0);
  // Black only where nothing changes; what changes is cut out.
  ctx.globalCompositeOperation = 'source-out';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  return new Promise((done, fail) =>
    canvas.toBlob(
      (blob) =>
        blob ? done(blob) : fail(new Error('The mask could not be made.')),
      'image/png',
    ),
  );
}

// The marked copy an SVG edit sends: at most what Claude reads on a side,
// in a colour that stands out from the drawing.
const MARKED_SIDE = 1568;
const MARKED = '#ff2d87';
/** The image `src` with its marks laid over it and each zone outlined and
    numbered, as a PNG file: what a model that edits in code is shown of
    where each change goes, and the user sees it beside the edit. */
async function markedCopy(src, ops, zones, nat, inverted = false) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const k = Math.min(1, MARKED_SIDE / Math.max(...nat));
  const w = Math.round(nat[0] * k),
    h = Math.round(nat[1] * k);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // An SVG can be see-through; the copy is read on white.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  paint(layer, ops, k, MARKED, { inverted });
  ctx.globalAlpha = 0.35;
  ctx.drawImage(layer, 0, 0);
  ctx.globalAlpha = 1;
  const r = Math.max(12, Math.round(Math.max(w, h) / 60));
  for (const z of zones) {
    const x = z.box.x * k,
      y = z.box.y * k;
    ctx.strokeStyle = MARKED;
    ctx.lineWidth = Math.max(2, r / 5);
    ctx.setLineDash([r / 2, r / 3]);
    ctx.strokeRect(x, y, z.box.w * k, z.box.h * k);
    ctx.setLineDash([]);
    // The zone's number on a pin at its corner, kept on the picture.
    const cx = Math.min(w - r, Math.max(r, x)),
      cy = Math.min(h - r, Math.max(r, y));
    ctx.fillStyle = MARKED;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.round(r * 1.2)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(z.n), cx, cy + 1);
  }
  const blob = await new Promise((done, fail) =>
    canvas.toBlob(
      (b) => (b ? done(b) : fail(new Error('The marked copy failed.'))),
      'image/png',
    ),
  );
  return new File([blob], 'Marked areas.png', { type: 'image/png' });
}

/** Marks with undo: every stroke, shape, clear and removed zone is a step. */
function marks(state, a) {
  const { ops, undone } = state;
  switch (a.type) {
    case 'add':
      return { ops: [...ops, a.op], undone: [] };
    // Select's last pick at another size: the same step for undo.
    case 'swap':
      return { ops: [...ops.slice(0, -1), a.op], undone };
    case 'undo':
      return ops.length
        ? { ops: ops.slice(0, -1), undone: [...undone, ops.at(-1)] }
        : state;
    case 'redo':
      return undone.length
        ? { ops: [...ops, undone.at(-1)], undone: undone.slice(0, -1) }
        : state;
    case 'clear':
      return live(ops).length ? marks(state, { type: 'add', op: a.op }) : state;
  }
  return state;
}
/** The marks since the last clear. */
const live = (ops) => {
  // A direct selection replaces the old mask in a single undoable step.
  const i = ops.findLastIndex((o) => o.t === 'clear' || o.replace);
  return ops.slice(ops[i]?.replace ? i : i + 1);
};
/** The box a mark covers, in image pixels. */
function boxOf(op) {
  if (op.t === 'box') return { x: op.x, y: op.y, w: op.w, h: op.h };
  if (op.t === 'pick') return op.box;
  const pad = op.t === 'lasso' ? 0 : op.size / 2;
  const xs = op.pts.map((p) => p[0]),
    ys = op.pts.map((p) => p[1]);
  const x = Math.min(...xs) - pad,
    y = Math.min(...ys) - pad;
  return {
    x,
    y,
    w: Math.max(...xs) + pad - x,
    h: Math.max(...ys) + pad - y,
  };
}
const union = (a, b) => {
  const x = Math.min(a.x, b.x),
    y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
};
// Where in a picture its subject is looked for, down from the top.
const SUBJECT_AT = 0.45;
/** The share of a picture Select's mask covers. */
function coverOf(mask) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(mask, 0, 0, 64, 64);
  const { data } = ctx.getImageData(0, 0, 64, 64);
  let on = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 127) on++;
  return on / (64 * 64);
}
// How many of the newest pictures a zone's menu offers.
const RECENT_PICTURES = 6;
const touches = (a, b, m) =>
  a.x - m < b.x + b.w &&
  b.x < a.x + a.w + m &&
  a.y - m < b.y + b.h &&
  b.y < a.y + a.h + m;
// How long a side a zone's drawn to see how much of it is left.
const ZONE_SIDE = 128;
const goneOf = new WeakMap();
/** The zones `ops` have taken away: removed, or erased or cut out of until
    next to nothing's left. Worked out from the marks, so undo brings them back. */
function goneZones(ops) {
  if (goneOf.has(ops)) return goneOf.get(ops);
  const now = live(ops);
  const gone = new Set(now.filter((o) => o.t === 'drop').map((o) => o.zone));
  const takes = (o) => o.t === 'erase' || (o.t === 'pick' && o.cut);
  for (const id of new Set(now.map((o) => o.zone))) {
    if (!id || gone.has(id)) continue;
    const own = now.filter((o) => o.zone === id && o.t !== 'drop');
    if (!now.slice(now.indexOf(own[0])).some(takes)) continue;
    const box = own.map(boxOf).reduce(union);
    const k = ZONE_SIDE / Math.max(box.w, box.h, 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.w * k) || 1;
    canvas.height = Math.ceil(box.h * k) || 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const count = (list) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(k, 0, 0, k, -box.x * k, -box.y * k);
      for (const o of list) drawOp(ctx, o, '#fff');
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 63) n++;
      return n;
    };
    if (
      zoneEmptied(
        count(own),
        count(now.filter((o) => own.includes(o) || takes(o))),
      )
    )
      gone.add(id);
  }
  goneOf.set(ops, gone);
  return gone;
}
/** The zones the live marks make, numbered in the order they began, each
    with the box its marks cover. */
function zonesOf(ops) {
  const now = live(ops);
  const gone = goneZones(ops);
  const list = [],
    by = new Map();
  for (const op of now) {
    if (!op.zone || op.t === 'drop' || gone.has(op.zone)) continue;
    const z = by.get(op.zone);
    if (z) z.box = union(z.box, boxOf(op));
    else {
      const made = { id: op.zone, box: boxOf(op) };
      by.set(op.zone, made);
      list.push(made);
    }
  }
  list.forEach((z, i) => (z.n = i + 1));
  return list;
}
/** What the editor needs to run an edit: the image models that take the
    image as a reference, those that edit a marked area first (precise
    edits leading), the Code models an SVG is edited with, a run's cost with
    its settings, and why one can't run now (`blocked(cost)`). `madeWith(asset)`
    gives the model and settings an SVG was made with, where the caller knows
    them. null when there's none. */
export function editSetup({
  capabilities,
  blocked,
  onSubmit,
  madeWith,
  onFiles,
  layers,
  fileMax,
  imports,
  toast,
  eyes,
  video,
  follow,
  one = false,
  pastEdits,
  addsPictures = false,
  picturesFrom = null,
  readText,
}) {
  const rank = (m) => (m.masks ? 2 : 0) + (m.by.includes('edit') ? 1 : 0);
  const models = makersFor('image')
    .filter((m) => m.images > 0)
    .sort((a, b) => rank(b) - rank(a));
  if (!models.length) return null;
  return {
    models,
    // The image model new runs start on (one that takes a picture), as
    // everywhere; the menu still leads with the marked-area editors.
    initialModel:
      startModelFor('image', {
        ready: (m) => models.includes(m) && !unavailable(m, capabilities),
        images: 1,
      }) || models[0],
    codeModels: makersFor('code'),
    madeWith,
    capabilities,
    leastOf: (model, settings) =>
      creditRange(model, {
        ...settingsFor(model, settings),
        refs: settings.refs || 1,
        eurUsd: capabilities?.eurUsd || undefined,
      }).min,
    costOf: (model, settings) =>
      creditsFor(model, {
        ...settingsFor(model, settings),
        refs: settings.refs || 1,
        eurUsd: capabilities?.eurUsd || undefined,
      }),
    whyNot: (model, cost) =>
      unavailable(model, capabilities) ||
      (blocked
        ? blocked(cost)
        : !capabilities?.generation
          ? 'Generation isn’t enabled for this account.'
          : ''),
    onSubmit,
    // How a run `onSubmit` started is going, when it gave one back (`ref`)
    // instead of closing the view: { status ('gen', 'done', 'failed' or
    // 'gone'), outs, name, error }. The view stays open on it (FullView).
    follow: follow || null,
    // Crop and Grid's new files, Layers' composition on the image's node,
    // as large a file as can be kept, and where a tool says what went wrong.
    onFiles,
    layers,
    fileMax,
    // Whether a trim of a video brought in may be as large as it was
    // (videoLinks.js trimMax), past fileMax.
    imports: !!imports,
    toast,
    // A video's eye contact (video/EyeContactSection.jsx), where it's offered.
    eyes: eyes || null,
    // A video's Clips and video editor from its rail (video/videoTools.js):
    // { clips, editor }, each given the video, where its node offers them.
    video: video || null,
    // What it makes takes one picture’s place (a page’s, in Design): no Grid.
    one,
    // The runs made from a picture before, as `onSubmit` hands them back:
    // [{ ref, from, label }], or a promise of them.
    pastEdits: pastEdits || null,
    // Whether `onSubmit` sends `pictures`, added to Inpaint's zones.
    addsPictures,
    picturesFrom,
    // The lines of text in a picture, read by Claude (Edit text): { lines }.
    readText: readText || null,
  };
}

/** The edit tools offered for image `a` with `edit` (from editSetup): an
    SVG made in code is edited in code alone; a picture gets Outpaint where
    a model fills marked areas, Crop, Effects and Grid where new files can
    be kept, and Layers where a composition can be kept on the image's
    node. */
export function editTools(edit, a) {
  if (!edit || a?.kind !== 'image') return [];
  if (isSvgAsset(a)) return EDIT_TOOLS.filter((t) => t[0] === 'inpaint');
  const has = {
    inpaint: true,
    outpaint: edit.models.some((m) => m.masks),
    crop: !!edit.onFiles,
    effects: !!edit.onFiles,
    angle: true,
    relight: true,
    text: !!edit.readText && edit.models.some((m) => m.masks),
    layers: !!edit.layers,
    grid: !!edit.onFiles && !edit.one,
  };
  return EDIT_TOOLS.filter((t) => has[t[0]]);
}

/** The full view's buttons for the file shown, before its tabs: Open in
    canvas when it's on one, Turn to…, Star, and for an image Upscale
    (once Magnific can double it) and Remove background. `tools` says what
    each does where the view is open (inCanvas gives the opener, or null;
    make takes the file, a medium and what's showing of it; starred and
    star; upscale and cutout get the button, to anchor a menu); one it
    leaves out isn't shown. */
function FullTools({ asset, tools }) {
  const { openMenu } = useUI();
  const de = window.filMacLanguage === 'de';
  const upscale = de ? 'Hochskalieren' : 'Upscale';
  const cutout = de ? 'Hintergrund entfernen' : 'Remove background';
  const size = useImageSize(tools.upscale ? asset : null);
  const on = !!tools.starred?.(asset);
  const open = tools.inCanvas?.(asset);
  return (
    <>
      {open && (
        <button
          type="button"
          className="btn btn-sm"
          data-tip="Go to it on its canvas"
          onClick={open}
        >
          <Icon name="canvas" />
          Open in canvas
        </button>
      )}
      {tools.make && MAKE_MEDIA.some((m) => feedOf(asset, m)) && (
        <button
          type="button"
          className="btn btn-sm"
          aria-haspopup="menu"
          onClick={(e) => {
            // The frame or view showing here is what a picture is made of.
            const seen = showing(e.currentTarget.closest('.scrim'));
            openMenu(e.currentTarget, makeItems(asset, true), (m) =>
              tools.make(asset, m, seen),
            );
          }}
        >
          <Icon name="wand" />
          Turn to…
        </button>
      )}
      {tools.star && (
        <button
          type="button"
          className={'icon-btn lv-fv-star' + (on ? ' on' : '')}
          aria-pressed={on}
          aria-label={on ? 'Unstar' : 'Star'}
          data-tip={on ? 'Starred' : 'Star'}
          onClick={() => tools.star(asset)}
        >
          <Icon name="star" />
        </button>
      )}
      {tools.upscale &&
        asset.kind === 'image' &&
        size &&
        canUpscale(...size) && (
          <button
            type="button"
            className="btn btn-sm lv-picture-extra"
            aria-label={upscale}
            data-tip={
              upscale +
              ' · ' +
              `×2 with Magnific · ${size[0] * 2} × ${size[1] * 2}`
            }
            onClick={(e) => tools.upscale(e.currentTarget, asset)}
          >
            <Icon name="upscale" />
            <span>{upscale}</span>
          </button>
        )}
      {tools.cutout && canCutout(asset) && (
        <button
          type="button"
          className="btn btn-sm lv-picture-extra"
          aria-label={cutout}
          data-tip={cutout}
          onClick={(e) => tools.cutout(e.currentTarget, asset)}
        >
          <Icon name="cutout" />
          <span>{cutout}</span>
        </button>
      )}
    </>
  );
}

/** Whether a file opens in the Design tab: a page (website, component,
    slides, motion, Three.js scene) or an SVG, but not a skill's Markdown
    nor a Custom node's page, which runs on its node. */
export const designable = (a) =>
  !!a?.url &&
  ((a.kind === 'code' &&
    !isProseAsset(a) &&
    !isPlanAsset(a) &&
    !isPostAsset(a) &&
    !isCustomAsset(a)) ||
    isSvgAsset(a));

/** The frame the full view's video is showing kept as a picture, at the
    video's own size, beside it. The view stays where it is. */
function SaveFrame({ asset, edit }) {
  const { toast } = useUI();
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    const { time } = showing(e.currentTarget.closest('.scrim'));
    e.currentTarget.closest('.scrim')?.querySelector('video')?.pause();
    setBusy(true);
    try {
      const canvas = await frameCanvas(asset, time);
      const file = await fileOf(
        canvas,
        asset,
        `frame ${frameWord(time)}`,
        edit.fileMax,
        false,
      );
      if (
        await edit.onFiles([file], asset, {
          ratios: [canvas.height / canvas.width],
          stay: true,
        })
      )
        toast(`Saved the frame at ${trimClock(time)} as a picture.`, {
          quiet: true,
        });
    } catch (err) {
      toast(err?.message || 'That frame couldn’t be saved.', { bad: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      className="btn btn-sm lv-fv-frame"
      disabled={busy}
      onClick={save}
    >
      {busy ? (
        <span className="spin" aria-hidden="true" />
      ) : (
        <Icon name="camera" />
      )}
      {busy ? 'Saving…' : 'Save frame as picture'}
    </button>
  );
}

/** Whether video `a` gets Edit with `edit` (from editSetup): its eye
    contact, light, colour and effects, kept as a new video beside it. */
export const lookable = (edit, a) =>
  !!edit?.onFiles && a?.kind === 'video' && !!a.url;

/** The full-screen view of a file, with View and Edit tabs for an image
    when `edit` (from editSetup) is given: Edit shows the editor's tools on
    the image being viewed. With `design`, Markdown and plain text a Code
    node wrote get Edit too, editing them where they read, as in Pages. `editing` opens straight on Edit. The editor
    keeps its marks while you look at the image in View. `tools` adds Star,
    Upscale and Remove background to View's bar (FullTools); `asked` shows
    what an edit asked for beside its result, `noteOf` the note on a file's
    node under its facts, and `groupOf` sets apart the
    files that belong together in its strip (Lightbox). A page or an SVG
    made in code also gets Design (`design`: { onSave, library }), where
    every layer is edited as in Figma (design/DesignEditor.jsx), beside the
    canvas's other pages (design/DesignStudio.jsx); `designing` opens
    straight on it, and `panel` ('agent') on its agent, ready to type
    into. Edit's rail holds the other tools (ImageTools.jsx): `tool` opens
    on one of them. A document node's text (Lightbox's `doc`) is written
    and rewritten by `write` and `askText` instead, `writing` opening it on
    Edit (where its caret goes, when it isn't just true), and `pictures(props)`
    draws the picker its pictures are replaced from (canvasNodes.jsx
    LibraryPicker). `details(file)` shows a file's details beside it
    (Lightbox's), where `tools` moves while they show. A 3D model gets Edit
    too (`model3d`, WorkspaceCanvas's), its 3D editor
    (model3d/ModelEditor.jsx): its parts moved, recoloured, painted into
    parts, made again with Tripo or changed by an agent, each save a new
    version. */
export function FullView({
  asset,
  items,
  onClose,
  edit,
  editing = false,
  tool: firstTool = 'inpaint',
  design,
  designing = false,
  panel = null,
  tools,
  asked,
  noteOf,
  groupOf,
  findPage,
  focus,
  // A React app's page to open on (#/about).
  route,
  write,
  askText,
  writing = false,
  pictures,
  details,
  model3d = null,
  // Told where the view is, { mode, asset }, as it opens and moves on (for
  // its address); closed as by its ✕ each time `closeAsk` changes.
  onPlace,
  closeAsk = 0,
  // Only a 3D editor kept going out of sight, its agent at work.
  behind = false,
  // A way to take what an edit made back to where the picture came from:
  // { from: the picture's id, label, onUse(asset) }, offered once the view
  // is on anything else (Design's Edit).
  use = null,
  colorHistory,
  colorNode,
  colorCanvas,
}) {
  const [shown, setShown] = useState(asset);
  // Carry the current version across the result viewer and canvas, within
  // this workspace. The saved asset id is still checked before every write.
  const [lastRecolor, setLastRecolor] = useState(() => {
    const last = colorHistory?.current;
    return last &&
      last.node === colorNode &&
      last.canvas === colorCanvas &&
      last.id === asset.id
      ? last
      : null;
  });
  // Ready by the time they're picked.
  useEffect(() => {
    if (design) loadDesign();
    if (edit) loadLayers();
  }, [!!design, !!edit]);
  const opens3d = !!model3d && asset?.kind === '3d';
  const [mode, setMode] = useState(
    designing && design && designable(asset)
      ? 'design'
      : editing
        ? opens3d
          ? 'model'
          : 'edit'
        : 'view',
  );
  // The model open in the 3D editor, kept (hidden in View) with its
  // changes and undo; whether those are unsaved, and asked about on leaving.
  const [modeled, setModeled] = useState(() =>
    editing && opens3d ? asset : null,
  );
  const [modelDirty, setModelDirty] = useState(false);
  const [modelAsk, setModelAsk] = useState(0);
  // Once opened, each edit tool stays (hidden in View, or behind another
  // tool) so its marks and settings are kept; so does Design, with its
  // changes and undo.
  const [tool, setTool] = useState(() =>
    lookable(edit, asset)
      ? firstVideoTool(firstTool)
      : editTools(edit, asset).some((t) => t[0] === firstTool)
        ? firstTool
        : 'inpaint',
  );
  const [opened, setOpened] = useState(() => new Set(editing ? [tool] : []));
  const openTool = (id) => {
    setTool(id);
    setOpened((o) => (o.has(id) ? o : new Set([...o, id])));
  };
  // The rail's tucked into the top-left corner while editing: once a tool
  // is picked from it, and beside a tool with its own panel on the left
  // (Layers).
  const [tucked, setTucked] = useState(false);
  // The runs Generate started here that the view follows (`edit.follow`,
  // where the host keeps it open on them): each shows in the versions
  // strip, and the view moves onto what one makes.
  const [runs, setRuns] = useState([]);
  const landed = useRef(new Set());
  const follow = edit?.follow || null;
  // How far Inpaint's zoomed in, carried from one of a run's versions to
  // another, not to any other picture.
  const zoomKept = useRef(null);
  const editHere =
    edit && follow
      ? {
          ...edit,
          onSubmit: async (go) => {
            // A phone's keyboard comes down, so the picture being made can be seen.
            if (window.matchMedia('(hover: none)').matches)
              document.activeElement?.blur?.();
            const started = await edit.onSubmit(go);
            if (followed(started))
              setRuns((list) => [
                ...list,
                {
                  id: crypto.randomUUID(),
                  ref: started,
                  from: go.asset,
                  label: go.name || 'Edit',
                  at: Date.now(),
                },
              ]);
            return started;
          },
        }
      : edit;
  const versions = follow && runs.length ? editVersions(runs, follow) : [];
  // The edits this picture already has, from before this view was opened,
  // listed with those started here. They've landed: nothing moves onto them.
  // Edit on a file stepped to lists its own in place of the last one's.
  const [pastOf, setPastOf] = useState(asset);
  useEffect(() => setPastOf(asset), [asset?.id]);
  useEffect(() => {
    if (!edit?.pastEdits || pastOf?.kind !== 'image') return;
    let on = true;
    Promise.resolve(edit.pastEdits(pastOf))
      .catch(() => [])
      .then((list) => {
        if (!on) return;
        const past = (list || []).map((r) => ({
          ...r,
          id: `past:${JSON.stringify(r.ref)}`,
        }));
        past.forEach((r) => landed.current.add(r.id));
        setRuns((now) => {
          const here = now.filter((r) => !r.id.startsWith('past:'));
          const have = new Set(here.map((r) => JSON.stringify(r.ref)));
          return [
            ...past.filter((r) => !have.has(JSON.stringify(r.ref))),
            ...here,
          ];
        });
      });
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pastOf?.id]);
  const [drawn, setDrawn] = useState(() =>
    designing && design && designable(asset) ? asset : null,
  );
  const [dirty, setDirty] = useState(false);
  const [ask, setAsk] = useState(0);
  // View's copy of the last one saved, let go when replaced or closed.
  const savedUrl = useRef(null);
  // The Design tab's studio once it's open (DesignStudio's bridge).
  const studioBridge = useRef(null);
  const { toast } = useUI();
  useEffect(
    () => () => savedUrl.current && URL.revokeObjectURL(savedUrl.current),
    [],
  );
  useEffect(() => setShown(asset), [asset]);
  // Leaving with unsaved design changes asks first, in Design; a 3D
  // model's, in its editor.
  const close = () => {
    if (modelDirty) {
      setMode('model');
      setModelAsk((n) => n + 1);
      return;
    }
    if (!dirty) return onClose();
    setMode('design');
    setAsk((n) => n + 1);
  };
  // The file View shows (Lightbox's, as it steps through them).
  const [viewed, setViewed] = useState(null);
  // Moved on from outside (someone followed): what it showed isn't where it is.
  const wasAsset = useRef(asset);
  useEffect(() => {
    if (wasAsset.current !== asset) setViewed(null);
    wasAsset.current = asset;
  }, [asset]);
  useEffect(() => {
    const a = mode === 'view' ? viewed || shown : shown;
    if (a && onPlace && !behind) onPlace({ mode, asset: a });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, viewed?.id, shown?.id, behind]);
  // View's own close saves what's being written first.
  const [viewClose, setViewClose] = useState(0);
  const closeAsked = useRef(closeAsk);
  useEffect(() => {
    if (closeAsk === closeAsked.current) return;
    closeAsked.current = closeAsk;
    if (behind) return;
    if (mode === 'view') setViewClose((n) => n + 1);
    else close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeAsk]);
  // `writer`: Markdown or plain text being edited in View (Lightbox).
  // `inner`: the editor's own modes beside Design (a React app's Code:
  // { code, onDesign, onCode }), kept for View while its editor stays open
  // under it, so the tabs read the same there.
  const lastInner = useRef(null);
  const tabs = (cur, writer, given = null) => {
    if (given) lastInner.current = { ...given, id: cur.id };
    const inner =
      given || (lastInner.current?.id === cur.id ? lastInner.current : null);
    const canEdit = edit && (cur.kind === 'image' || lookable(edit, cur));
    const canDesign = design && designable(cur);
    const canModel = !!model3d && cur.kind === '3d';
    if (!canEdit && !canDesign && !canModel && !writer) return null;
    const viewing = mode === 'view' && !writer?.on;
    return (
      <>
        {use && cur.id !== use.from && (
          <button
            type="button"
            className="btn btn-sm btn-primary lv-fv-use"
            onClick={() => use.onUse(cur)}
          >
            {use.label}
          </button>
        )}
        <div className="seg lv-fv-tabs" role="tablist" aria-label="Mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewing}
            aria-pressed={viewing}
            onClick={() => {
              writer?.stop();
              setMode('view');
            }}
          >
            <Icon name="eye" />
            View
          </button>
          {writer && (
            <button
              type="button"
              role="tab"
              aria-selected={writer.on}
              aria-pressed={writer.on}
              data-tip="Edit as text · double-click"
              onClick={() => writer.on || writer.start()}
            >
              <Icon name="pencil" />
              Edit
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'edit'}
              aria-pressed={mode === 'edit'}
              onClick={() => {
                setShown(cur);
                setPastOf(cur);
                setMode('edit');
                // A video has its own tools; an SVG has Inpaint alone.
                if (lookable(edit, cur)) openTool(firstVideoTool(tool));
                else
                  openTool(
                    editTools(edit, cur).some((t) => t[0] === tool)
                      ? tool
                      : 'inpaint',
                  );
              }}
            >
              <Icon name="brush" />
              Edit
            </button>
          )}
          {canModel && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'model'}
              aria-pressed={mode === 'model'}
              data-tip="Edit its parts, by hand or with the agent"
              onClick={() => {
                // One model at a time: another waits until this one's saved.
                if (modeled && modeled.id !== cur.id && modelDirty) {
                  toast(
                    `Your changes to ${modeled.name?.replace(/\.glb$/i, '') || 'the model'} are still saving. Try again in a moment.`,
                    { bad: true },
                  );
                } else if (!modeled || modeled.id !== cur.id) setModeled(cur);
                setMode('model');
              }}
            >
              <Icon name="cube" />
              Edit
            </button>
          )}
          {canDesign && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'design' && !inner?.code}
              aria-pressed={mode === 'design' && !inner?.code}
              data-tip={
                isDataAsset(cur)
                  ? 'Edit its collections and entries'
                  : 'Edit every layer, as in Figma'
              }
              onClick={() => {
                // A different file opens beside the ones already open, which
                // keep their changes.
                if (!drawn || drawn.id !== cur.id) setDrawn(cur);
                setMode('design');
                inner?.onDesign();
              }}
            >
              <Icon name={isDataAsset(cur) ? 'database' : 'pen-tool'} />
              {isDataAsset(cur) ? 'Edit' : 'Design'}
            </button>
          )}
          {canDesign && inner && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'design' && inner.code}
              aria-pressed={mode === 'design' && inner.code}
              onClick={() => {
                if (!drawn || drawn.id !== cur.id) setDrawn(cur);
                setMode('design');
                inner.onCode();
              }}
            >
              <Icon name="code" />
              Code
            </button>
          )}
        </div>
      </>
    );
  };
  // A video's tools down the same rail (video/videoTools.js): Trim, Crop
  // and Effects beside it, and Clips and the video editor, which act on
  // its canvas node.
  const videoList = videoTools(edit, shown);
  const vcur = firstVideoTool(tool);
  const videoRail =
    videoList.length > 1 ? (
      <ToolRail
        tools={videoList}
        tool={vcur}
        tucked={tucked}
        onTool={(id) => {
          if (VIDEO_ACTIONS.includes(id)) return edit.video[id](shown);
          setTucked(true);
          openTool(id);
        }}
      />
    ) : null;
  const editable = edit && shown?.kind === 'image';
  const toolList = editable ? editTools(edit, shown) : [];
  const cur = toolList.some((t) => t[0] === tool) ? tool : 'inpaint';
  // The file visible in View can differ from the last one edited. An
  // explicit edit switches to that file and rechecks selection before saving.
  const [useSubscription] = useEditRoute();
  const viewingImage =
    !behind &&
    mode === 'view' &&
    edit &&
    useSubscription &&
    (viewed || shown)?.kind === 'image'
      ? viewed || shown
      : null;
  useEffect(() => {
    if (!viewingImage) return;
    const chat = window.webkit?.messageHandlers?.filChat;
    const { id } = viewingImage;
    chat?.postMessage({
      action: 'imageState',
      id,
      title: String(titleOf(viewingImage) || '').slice(0, 120),
      kind: isSvgAsset(viewingImage) ? 'svg' : 'image',
      marked: 'no',
    });
    return () =>
      chat?.postMessage({ action: 'imageState', id, kind: 'closed' });
  }, [viewingImage]);
  useEffect(() => {
    const mark = ({ detail }) => {
      if (!detail || behind) return;
      const file = viewingImage || shown;
      if (
        detail.op === 'peek' &&
        viewingImage &&
        readEditRoute() === 'subscription'
      ) {
        const info = {
          id: file.id,
          svg: isSvgAsset(file),
          revision: 'view:' + file.id,
          viewOnly: true,
        };
        detail.result = info;
        if (
          detail.context &&
          info.svg &&
          file.url &&
          !(Number(file.size) > 512000)
        ) {
          detail.result = fetch(file.url)
            .then(async (response) => {
              if (
                !response.ok ||
                Number(response.headers.get('content-length')) > 512000
              )
                return info;
              const source = await response.text();
              if (source.length <= 512000)
                info.reference = vectorEdit(source, null, false).reference();
              return info;
            })
            .catch(() => info);
        }
        return;
      }
      if (detail.op !== 'mark') return;
      detail.result = {};
      if (
        !edit ||
        file?.kind !== 'image' ||
        mode === 'design' ||
        readEditRoute() === 'api'
      )
        return;
      if (detail.id && viewingImage?.id !== detail.id) return;
      if (viewingImage) {
        setShown(file);
        setPastOf(file);
      }
      openTool('inpaint');
      setMode('edit');
      if (!detail.id) window.dispatchEvent(new Event('fil:brush'));
      detail.result = { id: file.id };
    };
    window.addEventListener('fil:editor-job', mark);
    return () => window.removeEventListener('fil:editor-job', mark);
  });
  // A run that's finished: still on the picture it was made from, with a
  // tool that makes one, the view moves onto what it made.
  useEffect(() => {
    if (!follow) return;
    for (const run of runs) {
      if (landed.current.has(run.id)) continue;
      const now = follow(run.ref);
      if (
        now &&
        (now.status === 'gen' || (now.status === 'done' && !now.outs?.length))
      )
        continue;
      landed.current.add(run.id);
      if (
        now?.status === 'done' &&
        mode === 'edit' &&
        RUN_TOOLS.includes(cur) &&
        shown?.id === run.from.id
      )
        setShown(now.outs[0]);
    }
  });
  // The latest run from the picture shown, while it's made or once it's
  // failed, for its tools to wait on or say why.
  const lastRun = runs.findLast((r) => r.from.id === shown?.id);
  const lastVersion =
    lastRun && versions.find((v) => v.run === lastRun.id && !v.asset);
  const runHere = lastVersion
    ? {
        status: lastVersion.state,
        name: lastVersion.label,
        error:
          lastVersion.error ||
          `${lastVersion.label} didn’t work. Try again, or pick another model.`,
      }
    : null;
  // The picture the one shown was made from, to compare them.
  const before =
    versions.find((v) => v.asset && v.asset.id === shown?.id)?.from || null;
  const rail =
    toolList.length > 1 ? (
      <ToolRail
        tools={toolList}
        tool={cur}
        tucked={tucked || cur === 'layers' || versions.length > 0}
        onTool={(id) => {
          setTucked(true);
          openTool(id);
        }}
        versions={
          versions.length > 0 ? (
            <VersionStrip
              list={versions}
              current={shown?.id}
              onPick={setShown}
            />
          ) : null
        }
      />
    ) : null;
  return (
    <>
      {mode === 'view' && !behind && (
        <Lightbox
          asset={shown}
          route={route}
          items={items}
          onClose={close}
          onShown={setViewed}
          closeAsk={viewClose}
          asked={asked}
          noteOf={noteOf}
          groupOf={groupOf}
          findPage={findPage}
          // A link that leads nowhere: fixed in Design.
          onDesign={
            design
              ? (cur) => {
                  if (!designable(cur)) return;
                  if (!drawn || drawn.id !== cur.id) setDrawn(cur);
                  setMode('design');
                }
              : undefined
          }
          // Markdown and plain text edit where they read, saved as a new
          // version on the node that made them, as Design's are.
          write={
            write ||
            (design
              ? (asset, text, note) =>
                  design.onSave({
                    asset,
                    text,
                    note: String(note || 'Edited as text').slice(0, 120),
                  })
              : undefined)
          }
          // Claude rewrites or adds to them, from their inspector.
          askText={askText || design?.askText}
          writeNow={writing}
          pictures={pictures}
          details={details}
          // Left of the tabs, so the tabs stay where Edit has them.
          tabs={(cur, show, writer, detailed) => (
            <>
              {/* A post shows its versions beside its own editor. */}
              {design?.history && cur.kind === 'code' && !isPostAsset(cur) && (
                <VersionMenu
                  cur={cur}
                  show={show}
                  history={design.history}
                  // A file of a site goes back with the whole site, through
                  // Design when it's open (its files open again on their
                  // restored versions, none saving an older one over them);
                  // a file on its own, alone. Without sites, a design system
                  // or data restores in Design, where the pages they feed
                  // follow.
                  restore={
                    (cur.mime_type === SYSTEM_MIME || isDataAsset(cur)) &&
                    !design.pages?.restoreSite
                      ? null
                      : async (head, row, now) => {
                          const key = design.pages?.keyOf?.(head) || null;
                          const studio = studioBridge.current?.restoreSite
                            ? studioBridge.current
                            : design.pages?.restoreSite
                              ? {
                                  restoreSite: (k, r, o) =>
                                    design.pages.restoreSite(k, r, o),
                                }
                              : null;
                          const title =
                            design.pages?.list?.find((p) => p.key === key)
                              ?.name || head.name;
                          const site = await restoreWithSite({
                            studio,
                            key,
                            row,
                            title,
                            toast,
                            undo: now,
                          });
                          if (site?.failed) return { told: true };
                          if (site)
                            return { asset: site.asset || null, told: true };
                          return design.onSave({
                            asset: head,
                            restore: row.assetId,
                            note: `Restored from ${versionWhen(row.at)}`,
                          });
                        }
                  }
                  open={(head) => {
                    if (!designable(head)) return;
                    setDrawn(head);
                    setMode('design');
                  }}
                />
              )}
              {/* In the details instead, while they show. */}
              {tools && !detailed && <FullTools asset={cur} tools={tools} />}
              {lookable(edit, cur) && <SaveFrame asset={cur} edit={edit} />}
              {/* A Lottie, a Rive file or a page, made into a video (MotionExport.jsx). */}
              <ExportVideo
                asset={cur}
                keep={
                  edit?.onFiles
                    ? (file, ratio, o) =>
                        edit.onFiles([file], cur, {
                          ratios: [ratio],
                          stay: !o?.editor,
                          then: o?.editor ? 'video' : null,
                        })
                    : null
                }
                fileMax={edit?.fileMax || 0}
                // A page's background can be one of this canvas's pictures or
                // videos, newest first, or any in the library.
                backs={{
                  files: (items || [])
                    .filter(
                      (a) =>
                        a.url &&
                        ((a.kind === 'image' && !isSvgAsset(a)) ||
                          a.kind === 'video'),
                    )
                    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
                  pick: edit?.picturesFrom?.media || null,
                }}
                site={design?.pages ? siteOfPage(design.pages, cur) : null}
              />
              {tabs(cur, writer)}
            </>
          )}
        />
      )}
      {editable && opened.has('inpaint') && (
        <ImageEditor
          key={shown.id}
          asset={shown}
          {...editHere}
          canRestore={lastRecolor?.id === shown.id}
          canRedoColors={!!lastRecolor?.redo}
          saveVector={async (text, previous) => {
            if (!text && lastRecolor?.id !== shown.id)
              throw Error('Version changed.');
            const restoring = !text;
            if (restoring) text = lastRecolor.text;
            if (!design?.onSave)
              throw Error('Open this SVG in the library to edit it.');
            const out = await design.onSave({
              asset: shown,
              text,
              guard: true,
              note: restoring
                ? lastRecolor.redo
                  ? 'Redo color change'
                  : 'Restore previous colors'
                : 'Subscription · color edit',
            });
            if (!out?.asset || out.moved)
              throw Error('Version changed. Reopen this design.');
            const next = { ...out.asset, url: svgDataUrl(text), png: null };
            const history = {
              node: colorNode,
              canvas: colorCanvas,
              id: next.id,
              text: restoring ? lastRecolor.other : previous,
              other: text,
              redo: restoring && !lastRecolor.redo,
            };
            setLastRecolor(history);
            if (colorHistory && colorNode) colorHistory.current = history;
            setShown(next);
            setDrawn(next);
            return next.id;
          }}
          run={runHere}
          before={before}
          zoomKept={zoomKept}
          carryZoom={versions.some((v) => v.asset?.id === shown.id)}
          rail={rail}
          active={mode === 'edit' && cur === 'inpaint'}
          tabs={tabs(shown)}
          onClose={close}
        />
      )}
      {lookable(edit, shown) &&
        ['trim', 'crop'].map(
          (id) =>
            opened.has(id) && (
              <VideoTool
                key={id + ':' + shown.id}
                id={id}
                asset={shown}
                setup={edit}
                rail={videoRail}
                active={mode === 'edit' && vcur === id}
                tabs={tabs(shown)}
                onClose={close}
              />
            ),
        )}
      {lookable(edit, shown) && opened.has('look') && (
        <VideoLook
          key={'look:' + shown.id}
          asset={shown}
          setup={edit}
          rail={videoRail}
          tabs={tabs(shown)}
          active={mode === 'edit' && vcur === 'look'}
          onClose={close}
          // The video its eye contact made, shown in View.
          onShow={(a) => {
            setShown(a);
            setMode('view');
          }}
        />
      )}
      {toolList.map(([id]) => {
        const View = VIEWS[id];
        return (
          View &&
          opened.has(id) && (
            <View
              key={id + ':' + shown.id}
              asset={shown}
              setup={editHere}
              run={runHere}
              rail={rail}
              active={mode === 'edit' && cur === id}
              tabs={tabs(shown)}
              onClose={close}
              // A picture the tool made, shown in View.
              onShow={(a) => {
                setShown(a);
                setMode('view');
              }}
            />
          )
        );
      })}
      {model3d && modeled && (
        <ModelEditor
          key={modeled.id}
          asset={modeled}
          setup={model3d}
          tabs={tabs(modeled)}
          active={mode === 'model' && !behind}
          behind={behind}
          ask={modelAsk}
          onDirty={setModelDirty}
          // View shows the version just saved, from the file sent (a
          // restored one, from its own link).
          onSaved={(a, file) => {
            if (!a) return;
            if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
            savedUrl.current =
              file instanceof Blob ? URL.createObjectURL(file) : null;
            const url =
              savedUrl.current || (typeof file === 'string' ? file : null);
            setShown((s) => ({
              ...s,
              ...a,
              ...(url ? { url } : {}),
              view: undefined,
            }));
          }}
          onClose={() => {
            setModelDirty(false);
            onClose();
          }}
        />
      )}
      {design && drawn && (
        <DesignStudio
          bridge={studioBridge}
          first={drawn}
          firstFocus={focus}
          firstRoute={route}
          firstPanel={panel}
          design={design}
          onSaved={(out, text) => {
            // View shows the version just saved, read from what was sent.
            if (!out?.asset) return;
            const svg = isSvgAsset(out.asset);
            if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
            // Neither opens as a page of Fil's, though its Download link can
            // be opened in a tab (showUrl, svg.js): the page is read as text.
            const url = svg
              ? svgDataUrl(text)
              : URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
            savedUrl.current = url;
            setShown({ ...out.asset, url, png: svg ? null : undefined });
          }}
          onDirty={setDirty}
          // View shows the file shown in Design.
          onCurrent={(a) => a.id !== shown?.id && setShown(a)}
          ask={ask}
          active={mode === 'design'}
          tabsFor={tabs}
          onClose={() => {
            setDirty(false);
            onClose();
          }}
        />
      )}
    </>
  );
}

// The choices beside Generate, besides the model, in this order.
const OPTIONS = [
  ['ar', 'Aspect ratio'],
  ['res', 'Resolution'],
  ['quality', 'Quality'],
  ['n', 'Images'],
  ['effort', 'Effort'],
];

export default function ImageEditor({
  saveVector,
  canRestore = false,
  canRedoColors = false,
  asset,
  models: imageModels,
  initialModel,
  codeModels = [],
  madeWith,
  capabilities,
  costOf,
  leastOf,
  whyNot,
  onClose,
  onSubmit,
  tabs = null,
  rail = null,
  active = true,
  // The run started here, while it's made or once it's failed (FullView),
  // and the picture this one was made from, to compare it with.
  run = null,
  before = null,
  zoomKept = null,
  carryZoom = false,
  addsPictures = false,
  picturesFrom = null,
}) {
  const { openMenu, toast } = useUI();
  const [nat, setNat] = useState(null);
  const [failed, setFailed] = useState(false);
  const [fitted, setFitted] = useState(null);
  const [modeTool, setTool] = useState(null);
  const [size, setSize] = useState(48);
  const [{ ops, undone }, dispatch] = useReducer(marks, {
    ops: [],
    undone: [],
  });
  // What each zone should become, and the zone being asked about.
  const [notes, setNotes] = useState({});
  const [asking, setAsking] = useState(null);
  // The lasso or box being drawn, and where the brush is.
  const [draft, setDraft] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [general, setGeneral] = useState('');
  // Invert: what's marked is kept and the rest changes. Soften (0–100):
  // how far a change blends past the marks. Where Select is looking (`at`,
  // in screen pixels) while it does, and whether it's loading (`first`).
  const [inverted, setInverted] = useState(false);
  const [soft, setSoft] = useState(0);
  const [picking, setPicking] = useState(null);
  const pickBusy = useRef(false);
  // What Select last found: each size of it, which is marked, where the click
  // was, and the mark it made. Only while that's still the newest mark.
  const [found, setFound] = useState(null);
  // A picture added to each zone that has one (`{ file, url }`), what's
  // choosing one, and a Remove waiting for its note to be in the prompt.
  const [pics, setPics] = useState({});
  const [pickingPicture, setPickingPicture] = useState(null);
  const choosing = useRef(null),
    chooser = useRef(null);
  const [runSoon, setRunSoon] = useState(false);
  // Before and after side by side, split where the line is (a share of
  // the width), and whether that line is being dragged.
  const [comparing, setComparing] = useState(false);
  const [split, setSplit] = useState(0.5);
  const splitting = useRef(false);
  // How far in the picture is and where (imageTools.js keepView), kept across
  // a run's versions; Space held, and the view being dragged or pinched.
  const [view, setView] = useState(
    () => (carryZoom && zoomKept?.current?.view) || FITTED,
  );
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);
  const gesture = useRef(null),
    fingers = useRef(new Map()),
    pointer = useRef(null),
    tap = useRef(null),
    fitWas = useRef(carryZoom ? zoomKept?.current?.fit : null);
  useEffect(() => {
    if (zoomKept) zoomKept.current = { view, fit: fitWas.current };
  }, [view, fitted, zoomKept]);
  // While the run it started is made, nothing's marked or sent.
  const waiting = run?.status === 'gen';
  // An SVG made in code is edited in code: on the model and settings that
  // made it, when they're known.
  const svg = isSvgAsset(asset) && codeModels.length > 0;
  const models = svg ? codeModels : imageModels;
  const [start] = useState(() => {
    if (!svg) return { model: initialModel, picked: { ar: 'original' } };
    const made = madeWith?.(asset);
    const ready = (m) => m && !unavailable(m, capabilities);
    const model =
      [
        made?.model,
        codeModels.find((m) => m.endpoint === asset.model),
        ...codeModels,
      ].find(ready) || codeModels[0];
    return { model, picked: { ...made?.settings } };
  });
  // The model for edits of the whole image (the one it opened on, or one
  // picked with nothing marked), and one picked while areas are marked.
  const [wholeId, setWholeId] = useState(start.model.id);
  const [markId, setMarkId] = useState(null);
  const zones = useMemo(() => zonesOf(ops), [ops]);
  const marked = zones.length > 0;
  // Bind approval to the mark set, even when it changes on the same asset.
  const revision = useMemo(() => crypto.randomUUID(), [asset.id, ops]);
  const sizes = found && ops.at(-1) === found.op ? found : null;
  // Inverted, with something marked (an SVG's edited in code, as marked).
  const keep = inverted && marked && !svg;
  // Marking moves a picture onto a model that changes just the marked
  // areas, unless one was picked while they were; clearing them moves it
  // back (inpaintModel).
  const model =
    inpaintModel(models, {
      marked: marked && !svg,
      whole: wholeId,
      mark: markId,
      ready: (m) => !unavailable(m, capabilities),
    }) || start.model;
  const switched = marked && !svg && !markId && model.id !== wholeId;
  // The options picked; an image's ratio starts as its own ('original').
  const [picked, setPicked] = useState(start.picked);
  // An SVG's coordinates, read from its markup, so each change is placed in
  // them.
  const [viewBox, setViewBox] = useState(null);
  const [swatches, setSwatches] = useState([]);
  const styleReference = useRef(null);
  const [vectorError, setVectorError] = useState('');
  const [subscription] = useEditRoute();
  const de = window.filMacLanguage === 'de';
  const highlight = useRef(null);
  const [regions, setRegions] = useState(null);
  const [selection, setSelection] = useState({
    count: 0,
    axes: [],
    ids: new Set(),
  });
  const [previewShape, setPreviewShape] = useState(null);
  const hoverOutline = useRef(null);
  const colorEdit = subscription && isSvgAsset(asset);
  const tools = colorEdit ? SVG_TOOLS : TOOLS;
  const tool = colorEdit
    ? modeTool || 'whole'
    : !modeTool || modeTool === 'whole'
      ? 'brush'
      : modeTool;
  const whole = tool === 'whole';
  const compact = whole && !general && !vectorError;
  const toolbar = compact
    ? tools.filter(([id]) => id === 'whole' || id === 'pick')
    : tools;
  useEffect(() => {
    styleReference.current = null;
    setSwatches([]);
    setRegions(null);
    setVectorError('');
    if ((!svg && !colorEdit) || !asset.url) return;
    let on = true;
    fetch(asset.url)
      .then((r) => r.text())
      .then((t) => {
        if (!on) return;
        setViewBox(svgViewBox(t));
        if (colorEdit)
          try {
            const edit = vectorEdit(t, null, false);
            styleReference.current = { id: asset.id, rows: edit.reference() };
            setSwatches(Object.values(edit.colors).flat());
            // Whole-image colors can still work for art without local geometry.
            if (
              t.length <= 512000 &&
              Object.keys(edit.palette).length <= 1200
            ) {
              try {
                setRegions(edit.regions());
              } catch {
                setRegions(null);
              }
            }
          } catch (e) {
            setVectorError(e.message);
          }
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [svg, asset.url, colorEdit]);
  const [busy, setBusy] = useState(false);
  const stage = useRef(),
    frame = useRef(),
    shown = useRef(),
    stroke = useRef(null),
    discard = useRef(false);
  const scale = nat
    ? Math.min(
        colorEdit ? Math.max(1, 1024 / Math.max(...nat)) : 1,
        SHOWN / Math.max(...nat),
      )
    : 1;
  const color = () =>
    getComputedStyle(document.documentElement)
      .getPropertyValue('--accent')
      .trim() || '#a3abff';
  // Only models that take a mask change just the marked areas.
  const masked = !!model.masks;
  // An SVG edit sends a marked copy when anything is marked.
  const svgText = (copy) =>
    svg ? { viewBox, marked: copy && zones.length > 0 } : null;
  // The pictures added to the zones still there, each the next image sent.
  const added = zones.filter((z) => pics[z.id]);
  const pictureOrder = added.length
    ? Object.fromEntries(added.map((z, i) => [z.id, i]))
    : null;
  // A marked picture is sent again after them (server/openai.js).
  const picturesFit =
    !svg &&
    addsPictures &&
    model.images > added.length + 2 &&
    added.length < MOST_PICTURES;
  const prompt = nat
    ? promptOf(
        zones,
        notes,
        general,
        nat,
        masked,
        svgText(true),
        keep,
        pictureOrder,
      )
    : general.trim();
  // How far a change blends past the marks, in the image's pixels.
  const blend = svg ? 0 : softPx(soft, nat);
  // The image's own ratio, as near as this model has one.
  const near = nat && model.ar ? nearestRatio(model.ar, nat[0], nat[1]) : null;
  const original = picked.ar === 'original';
  const settings = settingsFor(model, {
    ...picked,
    ar: original ? near || undefined : picked.ar,
    ...(svg ? { format: 'svg' } : {}),
  });
  const shrink =
    !svg && original
      ? shrinkWords(
          editShrinks(nat, {
            res: settings.res,
            openai: model.provider === 'openai',
          }),
        )
      : '';
  const cost = costOf(model, { ...settings, refs: 1 + added.length });
  const least = leastOf
    ? leastOf(model, { ...settings, refs: 1 + added.length })
    : cost;
  const why = subscription ? null : whyNot(model, cost);
  const [status, setStatus] = useState('');
  const ticket = useRef(null);
  useEffect(() => {
    if (!active || !subscription) return;
    const chat = window.webkit?.messageHandlers?.filChat;
    chat?.postMessage({
      action: 'imageState',
      id: asset.id,
      kind: colorEdit ? 'svg' : 'image',
      title: String(titleOf(asset) || '').slice(0, 120),
      colors: colorEdit && !marked ? swatches.join(',') : '',
      marked: marked ? 'yes' : 'no',
      shapes: marked && regions ? String(selection.count) : '',
      whole: whole && !marked ? 'yes' : 'no',
    });
    return () =>
      chat?.postMessage({ action: 'imageState', id: asset.id, kind: 'closed' });
  }, [
    active,
    subscription,
    asset.id,
    colorEdit,
    marked,
    swatches,
    selection.count,
    regions,
    whole,
  ]);
  const needsText = !(general.trim() || zones.some((z) => notes[z.id]?.trim()));
  async function restoreColors() {
    if (!canRestore || busy || waiting) return;
    setBusy(true);
    try {
      const id = await saveVector(null);
      window.webkit?.messageHandlers?.filChat?.postMessage({
        action: 'colorHistory',
        id,
        previous: asset.id,
        direction: canRedoColors ? 'redo' : 'undo',
      });
      return { ok: true, id };
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!active || !subscription) return;
    const brush = () => {
      setTool(regions ? 'pick' : 'brush');
      setSpace(false);
    };
    window.addEventListener('fil:brush', brush);
    const listen = ({ detail: q }) => {
      if (q.op === 'history' && q.id === asset.id) {
        q.result =
          canRestore &&
          !marked &&
          !general &&
          q.direction === (canRedoColors ? 'redo' : 'undo')
            ? restoreColors()
            : null;
        return;
      }
      if (q.op === 'details' && q.id === asset.id && !busy && !waiting) {
        setTool(regions ? 'pick' : 'brush');
        setSpace(false);
        q.result = { ok: true };
        return;
      }
      if (q.op === 'notice' && q.id === asset.id) {
        setStatus(q.error);
        q.result = { ok: true };
        return;
      }
      if (q.op === 'peek') {
        q.result = {
          id: asset.id,
          svg: colorEdit,
          reference:
            q.context && !marked && styleReference.current?.id === asset.id
              ? styleReference.current.rows
              : [],
          marked,
          revision,
          mirrors: selection.axes.join(','),
        };
        return;
      }
      if (q.op === 'clearMarks' && q.id === asset.id && !busy && !waiting) {
        clear();
        q.result = { ok: true };
        return;
      }
      if (
        q.op === 'begin' &&
        !ticket.current &&
        q.id === asset.id &&
        !busy &&
        !waiting
      ) {
        if (q.revision && q.revision !== revision) {
          q.result = {
            error: de
              ? 'Die Markierung wurde geändert. Prüfe sie und sende erneut.'
              : 'The selection changed. Check it and send again.',
          };
          return;
        }
        if (q.requireMark && !marked) {
          q.result = {
            error: de ? 'Markiere zuerst eine Stelle.' : 'Mark an area first.',
          };
          return;
        }
        const job = { id: crypto.randomUUID(), asset: asset.id, ops };
        ticket.current = job;
        setBusy(true);
        setStatus('');
        q.result = (async () => {
          try {
            if (added.length)
              throw Error(
                de
                  ? 'Für Referenzbilder ist der API-Modus nötig.'
                  : 'Attached reference pictures require API mode.',
              );
            const request = zones
              .map((z) => notes[z.id])
              .filter(Boolean)
              .concat(general)
              .join(' ')
              .trim();
            if (colorEdit) {
              if (
                !q.chat &&
                zones.length > 1 &&
                zones.some((z) => notes[z.id]?.trim()) &&
                new Set(zones.map((z) => notes[z.id]?.trim() || '')).size > 1
              )
                throw Error(
                  de
                    ? 'Verwende einen gemeinsamen Farbauftrag oder bearbeite die Bereiche nacheinander.'
                    : 'Use one instruction for all marks or edit the areas one at a time.',
                );
              const source = await fetch(asset.url).then((r) => r.text());
              job.original = source;
              job.vector = vectorEdit(source, shown.current, marked);
              return {
                token: job.id,
                request,
                palette: JSON.stringify(job.vector.colors),
                parts: JSON.stringify(job.vector.parts()),
                mirrors: job.vector.mirrorAxes.join(','),
                marked,
              };
            }
            const src = await fetch(asset.url).then((r) => r.blob());
            const data = await createImageBitmap(src);
            const el = document.createElement('canvas'),
              s = Math.min(1, 2048 / Math.max(data.width, data.height));
            el.width = data.width * s;
            el.height = data.height * s;
            el.getContext('2d').drawImage(data, 0, 0, el.width, el.height);
            data.close();
            return {
              token: job.id,
              request: prompt,
              png: el.toDataURL('image/png').split(',')[1],
            };
          } catch (e) {
            ticket.current = null;
            setBusy(false);
            setStatus(e.message);
            return { error: e.message };
          }
        })();
        return;
      }
      const job = ticket.current;
      if (!job || q.token !== job.id) return;
      q.result = (async () => {
        try {
          if (q.error) throw Error(q.error);
          if (job.ops !== ops || job.asset !== asset.id)
            throw Error('Selection changed.');
          if (job.vector) {
            const { text, count, pairs } = job.vector.finish(
              JSON.parse(q.colors),
            );
            if (q.preview) return { ok: true, count, pairs };
            const id = await saveVector(text, job.original);
            return { ok: true, id, count };
          }
          return { ok: true };
        } catch (e) {
          setStatus(e.message);
          return { error: e.message };
        } finally {
          ticket.current = null;
          setBusy(false);
        }
      })();
    };
    window.addEventListener('fil:editor-job', listen);
    return () => {
      window.removeEventListener('fil:brush', brush);
      window.removeEventListener('fil:editor-job', listen);
    };
  });
  useEffect(() => {
    if ((!active || !subscription) && ticket.current) {
      ticket.current = null;
      setBusy(false);
    }
  }, [active, subscription]);
  const ask = zones.find((z) => z.id === asking) || null;
  const offerBackground =
    !subscription &&
    !marked &&
    !svg &&
    !waiting &&
    !general.trim() &&
    models.some((m) => m.masks);
  // The picture's size on screen, and where things sit over it in screen
  // pixels. Zoomed in, `seen` is what shows of it (edges over the picture).
  const shownSize = fitted && [fitted[0] * view.z, fitted[1] * view.z];
  const k = shownSize && nat ? shownSize[0] / nat[0] : 1;
  const zoomed = view.z > 1 && !!shownSize;
  const seen = (() => {
    const el = stage.current;
    if (!zoomed || !el) return null;
    const l = (shownSize[0] - el.clientWidth) / 2 - view.x,
      t = (shownSize[1] - el.clientHeight) / 2 - view.y;
    return { l, t, r: l + el.clientWidth, b: t + el.clientHeight };
  })();
  // A question closed with Esc keeps nothing; the next one starts fresh.
  useEffect(() => {
    if (asking) discard.current = false;
  }, [asking]);

  // The image as large as the stage allows, at most twice its own size.
  useLayoutEffect(() => {
    if (!nat) return;
    const el = stage.current;
    const fit = () => {
      // Fractional stage sizes matter here. A rounded-up clientHeight can
      // grow the grid track and shift the pointer's anchor when zoom starts.
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const k = Math.min(r.width / nat[0], r.height / nat[1], 2);
      const next = [
        Math.max(1, Math.floor(nat[0] * k)),
        Math.max(1, Math.floor(nat[1] * k)),
      ];
      const mid = [r.left + r.width / 2, r.top + r.height / 2];
      // Zoomed in, what's on screen stays where it is as the stage changes
      // around it (the box under the picture grows with a first mark).
      const was = fitWas.current;
      // A new mark adds a prompt row. Keep the point under the pointer
      // while the panel grows, including the first click at fit zoom.
      const marking =
        was && zones.length > was.count && (colorEdit || was.w > next[0]);
      if (was)
        setView((v) =>
          v.z === 1 && !marking
            ? v
            : keepView(
                {
                  z: (v.z * was.w) / next[0],
                  x: v.x + was.mid[0] - mid[0],
                  y: v.y + was.mid[1] - mid[1],
                },
                next,
                [r.width, r.height],
              ),
        );
      fitWas.current = { w: next[0], mid, count: zones.length };
      setFitted(next);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [nat, zones.length, colorEdit]);
  useEffect(() => {
    if (shown.current && nat)
      paint(shown.current, ops, scale, color(), {
        inverted: keep,
        soft: blend * scale,
      });
  }, [ops, nat, fitted, scale, keep, blend]);

  useEffect(() => {
    const canvas = highlight.current;
    if (!canvas || !regions || !nat) return;
    if (!marked) return;
    const hits = regions.selected(shown.current);
    const axes = ['horizontal', 'vertical'].filter((axis) => {
      const pairs = regions.mirror(hits, axis === 'vertical');
      return (
        pairs &&
        Object.entries(pairs).some(
          ([i, v]) => regions.items.get(Number(i) + 1).color !== v,
        )
      );
    });
    setSelection({
      count: hits.size,
      axes,
      ids: hits,
    });
  }, [ops, nat, fitted, scale, keep, blend, regions, marked]);

  /* ---------- zooming and moving the picture ---------- */
  const stageSize = () => {
    const r = stage.current?.getBoundingClientRect();
    return r ? [r.width, r.height] : [1, 1];
  };
  useLayoutEffect(() => {
    if (regions && highlight.current)
      regions.outline(
        highlight.current,
        marked ? selection.ids : null,
        stage.current,
      );
  }, [fitted, view, regions, marked, selection, active]);
  useLayoutEffect(() => {
    if (regions && hoverOutline.current)
      regions.outline(
        hoverOutline.current,
        previewShape ? new Set([previewShape]) : null,
        stage.current,
      );
  }, [fitted, view, regions, previewShape, active]);
  const zoomAt = useImageZoom(stage, active, fitted, setView, fingers);
  /** At `pct`% of its own size: 100 is a picture pixel to a screen pixel. */
  const zoomTo = (pct) =>
    fitted && nat && zoomAt(((pct / 100) * nat[0]) / fitted[0] / view.z);
  const zoomMenu = (e) =>
    openMenu(
      e.currentTarget,
      [
        { v: 'in', label: 'Zoom in', icon: 'plus', kbd: '⌘+' },
        { v: 'out', label: 'Zoom out', icon: 'minus', kbd: '⌘−' },
        { sep: true },
        { v: 'fit', label: 'Fit', icon: 'fit', kbd: '⌘0' },
        // A picture fitted larger than this is already past it.
        ...(fitted[0] < nat[0] ? [{ v: '100', label: '100%', kbd: '⌘1' }] : []),
        ...(fitted[0] < nat[0] * 2 ? [{ v: '200', label: '200%' }] : []),
      ],
      (v) =>
        v === 'in'
          ? zoomAt(1.25)
          : v === 'out'
            ? zoomAt(0.8)
            : v === 'fit'
              ? setView(FITTED)
              : zoomTo(+v),
    );
  /** A stroke let go of without becoming a mark: a second finger came down. */
  const dropStroke = () => {
    stroke.current = null;
    tap.current = null;
    setDraft(null);
    if (shown.current && nat)
      paint(shown.current, ops, scale, color(), {
        inverted: keep,
        soft: blend * scale,
      });
  };
  // The stage hears a pointer before the picture does: two fingers, Space,
  // the Hand or the middle button move the view instead of marking.
  function grab(e) {
    if (e.pointerType === 'touch') {
      fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.current.size > 1) {
        e.stopPropagation();
        if (fingers.current.size === 2) {
          dropStroke();
          gesture.current = { kind: 'pinch' };
          setPanning(true);
        }
        return;
      }
    }
    if (e.target.closest('button, input, form')) return;
    const dragPicture =
      whole && zoomed && !e.shiftKey && !e.metaKey && !e.ctrlKey;
    if (
      e.button === 1 ||
      (e.button === 0 && (space || tool === 'hand' || dragPicture))
    ) {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      gesture.current = {
        kind: 'pan',
        from: [e.clientX, e.clientY],
        v0: view,
        plain: dragPicture && !space && e.button === 0,
      };
      setPanning(true);
    }
  }
  function drag(e) {
    const was = fingers.current.get(e.pointerId);
    if (was) fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
    const g = gesture.current;
    if (!g) return;
    e.stopPropagation();
    if (g.kind === 'pan') {
      setView(
        keepView(
          {
            ...g.v0,
            x: g.v0.x + e.clientX - g.from[0],
            y: g.v0.y + e.clientY - g.from[1],
          },
          fitted,
          stageSize(),
        ),
      );
      return;
    }
    if (!was) return;
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!other) return;
    const r = stage.current.getBoundingClientRect();
    const mid = (p) => [
      (p[0] + other[0]) / 2 - r.left - r.width / 2,
      (p[1] + other[1]) / 2 - r.top - r.height / 2,
    ];
    const now = [e.clientX, e.clientY];
    const by =
      Math.hypot(now[0] - other[0], now[1] - other[1]) /
      (Math.hypot(was[0] - other[0], was[1] - other[1]) || 1);
    const [m0, m1] = [mid(was), mid(now)];
    setView((v) => {
      const z = zoomView(v, by, m1, fitted, [r.width, r.height]);
      return keepView(
        { ...z, x: z.x + m1[0] - m0[0], y: z.y + m1[1] - m0[1] },
        fitted,
        [r.width, r.height],
      );
    });
  }
  function release(e) {
    fingers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    e.stopPropagation();
    if (
      g.plain &&
      e.type === 'pointerup' &&
      !busy &&
      !waiting &&
      marked &&
      Math.hypot(e.clientX - g.from[0], e.clientY - g.from[1]) < 3
    )
      clear();
    if (g.kind === 'pan' || fingers.current.size < 2) {
      gesture.current = null;
      setPanning(false);
    }
  }
  // Space lets go wherever the keyboard is by then.
  useEffect(() => {
    const up = (e) => e.key === ' ' && setSpace(false);
    const off = () => setSpace(false);
    document.addEventListener('keyup', up, true);
    window.addEventListener('blur', off);
    return () => {
      document.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', off);
    };
  }, []);
  // The brush's ring stays under the pointer as the picture moves under it.
  useLayoutEffect(() => {
    if (!pointer.current || !frame.current) return;
    const r = frame.current.getBoundingClientRect();
    setCursor(
      (c) => c && [pointer.current[0] - r.left, pointer.current[1] - r.top],
    );
  }, [view, fitted]);

  /** Before and after side by side, or not; a question open closes. Zoomed
      in, the line starts in the middle of what shows. */
  const compare = (on) => {
    setComparing(on);
    if (on) setAsking(null);
    if (on && seen)
      setSplit(Math.min(1, Math.max(0, (seen.l + seen.r) / 2 / shownSize[0])));
  };
  /** The line between before and after, where the pointer is. */
  const splitAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSplit(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };
  const undo = () =>
    ops.length
      ? dispatch({ type: 'undo' })
      : canRestore && !canRedoColors && !general && restoreColors();
  const redo = () =>
    undone.length
      ? dispatch({ type: 'redo' })
      : canRestore &&
        canRedoColors &&
        !ops.length &&
        !general &&
        restoreColors();
  const clear = () => dispatch({ type: 'clear', op: { t: 'clear' } });
  const drop = (zone) => dispatch({ type: 'add', op: { t: 'drop', zone } });
  const resize = (by) =>
    setSize((s) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(s * by))));
  const keys = useRef();
  keys.current = (e) => {
    if (!active || e.target.closest?.('.lv-shapes,.lv-shapes-trigger')) return;
    const typing = e.target.closest?.('input,textarea,select');
    const k = e.key.toLowerCase(),
      mod = e.metaKey || e.ctrlKey;
    // Esc leaves a zone's question first, then the full screen.
    if (e.key === 'Escape') {
      if (asking) {
        discard.current = true;
        setAsking(null);
      } else if (comparing) setComparing(false);
      else if (colorEdit && (marked || !whole)) chooseTool('whole');
      else onClose();
    } else if (mod && k === 'z' && !typing) (e.shiftKey ? redo : undo)();
    else if (mod && k === 'y' && !typing) redo();
    else if (mod && (k === '=' || k === '+')) zoomAt(1.25);
    else if (mod && (k === '-' || k === '_')) zoomAt(0.8);
    else if (mod && k === '0') setView(FITTED);
    else if (mod && k === '1') zoomTo(100);
    else if (typing || mod || e.altKey) return;
    else if (e.key === ' ') {
      if (!e.repeat) setSpace(true);
    } else if (k === 'c' && before) compare(!comparing);
    else if (k === 'i' && marked && !svg) setInverted((v) => !v);
    else if (tools.some((t) => t[2].toLowerCase() === k))
      chooseTool(tools.find((t) => t[2].toLowerCase() === k)[0]);
    else if (k === '[') tool === 'pick' ? sizeBy(-1) : resize(1 / 1.25);
    else if (k === ']') tool === 'pick' ? sizeBy(1) : resize(1.25);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    const key = (e) => keys.current(e);
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, []);

  /* ---------- marking ---------- */
  const at = (e) => {
    const r = frame.current.getBoundingClientRect();
    return [
      ((e.clientX - r.left) / r.width) * nat[0],
      ((e.clientY - r.top) / r.height) * nat[1],
    ];
  };
  // Image pixels per screen pixel.
  const perPx = () => nat[0] / frame.current.getBoundingClientRect().width;
  /** Paints the newest part of the brush stroke being drawn (inverted, a
      stroke clears what changes, and erasing adds to it). */
  function extend(op) {
    const ctx = shown.current.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);
    const t = keep ? (op.t === 'brush' ? 'erase' : 'brush') : op.t;
    drawOp(ctx, { ...op, t, pts: op.pts.slice(-2) }, color());
    ctx.restore();
  }
  /** Marks the object where pointer event `e` is, found by Select, or takes
      it out (`cut`). */
  function pickShape(region, cut = false, replace = false) {
    if (!region || !nat || !regions || busy || waiting) return;
    if (
      cut &&
      !keep &&
      marked &&
      selection.ids.size === 1 &&
      selection.ids.has(region.code)
    ) {
      clear();
      return;
    }
    const w = nat[0] / regions.size,
      h = nat[1] / regions.size;
    const op = {
      t: 'pick',
      mask: regions.render(new Set([region.code])),
      replace,
      w: nat[0],
      h: nat[1],
      box: {
        x: region.x * w,
        y: region.y * h,
        w: (region.endX - region.x + 1) * w,
        h: (region.endY - region.y + 1) * h,
      },
    };
    setStatus('');
    if (cut) dispatch({ type: 'add', op: { ...op, cut: true } });
    else add(op);
  }
  async function pick(e, cut, subject = false) {
    if (regions && !subject) {
      const [x, y] = at(e);
      const region = regions.at(x / nat[0], y / nat[1]);
      if (!region)
        setStatus(
          de ? 'Hier liegt keine farbige Form.' : 'No painted shape here.',
        );
      else
        pickShape(
          region,
          cut || (!keep && marked && selection.ids.has(region.code)),
        );
      return;
    }
    if (pickBusy.current) return;
    // On the same thing again: its next size, the smallest after the largest.
    if (!cut && sameSpot(e)) {
      sizeBy(1, true);
      if (!inverted) setAsking(sizes.op.zone);
      return;
    }
    pickBusy.current = true;
    const r = frame.current.getBoundingClientRect();
    const p = at(e),
      screen = [e.clientX - r.left, e.clientY - r.top],
      client = [e.clientX, e.clientY];
    // While Select loads or reads the picture, it says so.
    setPicking({ at: screen, first: !selectLoaded(asset.png || asset.url) });
    try {
      let got = await selectAt(asset.png || asset.url, p, nat);
      if (subject && got?.levels?.length > 1) {
        const level = subjectLevel(got.levels.map((l) => coverOf(l.mask)));
        got = { ...got.levels[level], levels: got.levels, level };
      }
      if (!got)
        toast(
          'Nothing to select there. Click another spot, or mark it with the brush.',
          { quiet: true },
        );
      else if (cut)
        dispatch({
          type: 'add',
          op: {
            t: 'pick',
            cut: true,
            mask: solid(got.mask),
            w: nat[0],
            h: nat[1],
            box: got.box,
          },
        });
      else {
        const op = add({
          t: 'pick',
          mask: got.mask,
          w: nat[0],
          h: nat[1],
          box: got.box,
        });
        setFound({
          levels: got.levels || [got],
          i: got.level || 0,
          at: p,
          client,
          view,
          op,
        });
        if (subject) setAsking(null);
      }
    } catch {
      toast(
        'Select couldn’t start in this browser. Mark it with the brush or lasso instead.',
        { bad: true },
      );
    } finally {
      pickBusy.current = false;
      setPicking(null);
    }
  }
  /** A new background: Select finds the subject in the middle of the picture,
      which is kept exactly, and the words say what the rest becomes. */
  async function newBackground() {
    if (pickBusy.current || !nat || !frame.current) return;
    setTool('pick');
    setInverted(true);
    const r = frame.current.getBoundingClientRect();
    await pick(
      { clientX: r.left + r.width / 2, clientY: r.top + r.height * SUBJECT_AT },
      false,
      true,
    );
    document.getElementById('edPrompt')?.focus();
  }
  /** Whether a click is on what Select just found, at another size. */
  function sameSpot(e) {
    if (!sizes || sizes.levels.length < 2) return false;
    const p = at(e);
    return (
      Math.hypot(p[0] - sizes.at[0], p[1] - sizes.at[1]) <
        SAME_SPOT * Math.max(...nat) ||
      (sizes.view === view &&
        Math.hypot(e.clientX - sizes.client[0], e.clientY - sizes.client[1]) <
          SAME_SPOT_PX)
    );
  }
  /** What Select just found, `by` sizes larger; `round` goes on from the
      largest to the smallest. */
  function sizeBy(by, round = false) {
    if (!sizes) return;
    const n = sizes.levels.length;
    const i = round ? (sizes.i + by + n) % n : sizes.i + by;
    if (i < 0 || i >= n || i === sizes.i) return;
    const op = {
      ...sizes.op,
      mask: sizes.levels[i].mask,
      box: sizes.levels[i].box,
    };
    dispatch({ type: 'swap', op });
    setFound({ ...sizes, i, op });
  }
  /** Picks tool `id`; Select starts on this picture the first time. */
  const chooseTool = (id) => {
    if (busy || waiting) return;
    if (id === 'whole') {
      if (marked) clear();
      setStatus('');
      setSpace(false);
    }
    setPreviewShape(null);
    setCursor(null);
    setTool(id);
    if (id === 'pick' && !regions) warmSelect(asset.png || asset.url);
  };
  function down(e) {
    if (e.button !== 0 || !nat || busy || waiting) return;
    if (whole) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) {
        if (!regions) {
          setStatus(
            de
              ? 'Hier ist keine Direktwahl verfügbar.'
              : 'Direct selection unavailable here.',
          );
          return;
        }
        const [x, y] = at(e);
        const part = regions.at(x / nat[0], y / nat[1]);
        if (part)
          pickShape(
            part,
            e.shiftKey && marked && selection.ids.has(part.code),
            !e.shiftKey,
          );
        else if (!e.shiftKey) clear();
      } else {
        setStatus('');
        if (marked) clear();
      }
      return;
    }
    if (tool === 'pick') {
      // A finger might be the first of two: it picks when it's lifted.
      if (e.pointerType === 'touch')
        tap.current = { id: e.pointerId, from: [e.clientX, e.clientY] };
      else pick(e, e.altKey);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    if (tool === 'brush' || tool === 'erase') {
      stroke.current = { t: tool, size: size * perPx(), pts: [p] };
      extend(stroke.current);
    } else if (tool === 'lasso') {
      stroke.current = { t: 'lasso', pts: [p] };
      setDraft(stroke.current);
    } else {
      stroke.current = { t: 'box', from: p, to: p };
      setDraft(stroke.current);
    }
  }
  function move(e) {
    pointer.current = [e.clientX, e.clientY];
    if (tool === 'brush' || tool === 'erase') {
      const r = frame.current.getBoundingClientRect();
      setCursor([e.clientX - r.left, e.clientY - r.top]);
    }
    const op = stroke.current;
    if (!op) return;
    const p = at(e);
    if (op.t === 'box') {
      op.to = p;
      setDraft({ ...op });
      return;
    }
    const [x, y] = op.pts.at(-1);
    if (Math.hypot(p[0] - x, p[1] - y) < 2 * perPx()) return;
    op.pts.push(p);
    if (op.t === 'lasso') setDraft({ ...op, pts: [...op.pts] });
    else extend(op);
  }
  /** Adds a finished mark: erasing as it is; anything else to the zone it
      touches, or as a new zone that asks what should change there (not
      inverted: what's marked is kept). */
  function add(op) {
    if (op.t === 'erase') return dispatch({ type: 'add', op });
    const box = boxOf(op);
    const near =
      !op.replace &&
      zones.find((z) => touches(z.box, box, NEAR * Math.max(...nat)));
    const zone = near?.id || crypto.randomUUID();
    const made = { ...op, zone };
    dispatch({ type: 'add', op: made });
    if (!near && !inverted && !colorEdit) setAsking(zone);
    return made;
  }
  function up(e) {
    const t = tap.current;
    tap.current = null;
    if (
      t &&
      e?.type === 'pointerup' &&
      t.id === e.pointerId &&
      Math.hypot(e.clientX - t.from[0], e.clientY - t.from[1]) < SAME_SPOT_PX
    ) {
      pick(e, false);
      return;
    }
    const op = stroke.current;
    stroke.current = null;
    setDraft(null);
    if (!op) return;
    if (op.t === 'box') {
      const x = Math.min(op.from[0], op.to[0]),
        y = Math.min(op.from[1], op.to[1]),
        w = Math.abs(op.to[0] - op.from[0]),
        h = Math.abs(op.to[1] - op.from[1]);
      if (w < 4 * perPx() || h < 4 * perPx()) return;
      add({ t: 'box', x, y, w, h });
    } else if (op.t === 'lasso') {
      if (op.pts.length > 2) add(op);
    } else add(op);
  }
  /** Keeps what a zone's question says, as the field closes. */
  function answer(zone, value) {
    if (discard.current) {
      discard.current = false;
      return;
    }
    setNotes((m) => ({ ...m, [zone]: value.replace(/\s+/g, ' ').trim() }));
  }

  /* ---------- a picture for a zone ---------- */
  async function setPicture(zone, file) {
    if (!file?.type.startsWith('image/')) return;
    const url = await showUrl(file);
    setPics((m) => {
      if (m[zone]) URL.revokeObjectURL(m[zone].url);
      return { ...m, [zone]: { file, url } };
    });
    setAsking(zone);
  }
  /** A library picture for a zone, sent as it is. */
  function setLibraryPicture(zone, a) {
    setPics((m) => {
      if (m[zone]) URL.revokeObjectURL(m[zone].url);
      return { ...m, [zone]: { asset: a, url: a.url } };
    });
    setAsking(zone);
  }
  /** Where a zone's picture comes from: straight to a file with nothing to
      pick from. */
  function addPictureFrom(anchor, zone) {
    choosing.current = zone;
    if (!picturesFrom) return chooser.current?.click();
    openMenu(
      anchor,
      [
        { h: 'Add a picture' },
        ...picturesFrom.images
          .filter((a) => a.id !== asset.id)
          .slice(0, RECENT_PICTURES)
          .map((a) => ({
            v: a.id,
            label: (a.name || 'Picture').slice(0, 44),
            icon: <img className="lv-lx-mthumb" src={a.url} alt="" />,
          })),
        ...(picturesFrom.pictures
          ? [{ v: 'library', label: 'Search your library…', icon: 'search' }]
          : []),
        { sep: true },
        { v: 'upload', label: 'Upload a picture…', icon: 'upload' },
      ],
      (v) => {
        if (v === 'upload') return chooser.current?.click();
        if (v === 'library')
          return setPickingPicture({
            anchor,
            rect: anchor.getBoundingClientRect(),
            zone,
          });
        const a = picturesFrom.images.find((x) => x.id === v);
        if (a) setLibraryPicture(zone, a);
      },
    );
  }
  function dropPicture(zone) {
    setPics(({ [zone]: gone, ...rest }) => {
      if (gone) URL.revokeObjectURL(gone.url);
      return rest;
    });
  }
  const urls = useRef();
  urls.current = pics;
  useEffect(
    () => () =>
      Object.values(urls.current).forEach((p) => URL.revokeObjectURL(p.url)),
    [],
  );
  /** Takes what's in a zone away: alone, it's run at the price on its button. */
  function removeIn(zone) {
    setNotes((m) => ({ ...m, [zone]: REMOVE_NOTE }));
    setAsking(null);
    if (zones.length === 1) setRunSoon(true);
  }
  useEffect(() => {
    if (!runSoon) return;
    setRunSoon(false);
    generate();
  }, [runSoon]);

  /* ---------- generating ---------- */
  async function generate() {
    if (
      !prompt ||
      busy ||
      waiting ||
      why ||
      (subscription && (needsText || vectorError))
    )
      return;
    // A window can receive a storage event after the click.
    if (
      window.webkit?.messageHandlers?.filChat &&
      subscription !== (readEditRoute() === 'subscription')
    )
      return;
    if (subscription) {
      setStatus(de ? 'Anfrage wird vorbereitet …' : 'Preparing request…');
      window.webkit.messageHandlers.filChat.postMessage({
        action: 'edit',
        id: asset.id,
        revision,
      });
      return;
    }
    setBusy(true);
    try {
      // Erased back to nothing means no mask: the whole image is edited.
      const mask =
        masked && marked && anyMarked(shown.current)
          ? await maskOf(ops, nat, {
              inverted: keep,
              soft: blend,
              removing: new Set(
                zones
                  .filter((z) => notes[z.id] === REMOVE_NOTE)
                  .map((z) => z.id),
              ),
            })
          : null;
      // A marked copy of the zones goes with every edit, shown beside its
      // result. A model editing in code, which sees no mask, is sent it too,
      // and the prompt gives each zone's place in the SVG's coordinates.
      let copy = null;
      if (marked && anyMarked(shown.current))
        copy = await markedCopy(
          asset.png || asset.url,
          ops,
          zones,
          nat,
          keep,
        ).catch(() => null);
      // GPT Image keeps the image's exact shape when asked for Original;
      // other models take the nearest ratio they have.
      const fit = model.provider === 'openai' && !svg ? original : undefined;
      const go = {
        prompt: svg
          ? promptOf(zones, notes, general, nat, masked, svgText(!!copy), keep)
          : prompt,
        marked: copy,
        pictures: added.map((z) => pics[z.id].asset || pics[z.id].file),
        mask,
        model,
        settings,
        fit,
        original,
        asset,
        svg,
        maxCents: cost,
      };
      // Left open to follow the run (FullView), it waits for it there.
      const started = await onSubmit(go);
      if (!started || followed(started)) setBusy(false);
    } catch {
      setBusy(false);
    }
  }

  const painting = tool === 'brush' || tool === 'erase';
  return (
    <div
      className="scrim on lv-editor"
      role="dialog"
      aria-modal="true"
      aria-label="Edit image"
      hidden={!active}
    >
      <div className="lv-ed-bar">
        <span className="lv-lb-title">
          <b className="lv-ellipsis">{titleOf(asset)}</b>
          <small>
            {colorEdit && !marked
              ? de
                ? 'Ganze Grafik'
                : 'Whole graphic'
              : regions && marked && !keep
                ? selection.count +
                  ' ' +
                  (de
                    ? selection.count === 1
                      ? 'Form ausgewählt'
                      : 'Formen ausgewählt'
                    : selection.count === 1
                      ? 'shape selected'
                      : 'shapes selected')
                : de
                  ? keep
                    ? 'Nur außerhalb der Markierung'
                    : marked
                      ? zones.length === 1
                        ? '1 Bereich markiert'
                        : zones.length + ' Bereiche markiert'
                      : 'Bereich markieren'
                  : keep
                    ? `${zones.length} ${zones.length === 1 ? 'zone' : 'zones'} kept, the rest changes`
                    : marked
                      ? `${zones.length} ${zones.length === 1 ? 'zone' : 'zones'} marked`
                      : 'Mark what to change'}
          </small>
        </span>
        <div className="seg" role="group" aria-label="Tool">
          {toolbar.map(([id, label, key, icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tool === id}
              aria-label={de ? DE_TOOLS[id] : label}
              data-tip={de ? DE_TOOLS[id] : label}
              data-key={key}
              onClick={() => chooseTool(id)}
            >
              <Icon name={icon} />
            </button>
          ))}
        </div>
        {whole ? (
          <span className="lv-ed-hint lv-whole-hint">
            {regions
              ? de
                ? '⌘-Klick für Details · ⇧ zum Ergänzen'
                : '⌘-click for details · ⇧ to add'
              : de
                ? 'Ganze Grafik'
                : 'Whole graphic'}
          </span>
        ) : tool === 'pick' && regions ? (
          <span className="lv-ed-hint">
            {de ? 'An- oder abwählen' : 'Click to select or deselect'}
          </span>
        ) : tool === 'pick' ? (
          // Each keeps the question's focus, and what's typed in it.
          <div
            className="lv-ed-sizes"
            role="group"
            aria-label="Size of what’s selected"
          >
            <button
              type="button"
              className="btn btn-sm btn-plain"
              data-tip="Smaller"
              data-key="["
              disabled={!sizes || sizes.i === 0}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => sizeBy(-1)}
            >
              Smaller
            </button>
            <button
              type="button"
              className="btn btn-sm btn-plain"
              data-tip="Larger"
              data-key="]"
              disabled={!sizes || sizes.i === sizes.levels.length - 1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => sizeBy(1)}
            >
              Larger
            </button>
          </div>
        ) : (
          <label
            className="lv-ed-size"
            data-tip="Brush size"
            data-key="[ ]"
            aria-disabled={!painting}
          >
            <span className="vh">Brush size</span>
            <span
              className="lv-ed-dot"
              style={{ '--d': `${4 + (size / MAX_SIZE) * 10}px` }}
            />
            <input
              type="range"
              min={MIN_SIZE}
              max={MAX_SIZE}
              value={size}
              disabled={!painting}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label="Undo"
          data-tip="Undo"
          data-key="⌘Z"
          disabled={!ops.length && !(canRestore && !canRedoColors && !general)}
          onClick={undo}
        >
          <Icon name="undo" />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Redo"
          data-tip="Redo"
          data-key="⇧⌘Z"
          disabled={
            !undone.length &&
            !(canRestore && canRedoColors && !ops.length && !general)
          }
          onClick={redo}
        >
          <Icon name="redo" />
        </button>
        <ZoomStep view={view} zoomAt={zoomAt} disabled={!fitted} out />
        <button
          type="button"
          className="btn btn-sm btn-plain lv-lx-zoom"
          aria-haspopup="menu"
          data-tip="Zoom"
          disabled={!fitted}
          onClick={zoomMenu}
        >
          {Math.round(k * 100)}%
          <Icon name="chev-d" />
        </button>
        <ZoomStep view={view} zoomAt={zoomAt} disabled={!fitted} />
        <button
          type="button"
          className="btn btn-sm btn-plain lv-ed-clear"
          disabled={!marked}
          onClick={clear}
        >
          Clear
        </button>
        {!svg && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-plain lv-ed-invert"
              aria-pressed={keep}
              disabled={!marked}
              data-tip="Invert"
              data-key="I"
              onClick={() => setInverted((v) => !v)}
            >
              <Icon name="invert" />
              Invert
            </button>
            <label className="lv-ed-size lv-ed-soft" data-tip="Soften">
              <Icon name="blur" />
              <span className="vh">Soften</span>
              <input
                type="range"
                min={0}
                max={100}
                value={soft}
                onChange={(e) => setSoft(+e.target.value)}
              />
            </label>
          </>
        )}
        {before && (
          <button
            type="button"
            className="btn btn-sm btn-plain lv-ed-comparebtn"
            aria-pressed={comparing}
            data-tip="Compare"
            data-key="C"
            onClick={() => compare(!comparing)}
          >
            <Icon name="contrast" />
            Compare
          </button>
        )}
        <span className="sp" />
        {/* As in View, so the tabs stay where they are. */}
        {tabs}
        {asset.url && (
          <a
            className="btn btn-sm lv-ed-download"
            aria-label={de ? 'Herunterladen' : 'Download'}
            title={de ? 'Herunterladen' : 'Download'}
            href={downloadHref(asset)}
            onClick={downloadClick(asset)}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="download" />
            {de ? 'Herunterladen' : 'Download'}
          </a>
        )}
        <button
          type="button"
          className="icon-btn lv-ed-close"
          aria-label="Close full screen"
          data-tip="Close"
          data-key="esc"
          onClick={onClose}
        >
          <Icon name="x" />
        </button>
      </div>
      <div className="lv-ed-body">
        {rail}
        {pickingPicture &&
          picturesFrom.pictures({
            anchor: pickingPicture.anchor,
            rect: pickingPicture.rect,
            onPick: (src, a) => {
              if (a) setLibraryPicture(pickingPicture.zone, a);
              setPickingPicture(null);
            },
            onClose: () => setPickingPicture(null),
          })}
        {/* Here, not in the question: choosing a file closes the question. */}
        <input
          ref={chooser}
          className="vh"
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            setPicture(choosing.current, e.target.files[0]);
            e.target.value = '';
          }}
        />
        <div
          className={
            'lv-ed-stage' +
            (zoomed ? ' lv-zoomed' : '') +
            (space || tool === 'hand' ? ' lv-pan' : '') +
            (panning ? ' lv-panning' : '')
          }
          ref={stage}
          onPointerDownCapture={grab}
          onPointerMoveCapture={drag}
          onPointerUpCapture={release}
          onPointerCancelCapture={release}
        >
          {failed ? (
            <p className="lv-ed-note">This image couldn’t be loaded.</p>
          ) : (
            !fitted && <span className="spin" aria-label="Loading the image" />
          )}
          <div
            className={'lv-ed-canvas' + (waiting ? ' lv-ed-waiting' : '')}
            hidden={!fitted}
            style={
              fitted
                ? {
                    width: shownSize[0],
                    height: shownSize[1],
                    ...(zoomed
                      ? { '--x': `${view.x}px`, '--y': `${view.y}px` }
                      : null),
                  }
                : undefined
            }
          >
            <div
              ref={frame}
              className="lv-ed-frame"
              data-tool={tool}
              // The same thing clicked again keeps its question open.
              onMouseDown={(e) =>
                tool === 'pick' && nat && sameSpot(e) && e.preventDefault()
              }
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={() => setCursor(null)}
            >
              <img
                // Keep the vector source visible. Raster generation still receives its PNG mask.
                src={
                  isSvgAsset(asset) && asset.url
                    ? asset.url
                    : asset.png || asset.url
                }
                alt={asset.prompt || asset.name}
                draggable="false"
                onLoad={(e) =>
                  setNat([e.target.naturalWidth, e.target.naturalHeight])
                }
                onError={() => setFailed(true)}
              />
              {nat && (
                <canvas
                  ref={shown}
                  style={
                    regions && marked && selection.count && !draft
                      ? { opacity: 0 }
                      : undefined
                  }
                  className="lv-ed-marks"
                  width={Math.round(nat[0] * scale)}
                  height={Math.round(nat[1] * scale)}
                />
              )}
              {regions && (
                <canvas
                  ref={highlight}
                  width={regions.size}
                  height={regions.size}
                  aria-hidden="true"
                />
              )}
              {regions && (
                <canvas
                  ref={hoverOutline}
                  width={regions.size}
                  height={regions.size}
                  aria-hidden="true"
                />
              )}
              {nat && draft && (
                <svg
                  viewBox={`0 0 ${nat[0]} ${nat[1]}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {draft.t === 'box' ? (
                    <rect
                      x={Math.min(draft.from[0], draft.to[0])}
                      y={Math.min(draft.from[1], draft.to[1])}
                      width={Math.abs(draft.to[0] - draft.from[0])}
                      height={Math.abs(draft.to[1] - draft.from[1])}
                    />
                  ) : (
                    <path
                      d={'M' + draft.pts.map((p) => p.join(' ')).join('L')}
                    />
                  )}
                </svg>
              )}
              {painting && cursor && (
                <span
                  className="lv-ed-cursor"
                  style={{
                    left: cursor[0],
                    top: cursor[1],
                    width: size,
                    height: size,
                  }}
                />
              )}
            </div>
            {/* Each zone's number, at its corner; it reopens its question. */}
            {fitted &&
              !colorEdit &&
              zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={
                    'lv-ed-num' +
                    (notes[z.id] || pics[z.id] || keep ? '' : ' lv-ed-open')
                  }
                  style={{
                    left: Math.min(shownSize[0] - 22, Math.max(0, z.box.x * k)),
                    top: Math.min(shownSize[1] - 22, Math.max(0, z.box.y * k)),
                  }}
                  aria-label={`Zone ${z.n}: ${keep ? 'kept' : notes[z.id] || (pics[z.id] ? 'a picture goes here' : 'no change described yet')}`}
                  data-tip={
                    keep
                      ? 'Kept'
                      : notes[z.id] ||
                        (pics[z.id]
                          ? 'Put this picture here'
                          : 'Describe this change')
                  }
                  onClick={() => keep || setAsking(z.id)}
                >
                  {z.n}
                </button>
              ))}
            {picking && (
              <span
                className={
                  'lv-ed-picking' + (picking.first ? ' lv-ed-first' : '')
                }
                style={{ left: picking.at[0], top: picking.at[1] }}
                role="status"
                aria-label={
                  picking.first ? 'Getting Select ready' : 'Selecting'
                }
              >
                <span className="spin" aria-hidden="true" />
                {picking.first && 'Getting Select ready…'}
              </span>
            )}
            {/* The picture it was made from on the left of the line, this one
              on the right; dragging moves the line. */}
            {fitted && comparing && before && (
              <div
                className="lv-ed-compare"
                style={{ '--split': split }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  splitting.current = true;
                  splitAt(e);
                }}
                onPointerMove={(e) => splitting.current && splitAt(e)}
                onPointerUp={() => (splitting.current = false)}
                onPointerCancel={() => (splitting.current = false)}
              >
                <img
                  src={before.png || before.url}
                  alt={`Before: ${before.prompt || before.name}`}
                  draggable="false"
                />
                <span className="lv-ed-splitline" aria-hidden="true" />
                <span
                  className="lv-ed-tag"
                  style={
                    seen ? { left: seen.l + 10, top: seen.t + 10 } : undefined
                  }
                >
                  Before
                </span>
                <span
                  className="lv-ed-tag lv-ed-after"
                  style={
                    seen
                      ? { right: shownSize[0] - seen.r + 10, top: seen.t + 10 }
                      : undefined
                  }
                >
                  After
                </span>
              </div>
            )}
            {!colorEdit && fitted && ask && (
              <ZoneQuestion
                key={ask.id}
                zone={ask}
                note={notes[ask.id] || ''}
                at={(() => {
                  const below = (ask.box.y + ask.box.h) * k + 10;
                  // Zoomed in, it stays where it can be seen.
                  if (seen)
                    return {
                      left: Math.max(
                        seen.l + 8,
                        Math.min(ask.box.x * k, seen.r - 308),
                      ),
                      top:
                        below + 96 < seen.b
                          ? Math.max(seen.t + 8, below)
                          : Math.max(
                              seen.t + 8,
                              Math.min(ask.box.y * k - 98, seen.b - 96),
                            ),
                    };
                  return {
                    left: Math.min(
                      Math.max(-40, ask.box.x * k),
                      Math.max(0, fitted[0] - 260),
                    ),
                    top:
                      below + 96 < fitted[1]
                        ? below
                        : Math.max(0, ask.box.y * k - 98),
                  };
                })()}
                onAnswer={(value) => answer(ask.id, value)}
                onDone={() => setAsking(null)}
                onRemove={colorEdit ? undefined : () => removeIn(ask.id)}
                colorEdit={colorEdit}
                removeCost={
                  zones.length === 1 && !why && !subscription
                    ? fmtRange(least, cost)
                    : null
                }
                picture={pics[ask.id]}
                onAddPicture={
                  picturesFit
                    ? (e) => addPictureFrom(e.currentTarget, ask.id)
                    : null
                }
                onPastePicture={
                  picturesFit || pics[ask.id]
                    ? (file) => setPicture(ask.id, file)
                    : null
                }
                onDropPicture={() => dropPicture(ask.id)}
              />
            )}
          </div>
          {fitted && waiting && (
            <span className="lv-ed-making" role="status">
              <span className="spin" aria-hidden="true" />
              Making {run.name || 'the edit'}…
            </span>
          )}
        </div>
      </div>
      {compact && (
        <div
          className="lv-graphic-actions"
          role="group"
          aria-label={de ? 'Grafik bearbeiten' : 'Edit graphic'}
        >
          {(status || busy) && (
            <span role="status">
              {status || (de ? 'Bearbeitung läuft…' : 'Editing…')}
            </span>
          )}
          {marked && (
            <button
              type="button"
              className="btn btn-plain btn-sm"
              disabled={busy || waiting}
              onClick={clear}
            >
              {de ? 'Ganze Grafik' : 'Whole graphic'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-plain btn-sm"
            disabled={busy || waiting}
            onClick={() => chooseTool(regions ? 'pick' : 'brush')}
          >
            <Icon name="wand" />
            {de ? 'Details auswählen' : 'Select details'}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy || waiting}
            onClick={() =>
              window.webkit.messageHandlers.filChat.postMessage({
                action: 'show',
                id: asset.id,
                focus: 'yes',
              })
            }
          >
            <Icon name="chat" />
            {de ? 'Im Chat bearbeiten' : 'Edit in chat'}
          </button>
        </div>
      )}
      <form
        hidden={compact}
        className={'lv-ed-compose' + (colorEdit ? ' lv-svg-edit' : '')}
        onSubmit={(e) => {
          e.preventDefault();
          generate();
        }}
      >
        {colorEdit && (
          <div className="lv-svg-scope" aria-live="polite">
            <strong>
              {marked
                ? de
                  ? 'Nur Markierung'
                  : 'Marked areas only'
                : de
                  ? 'Ganze Grafik'
                  : 'Whole graphic'}
              {marked &&
                regions &&
                ' · ' +
                  selection.count +
                  ' ' +
                  (de
                    ? selection.count === 1
                      ? 'Fläche'
                      : 'Flächen'
                    : selection.count === 1
                      ? 'shape'
                      : 'shapes')}
            </strong>
            {regions && nat && (
              <ShapePicker
                regions={regions}
                selected={marked ? selection.ids : new Set()}
                de={de}
                disabled={busy || waiting}
                pick={pickShape}
                preview={setPreviewShape}
              />
            )}
            {marked &&
              regions &&
              !general &&
              selection.axes.map((axis) => (
                <button
                  type="button"
                  className="btn btn-sm"
                  key={axis}
                  disabled={busy || waiting}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const source = await fetch(asset.url).then((r) =>
                        r.text(),
                      );
                      const { text } = vectorEdit(
                        source,
                        shown.current,
                        true,
                      ).finish({ mirror: axis });
                      await saveVector(text, source);
                    } catch (e) {
                      setStatus(e.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {axis === 'horizontal'
                    ? de
                      ? 'Farbe von gegenüber ↔'
                      : 'Match opposite color ↔'
                    : de
                      ? 'Farbe von gegenüber ↕'
                      : 'Match opposite color ↕'}
                </button>
              ))}
            {marked && (
              <button
                type="button"
                className="btn btn-plain btn-sm"
                disabled={busy || waiting}
                onClick={clear}
              >
                {de ? 'Markierung löschen' : 'Clear marks'}
              </button>
            )}
            {swatches.length > 0 && (
              <div
                className="lv-svg-chips"
                role="group"
                aria-label={
                  marked
                    ? de
                      ? 'Zielfarbe für Auswahl'
                      : 'Choose a color for the selection'
                    : de
                      ? 'Ausgangsfarbe einfügen'
                      : 'Insert source color'
                }
              >
                {swatches.map((color) => (
                  <button
                    type="button"
                    key={color}
                    style={{ backgroundColor: color }}
                    title={
                      (de ? 'Farbe einfügen · ' : 'Insert color · ') + color
                    }
                    aria-label={
                      (de ? 'Farbe einfügen ' : 'Insert color ') + color
                    }
                    disabled={busy || waiting}
                    onClick={(e) => {
                      const input = e.currentTarget
                        .closest('form')
                        .querySelector('textarea#edPrompt');
                      const next = general.trim()
                        ? general.slice(0, input.selectionStart) +
                          color +
                          general.slice(input.selectionEnd)
                        : marked
                          ? (de
                              ? 'Färbe die Auswahl in '
                              : 'Recolor the selection to ') + color
                          : de
                            ? 'Ändere ' + color + ' in '
                            : 'Change ' + color + ' to ';
                      const position = general.trim()
                        ? input.selectionStart + color.length
                        : next.length;
                      setGeneral(next);
                      input.focus();
                      requestAnimationFrame(() =>
                        input.setSelectionRange(position, position),
                      );
                    }}
                  />
                ))}
              </div>
            )}
            {canRestore && !marked && !general && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={busy || waiting}
                onClick={restoreColors}
              >
                {canRedoColors
                  ? de
                    ? 'Farbänderung wiederholen'
                    : 'Redo color change'
                  : de
                    ? 'Farbänderung rückgängig'
                    : 'Undo color change'}
              </button>
            )}
          </div>
        )}
        {!colorEdit && zones.length > 0 && (
          <ol className="lv-ed-zones" aria-label="Changes">
            {zones.map((z) => (
              <li key={z.id}>
                <button
                  type="button"
                  className="lv-ed-zone"
                  disabled={keep}
                  onClick={() => setAsking(z.id)}
                >
                  <span className="lv-ed-num">{z.n}</span>
                  <span className="lv-ed-where">
                    {nat && placeOf(z.box, nat)}
                  </span>
                  {pics[z.id] && (
                    <img
                      className="lv-ed-zonepic"
                      src={pics[z.id].url}
                      alt=""
                    />
                  )}
                  <span
                    className={
                      'lv-ellipsis' +
                      (notes[z.id] && !keep ? '' : ' lv-ed-empty')
                    }
                  >
                    {keep
                      ? 'Kept as it is'
                      : notes[z.id] ||
                        (pics[z.id]
                          ? 'Put this picture here'
                          : 'Describe this change')}
                  </span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={
                    de ? 'Bereich ' + z.n + ' entfernen' : `Remove zone ${z.n}`
                  }
                  data-tip="Remove"
                  onClick={() => drop(z.id)}
                >
                  <Icon name="x" />
                </button>
              </li>
            ))}
          </ol>
        )}
        <label className="vh" htmlFor="edPrompt">
          {de ? 'Gewünschte Änderung' : 'The change to make'}
        </label>
        {offerBackground && (
          <button
            type="button"
            className="btn btn-sm btn-plain lv-ed-newbg"
            disabled={!fitted || !!picking}
            onClick={newBackground}
          >
            <Icon name="image" />
            New background
          </button>
        )}
        <textarea
          id="edPrompt"
          className={offerBackground ? 'lv-ed-roomy' : undefined}
          rows={zones.length ? 1 : 2}
          value={general}
          placeholder={
            colorEdit
              ? marked
                ? de
                  ? 'Welche Farbe sollen die markierten Flächen bekommen?'
                  : 'What color should the marked areas become?'
                : de
                  ? 'Welche Farbe soll durch welche ersetzt werden?'
                  : 'Which color should change, and what should it become?'
              : keep
                ? 'What should everything else become?'
                : marked
                  ? 'Anything else, for the whole image (optional)'
                  : 'Describe the change, or mark where it goes first'
          }
          onChange={(e) => {
            setGeneral(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = e.target.scrollHeight + 'px';
          }}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              generate();
            }
          }}
        />
        <div className="lv-ed-row">
          {subscription ? (
            <>
              <span className="lv-ed-hint" role="status">
                {status ||
                  vectorError ||
                  (colorEdit
                    ? marked
                      ? de
                        ? 'Nur markierte Formen werden geändert.'
                        : 'Only marked shapes will change.'
                      : canRestore
                        ? de
                          ? 'Als neue Version gespeichert.'
                          : 'Saved as a new version.'
                        : de
                          ? 'Farbe anklicken oder im Bild markieren.'
                          : 'Pick a color above or mark a shape.'
                    : de
                      ? 'Codex · Bild als Kopie'
                      : 'Codex · edit a copy')}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  window.webkit.messageHandlers.filChat.postMessage({
                    action: 'settings',
                  })
                }
              >
                {de ? 'Abo-Modell' : 'Subscription model'}
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={
                  !prompt || busy || waiting || needsText || !!vectorError
                }
              >
                {busy
                  ? de
                    ? 'Wird bearbeitet…'
                    : 'Editing…'
                  : colorEdit
                    ? de
                      ? 'Umfärben'
                      : 'Recolor'
                    : de
                      ? 'Anwenden'
                      : 'Apply'}
              </button>
            </>
          ) : (
            <>
              {' '}
              <span className="lv-ed-hint">
                {why ||
                  (run?.status === 'failed'
                    ? run.error
                    : svg
                      ? `Made again as SVG code with ${model.name}${marked ? ', each change where it’s marked' : ''}.`
                      : marked && !masked
                        ? `${model.name} can’t use marked areas: the whole image is edited, as described.`
                        : keep
                          ? switched
                            ? `Switched to ${model.name}: the marked areas stay as they are, and the rest changes.`
                            : 'The marked areas stay as they are, and the rest changes.'
                          : switched
                            ? `Switched to ${model.name}, which changes only the marked areas.`
                            : marked
                              ? 'Only the marked areas change.'
                              : `Nothing marked: the whole image is edited.${shrink ? ` ${shrink}` : ''}`)}
              </span>
              <button
                type="button"
                className="chip lv-ed-model"
                aria-haspopup="menu"
                data-tip="Model"
                onClick={(e) =>
                  openMenu(
                    e.currentTarget,
                    [
                      { h: 'Edit with' },
                      ...modelItems(models, model.id, capabilities).map(
                        (x) => ({
                          ...x,
                          sub: svg
                            ? x.sub
                            : x.sub +
                              (models.find((m) => m.id === x.v)?.masks
                                ? ' · marked areas'
                                : ' · whole image'),
                        }),
                      ),
                    ],
                    (id) => {
                      // Kept for edits with areas marked, or for the whole image.
                      (marked && !svg ? setMarkId : setWholeId)(id);
                      // An image model picked here is the one runs start on next.
                      if (!svg) saveLastModels({ image: id });
                    },
                  )
                }
              >
                <MakerMark endpoint={model.endpoint} />
                {model.name}
                <Icon name="chev-d" className="i chev" />
              </button>
              {OPTIONS.filter(([k]) => model[k]?.length > 1).map(
                ([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className="chip"
                    aria-haspopup="menu"
                    data-tip={label}
                    onClick={(e) =>
                      openMenu(
                        e.currentTarget,
                        [
                          { h: label },
                          ...(k === 'ar'
                            ? [
                                {
                                  v: 'original',
                                  label: 'Original',
                                  sub: near
                                    ? `The image’s own shape · ${near}`
                                    : 'The image’s own shape',
                                  on: original,
                                },
                              ]
                            : []),
                          ...model[k].map((v) => ({
                            v,
                            label:
                              k === 'n'
                                ? `${v} ${v === 1 ? 'image' : 'images'}`
                                : k === 'ar'
                                  ? v
                                  : k === 'effort'
                                    ? `${fmtRes(v)} effort`
                                    : fmtRes(v),
                            on:
                              k === 'ar'
                                ? !original && settings.ar === v
                                : settings[k] === v,
                          })),
                        ],
                        (v) => setPicked((p) => ({ ...p, [k]: v })),
                      )
                    }
                  >
                    {k === 'ar'
                      ? original
                        ? 'Original'
                        : settings.ar
                      : k === 'n'
                        ? `×${settings.n}`
                        : k === 'effort'
                          ? `${fmtRes(settings.effort)} effort`
                          : fmtRes(settings[k])}
                  </button>
                ),
              )}
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={!prompt || busy || waiting || !!why}
              >
                {waiting ? 'Making…' : busy ? 'Starting…' : 'Generate'}
                {cost != null && (
                  <span className="node-cost lv-price">
                    {fmtRange(least, cost)}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}

/** Asks what a zone should become, beside it: Enter or leaving the field
    keeps the answer, Esc leaves it as it was. */
function ZoneQuestion({
  colorEdit = false,
  zone,
  note,
  at,
  onAnswer,
  onDone,
  onRemove,
  removeCost,
  picture,
  onAddPicture,
  onDropPicture,
  onPastePicture,
}) {
  const input = useRef(null),
    box = useRef(null),
    done = useRef(false);
  const [typed, setTyped] = useState(!!note?.trim());
  // Clicking one of these keeps the field's focus, so it doesn't close first.
  const keepFocus = (e) => e.preventDefault();
  useEffect(() => input.current?.focus(), []);
  // On a phone the picture is as wide as the screen, so it'd run off its edge.
  useLayoutEffect(() => {
    const over =
      box.current.getBoundingClientRect().right - (window.innerWidth - 8);
    if (over > 0) box.current.style.translate = `${-over}px 0`;
  }, []);
  // Once, whichever comes first: Enter, the check, or leaving the field.
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onAnswer(input.current.value);
    onDone();
  };
  return (
    <form
      ref={box}
      className="lv-ed-ask"
      style={at}
      onPointerDown={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <span className="lv-ed-num">{zone.n}</span>
      <label className="vh" htmlFor="edZone">
        {window.filMacLanguage === 'de'
          ? 'Änderung für Bereich'
          : 'What should change in zone'}{' '}
        {zone.n}
      </label>
      <input
        id="edZone"
        ref={input}
        defaultValue={note}
        maxLength={400}
        placeholder={
          colorEdit
            ? window.filMacLanguage === 'de'
              ? 'Gewünschte Farbe'
              : 'New color'
            : picture
              ? 'Anything to say about it? (optional)'
              : 'What should change here?'
        }
        autoComplete="off"
        onBlur={finish}
        onInput={(e) => setTyped(!!e.currentTarget.value.trim())}
        onPaste={(e) => {
          const file = [...(e.clipboardData?.files || [])].find((f) =>
            f.type.startsWith('image/'),
          );
          if (file && onPastePicture) {
            e.preventDefault();
            onPastePicture(file);
          }
        }}
      />
      <button type="submit" className="icon-btn" aria-label="Add the change">
        <Icon name="check" />
      </button>
      {(picture || (!typed && onRemove) || onAddPicture) && (
        <div className="lv-ed-askmore">
          {onRemove && !typed && !picture && (
            <button
              type="button"
              className="btn btn-sm"
              onMouseDown={keepFocus}
              onClick={onRemove}
            >
              Remove
              {removeCost != null && (
                <span className="node-cost lv-price">{removeCost}</span>
              )}
            </button>
          )}
          {picture ? (
            <span className="lv-ed-askpic">
              <img src={picture.url} alt="" />
              <button
                type="button"
                className="icon-btn"
                aria-label="Take the picture out"
                data-tip="Take out"
                onMouseDown={keepFocus}
                onClick={onDropPicture}
              >
                <Icon name="x" />
              </button>
            </span>
          ) : (
            onAddPicture && (
              <button
                type="button"
                className="btn btn-sm"
                onMouseDown={keepFocus}
                onClick={onAddPicture}
              >
                <Icon name="image" />
                Add picture
              </button>
            )
          )}
        </div>
      )}
    </form>
  );
}
