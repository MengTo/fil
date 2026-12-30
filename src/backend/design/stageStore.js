import { useSyncExternalStore } from 'react';
import { pageText } from '../media.jsx';
import { assetLinks, SLOT_FILL } from '../pageAssets.js';

/* What the Design tab's page editors share (DesignStudio keeps one): the
   stage's camera, so opening another page of the site never moves the view;
   how tall each page is at each breakpoint (fit content), so every editor
   lays the site out the same; each open page's document as it is now, for
   the previews of it; and the scene the editor shown draws, for the layer
   of previews under it (SiteStage.jsx). */

const ADDRESS =
  /facet:asset\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/g;

export function createStageStore() {
  let state = {
    // The camera ({ z, x, y }: world point 0, 0 on the stage), or null
    // until the first editor fits it.
    cam: null,
    // Content heights, by `${page}|${bp}`.
    heights: new Map(),
    // Width of an imported Pen artboard including its visible effects.
    paperWidths: new Map(),
    paperHeights: new Map(),
    // Pages wider than their screen, by `${page}|${bp}`: by how many px.
    overs: new Map(),
    // Each page's background, by page, for its frames while they load.
    bgs: new Map(),
    // Open pages' documents as they are now (with live links), by page.
    docs: new Map(),
    // The scene the editor shown draws (frames, the one it edits, where the
    // stage is), or null.
    scene: null,
    // The site's pages in the order the stage first laid them out.
    order: null,
    // The site as it was at a version being looked at ({ by: the page
    // looking, html: Map(page → its document then, with live links), n }),
    // shown in place of each page's now; null when none is.
    moment: null,
  };
  const subs = new Set();
  const emit = () => {
    for (const f of [...subs]) f();
  };
  const put = (patch) => {
    state = { ...state, ...patch };
    emit();
  };
  const setIn = (name, key, value) => {
    const m = state[name];
    if (value == null ? !m.has(key) : m.get(key) === value) return;
    const n = new Map(m);
    if (value == null) n.delete(key);
    else n.set(key, value);
    put({ [name]: n });
  };
  // Signed links for library pictures, by asset, and file texts, by asset.
  const links = new Map();
  const texts = new Map();
  // Each open page's changes as they're made, for its previews (by page),
  // and how many of them each document published has in it.
  const opSubs = new Map();
  const seqs = new Map();
  const epochs = new Map();
  return {
    get: () => state,
    subscribe(f) {
      subs.add(f);
      return () => subs.delete(f);
    },
    setCam(cam) {
      const c = state.cam;
      if (c && cam && c.z === cam.z && c.x === cam.x && c.y === cam.y) return;
      put({ cam });
    },
    setHeight: (page, bp, h) => setIn('heights', page + '|' + bp, h),
    setPaperWidth: (page, html) => {
      // Read only the first artboard's own integer-safe bounds. Never mount
      // external design markup in the editor document.
      const m =
        /<body\b[^>]*>\s*<div\b[^>]*?\bdata-(?:pen|fil)-frame="([0-9.]+) ([0-9.]+)"/i.exec(
          html,
        );
      const w = Math.ceil(Number(m?.[1]));
      const h = Math.ceil(Number(m?.[2]));
      const valid = w > 0 && w <= 16384 && h > 0 && Number.isFinite(h);
      const width = valid ? w : undefined;
      const height = valid ? h : undefined;
      if (state.paperWidths.get(page) === width && state.paperHeights.get(page) === height) return;
      const paperWidths = new Map(state.paperWidths);
      const paperHeights = new Map(state.paperHeights);
      if (valid) {
        paperWidths.set(page, w);
        paperHeights.set(page, h);
      } else {
        paperWidths.delete(page);
        paperHeights.delete(page);
      }
      put({ paperWidths, paperHeights });
    },
    /** How many px wider than its screen a page is at `bp` (0: it fits). */
    setOver: (page, bp, by) =>
      setIn('overs', page + '|' + bp, by > 0 ? by : null),
    setBg: (page, bg) => setIn('bgs', page, bg),
    setDoc: (page, html, seq = null, epoch = 0) => {
      seqs.set(page, seq);
      epochs.set(page, epoch);
      setIn('docs', page, html);
    },
    /** Which whole document of the page it is (a restore or a pull is a
        new one): a preview with another reloads, whatever changes it made. */
    docEpoch: (page) => epochs.get(page) ?? 0,
    /** How many of the page's changes its document has in it (null: not
        one the editor counts). */
    docSeq: (page) => seqs.get(page) ?? null,
    /** A page's changes (ops.js), the `seq`th: its previews make them in
        place, as the editor's frame does. */
    sendOps(page, seq, ops) {
      for (const f of opSubs.get(page) || []) f(seq, ops);
    },
    onOps(page, f) {
      if (!opSubs.has(page)) opSubs.set(page, new Set());
      opSubs.get(page).add(f);
      return () => opSubs.get(page)?.delete(f);
    },
    setScene(scene) {
      if (scene === state.scene) return;
      put({ scene });
    },
    /** The site as it was at a version being looked at (null: as it is). */
    setMoment(moment) {
      if (moment === state.moment) return;
      put({ moment });
    },
    setOrder(order) {
      if (String(order) === String(state.order)) return;
      put({ order: [...order] });
    },
    /** `text` with library pictures (facet:asset/…) as links that load. */
    async livify(text, workspaceId) {
      const s = String(text ?? '');
      const ids = [
        ...new Set([...s.matchAll(ADDRESS)].map((m) => m[1])),
      ].filter((id) => !links.has(id));
      if (ids.length && workspaceId) {
        const got = await assetLinks(workspaceId, ids).catch(() => new Map());
        for (const id of ids) links.set(id, got.get(id) || null);
      }
      return s
        .replace(ADDRESS, (m, id) => links.get(id) || m)
        .replace(/facet:slot/g, SLOT_FILL);
    },
    /** A file's text, read once. */
    text(asset) {
      if (!asset?.id) return Promise.resolve('');
      if (!texts.has(asset.id)) {
        const p = pageText(asset).catch((e) => {
          texts.delete(asset.id);
          throw e;
        });
        texts.set(asset.id, p);
      }
      return texts.get(asset.id);
    },
  };
}

/** A part of the store's state (`pick(state)`), re-rendering when it
    changes. */
export function useStage(store, pick) {
  return useSyncExternalStore(store ? store.subscribe : noop, () =>
    store ? pick(store.get()) : undefined,
  );
}
const noop = () => () => {};
