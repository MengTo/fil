import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase as db, allRows } from './supabase.js';
import { readItems } from './canvasItems.js';
import {
  CHANGES_OF,
  ITEMS_OVERLAP,
  ITEMS_WHOLE_EVERY,
  putChanges,
  newestItem,
  runsOf,
} from './canvasChanges.js';
import { Icon, KCOL, KICON, boardStyle } from './ui.jsx';
import { jobOf, outputIndex } from './media.jsx';
import {
  HEAD,
  FOOT,
  SNAP_BROKEN,
  focusOf,
  frame,
  stillOf,
} from './canvasThumb.js';
import { canvasHash } from './canvasLinks.js';
import { shownRuns, ONE_FILE } from './nodeRuns.js';

/* Canvases as cards: each canvas's snapshot (its nodes, their results and the
   links between them, as one image; see canvasThumb.js), its name, when it
   was last edited and how many nodes it has, the project it's in, and its
   options.
   A canvas without a snapshot yet shows a live miniature drawn from its
   items, and a visit saves one. */

const GEN = ['image', 'video', '3d', 'code', 'audio'];
const ratio = (ar) => {
  const [a, b] = String(ar || '')
    .split(':')
    .map(Number);
  return a > 0 && b > 0 ? a / b : null;
};
const SHAPE = { image: 1, video: 16 / 9, '3d': 1, code: 16 / 10, audio: 5 / 2 };
const pct = (v, of) => `${(v / of) * 100}%`;

/** Nodes, links and bounds of a canvas's saved items, laid out as drawn, and
    the node chosen as its thumbnail (canvases.thumb_node), if it's there. */
export function layout(rows, outputs, assetById, thumbNode) {
  const nodes = [],
    links = [];
  for (const { id, content: c } of rows) {
    if (c.type === 'edge') {
      links.push(c);
      continue;
    }
    // A section is a frame around nodes, not one itself; an annotation a
    // note about one; a page (canvasPages.js) holds them.
    if (c.type === 'section' || c.type === 'annotation' || c.type === 'sheet')
      continue;
    const kind = c.type === 'note' ? 'text' : c.type;
    const live = (a) => (a && !a.archived ? a : null);
    let asset = null;
    if (kind === 'asset') asset = live(assetById.get(c.assetId));
    else if (GEN.includes(kind)) {
      // The variant picked on the node, else its newest run's first output,
      // else a file uploaded into it.
      const gallery = shownRuns(c, (j) => !!outputs.get(j)?.length).flatMap(
        (j) => outputs.get(j) || [],
      );
      asset =
        (!ONE_FILE.includes(c.format) &&
          gallery.find((a) => a.id === c.pick)) ||
        gallery[0] ||
        live(assetById.get(c.assetId));
    }
    const shown = kind === 'asset' ? asset?.kind || 'image' : kind;
    const w = c.w || 300;
    const gen = GEN.includes(kind);
    const media =
      kind === 'text' || kind === 'doc'
        ? 0
        : w /
          ((['image', 'video'].includes(shown) && ratio(c.ar)) ||
            SHAPE[shown] ||
            1);
    const h =
      kind === 'text'
        ? 150
        : kind === 'doc'
          ? 200
          : // A Drive: a row a file, until its list scrolls (DriveNode.jsx).
            kind === 'drive'
            ? HEAD +
              (c.files?.length ? Math.min(360, c.files.length * 44 + 8) : 170) +
              46
            : HEAD + media + (gen ? FOOT : 12);
    nodes.push({
      id,
      kind,
      shown,
      gen,
      asset,
      x: +c.x || 0,
      y: +c.y || 0,
      z: +c.z || 0,
      w,
      h,
      color: KCOL[shown] || 'var(--fg-3)',
      icon: KICON[shown] || 'book',
    });
  }
  // Stacked as on the canvas.
  nodes.sort((a, b) => a.z - b.z);
  const focus = nodes.some((n) => n.id === thumbNode) ? thumbNode : null;
  return { nodes, links, focus };
}

/** A canvas's saved snapshot: one image, or the empty state. A newer save
    removes the file a link kept from earlier points to, so a picture that
    won't load waits as a placeholder while Workspace finds the new one. */
export function Snap({ snap }) {
  const [broken, setBroken] = useState(null);
  if (!snap.nodes)
    return (
      <div className="lv-thumb lv-thumb-empty">
        <span>Empty canvas</span>
      </div>
    );
  if (broken === snap.url) return <div className="lv-thumb lv-thumb-wait" />;
  return (
    <div className="lv-thumb" aria-hidden="true">
      <img
        className="lv-snap"
        src={snap.url}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={() => {
          setBroken(snap.url);
          window.dispatchEvent(
            new CustomEvent(SNAP_BROKEN, { detail: snap.name }),
          );
        }}
      />
    </div>
  );
}

export function Thumb({ board, aspect }) {
  if (!board) return <div className="lv-thumb lv-thumb-wait" />;
  if (board.failed) return <div className="lv-thumb" />;
  // A chosen thumbnail: its node's result filling the card, or that node by
  // itself if it has no picture, as canvasThumb.js draws it.
  const pick = focusOf(board);
  if (stillOf(pick?.asset))
    return (
      <div className="lv-thumb lv-thumb-pick" aria-hidden="true">
        <Still asset={pick.asset} icon={pick.icon} />
      </div>
    );
  const { nodes, links } = pick ? { nodes: [pick], links: [] } : board;
  const f = frame(nodes, aspect);
  if (!f)
    return (
      <div className="lv-thumb lv-thumb-empty">
        <span>Empty canvas</span>
      </div>
    );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <div className="lv-thumb" aria-hidden="true">
      <svg viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} preserveAspectRatio="none">
        {links.map((l, i) => {
          const a = byId.get(l.from),
            b = byId.get(l.to);
          if (!a || !b) return null;
          const x1 = a.x + a.w,
            y1 = a.y + a.h / 2,
            x2 = b.x,
            y2 = b.y + b.h / 2,
            dx = Math.max(60, Math.abs(x2 - x1) / 2);
          return (
            <path
              key={i}
              d={`M${x1} ${y1}C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`}
              style={{ stroke: a.color }}
            />
          );
        })}
      </svg>
      {nodes.map((n) => (
        <div
          key={n.id}
          className="lv-tn"
          style={{
            left: pct(n.x - f.x, f.w),
            top: pct(n.y - f.y, f.h),
            width: pct(n.w, f.w),
            height: pct(n.h, f.h),
            '--k': n.color,
          }}
        >
          <b style={{ height: pct(HEAD, n.h) }} />
          {n.kind === 'text' || n.kind === 'doc' ? (
            <span className="lv-tn-text" style={{ top: pct(HEAD, n.h) }}>
              <i />
              <i />
              <i />
            </span>
          ) : (
            <span
              className="lv-tn-m"
              style={{
                top: pct(HEAD, n.h),
                bottom: pct(n.gen ? FOOT : 12, n.h),
              }}
            >
              <Still asset={n.asset} icon={n.icon} />
            </span>
          )}
          {n.gen && (
            <span className="lv-tn-foot" style={{ height: pct(FOOT, n.h) }}>
              <i />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** A node's result, as small as it comes: an image's thumbnail, a video's
    first frame or a model's saved render; the medium's icon otherwise. */
export function Still({ asset, icon }) {
  const [broken, setBroken] = useState(false);
  // A model's, a page's or a video's picture (pageThumbs.js), where it has
  // one; a video without its poster yet shows its first frame.
  const src =
    asset?.kind === 'image'
      ? asset.thumb || asset.url
      : ['3d', 'code', 'video'].includes(asset?.kind)
        ? asset.thumb
        : null;
  if (asset?.kind === 'video' && asset.url && !src && !broken)
    return (
      <video
        src={asset.url + '#t=0.1'}
        muted
        playsInline
        preload="metadata"
        onError={() => setBroken(true)}
      />
    );
  if (src && !broken)
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        className={asset.kind === '3d' ? 'lv-tn-model' : undefined}
        onError={() => setBroken(true)}
      />
    );
  return <Icon name={icon} />;
}

/** "3 hours ago", as Figma words it; a date (`on`: "on Oct 3") after a
    month. */
export function since(iso, { on = false } = {}) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (globalThis.filMacLanguage === 'de') {
    const rel = new Intl.RelativeTimeFormat('de', { numeric: 'auto' });
    if (s < 60) return 'gerade eben';
    if (s < 3600) return rel.format(-Math.round(s/60),'minute');
    if (s < 86400) return rel.format(-Math.round(s/3600),'hour');
    if (s < 30*86400) return rel.format(-Math.round(s/86400),'day');
    return (on ? 'am ' : '') + new Date(iso).toLocaleDateString('de-DE');
  }
  const n = (v, unit) => `${v} ${unit}${v === 1 ? '' : 's'} ago`;
  if (s < 60) return 'just now';
  if (s < 3600) return n(Math.round(s / 60), 'minute');
  if (s < 86400) return n(Math.round(s / 3600), 'hour');
  if (s < 172800) return 'yesterday';
  if (s < 30 * 86400) return n(Math.round(s / 86400), 'day');
  return (
    (on ? 'on ' : '') +
    new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year:
        new Date(iso).getFullYear() === new Date().getFullYear()
          ? undefined
          : 'numeric',
    })
  );
}
/** "Edited 3 hours ago". */
export const edited = (iso) => (globalThis.filMacLanguage === 'de' ? 'Bearbeitet ' : 'Edited ') + since(iso);

/** Each run's outputs, in the order the provider returned them. */
export function outputsOf(assets) {
  const m = new Map();
  for (const a of assets) {
    if (a.archived || /\/prepared-\d+$/.test(a.storage_path)) continue;
    const j = jobOf(a);
    if (!m.has(j)) m.set(j, []);
    m.get(j).push(a);
  }
  for (const list of m.values())
    list.sort((a, b) => outputIndex(a) - outputIndex(b));
  return m;
}

/** Each canvas's live miniature and when it was last edited, from its saved
    items, loaded once per visit to the page: null while loading, `failed` if
    it couldn't be read. Pages pass only canvases without a snapshot; `save`
    (editors only) saves one from each miniature as it loads. */
export function useBoards(canvases, assets, save) {
  const [items, setItems] = useState({});
  const asked = useRef(new Set());
  const ids = canvases.map((c) => c.id).join(',');
  useEffect(() => {
    for (const id of ids ? ids.split(',') : []) {
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      readItems(db, id, 'id,content,updated_at').then(({ data }) =>
        setItems((m) => ({ ...m, [id]: data || 'failed' })),
      );
    }
  }, [ids]);
  const assetById = useMemo(
    () => new Map(assets.map((a) => [a.id, a])),
    [assets],
  );
  const outputs = useMemo(() => outputsOf(assets), [assets]);
  const boards = useMemo(() => {
    const m = new Map();
    for (const c of canvases) {
      const rows = items[c.id];
      m.set(
        c.id,
        !rows
          ? null
          : rows === 'failed'
            ? { nodes: [], links: [], at: c.created_at, failed: true }
            : {
                ...layout(rows, outputs, assetById, c.thumb_node),
                at: rows.reduce(
                  (t, r) => (r.updated_at > t ? r.updated_at : t),
                  c.created_at,
                ),
              },
      );
    }
    return m;
  }, [canvases, items, outputs, assetById]);
  const saved = useRef(new Set());
  useEffect(() => {
    if (!save) return;
    for (const [id, board] of boards) {
      if (!board || board.failed || saved.current.has(id)) continue;
      saved.current.add(id);
      save(id, board, board.at);
    }
  }, [boards, save]);
  return boards;
}

/** Where files show on `canvases`: for each file placed in a node or picked
    on one (`files`, by id) and each run made on one (`runs`, by job id),
    every canvas and node it's in. Each canvas is read whole once; a
    `visit` after that asks only for the nodes changed since
    (canvasChanges.js), and reads every canvas again once in a long while.
    `ready` holds the canvases read so far, and one that can't be read adds
    nothing (and is read again on the next visit). `nodes` holds the
    contents of every node with runs read so far, on any canvas, for which
    of its files are older versions (olderVersions). */
// What a whole read asks of each node; a read of changes adds `deleted`.
const ITEM_COLS = 'id,canvas_id,content,updated_at,created_by,created_at';
// Answers that land within this long of each other are shown together.
const LAND = 120;
export function useCanvasFiles(canvases, visit = 0) {
  const [items, setItems] = useState({});
  // The canvases asked for whole (and when that round began); the newest
  // change among every row read, by the server's clock; and for each
  // canvas read, what that was when its answer came: what it's asked for
  // changes from. (One time for them all would skip a workspace's changes
  // made before another workspace's newer rows were read.)
  const asked = useRef({ visit, ids: new Set(), wholeAt: 0 });
  const newest = useRef(0);
  const marks = useRef(new Map());
  // An answer for `some` canvases came with `data`: they're up to date as
  // of the newest change known. With none known yet (empty canvases,
  // first), they're simply read again on the next visit.
  const read = (some, data) => {
    newest.current = newestItem(data, newest.current);
    for (const id of some)
      if (newest.current) marks.current.set(id, newest.current);
      else asked.current.ids.delete(id);
  };
  // `some` couldn't be read: whole again on the next visit.
  const unread = (some) => {
    for (const id of some) {
      asked.current.ids.delete(id);
      marks.current.delete(id);
    }
  };
  // Answers waiting to be shown together: a workspace's canvases arrive in
  // dozens of answers, and each one shown alone drew the studio again.
  const landing = useRef({ todo: [], timer: null });
  const land = (put) => {
    const l = landing.current;
    l.todo.push(put);
    l.timer ||= setTimeout(() => {
      const todo = l.todo;
      l.todo = [];
      l.timer = null;
      setItems((m) => todo.reduce((next, f) => f(next), m));
    }, LAND);
  };
  useEffect(
    () => () => {
      clearTimeout(landing.current.timer);
      landing.current = { todo: [], timer: null };
    },
    [],
  );
  const ids = canvases.map((c) => c.id).join(',');
  useEffect(() => {
    const list = ids ? ids.split(',') : [];
    const a = asked.current;
    const again = a.visit !== visit;
    a.visit = visit;
    if (again && list.length) {
      if (Date.now() - a.wholeAt >= ITEMS_WHOLE_EVERY) {
        // Once in a long while a visit reads every canvas again, keeping
        // what's known meanwhile.
        a.ids = new Set();
      } else {
        // Else only the nodes changed since, deleted ones too, on the
        // canvases whose answers have come (one still on its way is fresh).
        const held = list.filter(
          (id) => a.ids.has(id) && marks.current.has(id),
        );
        for (const some of runsOf(held, CHANGES_OF)) {
          const from = Math.min(...some.map((id) => marks.current.get(id)));
          const since = new Date(from - ITEMS_OVERLAP).toISOString();
          allRows((a0, b0) =>
            db
              .from('canvas_items')
              .select(ITEM_COLS + ',deleted')
              .in('canvas_id', some)
              .gte('updated_at', since)
              .order('updated_at')
              .order('id')
              .range(a0, b0),
          ).then(
            ({ data, error }) => {
              if (error) return unread(some);
              read(some, data);
              if (data.length) land((m) => putChanges(m, data));
            },
            () => unread(some),
          );
        }
      }
    }
    const todo = list.filter((id) => !a.ids.has(id));
    if (todo.length && !a.ids.size) a.wholeAt = Date.now();
    // Ten canvases a request, not one each: fewer requests, and the studio
    // draws once for the answers that land together rather than once a
    // canvas.
    for (const some of runsOf(todo, 10)) {
      for (const id of some) a.ids.add(id);
      allRows((from, to) =>
        db
          .from('canvas_items')
          .select(ITEM_COLS)
          .in('canvas_id', some)
          .eq('deleted', false)
          .order('id')
          .range(from, to),
      )
        .catch(() => ({ data: null }))
        .then(({ data }) => {
          // One that couldn't be read adds nothing, and is asked for again
          // on the next visit.
          if (data) read(some, data);
          else unread(some);
          land((m) => {
            const next = { ...m };
            for (const id of some) next[id] = [];
            for (const r of data || []) next[r.canvas_id]?.push(r);
            return next;
          });
        });
    }
  }, [ids, visit]);
  return useMemo(() => {
    const list = ids ? ids.split(',') : [];
    const files = new Map(),
      runs = new Map();
    const add = (m, key, at) => m.set(key, [...(m.get(key) || []), at]);
    for (const canvas of list)
      for (const { id: node, content: c } of items[canvas] || []) {
        const at = { canvas, node };
        if (c.assetId) add(files, c.assetId, at);
        if (c.pick && c.pick !== c.assetId) add(files, c.pick, at);
        // A document's PDF.
        if (c.pdfId) add(files, c.pdfId, at);
        for (const j of c.jobs || (c.jobId ? [c.jobId] : [])) add(runs, j, at);
      }
    // Kept between visits, as the canvases read are.
    const nodes = Object.values(items)
      .flat()
      .map((r) => r.content)
      .filter((c) => c?.jobs || c?.jobId);
    return {
      files,
      runs,
      nodes,
      // Each canvas's items as read (the Sites page groups its sites).
      items,
      ready: new Set(list.filter((id) => items[id])),
    };
  }, [ids, items]);
}
/** Every canvas and node showing `asset` in `index` (useCanvasFiles). Files
    a run makes along the way (such as the image a 3D model was made from)
    aren't its outputs. */
export const canvasesOf = (index, asset) => [
  ...(index.files.get(asset.id) || []),
  ...((!/\/prepared-\d+$/.test(asset.storage_path) &&
    index.runs.get(asset.storage_path.split('/')[1])) ||
    []),
];

export default function CanvasCards({
  canvases,
  snaps,
  boards,
  editable,
  openCanvas,
  canvasDrag,
  canvasMenu,
  swatch,
  project,
  showProject,
  trash,
}) {
  return canvases.map((c) => {
    const snap = snaps?.get(c.id);
    const board = boards.get(c.id);
    const n = snap ? snap.nodes : board?.nodes.length;
    const at = snap ? snap.edited : board && !board.failed && board.at;
    // On Home, the project it's in, over its miniature.
    const folder = !trash && project?.(c);
    // In the Trash (`trash`: can, restore, by), a card says when it was
    // deleted and by whom, and clicking it restores it, as a file's tile
    // does, for those who may.
    const can = trash ? trash.can(c) : editable;
    const binnedBy = trash?.by(c.deleted_by);
    return (
      <div key={c.id} className="lv-ccard">
        <a
          href={canvasHash(c.id)}
          className="lv-ccard-a"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (!trash) openCanvas(c.id);
            else if (can) trash.restore(c);
          }}
          {...(trash
            ? {
                'aria-label': can ? `Restore ${c.name}` : undefined,
                draggable: false,
              }
            : canvasDrag(c))}
        >
          {snap ? <Snap snap={snap} /> : <Thumb board={board} />}
          <span className="lv-ccard-meta">
            <span className="board-sw" style={boardStyle(c, swatch(c.id))} />
            <span className="lv-ccard-t">
              <b className="lv-ellipsis">{c.name}</b>
              <small className="lv-ellipsis">
                {trash
                  ? `Deleted ${since(c.deleted_at, { on: true })}${binnedBy ? ' by ' + (binnedBy === 'You' ? 'you' : binnedBy) : ''}`
                  : at
                    ? `${edited(at)} · ${n} ${globalThis.filMacLanguage === 'de' ? (n === 1 ? 'Element' : 'Elemente') : (n === 1 ? 'node' : 'nodes')}`
                    : '\u00a0'}
              </small>
            </span>
          </span>
        </a>
        {folder && (
          <a
            href="#library"
            className="lv-ccard-proj"
            aria-label={`Open the project ${folder.name}`}
            onClick={() => showProject(folder.id)}
          >
            <Icon name="folder" />
            <span className="lv-ellipsis">{folder.name}</span>
          </a>
        )}
        {trash && can && (
          <span className="lv-restore">
            <Icon name="undo" />
            Restore
          </span>
        )}
        {can && (
          <button
            type="button"
            className="icon-btn lv-ccard-more"
            aria-label={`Options for ${c.name}`}
            onClick={(e) => canvasMenu(e.currentTarget, c)}
          >
            <Icon name="dots" />
          </button>
        )}
      </div>
    );
  });
}
