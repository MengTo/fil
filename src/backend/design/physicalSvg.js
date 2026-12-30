// SVG "px" is a CSS unit. An explicit physical dimension always wins.
const unit = {
  mm: 1,
  cm: 10,
  in: 25.4,
  pt: 25.4 / 72,
  pc: 25.4 / 6,
  px: 25.4 / 96,
};
export function physicalSize(root) {
  const read = (key) => {
    const m = /^\s*(\d*\.?\d+)\s*(mm|cm|in|pt|pc|px)?\s*$/i.exec(
      root.getAttribute(key) || '',
    );
    if (!m || !(Number(m[1]) > 0)) return null;
    const u = m[2]?.toLowerCase() || 'px';
    return { mm: Number(m[1]) * unit[u], physical: u !== 'px' };
  };
  const v = (root.getAttribute('viewBox') || '')
    .trim()
    .split(/[ ,\s]+/)
    .map(Number);
  const box =
    v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0;
  const x = read('width'),
    y = read('height');
  const width =
    x?.mm ?? (box ? (y ? (y.mm * v[2]) / v[3] : v[2] * unit.px) : 0);
  const height =
    y?.mm ?? (box ? (x ? (x.mm * v[3]) / v[2] : v[3] * unit.px) : 0);
  if (![width, height].every((a) => Number.isFinite(a) && a > 0 && a <= 5080))
    return null;
  const physical =
    !!(x?.physical || y?.physical) && (!x || x.physical) && (!y || y.physical);
  return { width, height, physical };
}
