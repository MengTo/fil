/* Text references: HTML, text and PDF files become prompt context. Their
   extracted text is kept whole, as large as a file may be: inside the canvas
   item up to TEXT_BYTES, a longer one as a file of its own (longDocs.js). A PDF
   without text is drawn as pictures of its pages instead (pdfPages), which are
   uploaded like any image. */

import { fileTooBig } from '../data/fileSizes.js';

// One file may be as large as any other upload (src/data/fileSizes.js): a page,
// a PDF or text.
/** Why `file` is too large to add , or ''. */
export const tooBig = (file, plan) => fileTooBig(file.name, file.size);
/** A file's YAML front matter (between --- lines at its very top) as
    [key, value] pairs, and the Markdown after it; `meta` is null without
    one. A value that runs over several lines is joined into one. */
export function frontMatter(text) {
  const t = String(text || '');
  const m = t.match(
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/,
  );
  if (!m) return { meta: null, body: t };
  const meta = [];
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (kv)
      meta.push([
        kv[1],
        kv[2].replace(/^[>|][-+]?$/, '').replace(/^(["'])(.*)\1$/, '$2'),
      ]);
    else if (meta.length && line.trim())
      meta[meta.length - 1][1] =
        `${meta[meta.length - 1][1]} ${line.trim()}`.trim();
  }
  return { meta: meta.length ? meta : null, body: t.slice(m[0].length) };
}

/** Whether document node content `c` is an agent skill: a SKILL.md, or
    Markdown opening with front matter that names and describes it. */
export const isSkillDoc = (c) =>
  /^skill\b[^/]*\.md$/i.test(c?.name || '') ||
  /^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n){0,40}?name\s*:[\s\S]{0,4000}?\ndescription\s*:/i.test(
    String(c?.text || '').slice(0, 6000),
  );
export const isHtml = (f) => /\.html?$/i.test(f.name) || f.type === 'text/html';
// canvas_items content is capped at 16 KB; leave room for position and name.
// A document's text up to this sits in its canvas item however it's
// written: added, typed on the canvas or rewritten by Claude.
export const TEXT_BYTES = 9000;
// The most of a document Fil edits, and agents write, as text: past
// TEXT_BYTES its text is a file of its own, as a Code node's Markdown is
// (longDocs.js; server/studio.js DESIGN_MAX). A file added keeps all of
// it, as large as a file may be (src/data/fileSizes.js).
export const DOC_BYTES = 2 * 1024 * 1024;
// The most of a PDF read for its text: its first pages, up to DOC_BYTES
// (as the server reads an agent's, server/pdfFiles.js).
export const PDF_PAGES = 200;
const TEXTY =
  /\.(txt|md|markdown|csv|tsv|json|html?|xml|ya?ml|css|js|jsx|ts|tsx|rtf|log)$/i;

export const isPdf = (f) =>
  f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
export const isDoc = (f) =>
  isPdf(f) ||
  /^text\//.test(f.type) ||
  /^application\/(json|xml|javascript)/.test(f.type) ||
  TEXTY.test(f.name);

export const tidy = (t) =>
  t
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();

/** `data` (a PDF's bytes) opened by pdf.js: { doc, close }. */
export async function openPdf(data) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  // pdf.js 6 frees a document through its loading task.
  const task = pdfjs.getDocument({ data });
  try {
    return { doc: await task.promise, close: () => task.destroy() };
  } catch (e) {
    task.destroy();
    throw e;
  }
}
/** Runs `read` on `file` opened by pdf.js, and frees it after. */
async function withPdf(file, read) {
  const { doc, close } = await openPdf(await file.arrayBuffer());
  try {
    return await read(doc);
  } finally {
    await close();
  }
}
/** Draws pdf.js page `page` on `canvas`, `width` px wide. */
export async function drawPage(page, canvas, width) {
  const viewport = page.getViewport({
    scale: width / page.getViewport({ scale: 1 }).width,
  });
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  // Drawn as for print, which doesn't wait on animation frames: they all
  // but stop while the tab is in the background.
  await page.render({ canvas, viewport, intent: 'print' }).promise;
}

/** A PDF's text, from its first pages (up to PDF_PAGES, and as much as
    a document holds), how many pages it has, how many were read and its
    first page's height over its width. */
const pdfText = (file) =>
  withPdf(file, async (doc) => {
    const first = (await doc.getPage(1)).getViewport({ scale: 1 });
    const pages = [];
    let size = 0;
    for (let i = 1; i <= Math.min(doc.numPages, PDF_PAGES); i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      const text = items.map((x) => x.str).join(' ');
      pages.push(text);
      page.cleanup();
      size += text.length + 2;
      if (size > DOC_BYTES) break;
    }
    return {
      text: pages.join('\n\n'),
      pages: doc.numPages,
      read: pages.length,
      ratio: first.height / first.width,
    };
  });

/** A PDF's first `max` pages as JPEG pictures, `long` px on their long
    side: { files, of, tallest } with the number of pages it has and the
    tallest page's height over its width. A PDF without text (a scan, or
    slides saved as pictures) adds these instead, and a kept PDF its first
    page as its cover (PDF_COVER). */
export const pdfPages = (file, { max = 10, long = 2000 } = {}) =>
  withPdf(file, async (doc) => {
    const base = file.name.replace(/\.pdf$/i, '');
    const files = [];
    let tallest = 0;
    for (let i = 1; i <= Math.min(doc.numPages, max); i++) {
      const page = await doc.getPage(i);
      const { width, height } = page.getViewport({ scale: 1 });
      tallest = Math.max(tallest, height / width);
      const canvas = document.createElement('canvas');
      await drawPage(page, canvas, (long * width) / Math.max(width, height));
      const blob = await new Promise((done) =>
        canvas.toBlob(done, 'image/jpeg', 0.9),
      );
      page.cleanup();
      canvas.width = canvas.height = 0;
      if (blob)
        files.push(
          new File([blob], `${base} page ${i}.jpg`, { type: 'image/jpeg' }),
        );
    }
    return { files, of: doc.numPages, tallest };
  });

/** The readable text of an HTML page, its title first. */
export function htmlText(source) {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  doc
    .querySelectorAll('script,style,noscript,template,svg')
    .forEach((n) => n.remove());
  // Parsed documents have no layout, so add the line breaks blocks would render.
  doc
    .querySelectorAll(
      'p,div,br,li,tr,h1,h2,h3,h4,h5,h6,section,article,header,footer,blockquote,pre,td,th',
    )
    .forEach((n) => n.append('\n'));
  const title = doc.title ? doc.title + '\n\n' : '';
  return title + (doc.body?.textContent || '');
}

/** Reads a dropped document into { name, mime, size, text }, within the
    limits of the account's `plan` (a file larger than its files may be is
    refused, as any upload is), its text whole. A PDF's text is its first
    pages': `cut` says how many were read ({ pages, read }) when that isn't
    all of them, for the canvas to tell. */
export async function readDoc(file, plan) {
  const why = tooBig(file, plan);
  if (why) throw new Error(why);
  let text, pages, ratio, read;
  if (isPdf(file)) ({ text, pages, ratio, read } = await pdfText(file));
  else {
    const raw = await file.text();
    text =
      /html?$/i.test(file.name) || file.type === 'text/html'
        ? htmlText(raw)
        : raw;
    // Pen artboards may contain only graphical layers. Keep the HTML page
    // and use its filename for the document node's text reference.
    if (!text.trim() && isHtml(file) && raw.includes('data-pen-id="'))
      text = file.name;
  }
  // Markdown keeps its spacing: indentation carries code blocks and nested
  // lists.
  text = /\.(md|markdown|mdx)$/i.test(file.name)
    ? text
        .replace(/\r/g, '')
        .replace(/\n{4,}/g, '\n\n\n')
        .trim()
    : tidy(text);
  if (!text)
    throw Object.assign(new Error(`No readable text found in ${file.name}.`), {
      noText: true,
      pages,
      ratio,
    });
  const cut = pages && read < pages ? { pages, read } : null;
  return {
    name: file.name.slice(0, 120),
    mime: file.type || (isPdf(file) ? 'application/pdf' : 'text/plain'),
    // A page's or PDF's file, else its text.
    size:
      isPdf(file) || isHtml(file)
        ? file.size
        : new TextEncoder().encode(text).length,
    text,
    // A PDF's pages, and its first page's shape (for placing it, not kept).
    ...(pages ? { pages, ratio } : {}),
    ...(cut ? { cut } : {}),
  };
}

/** What a drop says of document `doc` (readDoc) when not all of a PDF's
    text was read, or ''. */
export function cutWords(doc) {
  const c = doc?.cut;
  return c?.read
    ? `${doc.name}: kept the text of its first ${c.read.toLocaleString('en-US')} of ${c.pages.toLocaleString('en-US')} pages.`
    : '';
}

/** PDF `asset` from the library read as a document (readDoc), to show as
    a document node that keeps it as `pdfId`: with no text when it has none
    or can't be read. */
export async function readPdfAsset(asset) {
  const doc = {
    name: (asset.name || 'PDF').slice(0, 120),
    mime: 'application/pdf',
    size: asset.size_bytes || 0,
    text: '',
  };
  try {
    const r = await fetch(asset.url);
    if (!r.ok) return doc;
    const file = new File([await r.blob()], doc.name, { type: doc.mime });
    return { ...(await readDoc(file)), size: doc.size };
  } catch (e) {
    return e.noText ? { ...doc, pages: e.pages, ratio: e.ratio } : doc;
  }
}

/** The documents a Code node reads whole, beside its prompt (the run's
    context): a brief, a story's script and its skill, each in its own tag,
    within `max` characters. A Figma file's says so (server/code.js
    contextText). */
export function docsText(docs, max) {
  let out = 'The documents connected to this node:';
  for (const d of docs) {
    const open = `\n\n<document name="${String(d.name).replace(/"/g, '”')}"${d.figma ? ' from="figma"' : ''}>\n`;
    const room = max - out.length - open.length - 13;
    if (room < 200) break;
    const text = String(d.text || '');
    out +=
      open +
      (text.length > room ? text.slice(0, room - 1) + '…' : text) +
      '\n</document>';
  }
  return out;
}

/** Joins prompt text and document excerpts within the model's prompt limit. */
export function composePrompt(prompt, docs = [], max = 4000) {
  let out = prompt.trim();
  for (const d of docs) {
    const room = max - 10 - out.length - d.name.length - 16;
    if (room < 200) break;
    const excerpt =
      d.text.length > room ? d.text.slice(0, room - 1) + '…' : d.text;
    out += `\n\nReference (${d.name}):\n${excerpt}`;
  }
  return out.slice(0, max);
}
