import { isText, nameOf } from './designDoc.js';
import { layerPath } from './layerPath.js';

/* Find in the Design tab (⌘F): words on a page, a picture's alt text and
   layers by the name Layers shows, in the order of the page; and those
   words replaced. Everything goes through a document's elements, so a page
   open in the editor (its own document, stamped with ids) and another read
   from its file (by its place on the page) are searched alike. */

const ID = 'data-fil-id';
// What isn't on the page to read.
const UNSEEN = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'head',
  'title',
  'meta',
  'link',
]);
const SVGNS = 'http://www.w3.org/2000/svg';
const AROUND = 34;

/** What's searched for, as a pattern: `query` as written, a space matching
    any run of white space (a page's words often wrap across lines in its
    file). Null for an empty query. */
export function searchOf(query, { matchCase = false } = {}) {
  const words = String(query ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return null;
  const src = words
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\s+');
  return new RegExp(src, matchCase ? 'g' : 'gi');
}

const countIn = (text, search) => (text.match(search) || []).length;

/** `text`'s first match with some of what's around it, for a row. */
export function snippet(text, search) {
  const flat = text.replace(/\s+/g, ' ');
  // (The pattern's spaces match the one space left.)
  const m = new RegExp(search.source, search.flags.replace('g', '')).exec(flat);
  if (!m) return { before: '', match: flat.slice(0, AROUND * 2), after: '' };
  const start = Math.max(0, m.index - AROUND);
  const end = Math.min(flat.length, m.index + m[0].length + AROUND);
  return {
    before: (start > 0 ? '…' : '') + flat.slice(start, m.index).trimStart(),
    match: m[0],
    after:
      flat.slice(m.index + m[0].length, end).trimEnd() +
      (end < flat.length ? '…' : ''),
  };
}

// The words an element holds itself: not those of the elements inside it,
// which are layers of their own.
const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3);

/** Whether `el` is a layer to look in. */
function shown(el) {
  const tag = el.localName?.toLowerCase();
  if (UNSEEN.has(tag)) return false;
  // Inside a drawing only its words are words.
  if (
    el.namespaceURI === SVGNS &&
    tag !== 'svg' &&
    tag !== 'text' &&
    tag !== 'tspan' &&
    tag !== 'textpath'
  )
    return false;
  return true;
}

/** Every layer under `root` (a page's body) `search` finds, in the order of
    the page: { id, path, kind ('text', 'alt' or 'name'), name, before, match,
    after, count }. An element whose words match isn't also listed for its
    name. In a design system (`mains`) only its components count: the rest is
    its own labels and samples. */
export function findOnPage(root, search, { mains = false } = {}) {
  if (!root || !search) return [];
  const out = [];
  // Build each path as we descend. Reconstructing it per result copies
  // all siblings once for every match on a large, flat artboard.
  const path = [];
  const exactId = search.source.startsWith('#')
    ? new RegExp('^(?:' + search.source + ')$', search.ignoreCase ? 'i' : '')
    : null;
  const walk = (el) => {
    let index = 0;
    for (const c of el.children) {
      const current = index++;
      if (!shown(c) || (mains && c.hasAttribute('data-fil-label'))) continue;
      path.push(current);
      visit(c);
      walk(c);
      path.pop();
    }
  };
  const row = (el, kind, text) => ({
    id: el.getAttribute(ID) || null,
    path: path.join('.'),
    kind,
    name: nameOf(el),
    count: countIn(text.replace(/\s+/g, ' '), search),
    ...snippet(text, search),
  });
  const visit = (el) => {
    const tag = el.localName.toLowerCase();
    const words = ownText(el)
      .map((n) => n.data)
      .filter((t) => countIn(t, search))
      .join(' ');
    if (words) return void out.push(row(el, 'text', words));
    const alt = tag === 'img' ? el.getAttribute('alt') : null;
    if (alt && countIn(alt, search)) return void out.push(row(el, 'alt', alt));
    // A name of its own or what Layers calls it, but not its words or alt
    // over again.
    const said =
      !el.hasAttribute('data-name') &&
      (tag === 'img' || tag === 'text' || isText(el));
    if (!said) {
      const name = nameOf(el);
      if (countIn(name, search)) return void out.push(row(el, 'name', name));
    }
    // "#<id>" can locate imported as well as native layers. Like names,
    // identifiers are navigation-only and cannot be changed by Replace.
    if (exactId)
      for (const attr of ['data-pen-id', ID]) {
        const id = el.getAttribute(attr);
        if (id && exactId.test('#' + id))
          return void out.push(row(el, 'name', '#' + id));
      }
  };
  if (mains) {
    for (const main of root.querySelectorAll('[data-fil-main]')) {
      path.push(layerPath(main, root));
      walk(main);
      path.pop();
    }
  } else walk(root);
  return out;
}

/** The change that replaces what `search` finds in `el` with `to` (its own
    words, or its alt text), as a Design op; null when there's nothing to
    change. A name isn't changed. Inline elements inside it are kept. */
export function replaceOp(el, search, to) {
  const id = el?.getAttribute?.(ID);
  if (!id) return null;
  const put = () => to;
  if (ownText(el).some((n) => countIn(n.data, search))) {
    const copy = el.cloneNode(true);
    for (const n of ownText(copy)) n.data = n.data.replace(search, put);
    return { t: 'html', id, h: copy.innerHTML };
  }
  if (el.localName.toLowerCase() === 'img') {
    const alt = el.getAttribute('alt');
    if (alt && countIn(alt, search))
      return { t: 'attr', id, n: 'alt', v: alt.replace(search, put) };
  }
  return null;
}

/** The changes that replace everything `search` finds under `root`, and how
    many places (each match) they change. */
export function replaceAllOps(root, search, to, opts) {
  const ops = [];
  let count = 0;
  let byId;
  for (const hit of findOnPage(root, search, opts)) {
    if (hit.kind === 'name' || !hit.id) continue;
    if (!byId) {
      byId = new Map();
      for (const el of root.querySelectorAll('[data-fil-id]')) {
        const id = el.getAttribute(ID);
        if (!byId.has(id)) byId.set(id, el);
      }
    }
    const el = byId.get(hit.id);
    const op = el && replaceOp(el, search, to);
    if (!op) continue;
    ops.push(op);
    count += hit.count;
  }
  return { ops, count };
}

/** How many matches can be replaced in `hits`: a layer's name isn't. */
export const replaceable = (hits) =>
  hits.reduce((n, h) => n + (h.kind === 'name' ? 0 : h.count), 0);
