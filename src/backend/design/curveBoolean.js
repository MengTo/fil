import paper from 'paper/dist/paper-core.js';

// Paper uses offsets from anchors. Fil stores absolute handles.
const offset = (p, h) => h && [h[0] - p[0], h[1] - p[1]];
const handle = (p, h) => (h.isZero() ? null : [p.x + h.x, p.y + h.y]);

/** Combine filled subpaths in a shared coordinate space, bottom shape first.
    Implicitly close open contours as SVG fill does. Keep cubic handles until
    the editor maps the result back to its parent's coordinate space. */
export function combineCurves(op, shapes) {
  const scope = new paper.PaperScope();
  try {
    scope.setup(new scope.Size(1, 1));
    scope.settings.insertItems = false;
    function filled({ subs, evenOdd }) {
      const shape = new scope.CompoundPath();
      shape.fillRule = evenOdd ? 'evenodd' : 'nonzero';
      for (const { nodes, closed } of subs) {
        const path = new scope.Path();
        for (const [k, { p, i, o }] of nodes.entries()) {
          path.add(
            new scope.Segment(
              p,
              offset(p, closed || k ? i : null),
              offset(p, closed || k < nodes.length - 1 ? o : null),
            ),
          );
        }
        path.closed = true;
        shape.addChild(path);
      }
      return shape.resolveCrossings().reorient(!evenOdd, true);
    }
    const method = {
      union: 'unite',
      intersect: 'intersect',
      exclude: 'exclude',
      subtract: 'subtract',
    }[op];
    const result = shapes
      .map(filled)
      .reduce((a, b) => a[method](b, { insert: false }));
    return (result.children || [result])
      .filter((path) => path.segments.length)
      .map((path) => ({
        closed: true,
        nodes: path.segments.map(({ point, handleIn, handleOut }) => ({
          p: [point.x, point.y],
          i: handle(point, handleIn),
          o: handle(point, handleOut),
        })),
      }));
  } finally {
    scope.remove();
  }
}
