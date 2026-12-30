// The model selects colors in this palette. Only the editor can select
// shapes, expand a family, interpolate shades or write a new version.
import { parseColor, rgbToHsl, hslToRgb, toHex } from './design/cssValues.js';

const hex = /^#[0-9a-f]{6}$/i;
const hues = [
  [8, 'red'],
  [43, 'orange'],
  [69, 'yellow'],
  [90, 'lime'],
  [158, 'green'],
  [176, 'teal'],
  [196, 'cyan'],
  [251, 'blue'],
  [287, 'purple'],
  [320, 'magenta'],
  // Halfway between rose (330°) and red (360°) keeps crimson with red.
  [345, 'pink'],
  [361, 'red'],
];

export function family(color) {
  const rgb = parseColor(color);
  const { h, s, l } = rgbToHsl(rgb);
  const chroma = Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b);
  if (s < 12 || chroma < 12) return l < 9 ? 'black' : l > 94 ? 'white' : 'gray';
  if (h >= 8 && h < 60 && l < 38 && s < 79) return 'brown';
  if (chroma < 0.35 * Math.max(rgb.r, rgb.g, rgb.b))
    return (l > 73 ? 'pale-' : 'muted-') + hues.find(([end]) => h < end)[1];
  return hues.find(([end]) => h < end)[1];
}

export function describePalette(palette) {
  const groups = {};
  for (const c of new Set(Object.values(palette).map((v) => v.toUpperCase()))) {
    if (!hex.test(c)) throw Error('Invalid source color.');
    (groups[family(c)] ??= []).push(c);
  }
  return groups;
}

// Keep the midtone at the requested color. Scale lights and darks into
// the remaining range, preserving order even for white and black targets.
function scale(colors, target, shades) {
  const result = new Map();
  const levels = colors.map((c) => rgbToHsl(parseColor(c)).l);
  const lo = Math.min(...levels),
    hi = Math.max(...levels);
  const { h, s, l } = rgbToHsl(parseColor(target));
  const mid = (hi + lo) / 2,
    center = Math.min(88, Math.max(12, l));
  colors.forEach((c, i) => {
    const d = levels[i] - mid;
    const value =
      d < 0
        ? center + (d * center) / mid
        : center + (d * (100 - center)) / (100 - mid);
    result.set(
      c,
      !shades || hi === lo
        ? target.toUpperCase()
        : '#' + toHex(hslToRgb(h, s / 100, value / 100)),
    );
  });
  return result;
}

export function planColors(palette, plan, de = false) {
  const fail = () => {
    throw Error(
      de
        ? 'Wähle eine vorhandene Farbe oder markiere eine Fläche.'
        : 'Choose an existing color or mark a shape.',
    );
  };
  // A location in a prompt narrows the allowed paint entries *before*
  // resolving a color family, so identical colors elsewhere stay intact.
  if (Object.hasOwn(plan ?? {}, 'parts')) {
    const ids = plan.parts;
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 64 ||
      new Set(ids).size !== ids.length ||
      ids.some(
        (id) =>
          !Number.isInteger(id) ||
          id < 1 ||
          id > 64 ||
          !Object.hasOwn(palette, id - 1),
      )
    )
      fail();
    palette = Object.fromEntries(ids.map((id) => [id - 1, palette[id - 1]]));
  }
  const groups = describePalette(palette);
  const all = Object.values(groups).flat();
  if (
    !Array.isArray(plan?.edits) ||
    !plan.edits.length ||
    plan.edits.length > all.length
  )
    fail();
  const changes = new Map();
  for (const edit of plan.edits) {
    if (
      typeof edit?.source !== 'string' ||
      typeof edit.target !== 'string' ||
      !hex.test(edit.target) ||
      typeof edit.shades !== 'boolean'
    )
      fail();
    const src = edit.source.toLowerCase();
    const colors =
      src === 'all'
        ? all
        : hex.test(src)
          ? [src.toUpperCase()]
          : Object.hasOwn(groups, src)
            ? groups[src]
            : [];
    if (
      !colors.length ||
      colors.some((c) => !all.includes(c) || changes.has(c))
    )
      fail();
    for (const [color, value] of scale(colors, edit.target, edit.shades))
      changes.set(color, value);
  }
  const out = {};
  for (const [id, fill] of Object.entries(palette)) {
    const next = changes.get(fill.toUpperCase());
    if (next && next !== fill.toUpperCase()) out[id] = next;
  }
  if (!Object.keys(out).length)
    throw Error(
      de
        ? 'Die Farben sind bereits so eingestellt.'
        : 'These colors are already applied.',
    );
  return out;
}

// The unmarked counterpart is a read-only reference. Reject partial
// matches, backgrounds, off-axis shapes and ambiguous two-way swaps.
export function mirrorPalette(
  { ids, items, entries, size, top, bottom, left, right },
  selected,
  vertical,
) {
  if (!selected.size) return null;
  const overlaps = new Map();
  for (let i = 0; i < ids.length; i++) {
    const code = ids[i];
    if (!code || !selected.has(code)) continue;
    const x = i % size,
      y = Math.floor(i / size);
    const opposite =
      ids[
        vertical ? (top + bottom - y) * size + x : y * size + left + right - x
      ];
    if (!opposite || selected.has(opposite)) continue;
    const key = code * 65536 + opposite;
    overlaps.set(key, (overlaps.get(key) || 0) + 1);
  }
  const pairs = {};
  for (const [key, n] of overlaps) {
    const code = key >>> 16,
      other = key & 65535;
    if (
      n >= 4 &&
      n >= 0.8 * Math.max(items.get(code).count, items.get(other).count) &&
      entries[code - 1].attr === entries[other - 1].attr
    )
      pairs[code - 1] = entries[other - 1].color;
  }
  return Object.keys(pairs).length === selected.size ? pairs : null;
}
