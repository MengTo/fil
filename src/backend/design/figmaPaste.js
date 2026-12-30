/* Layers copied from Figma (figmaClip.js reads the clipboard) as a page's
   HTML, for the Design tab's paste: each layer an element, named as it is
   in Figma (data-name, so Layers shows the same names), styled inline the
   way the Design tab edits a page.

   - Auto layout is flex: direction, gap, padding, alignment, wrapping, and
     each child's fill, hug or fixed size. A frame without auto layout
     places its layers where they are (position: absolute).
   - Fills (solid, linear, radial and angular gradients, pictures), strokes
     (all sides or each), corners, drop and inner shadows, layer and
     background blurs, opacity and blend modes.
   - Text keeps its font, size, weight, line height, letter spacing, case,
     decoration, alignment and colour, and the runs styled apart inside it;
     links stay links.
   - Vectors, boolean shapes, stars, polygons and lines are SVG, drawn from
     the outlines Figma computed for them.
   - Components are drawn from the component the copy carries, with the
     instance's overrides and its text, visibility and swap properties.
   - A picture the copy carries comes in as itself (and goes into the
     library like any pasted picture); one it doesn't (Figma keeps most on
     its servers) is a spot for a picture, to replace or generate.

   Pure. */

export const MAX_LAYERS = 4000;

const keyOf = (g) => (g ? `${g.sessionID}:${g.localID}` : '');
const pathOf = (guids) => (guids || []).map(keyOf).join('/');
const num = (n, d = 2) => {
  const v = Math.round((Number(n) || 0) * 10 ** d) / 10 ** d;
  return Object.is(v, -0) ? 0 : v;
};
const px = (n) => `${num(n)}px`;
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');
const IDENTITY = { m00: 1, m01: 0, m02: 0, m10: 0, m11: 1, m12: 0 };

/* ---------- colours and paints ---------- */

function colour(c, opacity = 1) {
  if (!c) return 'transparent';
  const a = num((c.a ?? 1) * opacity, 3);
  const [r, g, b] = [c.r, c.g, c.b].map((x) =>
    Math.round(Math.min(1, Math.max(0, x || 0)) * 255),
  );
  if (a >= 1)
    return (
      '#' +
      [r, g, b]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
const shown = (list) =>
  (list || []).filter((p) => p && p.visible !== false && (p.opacity ?? 1) > 0);
/** The inverse of a 2×3 matrix (a paint's transform). */
function invert(m = IDENTITY) {
  const det = m.m00 * m.m11 - m.m01 * m.m10 || 1;
  return {
    m00: m.m11 / det,
    m01: -m.m01 / det,
    m02: (m.m01 * m.m12 - m.m11 * m.m02) / det,
    m10: -m.m10 / det,
    m11: m.m00 / det,
    m12: (m.m10 * m.m02 - m.m00 * m.m12) / det,
  };
}
const apply = (m, x, y) => [
  m.m00 * x + m.m01 * y + m.m02,
  m.m10 * x + m.m11 * y + m.m12,
];
const stopsOf = (p, at) =>
  (p.stops || [])
    .map((s) => `${colour(s.color, p.opacity ?? 1)} ${at(s.position)}`)
    .join(', ');

/** A gradient paint as CSS for a `w`×`h` box: the handles Figma drags are
    its transform's inverse applied to (0, ½)–(1, ½). */
function gradient(p, w, h) {
  const inv = invert(p.transform);
  const P = (x, y) => {
    const [u, v] = apply(inv, x, y);
    return [u * w, v * h];
  };
  if (p.type === 'GRADIENT_LINEAR') {
    const [x0, y0] = P(0, 0.5);
    const [x1, y1] = P(1, 0.5);
    const dx = x1 - x0,
      dy = y1 - y0;
    const angle = Math.atan2(dx, -dy);
    // Where each stop falls on CSS's gradient line through the middle.
    const dir = [Math.sin(angle), -Math.cos(angle)];
    const len = Math.abs(w * dir[0]) + Math.abs(h * dir[1]) || 1;
    const sx = w / 2 - (dir[0] * len) / 2,
      sy = h / 2 - (dir[1] * len) / 2;
    const at = (t) =>
      `${num((((x0 + dx * t - sx) * dir[0] + (y0 + dy * t - sy) * dir[1]) / len) * 100, 1)}%`;
    return `linear-gradient(${num((angle * 180) / Math.PI, 1)}deg, ${stopsOf(p, at)})`;
  }
  const [cx, cy] = P(0.5, 0.5);
  if (p.type === 'GRADIENT_ANGULAR') {
    const [ex, ey] = P(1, 0.5);
    const from = (Math.atan2(ey - cy, ex - cx) * 180) / Math.PI + 90;
    return `conic-gradient(from ${num(from, 1)}deg at ${px(cx)} ${px(cy)}, ${stopsOf(p, (t) => `${num(t * 100, 1)}%`)})`;
  }
  const [ex, ey] = P(1, 0.5);
  const [fx, fy] = P(0.5, 1);
  const rx = Math.hypot(ex - cx, ey - cy),
    ry = Math.hypot(fx - cx, fy - cy);
  return `radial-gradient(${px(rx)} ${px(ry)} at ${px(cx)} ${px(cy)}, ${stopsOf(p, (t) => `${num(t * 100, 1)}%`)})`;
}

const TYPES = [
  ['89504e47', 'image/png'],
  ['ffd8ff', 'image/jpeg'],
  ['47494638', 'image/gif'],
  ['52494646', 'image/webp'],
];
const hex = (bytes, n) =>
  [...(bytes || []).slice(0, n)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/* ---------- the copy as a tree ---------- */

const NOT_FIELDS = new Set([
  'guid',
  'guidPath',
  'parentIndex',
  'phase',
  'overrideKey',
  'guidTag',
  'parentIndexTag',
]);
const fieldsOf = (o) =>
  Object.fromEntries(
    Object.entries(o || {}).filter(
      ([k, v]) => v !== undefined && !NOT_FIELDS.has(k),
    ),
  );

/** The layers copied (`message`, figmaClip.js's), as trees of resolved
    nodes ({...fields, kids}), components drawn with their overrides. */
export function figmaTrees(message) {
  const nodes = (message?.nodeChanges || []).filter(
    (n) => n?.guid && n.phase !== 'REMOVED',
  );
  const byKey = new Map(nodes.map((n) => [keyOf(n.guid), n]));
  const kids = new Map();
  for (const n of nodes) {
    const p = keyOf(n.parentIndex?.guid);
    if (!p) continue;
    if (!kids.has(p)) kids.set(p, []);
    kids.get(p).push(n);
  }
  const pos = (n) => n.parentIndex?.position || '';
  // How overrides name a component's layer: its override key, else its id.
  const idOf = (n) =>
    n.overrideKey && (n.overrideKey.sessionID || n.overrideKey.localID)
      ? n.overrideKey
      : n.guid;
  for (const list of kids.values())
    list.sort((a, b) => (pos(a) < pos(b) ? -1 : pos(a) > pos(b) ? 1 : 0));
  // What was copied: the layers on its pages, not Figma's own page of the
  // components they use.
  const isPage = (n) => n?.type === 'CANVAS' || n?.type === 'DOCUMENT';
  let roots = nodes.filter((n) => {
    const p = byKey.get(keyOf(n.parentIndex?.guid));
    return !isPage(n) && p && p.type === 'CANVAS' && !p.internalOnly;
  });
  if (!roots.length)
    roots = nodes.filter(
      (n) => !isPage(n) && !byKey.has(keyOf(n.parentIndex?.guid)),
    );

  /** Node `n` resolved: `over` (path → fields) holds the overrides of the
      instance it's inside, by its path in there; `props` that instance's
      component properties; `depth` how many instances deep. */
  function resolve(n, path = [], over = null, props = null, depth = 0) {
    const pk = pathOf(path);
    let v = fieldsOf(n);
    for (const ref of n.componentPropRefs || []) {
      const val = props?.get(keyOf(ref.defID));
      if (!val || ref.isDeleted) continue;
      if (ref.componentPropNodeField === 'TEXT_DATA' && val.textValue)
        v.textData = val.textValue;
      if (
        ref.componentPropNodeField === 'VISIBLE' &&
        val.boolValue !== undefined
      )
        v.visible = val.boolValue;
      if (
        ref.componentPropNodeField === 'OVERRIDDEN_SYMBOL_ID' &&
        val.guidValue
      )
        v.overriddenSymbolID = val.guidValue;
    }
    // The size its outlines were worked out at: its own, or an override's
    // that brings outlines of its own (a component resized in an instance).
    v.geoSize = n.size;
    if (over && pk && over.has(pk)) {
      const o = over.get(pk);
      v = {
        ...v,
        ...o,
        geoSize: o.fillGeometry || o.strokeGeometry ? o.size || v.size : n.size,
      };
    }
    const symId = v.overriddenSymbolID || v.symbolData?.symbolID;
    if (v.type === 'INSTANCE' || (symId && v.symbolData)) {
      const sym = byKey.get(keyOf(symId));
      if (!sym || depth > 12) return { ...v, kids: [], missing: !sym };
      // This instance's overrides, by path inside it: its own, then those
      // of the instances around it that reach in here.
      const inner = new Map();
      const add = (k, f) => inner.set(k, { ...(inner.get(k) || {}), ...f });
      for (const d of v.derivedSymbolData || [])
        add(pathOf(d.guidPath?.guids), fieldsOf(d));
      for (const o of v.symbolData?.symbolOverrides || [])
        add(pathOf(o.guidPath?.guids), fieldsOf(o));
      if (over && pk)
        for (const [k, f] of over)
          if (k.startsWith(pk + '/')) add(k.slice(pk.length + 1), f);
      const mine = new Map(
        (v.componentPropAssignments || []).map((a) => [
          keyOf(a.defID),
          a.value,
        ]),
      );
      // The instance as its component, with what it sets itself.
      const own = fieldsOf(v);
      delete own.symbolData;
      delete own.derivedSymbolData;
      const base = {
        ...fieldsOf(sym),
        ...own,
        type: 'INSTANCE',
        name: v.name || sym.name,
      };
      return {
        ...base,
        kids: (kids.get(keyOf(sym.guid)) || []).map((c) =>
          resolve(c, [idOf(c)], inner, mine, depth + 1),
        ),
      };
    }
    // Inside an instance, a layer's path is the instances it's in, then
    // its own id.
    const inside = (c) => (over ? [...path.slice(0, -1), idOf(c)] : []);
    return {
      ...v,
      kids: (kids.get(keyOf(n.guid)) || []).map((c) =>
        resolve(c, inside(c), over, props, depth),
      ),
    };
  }
  return roots.map((n) => resolve(n));
}

/* ---------- the trees as HTML ---------- */

const WEIGHTS = [
  [/thin|hairline/i, 100],
  [/extra\s*light|ultra\s*light/i, 200],
  [/light/i, 300],
  [/medium/i, 500],
  [/semi\s*bold|demi\s*bold/i, 600],
  [/extra\s*bold|ultra\s*bold/i, 800],
  [/bold/i, 700],
  [/black|heavy/i, 900],
];
export const weightOf = (style = '') =>
  WEIGHTS.find(([re]) => re.test(style))?.[1] || 400;
// Families to fall back on a serif for.
const SERIF =
  /serif|fraunces|playfair|merriweather|lora|georgia|times|garamond|baskerville|caslon|bodoni|didot|newsreader|crimson|spectral|cormorant|recoleta|tiempos|canela|literata|young serif|gelasio/i;
const GENERIC =
  /^(frame|group|rectangle|ellipse|vector|line|polygon|star|union|subtract|intersect|exclude|image|text|component|instance|section|arrow)( \d+)?$/i;
const SHAPES = new Set([
  'VECTOR',
  'STAR',
  'LINE',
  'REGULAR_POLYGON',
  'BOOLEAN_OPERATION',
]);
const BOXES = new Set([
  'FRAME',
  'GROUP',
  'SYMBOL',
  'INSTANCE',
  'SECTION',
  'RECTANGLE',
  'ROUNDED_RECTANGLE',
  'ELLIPSE',
  'SLIDE',
  'SHAPE_WITH_TEXT',
  'STICKY',
  'TABLE',
  'TABLE_CELL',
]);
const BLEND = new Set([
  'DARKEN',
  'MULTIPLY',
  'COLOR_BURN',
  'LIGHTEN',
  'SCREEN',
  'COLOR_DODGE',
  'OVERLAY',
  'SOFT_LIGHT',
  'HARD_LIGHT',
  'DIFFERENCE',
  'EXCLUSION',
  'HUE',
  'SATURATION',
  'COLOR',
  'LUMINOSITY',
]);
const JUSTIFY = {
  MIN: 'flex-start',
  CENTER: 'center',
  MAX: 'flex-end',
  SPACE_BETWEEN: 'space-between',
  SPACE_AROUND: 'space-around',
  SPACE_EVENLY: 'space-evenly',
  SPACE_EVENLY_CSS: 'space-evenly',
};
const ALIGN = {
  MIN: 'flex-start',
  CENTER: 'center',
  MAX: 'flex-end',
  BASELINE: 'baseline',
};
const SELF = { MIN: 'start', CENTER: 'center', MAX: 'end' };
/** A grid's tracks (`map`, its rows or columns) in order, and their sizes
    (`sizing`) as CSS. */
function tracks(map, sizing) {
  const order = [...(map?.entries || [])]
    .sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
    )
    .map((e) => keyOf(e.id));
  const size = new Map(
    (sizing?.entries || []).map((e) => [keyOf(e.id), e.trackSize]),
  );
  const css = order.map((k) => {
    const t = size.get(k)?.maxSizing || size.get(k)?.minSizing;
    return t?.type === 'FIXED'
      ? px(t.value)
      : t?.type === 'HUG'
        ? 'auto'
        : `minmax(0, ${num(t?.value || 1)}fr)`;
  });
  return { order, css: css.join(' ') };
}

/** The copied layers (`message`) as HTML: { html, fonts: [{ family,
    weights, italic }], layers, pictures (carried in), spots (pictures the
    copy didn't carry), skipped: [types left out] }, or { big } past
    MAX_LAYERS. `spot` is what a picture the copy doesn't carry shows. */
export function figmaPage(
  message,
  { spot = 'facet:slot', images, bounds } = {},
) {
  const trees = figmaTrees(message);
  const blobs = message?.blobs || [];
  // Colours bound to variables (a library's or the file's): the copy
  // carries the variables, and a paint's own colour may be stale.
  const vars = new Map();
  for (const n of message?.nodeChanges || [])
    if (n.type === 'VARIABLE') {
      if (n.key) vars.set(n.key, n);
      vars.set(keyOf(n.guid), n);
    }
  const valueOf = (thing, field = 'colorVar', fallback = thing?.color) => {
    let alias = thing?.[field]?.value?.alias;
    for (let i = 0; alias && i < 8; i++) {
      const v = vars.get(alias.assetRef?.key) || vars.get(keyOf(alias.guid));
      const val = v?.variableDataValues?.entries?.[0]?.variableData?.value;
      if (!val) break;
      if (val.colorValue) return val.colorValue;
      alias = val.alias;
    }
    return thing?.[field]?.value?.colorValue || fallback;
  };
  const solid = (p) => colour(valueOf(p), p.opacity ?? 1);
  const fonts = new Map();
  const skipped = new Set();
  let layers = 0,
    pictures = 0,
    spots = 0;
  const pictureOf = (p) => {
    const bytes =
      (p.image?.dataBlob != null ? blobs[p.image.dataBlob]?.bytes : null) ??
      (images && p.image?.hash
        ? images['images/' + hex(p.image.hash, 64)]
        : null);
    const type =
      bytes && TYPES.find(([m]) => hex(bytes, m.length / 2) === m)?.[1];
    if (type) {
      pictures++;
      return `data:${type};base64,${toBase64(bytes)}`;
    }
    spots++;
    return spot;
  };
  const font = (fontName, extra = {}) => {
    const family = fontName?.family;
    if (!family) return;
    const f = fonts.get(family) || {
      family,
      weights: new Set(),
      italic: false,
    };
    f.weights.add(weightOf(fontName.style));
    if (/italic|oblique/i.test(fontName.style || '')) f.italic = true;
    Object.assign(f, extra);
    fonts.set(family, f);
  };

  /** A path blob as SVG path data: 0 closes, 1 moves, 2 draws a line, 3 a
      quadratic and 4 a cubic curve, each point two little-endian floats. */
  function pathData(i) {
    const b = blobs[i]?.bytes;
    if (!b) return '';
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const n = { 0: 0, 1: 2, 2: 2, 3: 4, 4: 6 };
    const letter = ['Z', 'M', 'L', 'Q', 'C'];
    let at = 0,
      d = '';
    while (at < b.length) {
      const c = b[at++];
      if (!(c in n) || at + n[c] * 4 > b.length) break;
      const args = [];
      for (let k = 0; k < n[c]; k++, at += 4)
        args.push(num(view.getFloat32(at, true)));
      d += letter[c] + args.join(' ');
    }
    return d;
  }

  /** A vector network (what a copy made by another tool may carry instead
      of outlines) as SVG path data: three counts (vertices, segments,
      regions), each vertex (style, x, y), each segment (style, start,
      its tangent, end, its tangent), each region (style, its loops, each a
      count and segment indexes); regions are filled, and with none the
      segments are a stroke. Returns { fills: [[d, rule]], line: d }. */
  function network(v) {
    const b = blobs[v.vectorData?.vectorNetworkBlob]?.bytes;
    if (!b || b.length < 12) return null;
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let at = 0;
    const u = () => {
      if (at + 4 > b.length) throw new Error('short');
      const x = view.getUint32(at, true);
      at += 4;
      return x;
    };
    const f = () => {
      if (at + 4 > b.length) throw new Error('short');
      const x = view.getFloat32(at, true);
      at += 4;
      return x;
    };
    try {
      const [nv, ns, nr] = [u(), u(), u()];
      if (nv > 1e5 || ns > 1e5 || nr > 1e4) return null;
      // In its own coordinates, as its outlines are (the SVG's viewBox
      // scales them to its size here).
      const norm = v.vectorData.normalizedSize;
      const base = v.geoSize || v.size;
      const sx = norm?.x && base?.x ? base.x / norm.x : 1,
        sy = norm?.y && base?.y ? base.y / norm.y : 1;
      const verts = [];
      for (let k = 0; k < nv; k++) {
        u();
        verts.push([f() * sx, f() * sy]);
      }
      const segs = [];
      for (let k = 0; k < ns; k++) {
        u();
        const a = u(),
          ta = [f() * sx, f() * sy],
          z = u(),
          tz = [f() * sx, f() * sy];
        segs.push({ a, ta, z, tz });
      }
      const piece = (sg, reverse) => {
        const [p0, t0, p1, t1] = reverse
          ? [verts[sg.z], sg.tz, verts[sg.a], sg.ta]
          : [verts[sg.a], sg.ta, verts[sg.z], sg.tz];
        if (!p0 || !p1) return '';
        if (!t0[0] && !t0[1] && !t1[0] && !t1[1])
          return `L${num(p1[0])} ${num(p1[1])}`;
        return `C${num(p0[0] + t0[0])} ${num(p0[1] + t0[1])} ${num(p1[0] + t1[0])} ${num(p1[1] + t1[1])} ${num(p1[0])} ${num(p1[1])}`;
      };
      const fills = [];
      for (let k = 0; k < nr; k++) {
        const style = u();
        let d = '';
        for (let l = u(); l > 0; l--) {
          let end = null;
          for (let c = u(), first = true; c > 0; c--, first = false) {
            const sg = segs[u()];
            if (!sg) continue;
            const reverse = end != null ? sg.a !== end && sg.z === end : false;
            const start = reverse ? sg.z : sg.a;
            if (first && verts[start])
              d += `M${num(verts[start][0])} ${num(verts[start][1])}`;
            d += piece(sg, reverse);
            end = reverse ? sg.a : sg.z;
          }
          d += 'Z';
        }
        if (d) fills.push([d, style & 1 ? 'NONZERO' : 'ODD']);
      }
      const line = fills.length
        ? ''
        : segs
            .map((sg) =>
              verts[sg.a]
                ? `M${num(verts[sg.a][0])} ${num(verts[sg.a][1])}${piece(sg, false)}`
                : '',
            )
            .join('');
      return { fills, line };
    } catch {
      return null;
    }
  }

  function effectsOf(v, text) {
    const shadows = [],
      filters = [],
      backdrop = [];
    for (const e of shown(v.effects)) {
      const c = colour(valueOf(e));
      const x = px(e.offset?.x),
        y = px(e.offset?.y),
        r = px(e.radius);
      if (e.type === 'DROP_SHADOW')
        shadows.push(
          text ? `${x} ${y} ${r} ${c}` : `${x} ${y} ${r} ${px(e.spread)} ${c}`,
        );
      else if (e.type === 'INNER_SHADOW' && !text)
        shadows.push(`inset ${x} ${y} ${r} ${px(e.spread)} ${c}`);
      else if (e.type === 'FOREGROUND_BLUR')
        filters.push(`blur(${px((e.radius || 0) / 2)})`);
      else if (e.type === 'BACKGROUND_BLUR')
        backdrop.push(`blur(${px((e.radius || 0) / 2)})`);
    }
    return { shadows, filters, backdrop };
  }

  /** Where node `v` goes in `parent` and how big it is, as CSS. */
  function placement(v, parent, s) {
    const w = v.size?.x || 0,
      h = v.size?.y || 0;
    const t = v.transform || IDENTITY;
    const flow =
      parent &&
      parent.stackMode &&
      parent.stackMode !== 'NONE' &&
      v.stackPositioning !== 'ABSOLUTE';
    // Its own hugging: auto layout sized to its content, or text sized to
    // its words.
    const dir = v.stackMode;
    let hugW = false,
      hugH = false;
    if (dir === 'HORIZONTAL' || dir === 'VERTICAL') {
      const primary = v.stackPrimarySizing && v.stackPrimarySizing !== 'FIXED';
      const counter = v.stackCounterSizing && v.stackCounterSizing !== 'FIXED';
      [hugW, hugH] =
        dir === 'HORIZONTAL' ? [primary, counter] : [counter, primary];
    }
    if (v.type === 'TEXT') {
      hugW = v.textAutoResize === 'WIDTH_AND_HEIGHT';
      hugH =
        v.textAutoResize === 'WIDTH_AND_HEIGHT' ||
        v.textAutoResize === 'HEIGHT';
    }
    let setW = !hugW,
      setH = !hugH;
    if (!parent && bounds) {
      s.push(
        ['position', 'absolute'],
        ['left', px((t.m02 || 0) - bounds.x)],
        ['top', px((t.m12 || 0) - bounds.y)],
      );
    } else if (!parent) {
      s.push(['position', 'relative']);
    } else if (!flow) {
      s.push(['position', 'absolute'], ['left', px(t.m02)], ['top', px(t.m12)]);
    } else if (parent.stackMode === 'GRID') {
      const at = (map, anchor, span) => {
        const i = tracks(map).order.indexOf(keyOf(anchor));
        return i < 0 ? null : `${i + 1} / span ${span || 1}`;
      };
      const r = at(parent.gridRows, v.gridRowAnchor, v.gridRowSpan),
        c = at(parent.gridColumns, v.gridColumnAnchor, v.gridColumnSpan);
      if (r) s.push(['grid-row', r]);
      if (c) s.push(['grid-column', c]);
      if (SELF[v.gridChildHorizontalAlign])
        s.push(['justify-self', SELF[v.gridChildHorizontalAlign]]);
      if (SELF[v.gridChildVerticalAlign])
        s.push(['align-self', SELF[v.gridChildVerticalAlign]]);
    } else {
      const row = parent.stackMode === 'HORIZONTAL';
      if ((v.stackChildPrimaryGrow || 0) > 0) {
        s.push(['flex', '1 1 0'], [row ? 'min-width' : 'min-height', '0']);
        if (row) setW = false;
        else setH = false;
      } else s.push(['flex-shrink', '0']);
      if (v.stackChildAlignSelf === 'STRETCH') {
        s.push(['align-self', 'stretch']);
        if (row) setH = false;
        else setW = false;
      }
    }
    if (setW) s.push(['width', px(w)]);
    if (setH) s.push(['height', px(h)]);
    const angle = Math.atan2(t.m10 || 0, t.m00 ?? 1);
    if (Math.abs(angle) > 0.001)
      s.push(
        ['transform', `rotate(${num((angle * 180) / Math.PI, 2)}deg)`],
        ['transform-origin', '0 0'],
      );
    if ((v.opacity ?? 1) < 1) s.push(['opacity', String(num(v.opacity, 3))]);
    if (BLEND.has(v.blendMode))
      s.push(['mix-blend-mode', v.blendMode.toLowerCase().replace(/_/g, '-')]);
  }

  /** Corners as CSS, or '' for square. */
  function corners(v) {
    if (v.type === 'ELLIPSE') return '50%';
    if (v.rectangleCornerRadiiIndependent) {
      const r = [
        v.rectangleTopLeftCornerRadius,
        v.rectangleTopRightCornerRadius,
        v.rectangleBottomRightCornerRadius,
        v.rectangleBottomLeftCornerRadius,
      ].map((x) => num(x || 0));
      return r.some(Boolean)
        ? r.every((x) => x === r[0])
          ? px(r[0])
          : r.map(px).join(' ')
        : '';
    }
    return v.cornerRadius ? px(v.cornerRadius) : '';
  }

  /** A box's fills, strokes, corners and effects, as CSS. */
  function look(v, s, { image = true } = {}) {
    const w = v.size?.x || 0,
      h = v.size?.y || 0;
    const fills = shown(v.fillPaints);
    const layers = [];
    let flat = null;
    // Figma paints bottom to top; CSS's backgrounds go top first.
    for (const p of [...fills].reverse()) {
      if (p.type === 'SOLID') {
        if (!layers.length && fills.length === 1) flat = solid(p);
        else layers.push(`linear-gradient(${solid(p)}, ${solid(p)})`);
      } else if (/^GRADIENT_/.test(p.type)) layers.push(gradient(p, w, h));
      else if (p.type === 'IMAGE' && image) {
        const mode =
          p.imageScaleMode === 'FIT'
            ? 'contain'
            : p.imageScaleMode === 'STRETCH'
              ? '100% 100%'
              : p.imageScaleMode === 'TILE'
                ? 'auto'
                : 'cover';
        layers.push(
          `url("${pictureOf(p)}") center / ${mode} ${p.imageScaleMode === 'TILE' ? 'repeat' : 'no-repeat'}`,
        );
      }
    }
    if (flat) s.push(['background-color', flat]);
    if (layers.length) s.push(['background', layers.join(', ')]);
    const radius = corners(v);
    if (radius) s.push(['border-radius', radius]);
    // Strokes: a border inside (Figma's default), an outline outside.
    const stroke = shown(v.strokePaints).find((p) => p.type === 'SOLID');
    if (stroke && (v.strokeWeight || v.borderStrokeWeightsIndependent)) {
      const c = solid(stroke);
      const style = v.dashPattern?.length ? 'dashed' : 'solid';
      if (v.borderStrokeWeightsIndependent) {
        for (const [side, k] of [
          ['top', 'Top'],
          ['right', 'Right'],
          ['bottom', 'Bottom'],
          ['left', 'Left'],
        ]) {
          const wt = v[`border${k}Hidden`] ? 0 : v[`border${k}Weight`] || 0;
          if (wt) s.push([`border-${side}`, `${px(wt)} ${style} ${c}`]);
        }
      } else if (v.strokeAlign === 'OUTSIDE')
        s.push(['outline', `${px(v.strokeWeight)} ${style} ${c}`]);
      else s.push(['border', `${px(v.strokeWeight)} ${style} ${c}`]);
      s.push(['box-sizing', 'border-box']);
    }
    const { shadows, filters, backdrop } = effectsOf(v, false);
    if (shadows.length) s.push(['box-shadow', shadows.join(', ')]);
    if (filters.length) s.push(['filter', filters.join(' ')]);
    if (backdrop.length)
      s.push(
        ['backdrop-filter', backdrop.join(' ')],
        ['-webkit-backdrop-filter', backdrop.join(' ')],
      );
  }

  // (Each property once, its last value.)
  const css = (s) => [...new Map(s)].map(([p, v]) => `${p}: ${v}`).join('; ');
  const nameAttr = (v) =>
    v.name &&
    !GENERIC.test(v.name.trim()) &&
    !(v.type === 'TEXT' && v.autoRename !== false)
      ? ` data-name="${escAttr(v.name.trim().slice(0, 80))}"`
      : '';

  /** Text style differences from `base` (a node or an override) as CSS. */
  function textStyle(v, s, base = null) {
    const f = v.fontName;
    if (
      f &&
      (!base ||
        f.family !== base.fontName?.family ||
        f.style !== base.fontName?.style)
    ) {
      font(f);
      s.push([
        'font-family',
        `"${f.family}", ${/mono|code/i.test(f.family) ? 'monospace' : SERIF.test(f.family) && !/sans/i.test(f.family) ? 'serif' : 'sans-serif'}`,
      ]);
      s.push(['font-weight', String(weightOf(f.style))]);
      if (/italic|oblique/i.test(f.style || ''))
        s.push(['font-style', 'italic']);
    }
    if (v.fontSize && v.fontSize !== base?.fontSize)
      s.push(['font-size', px(v.fontSize)]);
    const lh = v.lineHeight;
    if (lh && JSON.stringify(lh) !== JSON.stringify(base?.lineHeight))
      s.push([
        'line-height',
        lh.units === 'PIXELS'
          ? px(lh.value)
          : lh.units === 'PERCENT'
            ? num(lh.value) === 100
              ? 'normal'
              : String(num(lh.value / 100, 3))
            : String(num(lh.value, 3)),
      ]);
    const ls = v.letterSpacing;
    if (
      ls &&
      ls.value &&
      JSON.stringify(ls) !== JSON.stringify(base?.letterSpacing)
    )
      s.push([
        'letter-spacing',
        ls.units === 'PIXELS' ? px(ls.value) : `${num(ls.value / 100, 4)}em`,
      ]);
    const fill = shown(v.fillPaints)[0];
    if (
      fill &&
      JSON.stringify(v.fillPaints) !== JSON.stringify(base?.fillPaints)
    ) {
      if (fill.type === 'SOLID') s.push(['color', solid(fill)]);
      else if (/^GRADIENT_/.test(fill.type))
        s.push(
          ['background', gradient(fill, v.size?.x || 100, v.size?.y || 20)],
          ['-webkit-background-clip', 'text'],
          ['background-clip', 'text'],
          ['color', 'transparent'],
        );
    }
    const tc = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize' }[
      v.textCase
    ];
    if (tc && v.textCase !== base?.textCase) s.push(['text-transform', tc]);
    if (/SMALL_CAPS/.test(v.textCase || '') && v.textCase !== base?.textCase)
      s.push(['font-variant-caps', 'small-caps']);
    const td = { UNDERLINE: 'underline', STRIKETHROUGH: 'line-through' }[
      v.textDecoration
    ];
    if (td && v.textDecoration !== base?.textDecoration)
      s.push(['text-decoration', td]);
  }

  function text(v, parent) {
    const s = [];
    placement(v, parent, s);
    s.push(['margin', '0']);
    textStyle(v, s);
    const align = { CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' }[
      v.textAlignHorizontal
    ];
    if (align) s.push(['text-align', align]);
    // Text on one line in Figma stays on one: a browser draws a font a
    // pixel or two wider than Figma measured, which would wrap it.
    const td0 = v.textData || {};
    const lineH =
      v.lineHeight?.units === 'PIXELS'
        ? v.lineHeight.value
        : (v.fontSize || 16) * 1.3;
    const lines0 = (td0.baselines || v.derivedTextData?.baselines)?.length;
    const oneLine =
      v.textAutoResize === 'WIDTH_AND_HEIGHT' ||
      lines0 === 1 ||
      (!lines0 &&
        !(td0.characters || '').includes('\n') &&
        (v.size?.y || 0) < lineH * 1.5);
    s.push(['white-space', oneLine ? 'pre' : 'pre-wrap']);
    const { shadows, filters } = effectsOf(v, true);
    if (shadows.length) s.push(['text-shadow', shadows.join(', ')]);
    if (filters.length) s.push(['filter', filters.join(' ')]);
    const td = v.textData || {};
    const chars = td.characters || '';
    // The runs styled apart (characterStyleIDs into styleOverrideTable),
    // and each line's list mark.
    const ids = td.characterStyleIDs || [];
    const table = new Map(
      (td.styleOverrideTable || []).map((o) => [o.styleID, o]),
    );
    const lines = td.lines || [];
    let html = '',
      line = 0,
      count = { ORDERED_LIST: 0 };
    const mark = () => {
      const t = lines[line]?.lineType;
      if (t === 'UNORDERED_LIST') return '• ';
      if (t === 'ORDERED_LIST') return `${++count.ORDERED_LIST}. `;
      count.ORDERED_LIST = 0;
      return '';
    };
    html += esc(mark());
    let i = 0;
    while (i < chars.length) {
      const id = ids[i] || 0;
      let j = i;
      while (j < chars.length && (ids[j] || 0) === id && chars[j] !== '\n') j++;
      if (j === i) {
        // A line break, then the next line's mark.
        html += '<br>';
        line++;
        html += esc(mark());
        i++;
        continue;
      }
      const words = esc(chars.slice(i, j));
      const o = id && table.get(id);
      if (o) {
        const rs = [];
        textStyle({ ...v, ...fieldsOf(o) }, rs, v);
        const link = o.hyperlink?.url;
        const inner = rs.length
          ? `<span style="${escAttr(css(rs))}">${words}</span>`
          : words;
        html += link ? `<a href="${escAttr(link)}">${inner}</a>` : inner;
      } else html += words;
      i = j;
    }
    if (!chars.length) html = '';
    const link = v.hyperlink?.url;
    const fixed = (v.textAutoResize || 'NONE') === 'NONE';
    const middle =
      fixed && { CENTER: 'center', BOTTOM: 'flex-end' }[v.textAlignVertical];
    if (middle) {
      s.push(
        ['display', 'flex'],
        ['flex-direction', 'column'],
        ['justify-content', middle],
      );
      html = `<span>${html}</span>`;
    }
    const tag = link ? 'a' : 'p';
    return `<${tag}${link ? ` href="${escAttr(link)}"` : ''}${nameAttr(v)} style="${escAttr(css(s))}">${html}</${tag}>`;
  }

  function svg(v, parent) {
    let fills = (v.fillGeometry || [])
      .map((p) => [pathData(p.commandsBlob), p.windingRule])
      .filter(([d]) => d);
    const strokes = (v.strokeGeometry || [])
      .map((p) => [pathData(p.commandsBlob), p.windingRule])
      .filter(([d]) => d);
    // No outlines worked out: drawn from its vector network.
    const net = !fills.length && !strokes.length ? network(v) : null;
    if (net) fills = net.fills;
    const s = [];
    placement(v, parent, s);
    s.push(['overflow', 'visible']);
    const { shadows, filters } = effectsOf(v, true);
    const f = [...shadows.map((x) => `drop-shadow(${x})`), ...filters];
    if (f.length) s.push(['filter', f.join(' ')]);
    const w = num(v.size?.x || 0),
      h = num(v.size?.y || 0);
    // Its outlines' own size, scaled to the size it has here.
    const gw = num(v.geoSize?.x || w) || w,
      gh = num(v.geoSize?.y || h) || h;
    const scaled = Math.abs(gw - w) > 0.01 || Math.abs(gh - h) > 0.01;
    let defs = '',
      n = 0;
    const paint = (list) => {
      const p = shown(list)[0];
      if (!p) return 'none';
      if (p.type === 'SOLID') return solid(p);
      if (p.type === 'GRADIENT_LINEAR' || p.type === 'GRADIENT_RADIAL') {
        const inv = invert(p.transform);
        const P = (x, y) =>
          apply(inv, x, y).map((c, k) => num(c * (k ? gh : gw)));
        const id = `g${Math.random().toString(36).slice(2, 7)}${n++}`;
        const stops = (p.stops || [])
          .map(
            (st) =>
              `<stop offset="${num(st.position, 3)}" stop-color="${colour({ ...st.color, a: 1 })}" stop-opacity="${num((st.color?.a ?? 1) * (p.opacity ?? 1), 3)}"/>`,
          )
          .join('');
        if (p.type === 'GRADIENT_LINEAR') {
          const [x1, y1] = P(0, 0.5);
          const [x2, y2] = P(1, 0.5);
          defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
        } else {
          const [cx, cy] = P(0.5, 0.5);
          const [ex, ey] = P(1, 0.5);
          defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${num(Math.hypot(ex - cx, ey - cy))}">${stops}</radialGradient>`;
        }
        return `url(#${id})`;
      }
      return colour(p.color || { r: 0.5, g: 0.5, b: 0.5, a: 1 });
    };
    const fill = paint(v.fillPaints);
    const stroke = paint(v.strokePaints);
    const rule = (r) => (r === 'ODD' ? ' fill-rule="evenodd"' : '');
    const body = [
      ...(fill !== 'none'
        ? fills.map(([d, r]) => `<path d="${d}" fill="${fill}"${rule(r)}/>`)
        : []),
      ...(stroke !== 'none'
        ? strokes.map(([d, r]) => `<path d="${d}" fill="${stroke}"${rule(r)}/>`)
        : []),
      ...(net?.line && stroke !== 'none'
        ? [
            `<path d="${net.line}" stroke="${stroke}" stroke-width="${num(v.strokeWeight || 1)}"${scaled ? ' vector-effect="non-scaling-stroke"' : ''} stroke-linecap="${v.strokeCap === 'ROUND' ? 'round' : v.strokeCap === 'SQUARE' ? 'square' : 'butt'}" stroke-linejoin="${(v.strokeJoin || 'MITER').toLowerCase()}"/>`,
          ]
        : []),
      ...(net && stroke !== 'none' && net.fills.length && v.strokeWeight
        ? net.fills.map(
            ([d]) =>
              `<path d="${d}" stroke="${stroke}" stroke-width="${num(v.strokeWeight)}"/>`,
          )
        : []),
    ].join('');
    if (!body) {
      // A line with no outline worked out: its stroke as a box.
      if (v.type === 'LINE' && shown(v.strokePaints)[0]) {
        const box = [];
        placement(
          { ...v, size: { x: v.size?.x || 0, y: v.strokeWeight || 1 } },
          parent,
          box,
        );
        box.push(['background-color', paint(v.strokePaints)]);
        return `<div${nameAttr(v)} style="${escAttr(css(box))}"></div>`;
      }
      skipped.add(v.type);
      return '';
    }
    return `<svg${nameAttr(v)} xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${gw} ${gh}"${scaled ? ' preserveAspectRatio="none"' : ''} fill="none" style="${escAttr(css(s))}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
  }

  function node(v, parent) {
    if (v.visible === false || v.mask) return '';
    if (++layers > MAX_LAYERS) return '';
    if (v.type === 'TEXT') return text(v, parent);
    if (
      SHAPES.has(v.type) ||
      (v.type === 'ELLIPSE' &&
        v.arcData &&
        (v.arcData.endingAngle - v.arcData.startingAngle < 6.28 ||
          v.arcData.innerRadius > 0))
    )
      return svg(v, parent);
    if (!BOXES.has(v.type)) {
      skipped.add(v.type);
      return '';
    }
    const s = [];
    placement(v, parent, s);
    const fills = shown(v.fillPaints);
    // A shape filled with one picture and nothing in it is a picture.
    if (!v.kids?.length && fills.length === 1 && fills[0].type === 'IMAGE') {
      const p = fills[0];
      look({ ...v, fillPaints: [] }, s);
      s.push(
        ['display', 'block'],
        [
          'object-fit',
          p.imageScaleMode === 'FIT'
            ? 'contain'
            : p.imageScaleMode === 'STRETCH'
              ? 'fill'
              : 'cover',
        ],
      );
      return `<img src="${escAttr(pictureOf(p))}" alt="${escAttr(GENERIC.test(v.name || '') ? '' : v.name || '')}"${nameAttr(v)} style="${escAttr(css(s))}">`;
    }
    look(v, s);
    const dir = v.stackMode;
    const flex = dir === 'HORIZONTAL' || dir === 'VERTICAL' || dir === 'GRID';
    if (dir === 'GRID') {
      s.push(
        ['display', 'grid'],
        [
          'grid-template-columns',
          tracks(v.gridColumns, v.gridColumnsSizing).css || '1fr',
        ],
        [
          'grid-template-rows',
          tracks(v.gridRows, v.gridRowsSizing).css || 'auto',
        ],
      );
      if (v.gridRowGap || v.gridColumnGap)
        s.push(['gap', `${px(v.gridRowGap || 0)} ${px(v.gridColumnGap || 0)}`]);
    } else if (flex) {
      s.push(
        ['display', 'flex'],
        ['flex-direction', dir === 'VERTICAL' ? 'column' : 'row'],
      );
      if (v.stackWrap === 'WRAP') s.push(['flex-wrap', 'wrap']);
      const between = v.stackPrimaryAlignItems === 'SPACE_BETWEEN';
      const gap = num(v.stackSpacing || 0);
      const cross = num(v.stackCounterSpacing ?? gap);
      if (!between && (gap || (v.stackWrap === 'WRAP' && cross)))
        s.push([
          'gap',
          v.stackWrap === 'WRAP' && cross !== gap
            ? `${px(cross)} ${px(gap)}`
            : px(gap),
        ]);
      if (
        v.stackPrimaryAlignItems &&
        JUSTIFY[v.stackPrimaryAlignItems] !== 'flex-start'
      )
        s.push(['justify-content', JUSTIFY[v.stackPrimaryAlignItems]]);
      if (
        v.stackCounterAlignItems &&
        ALIGN[v.stackCounterAlignItems] !== 'flex-start'
      )
        s.push(['align-items', ALIGN[v.stackCounterAlignItems]]);
      else s.push(['align-items', 'flex-start']);
    }
    if (flex) {
      const top = v.stackVerticalPadding ?? v.stackPadding ?? 0,
        left = v.stackHorizontalPadding ?? v.stackPadding ?? 0,
        right = v.stackPaddingRight ?? left,
        bottom = v.stackPaddingBottom ?? top;
      if (top || right || bottom || left)
        s.push(
          ['padding', [top, right, bottom, left].map(px).join(' ')],
          ['box-sizing', 'border-box'],
        );
    }
    // What's placed inside it is placed from its corner.
    if (v.kids?.length && !s.some(([p]) => p === 'position'))
      s.push(['position', 'relative']);
    if (v.frameMaskDisabled === false) s.push(['overflow', 'hidden']);
    if (v.missing) s.push(['outline', '1px dashed rgba(127, 127, 127, 0.5)']);
    const inner = (v.kids || []).map((k) => node(k, v)).join('');
    return `<div${nameAttr(v)} style="${escAttr(css(s))}">${inner}</div>`;
  }

  const html = trees.map((t) => node(t, null)).join('\n');
  if (layers > MAX_LAYERS) return { big: true, layers };
  return {
    html,
    // What it's called: its first layer's name; and the colour it's on,
    // for a page of its own.
    name: trees.find((t) => t.visible !== false)?.name || '',
    background: (() => {
      const top = trees.find((t) => t.visible !== false);
      const fill = shown(top?.fillPaints);
      return fill.length === 1 && fill[0].type === 'SOLID'
        ? solid(fill[0])
        : '';
    })(),
    fonts: [...fonts.values()].map((f) => ({
      family: f.family,
      weights: [...f.weights].sort((a, b) => a - b),
      italic: f.italic,
    })),
    layers,
    pictures,
    spots,
    skipped: [...skipped],
  };
}
