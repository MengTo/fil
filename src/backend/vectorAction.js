// Treat model output as geometry only. Never accept markup, URLs or CSS.
export function vectorSource(paths) {
  if (!Array.isArray(paths) || !paths.length || paths.length > 64)
    throw Error('Expected 1–64 paths');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(0.5, 0.5);
  const elements = paths.map(({ d, fill }) => {
    if (
      typeof d !== 'string' ||
      d.length > 8192 ||
      !/^M[MLHVCSQTAZmlhvcsqtaz0-9., +\-]+$/.test(d) ||
      typeof fill !== 'string' ||
      !/^#[0-9a-f]{6}$/i.test(fill)
    )
      throw Error('Invalid vector path');
    const shape = new Path2D(d);
    ctx.clearRect(0, 0, 512, 512);
    ctx.fill(shape, 'evenodd');
    if (
      !ctx
        .getImageData(0, 0, 256, 256)
        .data.some((x, i) => i % 4 === 3 && x > 0)
    )
      throw Error('Empty vector path');
    return '<path fill="' + fill + '" fill-rule="evenodd" d="' + d + '"/>';
  });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">' +
    elements.join('') +
    '</svg>'
  );
}
