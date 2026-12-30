/* Components in the Design tab: a main component lives in its design
   system's file (designSystem.js); a page holds instances of it, copies of
   its markup:
   - the instance's root has class fc-<key>, data-fil-component="<key>" and
     data-fil-ch, the hash of the main it was copied from (componentHash)
   - the text and pictures that change from use to use have
     data-fil-part="p1", "p2"…; one changed in this instance is marked
     with what changed, data-fil-o="text style:color src", and keeps those
     changes when the instance is updated from its main (a style property
     by itself, so the main's other changes still reach it)
   - an instance's structure is the main's: layers inside it can be
     restyled and retyped, not added, removed or moved (as in Figma)
   The components' CSS is in the page's <style data-fil-components>, one
   chunk per component, /*fil:<key>@<hash>*\/ first.
   - a main may have variants (data-fil-variant="Featured" on a whole copy
     of it, beside it in its cell); an instance shows one with the same
     attribute on its root, and keeps it through updates. A variant named
     Hover is the main's hover state: what it changes shows, as :hover
     CSS on fc-<key>, while the pointer is over any instance
   - a layer of a main may be a property (data-fil-prop="text:Title"):
     its text, picture, link or whether it shows, set on each instance from
     the inspector as one of its own changes
   These work on the Design tab's inert document (designDoc.js). */
import {
  asVariant,
  componentHash,
  componentsOf,
  cssToTokens,
  fontFaces,
  fontLinks,
  isStateVariant,
  renamesOf,
  stateOf,
  tokensOf,
  tokensToCss,
} from '../designSystem.js';
import { ID, openDoc, serialize } from './designDoc.js';
import { parseSheet, buildSheet } from './cssValues.js';
import {
  declsOfStyle,
  moveVars,
  pageTokensOf,
  setStyleDecl,
  styleDecl,
  tokenMoves,
} from './pageTokens.js';
import { statesRule } from '../interactions.js';

export const COMPONENT = 'data-fil-component';
export const PART = 'data-fil-part';
export const OVERRIDE = 'data-fil-o';
export const CHASH = 'data-fil-ch';

export const MAIN = 'data-fil-main';
export const VARIANT = 'data-fil-variant';
export const PROP = 'data-fil-prop';

/** The instance `el` is in (its root), or null. A main component (in its
    system's file) isn't an instance: it's edited freely. */
export const instanceOf = (el) => {
  const root = el?.closest?.(`[${COMPONENT}]`) || null;
  return root && !root.closest(`[${MAIN}]`) ? root : null;
};
/** The main component `el` is in (its cell's root), or null. */
export const mainOf = (el) =>
  el?.closest?.(`[${MAIN}]`)?.querySelector(`[${COMPONENT}]`) || null;
/** Whether `el` is inside an instance but not its root: its structure is
    the main's. */
export const insideInstance = (el) => {
  const root = instanceOf(el);
  return !!root && root !== el;
};

/** Whether `e` is in an instance nested inside `root` (or is one): its
    parts and changes are that instance's, not root's. */
export function nestedIn(root, e) {
  for (let a = e; a && a !== root; a = a.parentElement)
    if (a.hasAttribute?.(COMPONENT)) return true;
  return false;
}

/** The overrides marked on `el` (text, style, src…). */
export const overridesOf = (el) =>
  new Set(
    String(el?.getAttribute?.(OVERRIDE) || '')
      .split(/\s+/)
      .filter(Boolean),
  );
/** Ops (ops.js) marking `kinds` as overridden on `el`, an element inside an
    instance or its root, when they aren't already. */
export function overrideOps(el, kinds) {
  if (!el || !instanceOf(el)) return [];
  const have = overridesOf(el);
  const add = kinds.filter((k) => !have.has(k));
  if (!add.length) return [];
  return [
    {
      t: 'attr',
      id: el.getAttribute(ID),
      n: OVERRIDE,
      v: [...have, ...add].join(' '),
    },
  ];
}
/** What kind of override an op makes, if any: a style property is its
    own (style:color). */
export function overrideKind(op) {
  if (op.t === 'style') return op.p ? `style:${op.p}` : 'style';
  if (op.t === 'sheet') return 'style';
  if (op.t === 'html') return 'text';
  if (op.t === 'attr') {
    if ([OVERRIDE, CHASH, ID, VARIANT, PROP].includes(op.n)) return null;
    if (op.n === 'hidden') return 'hidden';
    if (['src', 'srcset', 'alt', 'href'].includes(op.n)) return 'src';
    // A breakpoint class (its rules are in the page's design stylesheet).
    if (op.n === 'class' && /(^|\s)fd-[a-z0-9]+(\s|$)/.test(op.v || ''))
      return 'bp';
    if (op.n === 'class' || op.n === 'style') return 'style';
    if (op.n === 'data-name') return null;
    // (Whether this use of it is disabled is a setting, kept by syncedMarkup.)
    if (op.n === 'aria-disabled' || op.n === 'disabled') return null;
    return 'attr';
  }
  return null;
}
/** Whether an op changes an instance's structure (refused inside one). */
export const structural = (op) =>
  ['insert', 'remove', 'move', 'replace', 'wrap', 'unwrap'].includes(op.t);

/** A system's main components ({key, name, markup, css, variants}), each
    with the breakpoint edits made to it in the system's Design tab (its
    design stylesheet's rules for its fd- classes) added to its CSS, so they
    reach its instances too, and its hover state's CSS. One with variants
    has a hash of them all (mainHash), so changing any updates its
    instances. */
export function mainsOf(text) {
  return bakedMainsOf(text).map((m) => {
    let { markup, css } = m;
    const variants = m.variants || [];
    const states = variants
      .filter((v) => isStateVariant(v.name))
      .map((v) => ({ state: stateOf(v.name), markup: v.markup }));
    const hc = states.length ? stateCss(m.key, markup, states) : '';
    if (hc) css = css + '\n' + hc;
    if (!variants.length) return { ...m, markup, css };
    // Its states (what a click switches it between, interactions.js) come
    // from its variants, so they don't change its hash: a page takes them
    // with its next update, or when a click there first switches it.
    const hash = componentHash(
      markup + variants.map((v) => `\u0001${v.name}\u0002${v.markup}`).join(''),
      css,
    );
    const sc = statesRule(m.key, statesTable(markup, pickable({ variants })));
    return { ...m, markup, css: sc ? css + '\n' + sc : css, variants, hash };
  });
}
/** A system's main components as its file holds them ({key, name, markup,
    css, variants}), each with the breakpoint edits made to it in the
    system's Design tab in its CSS: what another site takes when it brings
    one in from a library (libraries.js). mainsOf adds what its states make
    of it. */
export function bakedMainsOf(text) {
  const s = String(text || '');
  // A main whose layers were deleted isn't one any more.
  const list = componentsOf(s).filter((m) =>
    new RegExp(`\\b${COMPONENT}=`).test(m.markup),
  );
  const sheet =
    /<style\b[^>]*\bdata-fil-design\b[^>]*>([\s\S]*?)<\/style>/i.exec(s)?.[1];
  const model = sheet ? parseSheet(sheet) : null;
  return list.map((m) => {
    let { markup, css } = m;
    let variants = m.variants || [];
    const all = [markup, ...variants.map((v) => v.markup)].join('\n');
    const own = new Set(
      [...all.matchAll(/(?<![\w-])fd-[a-z0-9]+\b/g)].map((x) => x[0]),
    );
    if (model && own.size) {
      const sub = Object.fromEntries(
        Object.entries(model).map(([part, rules]) => [
          part,
          Object.fromEntries(Object.entries(rules).filter(([c]) => own.has(c))),
        ]),
      );
      const extra = buildSheet(sub).trim();
      // Its breakpoint classes become the component's own (fcd-), so a
      // breakpoint edit on one instance gets a class of its own, not theirs.
      const rename = (t) => t.replace(/(?<![\w-])fd-([a-z0-9]+)\b/g, 'fcd-$1');
      markup = rename(markup);
      variants = variants.map((v) => ({ ...v, markup: rename(v.markup) }));
      css = rename(extra ? css + '\n' + extra : css);
    }
    return { ...m, markup, css, ...(m.variants ? { variants } : {}) };
  });
}

/** What each of `variants` changes from `markup` (a main's), layer by
    layer, for a click to switch an instance between them: { n: [names],
    s: [[path, property, [the main's value, then each variant's]]] }, or
    null when they change no style. A value is null where that one has
    none; `[hidden]` is the hidden attribute (1 or 0). Layers a variant
    doesn't have keep the main's. */
export function statesTable(markup, variants) {
  const a = fragment(markup);
  const list = (variants || []).map((v) => ({
    name: v.name,
    el: fragment(v.markup),
  }));
  if (!a || !list.length) return null;
  const rows = [];
  const walk = (x, ys, path) => {
    const dx = declsOfStyle(x.getAttribute('style') || '');
    const dys = ys.map((y) =>
      y ? declsOfStyle(y.getAttribute('style') || '') : null,
    );
    const props = new Set([
      ...Object.keys(dx),
      ...dys.flatMap((dy) => (dy ? Object.keys(dy) : [])),
    ]);
    for (const p of props) {
      if (p.startsWith('--fd-')) continue;
      const vals = [
        dx[p] ?? null,
        ...dys.map((dy) => (dy ? (dy[p] ?? null) : (dx[p] ?? null))),
      ];
      if (
        vals.every((v) => v === vals[0]) ||
        vals.some((v) => v != null && !safeDecl(p, v))
      )
        continue;
      rows.push([path, p, vals]);
    }
    const hx = x.hasAttribute('hidden') ? 1 : 0;
    const hs = [
      hx,
      ...ys.map((y) => (y ? (y.hasAttribute('hidden') ? 1 : 0) : hx)),
    ];
    if (hs.some((h) => h !== hx)) rows.push([path, '[hidden]', hs]);
    [...x.children].forEach((k, i) =>
      walk(
        k,
        ys.map((y) => y?.children[i] || null),
        path ? `${path}.${i}` : String(i),
      ),
    );
  };
  walk(
    a,
    list.map((v) => v.el),
    '',
  );
  return rows.length ? { n: list.map((v) => v.name), s: rows } : null;
}

/** A main's hash: what its instances carry (data-fil-ch) to know it's
    changed. */
export const mainHash = (m) => m.hash || componentHash(m.markup, m.css);

/** The variants an instance can show (its states aren't). */
export const pickable = (m) =>
  (m?.variants || []).filter((v) => !isStateVariant(v.name));
/** Main `m`'s markup as variant `name` (its own markup for none, or for
    one it doesn't have). */
export function variantMarkup(m, name) {
  const v =
    name &&
    pickable(m).find(
      (x) => x.name.toLowerCase() === String(name).toLowerCase(),
    );
  // (Its old names stay in the system: pages carry the one it has now.)
  return (v ? asVariant(v.markup, v.name) : asVariant(m.markup, null)).replace(
    /^(<[a-z][\w-]*\b[^>]*?)\s+data-fil-aka=(?:"[^"]*"|'[^']*')/i,
    '$1',
  );
}
/** The names variant markup `markup` had before (data-fil-aka, "|"
    between them, written when it's renamed). */
const akaOf = (markup) =>
  (
    /^<[a-z][\w-]*\b[^>]*?\sdata-fil-aka="([^"]*)"/i.exec(
      String(markup || '').trim(),
    )?.[1] || ''
  )
    .split('|')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
/** The variant instance `inst` shows: its name as main `m` has it (or had
    it, before it was renamed), or null for the main itself. */
export function variantOf(inst, m) {
  const want = inst?.getAttribute?.(VARIANT)?.toLowerCase();
  if (!want) return null;
  const vs = pickable(m);
  return (
    (
      vs.find((x) => x.name.toLowerCase() === want) ||
      vs.find((x) => akaOf(x.markup).includes(want))
    )?.name || null
  );
}

// A document of our own to read markup in: inert, so nothing in it loads
// or runs (not the page's).
let inert = null;
const inertDoc = () =>
  (inert ||=
    typeof document !== 'undefined' && document.implementation
      ? document.implementation.createHTMLDocument('')
      : typeof DOMParser !== 'undefined'
        ? new DOMParser().parseFromString(
            '<!doctype html><html><head></head><body></body></html>',
            'text/html',
          )
        : null);
/** An element made from `html`, in `doc` (an inert document; else one of
    our own), or null. */
function fragment(html, doc) {
  const d = doc || inertDoc();
  if (!d) return null;
  const box = d.createElement('div');
  box.innerHTML = String(html || '').trim();
  return box.firstElementChild;
}
// A declaration that may be written into a rule.
const safeDecl = (p, v) => /^-?[a-z][\w-]*$/i.test(p) && !/[{}<>]|\/\*/.test(v);
/** The hover state's CSS: what variant Hover's layers have that the main's
    don't (their own styles, layer by layer), as :hover rules on fc-<key>
    that win over each instance's own, eased in. */
export function hoverCss(key, markup, hover) {
  const a = fragment(markup),
    b = fragment(hover);
  if (!a || !b) return '';
  const rules = [];
  const walk = (x, y, path) => {
    const dx = declsOfStyle(x.getAttribute('style') || ''),
      dy = declsOfStyle(y.getAttribute('style') || '');
    const diff = Object.entries(dy).filter(
      ([p, v]) => dx[p] !== v && safeDecl(p, v),
    );
    if (diff.length) rules.push([path, diff]);
    const kx = [...x.children],
      ky = [...y.children];
    for (let i = 0; i < Math.min(kx.length, ky.length); i++)
      walk(kx[i], ky[i], `${path} > :nth-child(${i + 1})`);
  };
  walk(a, b, '');
  if (!rules.length) return '';
  const k = `.fc-${key}`;
  return (
    '/*fil:hover*/\n' +
    rules
      .map(
        ([path, diff]) =>
          `:where(${k}${path}) { transition: ${diff.map(([p]) => `${p} 0.2s ease`).join(', ')}; }\n` +
          `${k}:hover${path} { ${diff.map(([p, v]) => `${p}: ${v} !important;`).join(' ')} }`,
      )
      .join('\n')
  );
}

// What puts an instance in each state, the later winning over the earlier
// (a disabled one is neither pointed at nor pressed).
const ENABLED = ':not(:disabled):not([aria-disabled="true"])';
const STATE_AT = {
  hover: (k) => `${k}:hover${ENABLED}`,
  focus: (k) => `:is(${k}:focus-visible, ${k}:has(:focus-visible))`,
  pressed: (k) => `${k}:active${ENABLED}`,
  disabled: (k) => `${k}:is(:disabled, [aria-disabled="true"])`,
};
/** The CSS for main `key`'s states (`states`: [{ state, markup }], each a
    variant of `markup`): what each changes, layer by layer, while an
    instance is in it, every change eased in and out (unless reduced
    motion is asked for). A hover state alone keeps hoverCss's CSS, so
    the mains made before states are unchanged. */
export function stateCss(key, markup, states) {
  if (states.length === 1 && states[0].state === 'hover')
    return hoverCss(key, markup, states[0].markup);
  const a = fragment(markup);
  if (!a) return '';
  const k = `.fc-${key}`;
  const moving = new Map();
  const rules = [];
  for (const state of Object.keys(STATE_AT)) {
    const b = fragment(states.find((s) => s.state === state)?.markup || '');
    if (!b) continue;
    const walk = (x, y, path) => {
      const dx = declsOfStyle(x.getAttribute('style') || ''),
        dy = declsOfStyle(y.getAttribute('style') || '');
      const diff = Object.entries(dy).filter(
        ([p, v]) => dx[p] !== v && safeDecl(p, v),
      );
      if (diff.length) {
        rules.push(
          `${STATE_AT[state](k)}${path} { ${diff.map(([p, v]) => `${p}: ${v} !important;`).join(' ')} }`,
        );
        const set = moving.get(path) || new Set();
        diff.forEach(([p]) => set.add(p));
        moving.set(path, set);
      }
      const kx = [...x.children],
        ky = [...y.children];
      for (let i = 0; i < Math.min(kx.length, ky.length); i++)
        walk(kx[i], ky[i], `${path} > :nth-child(${i + 1})`);
    };
    walk(a, b, '');
  }
  if (!rules.length) return '';
  const ease = [...moving].map(
    ([path, set]) =>
      `  :where(${k}${path}) { transition: ${[...set].map((p) => `${p} 0.2s cubic-bezier(0.2, 0, 0, 1)`).join(', ')}; }`,
  );
  return `/*fil:states-css*/
@media (prefers-reduced-motion: no-preference) {
${ease.join('\n')}
}
${rules.join('\n')}`;
}

/** Markup for a new instance of `main` ({key, markup, css}), as its
    variant `variant` when it has it. */
export function instanceMarkup(main, variant = null) {
  return variantMarkup(main, variant).replace(
    /^(\s*<[a-z][\w-]*\b)/i,
    `$1 ${CHASH}="${mainHash(main)}"`,
  );
}

/** The page's components block text, for `mains` (the components it uses). */
export const componentsCss = (mains) =>
  mains.map((m) => `/*fil:${m.key}@${mainHash(m)}*/\n${m.css}`).join('\n\n');
/** The components a page's block holds: key → hash. */
export function blockKeys(css) {
  const out = new Map();
  for (const m of String(css || '').matchAll(
    /\/\*fil:([\w-]+)@([0-9a-z]+)\*\//g,
  ))
    out.set(m[1], m[2]);
  return out;
}
/** A components block with `mains`' CSS in it: theirs replaced, the
    others' kept, in the order they came. */
export function withChunks(css, mains) {
  const chunks = new Map();
  const s = String(css || '');
  const heads = [...s.matchAll(/\/\*fil:([\w-]+)@([0-9a-z]+)\*\//g)];
  heads.forEach((m, i) =>
    chunks.set(
      m[1],
      s
        .slice(m.index, i + 1 < heads.length ? heads[i + 1].index : s.length)
        .trim(),
    ),
  );
  for (const m of mains)
    chunks.set(m.key, `/*fil:${m.key}@${mainHash(m)}*/\n${m.css}`);
  return [...chunks.values()].join('\n\n');
}

/** The instances in `doc` (the inert document), with their component key
    and hash. */
export const instancesIn = (root) =>
  [...root.querySelectorAll(`[${COMPONENT}]`)].map((el) => ({
    el,
    id: el.getAttribute(ID),
    key: el.getAttribute(COMPONENT),
    hash: el.getAttribute(CHASH) || '',
  }));

/** Instances whose main has changed since they were copied (or whose main
    is gone), by key: {key, name, count, gone}. */
export function outdated(root, mains) {
  const by = new Map(mains.map((m) => [m.key, m]));
  const out = new Map();
  for (const i of instancesIn(root)) {
    const m = by.get(i.key);
    const now = m ? mainHash(m) : null;
    if (m && now === i.hash) continue;
    const o = out.get(i.key) || {
      key: i.key,
      name: m?.name || i.key,
      count: 0,
      gone: !m,
    };
    o.count++;
    out.set(i.key, o);
  }
  return [...out.values()];
}

/** An instance's new markup from its main: the main's, with this
    instance's overridden parts kept (their text, style and picture) and
    its root's own attributes kept (id, its breakpoint class, its inline
    style when marked). `doc` makes elements. Returns {html, lost}: lost
    lists overridden parts the main no longer has. */
export function syncedMarkup(doc, instance, main, by = null, used = null) {
  const box = doc.createElement('div');
  // As the variant it shows (the main itself when that's gone).
  box.innerHTML = instanceMarkup(main, variantOf(instance, main)).trim();
  const next = box.firstElementChild;
  if (!next) return { html: instance.outerHTML, lost: [] };
  const lost = [];
  // Every layer with changes of its own, a part or not (a drawing of its
  // own, an icon's colour): in its place in the main.
  for (const old of ownLayers(instance)) {
    const kinds = overridesOf(old);
    const to = twinIn(next, instance, old);
    if (!to || to === next) {
      lost.push(old.getAttribute(PART) || old.localName);
      continue;
    }
    carry(old, to, kinds);
    to.setAttribute(OVERRIDE, [...kinds].join(' '));
  }
  // The root: what this use of it has of its own.
  const rootKinds = overridesOf(instance);
  if (rootKinds.size) {
    carry(instance, next, rootKinds);
    next.setAttribute(OVERRIDE, [...rootKinds].join(' '));
  }
  // Its own name, and its place in a list of the site's data (and the
  // values that list's filters read).
  // (Whether this use of it is disabled is its own too.)
  for (const n of [
    'id',
    'data-name',
    'data-fil-i',
    'data-fil-v',
    'aria-disabled',
    'disabled',
  ])
    if (instance.hasAttribute(n))
      next.setAttribute(n, instance.getAttribute(n));
  const own = [...instance.classList].filter((c) => /^fd-[a-z0-9]+$/.test(c));
  if (own.length)
    next.setAttribute('class', [...next.classList, ...own].join(' '));
  // The replacement of a parent detaches its old descendants. Reconcile
  // imported children here while their original overrides are still available.
  if (instance.hasAttribute('data-pen-ref')) {
    for (const name of ['data-pen-ref', 'data-pen-id', 'data-pen-scope'])
      if (instance.hasAttribute(name))
        next.setAttribute(name, instance.getAttribute(name));
    const childrenOf = (root) =>
      [...root.querySelectorAll('[data-pen-ref][data-fil-component]')].filter(
        (e) => e.parentElement.closest('[data-fil-component]') === root,
      );
    const before = childrenOf(instance);
    for (const target of childrenOf(next)) {
      const index = before.findIndex(
        (e) =>
          e.getAttribute('data-pen-id') ===
            target.getAttribute('data-pen-id') &&
          e.getAttribute(COMPONENT) === target.getAttribute(COMPONENT),
      );
      if (index < 0) continue;
      const [old] = before.splice(index, 1);
      const child = by?.get(old.getAttribute(COMPONENT));
      if (!child || mainHash(child) === old.getAttribute(CHASH)) {
        target.replaceWith(old.cloneNode(true));
        continue;
      }
      const result = syncedMarkup(doc, old, child, by, used);
      const slot = doc.createElement('div');
      slot.innerHTML = result.html;
      if (slot.firstElementChild) {
        target.replaceWith(slot.firstElementChild);
        used?.add(child);
        lost.push(...result.lost);
      }
    }
  }
  for (const e of [next, ...next.querySelectorAll('*')]) e.removeAttribute(ID);
  return { html: next.outerHTML, lost };
}
/** A component's parts (its root among them when it's one), by name: not
    those of an instance nested in it, though a part may be an instance
    itself (a card's button). */
const partsOf = (root) =>
  new Map(
    [
      ...root.querySelectorAll(`[${PART}]`),
      ...(root.hasAttribute(PART) ? [root] : []),
    ]
      .filter((e) => e === root || !nestedIn(root, e.parentElement))
      .map((e) => [e.getAttribute(PART), e]),
  );
/** `el`'s place in `root`: the child indexes down to it. */
const pathOf = (root, el) => {
  const path = [];
  for (let a = el; a && a !== root; a = a.parentElement)
    path.unshift([...a.parentElement.children].indexOf(a));
  return path;
};
/** Where layer `el` of instance `inst` is in `root`, other markup of its
    component (its main, as a variant): `root` for the instance itself, the
    same part for a part, else the same place. Null when it has none. */
function twinIn(root, inst, el) {
  if (el === inst) return root;
  const part = el.getAttribute(PART);
  if (part && !nestedIn(inst, el.parentElement))
    return partsOf(root).get(part) || null;
  let at = root;
  for (const i of pathOf(inst, el)) at = at?.children[i];
  return at || null;
}
/** The layers of instance `inst` (not its root) with changes of their own,
    in order: not those inside one whose contents are its own, which go
    with it. */
function ownLayers(inst) {
  const out = [];
  for (const e of inst.querySelectorAll(`[${OVERRIDE}]`)) {
    if (out.some((o) => o.contains(e) && overridesOf(o).has('text'))) continue;
    out.push(e);
  }
  return out;
}
/** An overridden layer's changes, from `from` to `to`. */
function carry(from, to, kinds) {
  if (kinds.has('hidden')) {
    if (from.hasAttribute('hidden')) to.setAttribute('hidden', '');
    else to.removeAttribute('hidden');
  }
  // (Copied, not written out and read again: the server's DOM writes a
  // drawing's shapes self-closed and can't read them back inside an <svg>.)
  if (kinds.has('text'))
    to.replaceChildren(
      ...[...from.childNodes].map((n) => to.ownerDocument.importNode(n, true)),
    );
  if (kinds.has('style')) {
    if (from.hasAttribute('style'))
      to.setAttribute('style', from.getAttribute('style'));
    else to.removeAttribute('style');
    const own = [...from.classList].filter((c) => /^fd-[a-z0-9]+$/.test(c));
    if (own.length)
      to.setAttribute(
        'class',
        [...new Set([...to.classList, ...own])].join(' '),
      );
  } else {
    if (kinds.has('bp')) {
      // Its breakpoint class, whose rules are in the page's design sheet.
      const own = [...from.classList].filter((c) => /^fd-[a-z0-9]+$/.test(c));
      if (own.length)
        to.setAttribute(
          'class',
          [...new Set([...to.classList, ...own])].join(' '),
        );
    }
    for (const k of kinds) {
      // One property: this use's value of it, the main's for the rest.
      // (Written as text, so the browser and the server write the same.)
      const p = /^style:(.+)$/.exec(k)?.[1];
      if (!p) continue;
      const next = setStyleDecl(
        to.getAttribute('style'),
        p,
        styleDecl(from.getAttribute('style'), p),
      );
      if (next) to.setAttribute('style', next);
      else to.removeAttribute('style');
    }
  }
  if (kinds.has('src'))
    for (const n of ['src', 'srcset', 'alt', 'href'])
      if (from.hasAttribute(n)) to.setAttribute(n, from.getAttribute(n));
  if (kinds.has('attr'))
    for (const a of from.attributes)
      if (
        !/^(class|style|src|srcset|alt|href|id|hidden|data-fil-(?!click$|overlay$))/.test(
          a.name,
        )
      )
        to.setAttribute(a.name, a.value);
}

/* ---------- what an instance has of its own, read from it ---------- */

// Attributes that are the studio's or the page's, not a use's own change
// (what a click on it does, and whether it's an overlay, are).
const PLACE_ATTRS =
  /^(class|id|style|hidden|src|srcset|alt|href|data-fil-(?!click$|overlay$)|data-name$|aria-current$)/;
const ws = (s) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim();
/** A layer's contents in short: its elements' tags and its words. */
const contentsSig = (el) =>
  [...el.childNodes]
    .map((n) =>
      n.nodeType === 1
        ? '<' + n.localName
        : n.nodeType === 3
          ? ws(n.textContent)
          : '',
    )
    .filter(Boolean)
    .join('\u0001');
/** Whether `a` and `b` are the same markup, however it's spaced and its
    attributes ordered (a drawing's shapes). */
function sameTree(a, b) {
  if (a.localName !== b.localName) return false;
  const names = new Set(
    [...a.getAttributeNames(), ...b.getAttributeNames()].filter(
      (n) => !/^data-fil-(id|o)$/.test(n),
    ),
  );
  for (const n of names)
    if (
      n === 'style'
        ? JSON.stringify(declsOfStyle(a.getAttribute(n) || '')) !==
          JSON.stringify(declsOfStyle(b.getAttribute(n) || ''))
        : ws(a.getAttribute(n)) !== ws(b.getAttribute(n))
    )
      return false;
  if (contentsSig(a) !== contentsSig(b)) return false;
  const ka = [...a.children],
    kb = [...b.children];
  return ka.every((k, i) => sameTree(k, kb[i]));
}
/** The kinds of change layer `p` of an instance has that `m`, the same
    layer of its main, doesn't: as overrideKind and carry name them. */
function changedKinds(p, m, root) {
  const kinds = [];
  const differs = (n) =>
    !/^data-pen-(id|ref|main|scope)$/.test(n) &&
    ws(p.getAttribute(n)) !== ws(m.getAttribute(n));
  if (['src', 'srcset', 'alt', 'href'].some(differs)) kinds.push('src');
  const style = (e) => declsOfStyle(e.getAttribute('style') || '');
  const sp = style(p),
    sm = style(m);
  if (Object.keys({ ...sp, ...sm }).some((k) => sp[k] !== sm[k]))
    kinds.push('style');
  // (Shown by its data, a list's own: not a change of this use's.)
  if (
    !root &&
    !p.hasAttribute('data-fil-if') &&
    p.hasAttribute('hidden') !== m.hasAttribute('hidden')
  )
    kinds.push('hidden');
  const names = new Set(
    [...p.getAttributeNames(), ...m.getAttributeNames()].filter(
      (n) => !PLACE_ATTRS.test(n),
    ),
  );
  if ([...names].some(differs)) kinds.push('attr');
  return kinds;
}
/** Marks what instance `inst` has that its main `main` (as the variant it
    shows) doesn't as its own (data-fil-o), layer by layer, so updating it
    from its main keeps it: its words, picture or link, its style, its
    other attributes, whether it shows, and contents of its own (a drawing,
    other layers) as one change of the layer holding them. For an instance
    copied from its main as it is now (an agent's page, a run's): what the
    main changed since would read as the instance's. Whether it marked any.
    `doc` makes elements. */
export function markOwnChanges(doc, inst, main) {
  const box = doc.createElement('div');
  box.innerHTML = variantMarkup(main, variantOf(inst, main));
  const root = box.firstElementChild;
  if (!root || root.localName !== inst.localName) return false;
  let marked = false;
  const mark = (el, kinds) => {
    const have = overridesOf(el);
    const add = kinds.filter((k) => !have.has(k));
    if (!add.length) return;
    el.setAttribute(OVERRIDE, [...have, ...add].join(' '));
    marked = true;
  };
  const walk = (p, m) => {
    if (
      p !== inst &&
      p.hasAttribute('data-pen-ref') &&
      p.hasAttribute(COMPONENT)
    )
      return;
    const kinds = changedKinds(p, m, p === inst);
    // A drawing is one picture: any change in it is its own drawing.
    const own =
      p.localName === 'svg'
        ? p.children.length !== m.children.length ||
          ![...p.children].every((k, i) => sameTree(k, m.children[i]))
        : contentsSig(p) !== contentsSig(m);
    // (Layers the main doesn't have, even in the root, stay as written.)
    if (own) kinds.push('text');
    else [...p.children].forEach((k, i) => walk(k, m.children[i]));
    if (kinds.length) mark(p, kinds);
  };
  walk(inst, root);
  return marked;
}
/** Whether instance `inst` was copied from main `m` as it is now, or from
    no saved main (a run's page, whose mains are made from it): what it
    has that `m` doesn't is its own. */
export const copiedFromNow = (inst, m) =>
  !inst.hasAttribute(CHASH) || inst.getAttribute(CHASH) === mainHash(m);

/* ---------- properties ---------- */

/** What a layer of a component can be a property of: its text, its
    picture, its link, and whether it shows. */
export const PROP_KINDS = {
  text: 'Text',
  image: 'Image',
  link: 'Link',
  visible: 'Visibility',
};
/** A property's name as it may be written. */
export const propName = (n) =>
  String(n || '')
    .replace(/[;:|<>"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
/** The properties layer `el` is ({kind, name}), from data-fil-prop
    ("text:Title;link:Button link"). */
export function propsOn(el) {
  return String(el?.getAttribute?.(PROP) || '')
    .split(';')
    .map((x) => {
      const i = x.indexOf(':');
      return { kind: x.slice(0, i).trim(), name: propName(x.slice(i + 1)) };
    })
    .filter((p) => PROP_KINDS[p.kind] && p.name);
}
/** data-fil-prop for `list`, or null for none. */
export const propValue = (list) =>
  list.length
    ? list.map((p) => `${p.kind}:${propName(p.name)}`).join(';')
    : null;
/** The kinds of property layer `el` can be. */
export function propKinds(el) {
  const out = [];
  const tag = el.localName;
  if (
    ['img', 'video', 'picture'].includes(tag) ||
    el.querySelector?.(':scope > img')
  )
    out.push('image');
  else if (
    [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
  )
    out.push('text');
  if (tag === 'a') out.push('link');
  out.push('visible');
  return out;
}
/** A component's properties, in order: each {el, kind, name}, for its
    root `root` (an instance's or a main's), not those of an instance
    nested in it. */
export function propsOf(root) {
  const out = [];
  for (const el of [root, ...root.querySelectorAll(`[${PROP}]`)]) {
    if (el !== root && nestedIn(root, el.parentElement)) continue;
    for (const p of propsOn(el)) out.push({ el, ...p });
  }
  return out;
}
/** The value property `p` ({el, kind}) has: its text, its picture, its
    link, or whether it shows. */
export function propNow(p) {
  const el = p.el;
  if (p.kind === 'text') return el.textContent.replace(/\s+/g, ' ').trim();
  if (p.kind === 'image')
    return (
      (el.localName === 'img' ? el : el.querySelector('img'))?.getAttribute(
        'src',
      ) || ''
    );
  if (p.kind === 'link') return el.getAttribute('href') || '';
  return !el.hasAttribute('hidden');
}
/** Ops (ops.js) making layer `el` of a main a property `kind` named
    `name`, or no longer one (name ''): a part too, so each instance's
    value of it is kept through updates. */
export function propOps(el, root, kind, name) {
  const id = el.getAttribute(ID);
  const list = propsOn(el).filter((p) => p.kind !== kind);
  if (propName(name)) list.push({ kind, name: propName(name) });
  const ops = [{ t: 'attr', id, n: PROP, v: propValue(list) }];
  if (!el.hasAttribute(PART) && list.length) {
    const used = [...root.querySelectorAll(`[${PART}]`), root].map(
      (e) => Number(/^p(\d+)$/.exec(e.getAttribute(PART) || '')?.[1]) || 0,
    );
    ops.push({ t: 'attr', id, n: PART, v: `p${Math.max(0, ...used) + 1}` });
  }
  return ops;
}

/* ---------- an instance's own changes, one at a time ---------- */

/** The element of `main`'s markup (as instance `inst`'s variant) that is
    `el` in the instance: the same part, else the same place. */
function mainTwin(doc, inst, el, main) {
  const root = fragment(variantMarkup(main, variantOf(inst, main)), doc);
  return root ? twinIn(root, inst, el) : null;
}
/** Ops (ops.js) taking one of the instance's own changes (`kind`: text,
    src, hidden, style or style:<property>) off layer `el`: its main's
    again, the rest of what it has of its own kept. */
export function resetOverrideOps(doc, inst, el, main, kind) {
  const twin = mainTwin(doc, inst, el, main);
  const id = el.getAttribute(ID);
  if (!twin || !id) return [];
  const ops = [];
  const p = /^style:(.+)$/.exec(kind)?.[1];
  if (p)
    ops.push({
      t: 'style',
      id,
      p,
      v: declsOfStyle(twin.getAttribute('style') || '')[p] || '',
    });
  else if (kind === 'style')
    ops.push({ t: 'attr', id, n: 'style', v: twin.getAttribute('style') });
  else if (kind === 'text') ops.push({ t: 'html', id, h: twin.innerHTML });
  else if (kind === 'hidden')
    ops.push({
      t: 'attr',
      id,
      n: 'hidden',
      v: twin.hasAttribute('hidden') ? '' : null,
    });
  else if (kind === 'src')
    for (const n of ['src', 'srcset', 'alt', 'href'])
      if (el.getAttribute(n) !== twin.getAttribute(n))
        ops.push({ t: 'attr', id, n, v: twin.getAttribute(n) });
  const rest = [...overridesOf(el)].filter(
    (k) => k !== kind && !(kind === 'style' && k.startsWith('style:')),
  );
  ops.push({
    t: 'attr',
    id,
    n: OVERRIDE,
    v: rest.length ? rest.join(' ') : null,
  });
  return ops;
}
/** Main `raw`'s markup (a system's own, as componentsOf reads it) with
    instance `inst`'s own changes in it: what "Push changes to main"
    writes, for the variant the instance shows. Its breakpoint changes
    stay the page's. Returns {variant, markup, count}. */
export function pushedMarkup(doc, inst, raw) {
  const variant = variantOf(inst, raw);
  const root = fragment(variantMarkup(raw, variant), doc);
  if (!root) return null;
  let count = 0;
  const take = (from, to) => {
    const kinds = new Set([...overridesOf(from)].filter((k) => k !== 'bp'));
    if (!kinds.size) return;
    carry(from, to, kinds);
    count++;
  };
  for (const old of ownLayers(inst)) {
    const to = twinIn(root, inst, old);
    if (to && to !== root) take(old, to);
  }
  take(inst, root);
  for (const e of [root, ...root.querySelectorAll('*')]) {
    for (const n of [ID, OVERRIDE, CHASH, 'data-fil-i', 'data-fil-v'])
      e.removeAttribute(n);
    const keep = [...e.classList].filter((c) => !/^fd-[a-z0-9]+$/.test(c));
    if (keep.length !== e.classList.length) {
      if (keep.length) e.setAttribute('class', keep.join(' '));
      else e.removeAttribute('class');
    }
  }
  root.removeAttribute(VARIANT);
  return { variant, markup: root.outerHTML, count };
}
/** The kinds of change an instance's layer `el` has of its own, with the
    style properties it has of its own (style: every one it sets). */
export function ownChanges(el) {
  const kinds = overridesOf(el);
  const props = new Set();
  for (const k of kinds) {
    const p = /^style:(.+)$/.exec(k)?.[1];
    if (p) props.add(p);
  }
  if (kinds.has('style'))
    for (const p of Object.keys(declsOfStyle(el.getAttribute('style') || '')))
      props.add(p);
  return { kinds, props };
}

/** An instance detached: a plain copy of what it shows, its component
    marks gone (its fc- class stays, so it keeps its styling). Ops. */
export function detachOps(el) {
  const ops = [];
  for (const e of [
    el,
    ...el.querySelectorAll(`[${PART}],[${OVERRIDE}]`),
  ].filter((x) => !nestedIn(el, x))) {
    const id = e.getAttribute(ID);
    for (const n of [COMPONENT, CHASH, PART, OVERRIDE])
      if (e.hasAttribute(n)) ops.push({ t: 'attr', id, n, v: null });
  }
  return ops;
}

/** The elements of a component's markup that are its parts (text, or a
    picture), in order: p1, p2… */
export const partEls = (root) =>
  [root, ...root.querySelectorAll('*')].filter(
    (e) =>
      !nestedIn(root, e) &&
      ([...e.childNodes].some(
        (c) => c.nodeType === 3 && c.textContent.trim(),
      ) ||
        ['img', 'video', 'picture'].includes(e.localName)),
  );

/** The markup of a new component made from element `el` (an inert-document
    element) with key `key`: its HTML without the studio's ids or the
    page's breakpoint classes, with `classes` (element id → class) its CSS
    is written for, its root marked as the component's, and each piece of
    text or picture numbered as a part. */
export function componentMarkup(el, key, classes = {}) {
  const copy = el.cloneNode(true);
  const all = [copy, ...copy.querySelectorAll('*')];
  // An instance nested in it stays one, with its marks.
  const nested = new Set(all.filter((e) => nestedIn(copy, e)));
  for (const e of all) {
    const add = classes[e.getAttribute(ID)];
    e.removeAttribute(ID);
    if (!nested.has(e))
      for (const n of [COMPONENT, CHASH, PART, OVERRIDE]) e.removeAttribute(n);
    const keep = [...e.classList].filter((c) => !/^fd-[a-z0-9]+$/.test(c));
    if (add) keep.push(add);
    if (keep.length) e.setAttribute('class', [...new Set(keep)].join(' '));
    else e.removeAttribute('class');
  }
  copy.classList.add(`fc-${key}`);
  copy.setAttribute(COMPONENT, key);
  partEls(copy).forEach((e, i) => e.setAttribute(PART, `p${i + 1}`));
  return copy.outerHTML;
}

/** Ops (ops.js) making element `el` an instance of the component made from
    it, in place: the classes its CSS is written for, its parts numbered as
    the main's are, and its root marked with the component and its hash. */
export function becomeInstanceOps(el, key, classes, hash) {
  const ops = [];
  const add = (e, n, v) =>
    e.getAttribute(n) !== v &&
    ops.push({ t: 'attr', id: e.getAttribute(ID), n, v });
  for (const e of [el, ...el.querySelectorAll('*')]) {
    const c = e === el ? `fc-${key}` : classes[e.getAttribute(ID)];
    if (c && !e.classList.contains(c))
      add(e, 'class', [...e.classList, c].join(' '));
  }
  partEls(el).forEach((e, i) => add(e, PART, `p${i + 1}`));
  add(el, COMPONENT, key);
  add(el, CHASH, hash);
  return ops;
}

/** A page's file (text) brought up to its design system's (`sysText`,
    node `node`; `feeding`, tokensInStep): its tokens block, when it has one
    of this system's, with the fonts the system loads, and every instance
    whose main has changed, remade from it with its own changes kept, with
    their CSS. The same text when nothing changed. */
export function syncPage(text, sysText, node, feeding = null) {
  const d = openDoc(text, 'html');
  const doc = d.doc;
  let changed = tokensInStep(doc, sysText, node, feeding);
  const by = new Map(mainsOf(sysText).map((m) => [m.key, m]));
  const used = new Set();
  // What each copied from its main as it is has of its own (written by an
  // agent, say), marked so it stays.
  if (markInstances(doc, by)) changed = true;
  for (const i of instancesIn(doc.body)) {
    const m = by.get(i.key);
    if (!m || !i.el.isConnected || mainHash(m) === i.hash) continue;
    const box = doc.createElement('template');
    box.innerHTML = syncedMarkup(doc, i.el, m, by, used).html;
    const next = box.content.firstElementChild;
    if (!next) continue;
    i.el.replaceWith(next);
    used.add(m);
  }
  if (used.size) {
    const st = doc.querySelector('style[data-fil-components]');
    const css = '\n' + withChunks(st?.textContent || '', [...used]) + '\n';
    if (st) st.textContent = css;
    else {
      const el = doc.createElement('style');
      el.setAttribute('data-fil-components', '');
      el.textContent = css;
      doc.head.insertBefore(el, doc.querySelector('style[data-fil-design]'));
    }
    changed = true;
  }
  return changed ? serialize(d) : text;
}

/** `doc` (a page) with its tokens block brought up to its design system's
    (`sysText`, node `node`), when it has one of this system's, with the
    fonts the system loads. Whether it changed. `feeding`, the nodes linked
    into the page: one linked to `node` that names a system it isn't linked
    to is `node`'s, and names it from now on. A site pasted whole shares its
    original's files, so its pages name the original's system, not their own. */
function tokensInStep(doc, sysText, node, feeding = null) {
  let changed = false;
  const tokens = tokensOf(sysText);
  const block = doc.querySelector('style[data-fil-tokens]');
  const named = block?.getAttribute('data-system');
  const stray =
    !!named &&
    named !== node &&
    !!feeding?.includes(node) &&
    !feeding.includes(named);
  if (block && tokens.length && (!named || named === node || stray)) {
    if (stray) {
      block.setAttribute('data-system', node);
      changed = true;
    }
    // Its tokens the system no longer has: where the page uses one, the
    // name it was renamed to, else its value, so the page looks the same.
    const sheets = [...doc.querySelectorAll('style')].filter(
      (e) =>
        !e.hasAttribute('data-fil-tokens') &&
        !e.hasAttribute('data-fil-components'),
    );
    const own = new Set(
      pageTokensOf(sheets.map((e) => e.textContent)).map((t) => t.name),
    );
    const moves = tokenMoves(
      cssToTokens(block.textContent),
      tokens,
      renamesOf(sysText),
      own,
    );
    if (Object.keys(moves).length && movePageVars(doc, moves)) changed = true;
    const css = '\n' + tokensToCss(tokens) + '\n';
    if (block.textContent !== css) {
      block.textContent = css;
      changed = true;
    }
    // The fonts the system loads that the page doesn't yet, so a font
    // token's new family shows.
    const have = new Set(
      [...doc.querySelectorAll('link[href]')].map((l) =>
        l.getAttribute('href'),
      ),
    );
    for (const href of fontLinks(sysText)) {
      if (have.has(href)) continue;
      const link = doc.createElement('link');
      link.setAttribute('rel', 'stylesheet');
      link.setAttribute('href', href);
      block.parentNode.insertBefore(link, block);
      changed = true;
    }
    // And the workspace fonts it carries (fontFaces), each family's rules
    // as the system has them now.
    for (const f of fontFaces(sysText)) {
      const at = [...doc.querySelectorAll('style[data-fil-font]')].find(
        (e) => e.getAttribute('data-fil-font') === f.name,
      );
      if (at) {
        if (at.textContent !== f.css) {
          at.textContent = f.css;
          changed = true;
        }
        continue;
      }
      const style = doc.createElement('style');
      style.setAttribute('data-fil-font', f.name);
      style.textContent = f.css;
      block.parentNode.insertBefore(style, block);
      changed = true;
    }
  }
  return changed;
}

/** A page's file (text) with its tokens and fonts brought up to its design
    system's (tokensInStep), its instances as they are: a component just
    made on the system, whose instances the model shaped for it. The same
    text when nothing changed. */
export function syncTokens(text, sysText, node) {
  const d = openDoc(text, 'html');
  return tokensInStep(d.doc, sysText, node) ? serialize(d) : text;
}

/** Marks what each instance in `doc` (not one inside another) copied from
    its main as it is (`by`: key → main) has of its own. Whether it marked
    any. */
function markInstances(doc, by) {
  let marked = false;
  for (const i of instancesIn(doc.body)) {
    const m = by.get(i.key);
    if (
      m &&
      !nestedIn(doc.body, i.el.parentElement) &&
      copiedFromNow(i.el, m) &&
      markOwnChanges(doc, i.el, m)
    )
      marked = true;
  }
  return marked;
}
/** A page's file (text) with what its instances have of their own marked
    (markOwnChanges), for its design system's (`sysText`) mains: an
    agent's edit giving each card a drawing of its own keeps them when the
    card's main changes. The same text when there was nothing to mark. */
export function markOwnIn(text, sysText) {
  if (!new RegExp(`\\b${COMPONENT}=`).test(String(text || ''))) return text;
  const d = openDoc(text, 'html');
  return markInstances(d.doc, new Map(mainsOf(sysText).map((m) => [m.key, m])))
    ? serialize(d)
    : text;
}

/** The page in `doc` with its uses of the variables in `moves` ({name:
    {to} | {value}}, pageTokens.js tokenMoves) moved: in its stylesheets
    (not its tokens block) and its inline styles. Whether any were. */
export function movePageVars(doc, moves) {
  let changed = false;
  for (const el of doc.querySelectorAll('style')) {
    if (el.hasAttribute('data-fil-tokens')) continue;
    const next = moveVars(el.textContent, moves);
    if (next !== el.textContent) {
      el.textContent = next;
      changed = true;
    }
  }
  for (const el of doc.querySelectorAll('[style]')) {
    const was = el.getAttribute('style');
    const next = moveVars(was, moves);
    if (next !== was) {
      el.setAttribute('style', next);
      changed = true;
    }
  }
  return changed;
}
