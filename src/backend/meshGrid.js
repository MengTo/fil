// Sparse [vertex, direction, dx, dy] groups, left, right, top, bottom.
// The editor, tessellation and exported pages share one definition.
export function meshControls([w, h], points, handles = []) {
  const values = new Map();
  for (let k = 0; k < handles.length; k += 4)
    values.set(4 * handles[k] + handles[k + 1], [
      handles[k + 2],
      handles[k + 3],
    ]);
  const point = (i) => [points[2 * i], points[2 * i + 1]];
  function auto(i, d) {
    const x = i % w,
      y = Math.floor(i / w),
      [px, py] = point(i);
    const v = d > 1;
    const a = v ? (y ? point(i - w) : [px, 0]) : x ? point(i - 1) : [0, py];
    const b = v
      ? y < h - 1
        ? point(i + w)
        : [px, 1]
      : x < w - 1
        ? point(i + 1)
        : [1, py];
    return a.map((n, k) => ((b[k] - n) * (d % 2 ? 1 : -1)) / 6);
  }
  const offset = (i, d) => values.get(4 * i + d) || auto(i, d);
  const control = (i, d) => {
    const o = offset(i, d);
    return point(i).map((c, k) => c + o[k]);
  };
  const bend = (i, d) => {
    const o = values.get(4 * i + d);
    return o ? auto(i, d).map((a, k) => o[k] - a) : null;
  };
  return { point, offset, control, bend, values };
}
export function asHandles(values) {
  return [...values]
    .sort(([a], [b]) => a - b)
    .flatMap(([k, [x, y]]) => [Math.floor(k / 4), k % 4, x, y]);
}
// Row-major mesh. Inserting a line preserves every existing node and colour.
export function editGrid(s, axis, index, insert) {
  const [w, h] = s.grid || [2, 2],
    stride = axis === 0 ? 1 : w,
    count = axis === 0 ? w : h;
  if (insert ? count >= 64 : count <= 2) return s;
  const pos = Math.min(count - 1, Math.floor(index / stride) % count);
  const at = insert ? Math.min(pos + 1, count - 1) : pos;
  const grid = [w, h];
  grid[axis] += insert ? 1 : -1;
  const old = meshControls([w, h], s.points, s.handles);
  const handles = new Map(),
    mapping = new Map(),
    cuts = [];
  const points = [],
    colors = [];
  for (let y = 0; y < grid[1]; y++)
    for (let x = 0; x < grid[0]; x++) {
      const n = axis === 0 ? x : y;
      const a = y * w + x + (n >= at ? (insert ? -stride : stride) : 0);
      const b = insert && n === at ? a + stride : a;
      const i = colors.length;
      if (a === b) {
        mapping.set(a, i);
        points.push(...old.point(a));
      } else {
        // Split a shaped edge with de Casteljau. Straight automatic grids
        // keep their previous midpoint behaviour.
        const first = axis * 2 + 1,
          last = axis * 2,
          p = old.point(a),
          q = old.point(b);
        const mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
        if (!old.values.has(4 * a + first) && !old.values.has(4 * b + last)) {
          points.push(...mid(p, q));
        } else {
          const c = old.control(a, first),
            d = old.control(b, last);
          const ab = mid(p, c),
            bc = mid(c, d),
            cd = mid(d, q);
          const u = mid(ab, bc),
            v = mid(bc, cd),
            m = mid(u, v);
          if (m.some((t) => t < 0 || t > 1)) return s;
          points.push(...m);
          const delta = (c, p) => c.map((v, k) => v - p[k]);
          cuts.push({
            a,
            b,
            i,
            first,
            last,
            left: delta(ab, p),
            right: delta(cd, q),
            u: delta(u, m),
            v: delta(v, m),
          });
        }
      }
      const first = s.colors[a],
        last = s.colors[b];
      if (a === b || ![first, last].every((c) => /^#[0-9a-f]{6}$/i.test(c)))
        colors.push(first);
      else
        colors.push(
          '#' +
            [1, 3, 5]
              .map((i) =>
                Math.round(
                  (parseInt(first.slice(i, i + 2), 16) +
                    parseInt(last.slice(i, i + 2), 16)) /
                    2,
                )
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        );
    }
  for (const [k, v] of old.values) {
    const i = mapping.get(Math.floor(k / 4));
    if (i != null) handles.set(4 * i + (k % 4), v);
  }
  for (const { a, b, i, first, last, left, right, u, v } of cuts) {
    handles.set(mapping.get(a) * 4 + first, left);
    handles.set(mapping.get(b) * 4 + last, right);
    handles.set(i * 4 + last, u);
    handles.set(i * 4 + first, v);
  }
  return {
    grid,
    points,
    colors,
    handles: handles.size ? asHandles(handles) : undefined,
  };
}

// Also serialized into exported pages. Smooth cubic interpolation in both
// directions, then scan convert small triangles. Only rebuild on edits/resize.
export function drawGrid(
  ctx,
  grid,
  points,
  colors,
  grain,
  handles,
  geometry = meshControls,
) {
  const custom = handles?.length ? geometry(grid, points, handles) : null;
  const [cols, rows] = grid,
    { width: w, height: h } = ctx.canvas;
  if (!w || !h) return;
  const image = ctx.createImageData(w, h),
    pixels = image.data;
  const nodes = colors.map((c, i) => [
    points[2 * i] * w,
    points[2 * i + 1] * h,
    ...c.map((v) => 255 * v),
  ]);
  const clamp = (i, n) => Math.max(0, Math.min(n - 1, i));
  // Extend edge colours to the sides if the outer nodes moved inward.
  function node(x, y) {
    const p = nodes[clamp(y, rows) * cols + clamp(x, cols)];
    return [
      x < 0 ? 0 : x >= cols ? w : p[0],
      y < 0 ? 0 : y >= rows ? h : p[1],
      p[2],
      p[3],
      p[4],
    ];
  }
  function spline(a, b, c, d, t) {
    return b.map((v, k) => {
      const delta = c[k] - v;
      const m = (c[k] - a[k]) * 0.5,
        n = (d[k] - v) * 0.5;
      return (
        v + t * (m + t * (3 * delta - 2 * m - n + t * (m + n - 2 * delta)))
      );
    });
  }
  function tri(a, b, c) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      ex = c[0] - a[0],
      ey = c[1] - a[1],
      det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-8) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(w, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(h, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const px = x + 0.5 - a[0],
          py = y + 0.5 - a[1],
          u = (px * ey - py * ex) / det,
          v = (py * dx - px * dy) / det;
        if (u < -1e-8 || v < -1e-8 || u + v > 1.00000001) continue;
        const offset = 4 * (y * w + x);
        const noise = grain
          ? ((Math.imul(offset ^ 0x5678, 2654435761) >>> 16) / 65536 - 0.5) *
            grain *
            89
          : 0;
        for (let k = 0; k < 3; k++)
          pixels[offset + k] =
            a[k + 2] * (1 - u - v) + b[k + 2] * u + c[k + 2] * v + noise;
        pixels[offset + 3] = 255;
      }
  }
  const nx = Math.max(2, Math.min(16, Math.ceil(100 / cols))),
    ny = Math.max(2, Math.min(16, Math.ceil(100 / rows)));
  for (let y = -1; y < rows; y++)
    for (let x = -1; x < cols; x++) {
      const patch = [-1, 0, 1, 2].map((j) =>
        [-1, 0, 1, 2].map((i) => node(x + i, y + j)),
      );
      // Correct the default bicubic surface with the relative Bézier
      // controls. The weight vanishes on the opposite edge. Both patches
      // sharing a side therefore visit precisely the same curve.
      const adjustments = [];
      if (custom) {
        for (let v = 0; v < 2; v++)
          for (let u = 0; u < 2; u++) {
            if (x + u < 0 || y + v < 0 || x + u >= cols || y + v >= rows)
              continue;
            const i = (y + v) * cols + x + u;
            for (const d of [1 - u, 3 - v]) {
              const o = custom.bend(i, d);
              if (o) adjustments.push([u, v, d > 1, o[0] * w, o[1] * h]);
            }
          }
      }
      let prev;
      for (let j = 0; j <= ny; j++) {
        const line = patch[0].map((_, k) =>
          spline(...patch.map((r) => r[k]), j / ny),
        );
        const row = [];
        for (let i = 0; i <= nx; i++) {
          const u = i / nx,
            v = j / ny;
          const result = spline(...line, u);
          for (const [a, b, vertical, dx, dy] of adjustments) {
            const uu = a ? 1 - u : u,
              vv = b ? 1 - v : v;
            const t = vertical ? vv : uu,
              r = vertical ? uu : vv;
            const wt =
              3 * t * (1 - t) * (1 - t) * (1 - r) * (1 - r) * (1 + 2 * r);
            result[0] += wt * dx;
            result[1] += wt * dy;
          }
          row.push(result);
          if (j && i) {
            tri(prev[i - 1], prev[i], row[i]);
            tri(prev[i - 1], row[i], row[i - 1]);
          }
        }
        prev = row;
      }
    }
  ctx.putImageData(image, 0, 0);
}
