/* Where things go on the Design tab's stage. A page of a site: the site
   laid out as Figma Sites does it (layoutSite: each page a row of its
   breakpoints, its parts in a column on the left), in world pixels, and
   the views that open on a row or reveal a box. A file on its own (a design
   system's): its parts around its frame, in the page's own pixels (the
   frame's top left is 0, 0). Also the view that fits a box, and the frame
   resized from one of its handles. Plain numbers. */

import { BREAKPOINTS } from './cssValues.js';

/** Between the page and its parts, and between one part and the next. */
export const PART_GAP = 200;
/** A card on the stage (the design system, the data) is drawn at this many
    of the page's pixels to each of its own, so it reads beside a page. */
export const PART_SCALE = 2;
/** A card's own size: a system card is the canvas node's (4:3); the data
    a little wider, for its table's columns. */
export const CARD_W = 340;
export const SYSTEM_H = 255;
export const DATA_W = 420;
/** The frame's smallest and largest size, as its edges have always had. */
export const FRAME_MIN = [240, 240];
export const FRAME_MAX = [2560, 4000];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** `parts` ([{ key, kind: 'system' | 'data' | 'comp', w, h }], sizes in the
    page's pixels) placed around a frame `fw` × `fh`: the design system and
    the data in a column beside it, top-aligned; the components under it,
    left to right, a new row once a row is as wide as the page. Returns the
    parts with their x and y, and the box around everything
    ([x0, y0, x1, y1]). */
export function layoutParts({ fw, fh, parts = [], gap = PART_GAP }) {
  const out = [];
  const x1 = fw + gap;
  let y = 0,
    colW = 0;
  for (const p of parts) {
    if (p.kind === 'comp') continue;
    out.push({ ...p, x: x1, y });
    y += p.h + gap;
    colW = Math.max(colW, p.w);
  }
  const colH = y ? y - gap : 0;
  // (One wider than the page would run under the column: then they all
  // start under the column instead.)
  const wide = parts.some((p) => p.kind === 'comp' && p.w > fw);
  let cx = 0,
    cy = (wide ? Math.max(fh, colH) : fh) + gap,
    rowH = 0,
    right = 0,
    bottom = 0;
  for (const p of parts) {
    if (p.kind !== 'comp') continue;
    // A new row when this one would run past the page's width.
    if (cx > 0 && cx + p.w > fw) {
      cx = 0;
      cy += rowH + gap;
      rowH = 0;
    }
    out.push({ ...p, x: cx, y: cy });
    right = Math.max(right, cx + p.w);
    bottom = Math.max(bottom, cy + p.h);
    cx += p.w + gap;
    rowH = Math.max(rowH, p.h);
  }
  const box = [
    0,
    0,
    Math.max(fw, colW ? x1 + colW : 0, right),
    Math.max(fh, colH, bottom),
  ];
  return { parts: out, box };
}

/* ---------- a site on the stage, as Figma Sites lays it out ---------- */

/** Between a page's breakpoints (Desktop, Tablet, Phone), side by side. */
export const COL_GAP = 120;
/** Below a row's tallest frame, before the next page's row. */
export const ROW_GAP = 320;
/** Between the site's parts (on the left) and its pages. */
export const SIDE_GAP = 320;

/** A site on the stage, in world pixels (0, 0 is the top left of the
    first page's first breakpoint): `rows` ([{ key, frames: [{ bp, w, h }]
    }], each page's breakpoints in order) as rows, one under the other,
    their frames side by side and top-aligned, each breakpoint in a column
    as wide as its widest frame; `parts` ([{ key, kind, w, h }]: the design
    system, data and components) in a column on the left, right-aligned a
    `sideGap` before the pages. Returns the frames placed ({ key, bp, x, y,
    w, h }), the rows ({ key, y, h, x0, x1 }), the parts placed, each
    column's x and the box around it all ([x0, y0, x1, y1]). */
export function layoutSite({
  rows = [],
  parts = [],
  colGap = COL_GAP,
  rowGap = ROW_GAP,
  sideGap = SIDE_GAP,
  partGap = PART_GAP,
}) {
  const order = [];
  const colW = {};
  // Responsive pages share columns. Paper sizes and design artboards are
  // independent, so a single wide poster must not push every phone away.
  for (const r of rows) {
    if (r.artboard) continue;
    for (const f of r.frames) {
      if (!order.includes(f.bp)) order.push(f.bp);
      colW[f.bp] = Math.max(colW[f.bp] || 0, f.w);
    }
  }
  const cols = {};
  let x = 0;
  for (const bp of order) {
    cols[bp] = x;
    x += colW[bp] + colGap;
  }
  const right = order.length ? x - colGap : 0;
  const frames = [],
    outRows = [];
  let y = 0, extent = right;
  for (const r of rows) {
    const h = Math.max(0, ...r.frames.map((f) => f.h));
    let edge = 0;
    for (const f of r.frames) {
      const x = r.artboard ? edge : cols[f.bp];
      frames.push({ ...f, key: r.key, x, y });
      edge = x + f.w + colGap;
    }
    const x1 = r.artboard ? Math.max(0, edge - colGap) : right;
    extent = Math.max(extent, x1);
    outRows.push({ key: r.key, y, h, x0: 0, x1 });
    y += h + rowGap;
  }
  const bottom = rows.length ? y - rowGap : 0;
  const placed = [];
  let py = 0,
    widest = 0;
  for (const p of parts) {
    placed.push({ ...p, x: -sideGap - p.w, y: py });
    py += p.h + partGap;
    widest = Math.max(widest, p.w);
  }
  const partsBottom = parts.length ? py - partGap : 0;
  const box = [
    parts.length ? -sideGap - widest : 0,
    0,
    extent,
    Math.max(bottom, partsBottom),
  ];
  return { frames, rows: outRows, parts: placed, cols, box };
}

/** A frame's name on a site's stage at `level` (labelLevels): "Home ·
    Desktop 1440", "Home · Desktop", then the page alone on its first
    breakpoint (what tells the rows apart zoomed out) and the breakpoint
    alone on the others, then nothing. */
const LABEL_CH = 6;
export const labelText = (page, bp, w, level) => {
  const b = BREAKPOINTS.find((x) => x.id === bp) || BREAKPOINTS[0];
  if (level === 0) return [page, `${b.label} ${Math.round(w)}`];
  if (level === 1) return [page, b.label];
  if (level === 2)
    return bp === BREAKPOINTS[0].id ? [page, null] : [null, b.label];
  return null;
};
/** The level each breakpoint's labels are at: the fullest that fits every
    page's frame in that column (at zoom `z`), so a column's labels read
    alike. */
export function labelLevels(frames, nameOf, z) {
  const out = {};
  for (const bp of new Set(frames.map((f) => f.bp))) {
    const col = frames.filter((f) => f.bp === bp);
    let level = 0;
    for (; level < 3; level++)
      if (
        col.every((f) => {
          const [p, d] = labelText(nameOf(f.key), bp, f.w, level);
          return (
            ((p ? p.length : 0) + (p && d ? 3 : 0) + (d ? d.length : 0)) *
              LABEL_CH <=
            f.w * z
          );
        })
      )
        break;
    out[bp] = level;
  }
  return out;
}

/** The frame of `frames` (as layoutSite places them) at world point
    `[x, y]`, or null. */
export const frameAt = (frames, [x, y]) =>
  frames.find(
    (f) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h,
  ) || null;

/** The view showing row `row` ({ y, h, x0, x1 }) as wide as the stage
    allows (never past `max`), from its top: how the Design tab opens on a
    page. */
export function rowView(
  [sw],
  row,
  { pad = 40, top = 28, min = 0.02, max = 1, side = null } = {},
) {
  const bw = Math.max(1, row.x1 - row.x0);
  const z = clamp(Math.min((sw - pad * 2) / bw, max), min, 8);
  let x = Math.round((sw - bw * z) / 2 - row.x0 * z);
  // The site's parts on its left (`side`: their world [left, right]) only
  // partly in view: wholly out of it, rather than a sliver at the edge.
  if (side) {
    const l = x + side[0] * z,
      r = x + side[1] * z;
    if (l < 0 && r > 0) x -= Math.ceil(r);
  }
  return { z, x, y: Math.round(pad + top - row.y * z) };
}

/** The view showing frame `f` ({ x, y, w }) as wide as the stage allows
    (never past `max`), from its top: a size picked at the top of Design. */
export const frameView = (stage, f, opts) =>
  rowView(stage, { y: f.y, x0: f.x, x1: f.x + f.w }, opts);

/** The view that moves `view` the least to show world box `[x, y, w, h]`
    whole (as much of it as fits, from its top left), at the same zoom;
    `view` itself when it's in view already. */
export function revealView(view, [sw, sh], [x, y, w, h], pad = 48) {
  const sx = view.x + x * view.z,
    sy = view.y + y * view.z,
    swd = w * view.z,
    sht = h * view.z;
  let dx = 0,
    dy = 0;
  if (sx < pad || swd > sw - pad * 2) dx = pad - sx;
  else if (sx + swd > sw - pad) dx = sw - pad - (sx + swd);
  if (sy < pad || sht > sh - pad * 2) dy = pad - sy;
  else if (sy + sht > sh - pad) dy = sh - pad - (sy + sht);
  return dx || dy
    ? { ...view, x: Math.round(view.x + dx), y: Math.round(view.y + dy) }
    : view;
}

/** The view ({ z, x, y }) showing box `[x0, y0, x1, y1]` whole in a stage
    `sw` × `sh`, centred, never past 100%, with room above for the labels.
    For the frame alone, the view the Design tab has always opened on. */
export function fitView(
  [sw, sh],
  [x0, y0, x1, y1],
  { pad = 40, top = 20, min = 0.05, max = 1 } = {},
) {
  const bw = Math.max(1, x1 - x0),
    bh = Math.max(1, y1 - y0);
  const z = clamp(
    Math.min((sw - pad * 2) / bw, (sh - pad * 2 - top) / bh, max),
    min,
    8,
  );
  return {
    z,
    x: Math.round((sw - bw * z) / 2 - x0 * z),
    y: Math.round(Math.max(pad + top, (sh - bh * z) / 2) - y0 * z),
  };
}

/** The frame (`w0` × `h0`) resized from `handle` (n, s, e, w or a corner)
    by `dx`, `dy` of the page's pixels: the edges pulled move and the others
    stay, or both move from the centre (`alt`); `shift` keeps its shape.
    A width within `within` of one of `widths` (the breakpoints) snaps to
    it. Returns its size and how far its top left moved ({ w, h, ox, oy }),
    for the view to follow, so the edges that stay put stay on screen. */
export function frameResize({
  w0,
  h0,
  handle,
  dx = 0,
  dy = 0,
  shift = false,
  alt = false,
  widths = [],
  within = 0,
}) {
  const e = handle.includes('e'),
    w = handle.includes('w'),
    s = handle.includes('s'),
    n = handle.includes('n');
  const k = alt ? 2 : 1;
  let W = w0,
    H = h0;
  if (e) W = w0 + dx * k;
  if (w) W = w0 - dx * k;
  if (s) H = h0 + dy * k;
  if (n) H = h0 - dy * k;
  if ((e || w) && within > 0) {
    const near = widths
      .filter((b) => Math.abs(b - W) <= within)
      .sort((a, b) => Math.abs(a - W) - Math.abs(b - W))[0];
    if (near != null) W = near;
  }
  if (shift && w0 > 0 && h0 > 0) {
    const r = w0 / h0;
    // From a corner, whichever side changed most leads.
    if ((e || w) && (s || n)) {
      if (Math.abs(W / w0 - 1) >= Math.abs(H / h0 - 1)) H = W / r;
      else W = H * r;
    } else if (e || w) H = W / r;
    else W = H * r;
  }
  W = Math.round(clamp(W, FRAME_MIN[0], FRAME_MAX[0]));
  H = Math.round(clamp(H, FRAME_MIN[1], FRAME_MAX[1]));
  const ox = alt ? (w0 - W) / 2 : w ? w0 - W : 0;
  const oy = alt ? (h0 - H) / 2 : n ? h0 - H : 0;
  return { w: W, h: H, ox, oy };
}
