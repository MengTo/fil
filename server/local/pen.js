// Local extension. Only exact input hashes may restore a local snapshot.
export async function receivePen(request, origin) {
  const kind = request.headers.get('content-type') || '';
  const form = /^multipart\/form-data;\s*boundary=/i.test(kind);
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== origin ||
    (!form && kind !== 'application/octet-stream')
  )
    return new Response(null, { status: 403 });
  const max = 32 * 1024 * 1024;
  try {
    let bytes;
    const picked = new Map();
    if (form) {
      const parts = await request.formData();
      const documents = parts.getAll('document');
      if (
        documents.length !== 1 ||
        !documents[0]?.arrayBuffer ||
        documents[0].size > max
      )
        return new Response(null, { status: 413 });
      bytes = Buffer.from(await documents[0].arrayBuffer());
      let size = 0;
      const { localName } = await import('../../PenImport/resources.mjs');
      for (const [key, file] of parts) {
        if (key === 'document') continue;
        if (!key.startsWith('file-') || typeof file === 'string')
          throw Error('Invalid attachment');
        const name = decodeURIComponent(key.slice(5));
        if (
          localName(name) !== name ||
          picked.has(name) ||
          picked.size >= 4096 ||
          file.size > max ||
          !/\.(?:pen|glsl|png|jpe?g|webp)$/i.test(name) ||
          (size += file.size) > 3 * max
        )
          throw Error('Attachment not allowed');
        picked.set(name, Buffer.from(await file.arrayBuffer()));
      }
    } else {
      bytes = Buffer.from(await request.arrayBuffer());
      if (bytes.length > max) return new Response(null, { status: 413 });
    }
    const { localPen } = await import('../../PenImport/snapshot.mjs');
    const result = localPen(bytes, picked);
    // Labelled outlines can have a separate, editable twin. Never replace
    // the original page, even if its typeface is available on this Mac.
    const candidates = result.pages.filter((p) => p.name.endsWith('.svg') &&
      p.data.includes(' | ') && p.data.length <= 4 * 1024 * 1024);
    if (candidates.length) {
      const { editableCopy } = await import('../../PenImport/curvetext.mjs');
      const copies = [];
      let available = 16 * 1024 * 1024;
      for (const page of candidates) {
        if (page.data.length > available) continue;
        const { svg, restored } = editableCopy(page.data);
        if (!restored.length || svg.length > available) continue;
        copies.push({ name: page.name.slice(0, -4) + '-editable.svg',
          data: svg, fields: restored.length });
        available -= svg.length;
      }
      if (copies.length) result.typeCopies = copies;
    }
    return Response.json(result, {
      headers: { 'cache-control': 'no-store' },
    });
  } catch {
    return new Response('Unable to convert this Pen document.', {
      status: 422,
    });
  }
}

export async function receiveVector(request, origin) {
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== origin ||
    request.headers.get('content-type') !== 'application/json'
  )
    return new Response(null, { status: 403 });
  try {
    const { svg, width, height } = await request.json();
    const { vectorPdf } = await import('../../PenImport/vector.mjs');
    return new Response(await vectorPdf(svg, width, height), {
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(null, { status: 422 });
  }
}
