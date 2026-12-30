// Work on inert page documents. Tag nested references before comparing
// instances so a parent's updates cannot consume a child's own overrides.
import { buildSystem, tokensOf, withTokens } from './designSystem.js';
import {
  mainHash,
  mainsOf,
  markOwnChanges,
  syncedMarkup,
} from './design/components.js';
export function linkPenPages({ defs, pages, name = 'Pen · Components' }) {
  const doc = (html) => new DOMParser().parseFromString(html, 'text/html');
  const keys = new Map(defs.map(({ id }, i) => [String(id), 'pen-' + (i + 1)]));
  function tag(el, key) {
    if (!key) throw Error('Missing component');
    el.classList.add('fc-' + key);
    el.setAttribute('data-fil-component', key);
    for (const child of el.querySelectorAll('[data-pen-id]'))
      if (!child.hasAttribute('data-pen-ref'))
        child.setAttribute(
          'data-fil-part',
          'p' + child.dataset.penId.replace(/[^\w-]/g, '-'),
        );
  }
  const components = defs.map(({ id, name, markup }) => {
    const root = doc(markup).body.firstElementChild,
      key = keys.get(String(id));
    tag(root, key);
    if (root.style.display === 'none') root.style.removeProperty('display');
    root.removeAttribute('data-pen-main');
    for (const el of root.querySelectorAll('[data-pen-ref]'))
      tag(el, keys.get(el.dataset.penRef));
    return { key, name, markup: root.outerHTML, css: '' };
  });
  const tokens = tokensOf(pages[0]);
  const system = buildSystem({ name, components, tokens });
  if (tokensOf(system).length !== tokens.length)
    throw Error('A Pen variable could not be stored in this design system.');
  const mains = new Map(mainsOf(system).map((m) => [m.key, m]));
  if (mains.size !== defs.length) throw Error('incomplete system');
  let linked = 0,
    lost = 0,
    nested = 0,
    override = 0,
    tested = 0;
  const result = pages.map((html) => {
    if (tokens.length) {
      if (JSON.stringify(tokensOf(html)) !== JSON.stringify(tokens))
        throw Error('The imported pages do not share one token set.');
      html = withTokens(html, tokens);
    }
    if (!html.includes('data-pen-ref=')) return html;
    const d = doc(html),
      initial = d.body.textContent;
    for (const el of d.querySelectorAll('[data-pen-ref]'))
      tag(el, keys.get(el.dataset.penRef));
    for (const el of d.querySelectorAll('[data-pen-ref]')) {
      const key = keys.get(el.dataset.penRef),
        m = mains.get(key);
      el.setAttribute('data-fil-ch', mainHash(m));
      markOwnChanges(d, el, m);
      if (el.parentElement.closest('[data-pen-ref]')) nested++;
      if (el.hasAttribute('data-fil-o')) override++;
      linked++;
      const probe = {
        ...m,
        markup: m.markup.replace(/^<div /, '<div data-check="changed" '),
      };
      const root = doc(m.markup).body.firstElementChild;
      // An instance can replace a slot with an unrelated subtree. Treat that
      // slot's children as local, keeping the rest of the component connected.
      function protect(a, b) {
        if (
          a !== el &&
          a.hasAttribute('data-pen-ref') &&
          a.hasAttribute('data-fil-component')
        )
          return;
        const aa = [...a.children],
          bb = [...b.children];
        if (
          aa.length !== bb.length ||
          aa.some((e, i) => e.localName !== bb[i].localName)
        ) {
          a.setAttribute(
            'data-fil-o',
            [
              ...new Set([
                ...(a.getAttribute('data-fil-o') || '').split(' '),
                'text',
              ]),
            ]
              .filter(Boolean)
              .join(' '),
          );
          return;
        }
        aa.forEach((v, i) => {
          const other = bb[i];
          if (v.dataset.penId !== other.dataset.penId) {
            if (other.dataset.filPart)
              v.dataset.filPart = other.dataset.filPart;
            else delete v.dataset.filPart;
            v.setAttribute('data-fil-o', 'text style attr');
          } else protect(v, other);
        });
      }
      protect(el, root);
      const out = syncedMarkup(d, el, probe);
      if (doc(out.html).body.textContent !== el.textContent)
        throw Error('Changed text in ' + key);
      lost += out.lost.length;
      if (out.html.includes('data-check="changed"')) tested++;
    }
    if (initial !== d.body.textContent) throw Error('text changed');
    return '<!doctype html>' + d.documentElement.outerHTML;
  });
  if (lost || linked !== tested)
    throw Error('Component link validation failed. Original file kept.');
  return {
    pages: result,
    system,
    tokens: tokens.length,
    linked,
    lost,
    nested,
    override,
    tested,
  };
}
