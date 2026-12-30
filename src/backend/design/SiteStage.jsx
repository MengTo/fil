import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useStage } from './stageStore.js';
import { withFit, fitGuard, FIT_MAX, FIT_MIN } from './frameFit.js';
import { withInteractions } from '../interactions.js';
import { designOps } from './ops.js';

/* The site under the Design tab's stage, as Figma Sites shows it: every
   page of the site a row of its breakpoints (Desktop, Tablet, Phone), each
   a live preview of the page at that width, as tall as the page is there.
   The editor shown draws the stage over it (its own page's frame at the
   breakpoint it edits, the selection, the labels, the site's parts) and
   says where everything goes (the store's scene); this layer is the
   studio's, so its previews stay loaded when another page opens, and the
   camera doesn't move.

   A preview shows the page as the editor has it now (a page open here)
   or its newest version; a change made in one breakpoint is made in the
   others as it's made, in place (the editor's ops, as its own frame takes
   them). It's drawn only near the view; a new document loads behind the
   one shown, so it never flickers. */

/** How far past the view a preview is drawn, in screens. */
const NEAR = 0.6;
/** How long a preview out of view stays loaded. */
const LINGER = 6000;

export default function SiteStage({
  store,
  visible,
  current,
  pages,
  workspaceId,
}) {
  const scene = useStage(store, (s) => s.scene);
  const cam = useStage(store, (s) => s.cam);
  const docs = useStage(store, (s) => s.docs);
  const bgs = useStage(store, (s) => s.bgs);
  // Only under the page whose scene it is (not a design system's own
  // view, the data's or an app's).
  const show = !!(visible && scene && cam && scene.key === current);

  // Each page's text as the previews show it: the editor's document for a
  // page open here, else its newest version (read once per version).
  const [saved, setSaved] = useState(() => new Map());
  const reading = useRef(new Set());
  const byKey = useMemo(
    () => new Map((pages || []).map((p) => [p.key, p])),
    [pages],
  );
  const keys = useMemo(
    () => [...new Set((scene?.frames || []).map((f) => f.key))],
    [scene?.frames],
  );
  useEffect(() => {
    for (const k of keys) {
      const a = byKey.get(k)?.asset;
      if (
        !a?.url ||
        docs.has(k) ||
        saved.get(k)?.id === a.id ||
        reading.current.has(a.id)
      )
        continue;
      reading.current.add(a.id);
      store
        .text(a)
        .then((t) => store.livify(t, workspaceId || a.workspace_id))
        .then((html) => {
          store.setPaperWidth(k, html);
          setSaved((m) => new Map(m).set(k, { id: a.id, html }));
        })
        .catch(() => {})
        .finally(() => reading.current.delete(a.id));
    }
  }, [keys, byKey, docs, saved, store, workspaceId]);
  // A design system's changes not yet saved, as the page shown has them.
  const look = scene?.look || null;
  const add = look?.css
    ? (look.fonts || [])
        .map(
          (f) =>
            `<link rel="stylesheet" href="${String(f).replace(/"/g, '&quot;')}">`,
        )
        .join('') + `<style data-fil-look>${look.css}</style>`
    : '';
  // A version being looked at: each page as it was then (its own frames,
  // the other pages), a document of its own.
  const moment = useStage(store, (s) => s.moment);
  const then = (k) => !!moment?.html.has(k);
  const htmlOf = (k) =>
    then(k) ? moment.html.get(k) : (docs.get(k) ?? saved.get(k)?.html ?? null);
  // How many of its editor's changes a page's document has in it.
  const seqOf = (k) => (!then(k) && docs.has(k) ? store.docSeq(k) : null);
  const epochOf = (k) =>
    then(k) ? -moment.n : docs.has(k) ? store.docEpoch(k) : 0;

  // Which previews are drawn: those near the view, the page being edited
  // (all its breakpoints), and those not yet measured (two at a time);
  // one out of view a while is let go.
  const seen = useRef(new Map());
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!show) return;
    const t = setInterval(() => setTick((n) => n + 1), 2000);
    return () => clearInterval(t);
  }, [show]);
  const rect = scene?.rect;
  const heights = useStage(store, (s) => s.heights);
  // (Put away, under a design system's own view or the data's, they stay
  // as they were, loaded, so coming back shows them at once.)
  const lastDrawn = useRef(new Set());
  const [rest, setRest] = useState(null);
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setRest(cam), 120);
    return () => clearTimeout(id);
  }, [cam, show]);
  const drawn = useMemo(() => {
    const out = new Set();
    if (!show || !rect) return lastDrawn.current;
    const now = Date.now();
    const vx0 = (-cam.x - rect.width * NEAR) / cam.z,
      vy0 = (-cam.y - rect.height * NEAR) / cam.z,
      vx1 = (rect.width * (1 + NEAR) - cam.x) / cam.z,
      vy1 = (rect.height * (1 + NEAR) - cam.y) / cam.z;
    let measuring = 0;
    for (const f of scene.frames) {
      const id = f.key + '|' + f.bp;
      const near = f.x < vx1 && f.x + f.w > vx0 && f.y < vy1 && f.y + f.h > vy0;
      // A Pen frame carries its own size. Avoid waking a full browser
      // document merely to measure an offscreen sheet.
      const close = f.artboard
        ? f.x * cam.z + cam.x < rect.width * 1.12 && (f.x + f.w) * cam.z + cam.x > -rect.width * .12 &&
          f.y * cam.z + cam.y < rect.height * 1.12 && (f.y + f.h) * cam.z + cam.y > -rect.height * .12
        : near;
      if (f.key === scene.key || (close && (!f.artboard || cam === rest || lastDrawn.current.has(id))))
        seen.current.set(id, now);
      const recent = now - (seen.current.get(id) || 0) < (f.artboard ? 650 : LINGER);
      if (recent) out.add(id);
      else if (!f.artboard && htmlOf(f.key) && !heights.has(id) && measuring < 2) {
        measuring++;
        out.add(id);
      }
    }
    lastDrawn.current = out;
    return out;
    // `tick` lets go of those out of view a while.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, rect, cam, rest, scene, heights, saved, docs, tick]);

  const ed = scene?.editable;
  return (
    <div className={'dz-layer' + (scene?.frames.some((f) => f.key === scene.key && (f.artboard || f.denseSvg)) ? ' is-paper' : '')} hidden={!show} aria-hidden="true">
      {rect && (
        <div
          className="dz-layer-stage"
          style={{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            '--z': cam?.z || 1,
          }}
        >
          {cam && (
            <div
              className="dz-world"
              style={{
                transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})`,
              }}
            >
              {scene.frames.map((f) => {
                const id = f.key + '|' + f.bp;
                const covered = !!ed && ed.key === f.key && ed.bp === f.bp;
                const html = htmlOf(f.key);
                // For very large Pen pages the editor already owns a live
                // copy. Never parse that board a second time behind itself.
                // Give the active editor priority over the two previews.
                const large = f.artboard && f.key === scene.key &&
                  !then(f.key) && html?.length > 1500000;
                return (
                  <Slot
                    key={id}
                    f={f}
                    html={html}
                    seq={seqOf(f.key)}
                    epoch={epochOf(f.key)}
                    add={add}
                    bg={bgs.get(f.key) || null}
                    drawn={drawn.has(id) && (!large || (!!ed && !covered))}
                    covered={covered}
                    store={store}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** A breakpoint of a page, where the scene puts it: its preview, or the
    page's background while it isn't drawn. */
const Slot = memo(function Slot({
  f,
  html,
  seq,
  epoch,
  add,
  bg,
  drawn,
  covered,
  store,
}) {
  return (
    <div
      className={'dz-pv' + (covered ? ' is-covered' : '') + (f.artboard || f.denseSvg ? ' is-paper' : '')}
      style={{
        left: f.x,
        top: f.y,
        width: f.w,
        height: f.h,
        background: bg || undefined,
      }}
    >
      {drawn && html != null && (
        <PreviewFrame
          page={f.key}
          html={html}
          seq={seq}
          epoch={epoch}
          add={add}
          w={f.w}
          h={f.h}
          vh={f.vh}
          covered={covered}
          store={store}
          onFit={(h) => store.setHeight(f.key, f.bp, h)}
          onOver={(by) => store.setOver(f.key, f.bp, by)}
          onBg={(c) => store.setBg(f.key, c)}
        />
      )}
    </div>
  );
});

// Runs in a preview, first in its head: the editor's changes, made in
// place (ops.js), as its own frame makes them.
function receiver(token, makeOps) {
  const O = makeOps();
  addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== parent || !m || m.fil !== token) return;
    if (m.type !== 'ops') return;
    for (const op of m.ops) {
      if (op.t === 'three') continue;
      try {
        O.apply(document, op);
      } catch (err) {
        /* the preview differs; the next document puts it right */
      }
    }
  });
}
/** A preview's page: its fit script (frameFit.js) and the receiver first,
    and `add` (a design system's unsaved look) last in its head. */
function previewSrc(html, add, cfg) {
  // Its overlays closed, as the page opens, those added later too
  // (interactions.js).
  let s = withInteractions(String(html || ''), { still: true, always: true });
  if (add) {
    const at = s.search(/<\/head>/i);
    s = at >= 0 ? s.slice(0, at) + add + s.slice(at) : add + s;
  }
  s = withFit(s, cfg);
  const code =
    `(${receiver.toString()})(${JSON.stringify(cfg.token)}, ${designOps.toString()});`.replace(
      /<\/(script)/gi,
      '<\\/$1',
    );
  const tag = '<script data-fil-ops>' + code + '</script>';
  const at = s.indexOf('<script data-fil-fit>');
  return at >= 0 ? s.slice(0, at) + tag + s.slice(at) : tag + s;
}

/** Ops a preview may still need, at most this many. */
const LOG = 400;
let nextId = 0;
/** A page in a sandboxed frame at one breakpoint: scripts run, nothing
    reaches the studio but its height. The editor's changes to it arrive as
    they're made and are made in place; a new document (one with changes it
    hasn't had, another look) loads in a second frame behind the first,
    takes the changes made since, and takes its place once it's ready. */
function PreviewFrame({
  page,
  html,
  seq,
  epoch = 0,
  add,
  w,
  h,
  vh,
  covered,
  store,
  onFit,
  onOver,
  onBg,
}) {
  const [token] = useState(() => 'pv' + Math.random().toString(36).slice(2));
  const [frames, setFramesState] = useState([]);
  const framesRef = useRef(frames);
  const setFrames = (fn) => {
    const next = fn(framesRef.current);
    if (next === framesRef.current) return;
    framesRef.current = next;
    setFramesState(next);
  };
  const refs = useRef(new Map());
  // Each frame's document's count of changes, the last change it was sent,
  // and whether it listens yet (by frame).
  const book = useRef(new Map());
  const log = useRef([]);
  const guard = useRef(null);
  if (!guard.current) guard.current = fitGuard();
  const cb = useRef({ onFit, onOver, onBg, covered });
  cb.current = { onFit, onOver, onBg, covered };
  const send = (id, from) => {
    const b = book.current.get(id);
    const win = refs.current.get(id)?.contentWindow;
    if (!b || !win) return;
    for (const e of log.current)
      if (e.seq > Math.max(from, b.applied)) {
        win.postMessage({ fil: token, type: 'ops', ops: e.ops }, '*');
        b.applied = e.seq;
      }
  };
  // The editor's changes: made in place in every frame that listens.
  useEffect(
    () =>
      store.onOps(page, (s, ops) => {
        log.current.push({ seq: s, ops });
        if (log.current.length > LOG)
          log.current.splice(0, log.current.length - LOG);
        for (const [id, b] of book.current) if (b.live) send(id, b.seq ?? 0);
      }),
    // (send reads refs.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, page, token],
  );
  // A new document (or viewport height, or look): a frame behind the one
  // shown, unless the one shown has every change in it already.
  useEffect(() => {
    const cur = framesRef.current;
    const shown = cur.filter((x) => x.ready).at(-1);
    const sb = shown && book.current.get(shown.id);
    // (A whole new document, a restore or a pull, is loaded whatever changes
    // the one shown made since.)
    if (
      shown &&
      seq != null &&
      sb &&
      sb.epoch === epoch &&
      shown.vh === vh &&
      shown.add === add &&
      sb.seq != null &&
      sb.applied >= seq
    )
      return;
    const src = previewSrc(html, add, {
      token,
      vh,
      settle: true,
      min: FIT_MIN,
      max: FIT_MAX,
    });
    setFrames((c) => {
      // (One with this document already, unless changes were made in it
      // since, or it's an earlier load of it: a restore can bring back the
      // text a frame started from.)
      if (
        c.some((x) => {
          const b = book.current.get(x.id);
          return (
            x.src === src &&
            b?.epoch === epoch &&
            (b?.applied ?? 0) <= (b?.seq ?? 0)
          );
        })
      )
        return c;
      guard.current.reset();
      // (One taking another's place shows at once: only the first fades in.)
      const next = {
        id: ++nextId,
        src,
        vh,
        add,
        ready: false,
        swap: c.length > 0,
      };
      book.current.set(next.id, { seq, epoch, applied: seq ?? 0, live: false });
      // (At most one waiting: a newer one replaces it.)
      return [...c.filter((x) => x.ready).slice(-1), next];
    });
    // (On the document, its count, the height or the look.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, seq, epoch, vh, add, token]);
  useEffect(() => {
    const heard = (e) => {
      const m = e.data;
      if (!m || m.fil !== token || m.type !== 'fit') return;
      const from = [...refs.current.entries()].find(
        ([, el]) => el?.contentWindow === e.source,
      );
      if (!from) return;
      const id = from[0];
      const cur = framesRef.current;
      const it = cur.find((x) => x.id === id);
      if (!it) return;
      // It listens: the changes made since its document, then each as made.
      const b = book.current.get(id);
      if (b && !b.live) {
        b.live = true;
        if (b.seq != null) send(id, b.seq);
      }
      const last = cur.at(-1);
      // Heights count from the newest frame.
      if (it === last && m.h > 0 && !cb.current.covered) {
        const ok = guard.current.take(m.h);
        if (ok) cb.current.onFit(ok);
        cb.current.onOver(m.over || 0);
      }
      if (m.ready && m.bg) cb.current.onBg(m.bg);
      if (!m.ready || it.ready) return;
      // Ready: it shows over the one before, which goes once it's drawn.
      setFrames((c) => c.map((x) => (x === it ? { ...x, ready: true } : x)));
      setTimeout(
        () =>
          setFrames((c) =>
            c.some((x) => x.id === id && x.ready)
              ? c.filter((x) => x.id >= id)
              : c,
          ),
        150,
      );
    };
    addEventListener('message', heard);
    return () => removeEventListener('message', heard);
    // (send reads refs.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  // Frames gone: their books too.
  useEffect(() => {
    for (const id of book.current.keys())
      if (!frames.some((x) => x.id === id)) book.current.delete(id);
  }, [frames]);
  // One that never says it's ready shows anyway.
  const waiting = frames.find((x) => !x.ready);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(
      () =>
        setFrames((cur) =>
          cur.at(-1)?.id === waiting.id ? [{ ...waiting, ready: true }] : cur,
        ),
      3500,
    );
    return () => clearTimeout(t);
    // (setFrames reads refs.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting]);
  return frames.map((x) => (
    <iframe
      key={x.id}
      ref={(el) =>
        el ? refs.current.set(x.id, el) : refs.current.delete(x.id)
      }
      className={
        'dz-pv-frame' +
        (x.ready ? ' is-ready' : '') +
        (x.swap ? ' is-swap' : '')
      }
      title="Preview"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      tabIndex={-1}
      srcDoc={x.src}
      style={{ width: w, height: Math.max(1, h) }}
    />
  ));
}
