import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../ui.jsx';
import { KIND_ICON } from './DesignInspector.jsx';
import { Popover } from './designFields.jsx';
import { IconPicker } from './IconPicker.jsx';
import { ScenePicker } from './ScenePicker.jsx';
import { iconSvg } from './icons.js';

/* The Design tab's left panel: the page's layers as a tree (as Figma's
   Layers), the Three.js scene's objects, and what can be inserted. */

const CONTAINER =
  /^(div|section|header|footer|main|nav|article|aside|form|ul|ol|li|figure|body|g|svg|a|blockquote|details|table|tbody|thead|tr|td|th)$/i;

/** The page's layers. `tree` comes from layersOf; `sel` and `hover` are
    ids; `onMove(ids, parent, before)` re-parents dragged rows. */
export function LayersTree({
  tree,
  sel,
  hover,
  locked,
  onSelect,
  onHover,
  onToggleHidden,
  onToggleLock,
  onRename,
  onMove,
  onMenu,
  bpRows,
  isHidden,
  hereLabel = '',
}) {
  const [open, setOpen] = useState(() => new Set([tree?.id]));
  const [naming, setNaming] = useState(null);
  const [drag, setDrag] = useState(null);
  const rows = useRef(new Map());
  const list = useRef(null);
  // Parents of the selection open, so it's always in view.
  const parents = useMemo(() => {
    const up = new Map();
    const walk = (n, p) => {
      up.set(n.id, p);
      n.kids.forEach((k) => walk(k, n.id));
    };
    if (tree) walk(tree, null);
    return up;
  }, [tree]);
  useEffect(() => {
    if (!sel.length) return;
    setOpen((o) => {
      const next = new Set(o);
      let changed = false;
      for (const id of sel)
        for (let p = parents.get(id); p; p = parents.get(p))
          if (!next.has(p)) {
            next.add(p);
            changed = true;
          }
      return changed ? next : o;
    });
  }, [sel, parents]);
  const flat = useMemo(() => {
    const out = [];
    const walk = (n, depth) => {
      out.push({ n, depth, index: out.length });
      if (open.has(n.id)) n.kids.forEach((k) => walk(k, depth + 1));
    };
    if (tree) walk(tree, 0);
    return out;
  }, [tree, open]);

  // Keep the entire tree for selection, search and reordering. On big pages
  // only paint rows near the scroll port. The pitch is the 28px row + 1px gap.
  const pitch = 29;
  const windowed = flat.length > 300;
  const [range, setRange] = useState([0, 60]);
  useLayoutEffect(() => {
    if (!windowed) return;
    const root = list.current;
    const port = root.parentElement;
    const read = () => {
      const top = port.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const lo = Math.max(0, Math.floor(top / pitch) - 12);
      const hi = Math.ceil((top + port.clientHeight) / pitch) + 12;
      setRange((r) => r[0] === lo && r[1] === hi ? r : [lo, hi]);
    };
    read();
    port.addEventListener('scroll', read, { passive: true });
    const observer = new ResizeObserver(read);
    observer.observe(port);
    return () => {
      port.removeEventListener('scroll', read);
      observer.disconnect();
    };
  }, [windowed, flat.length]);
  useLayoutEffect(() => {
    const id = sel[sel.length - 1];
    if (!id) return;
    const el = rows.current.get(id);
    if (el) {
      // New browsers may return a Promise. A React effect can only return
      // its cleanup function, so never return the scrolling result.
      el.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (!windowed) return;
    const i = flat.findIndex(({ n }) => n.id === id);
    if (i < 0) return;
    const port = list.current.parentElement;
    const dy = list.current.getBoundingClientRect().top - port.getBoundingClientRect().top;
    port.scrollTop += dy + i * pitch - (port.clientHeight - pitch) / 2;
  }, [sel, open, windowed, flat]);

  const visible = windowed ? flat.slice(range[0], range[1]) : flat;
  // A rename in progress must survive scrolling off screen and back.
  if (windowed && naming) {
    const edit = flat.find(({ n }) => n.id === naming);
    if (edit && !visible.includes(edit)) visible.push(edit);
  }
  const visibleRows = useRef(visible);
  useLayoutEffect(() => {
    visibleRows.current = visible;
  });
  const inSel = new Set(sel);
  const under = (id, top) => {
    for (let p = id; p; p = parents.get(p)) if (p === top) return true;
    return false;
  };

  // Dragging rows: before, after or into the row under the pointer.
  const start = (e, n) => {
    if (e.button !== 0 || naming || n.id === tree.id) return;
    const y0 = e.clientY;
    const ids = inSel.has(n.id) ? sel.filter((id) => id !== tree.id) : [n.id];
    let moved = false,
      target = null;
    const move = (ev) => {
      if (!moved && Math.abs(ev.clientY - y0) < 4) return;
      moved = true;
      let best = null;
      for (const { n: m, depth } of visibleRows.current) {
        const el = rows.current.get(m.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (ev.clientY < r.top || ev.clientY > r.bottom) continue;
        if (ids.some((id) => under(m.id, id))) break;
        const k = (ev.clientY - r.top) / r.height;
        const can = CONTAINER.test(m.tag);
        const where =
          m.id === tree.id
            ? 'in'
            : k < (can ? 0.3 : 0.5)
              ? 'before'
              : can && k < 0.7
                ? 'in'
                : 'after';
        best = { id: m.id, where, depth, r };
        break;
      }
      target = best;
      setDrag({ ids, target: best });
    };
    const up = (ev) => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      setDrag(null);
      if (ev.type === 'pointercancel') return;
      if (!moved || !target) return;
      const t = target;
      if (t.where === 'in') return onMove(ids, t.id, null);
      const p = parents.get(t.id);
      if (!p) return;
      const sibs = flat
        .filter((x) => parents.get(x.n.id) === p)
        .map((x) => x.n.id);
      const kids = tree && findNode(tree, p)?.kids.map((k) => k.id);
      const order = kids || sibs;
      const i = order.indexOf(t.id);
      const before =
        t.where === 'before'
          ? t.id
          : order.slice(i + 1).find((id) => !ids.includes(id)) || null;
      onMove(ids, p, before);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };

  const lr = drag?.target && list.current?.getBoundingClientRect();
  return (
    <div
      className="dz-layers"
      style={windowed ? { height: flat.length * pitch - 1, overflowAnchor: 'none' } : undefined}
      ref={list}
      role="tree"
      aria-label="Layers"
      aria-multiselectable="true"
      onPointerLeave={() => onHover(null)}
    >
      {visible.map(({ n, depth, index }) => {
        const on = inSel.has(n.id);
        const lock = locked.has(n.id);
        const shut = !open.has(n.id);
        const off = isHidden ? isHidden(n.id) : n.hidden;
        return (
          <div
            key={n.id}
            ref={(el) =>
              el ? rows.current.set(n.id, el) : rows.current.delete(n.id)
            }
            role="treeitem"
            aria-selected={on}
            aria-expanded={n.kids.length ? !shut : undefined}
            className={
              'ly dz-ly' +
              (on ? ' on' : '') +
              (hover === n.id && !on ? ' hov' : '') +
              (off ? ' dim' : '') +
              (drag?.target?.id === n.id && drag.target.where === 'in'
                ? ' drop-in'
                : '')
            }
            style={{
              paddingLeft: 4 + depth * 14,
              ...(windowed ? { position: 'absolute', top: index * pitch, left: 0, right: 0 } : {}),
            }}
            onPointerEnter={() => onHover(n.id)}
            onPointerDown={(e) => start(e, n)}
            onClick={(e) =>
              onSelect(n.id, e.shiftKey || e.metaKey || e.ctrlKey)
            }
            onDoubleClick={() => n.id !== tree.id && setNaming(n.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              if (!on) onSelect(n.id, false);
              onMenu({ x: e.clientX, y: e.clientY });
            }}
          >
            <button
              type="button"
              className={'dz-tw' + (n.kids.length ? '' : ' none')}
              aria-label={shut ? 'Expand' : 'Collapse'}
              tabIndex={-1}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setOpen((o) => {
                  const next = new Set(o);
                  if (next.has(n.id)) next.delete(n.id);
                  else next.add(n.id);
                  return next;
                });
              }}
            >
              <Icon name={shut ? 'chev-r' : 'chev-d'} />
            </button>
            <span
              className={
                'dz-ly-ic' + (n.comp ? ' comp' : n.data ? ' data' : '')
              }
            >
              <Icon
                name={
                  n.comp === 'main'
                    ? 'component'
                    : n.comp
                      ? 'diamond'
                      : n.data === 'list'
                        ? 'stack-v'
                        : KIND_ICON[n.kind] || 'frame'
                }
              />
            </span>
            {naming === n.id ? (
              <input
                className="dz-ly-name"
                autoFocus
                defaultValue={n.name}
                aria-label="Layer name"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') e.target.blur();
                  if (e.key === 'Escape') setNaming(null);
                }}
                onBlur={(e) => {
                  setNaming(null);
                  const v = e.target.value.trim();
                  if (v !== n.name) onRename(n.id, v);
                }}
              />
            ) : (
              <>
                <span
                  className={
                    't' + (n.comp ? ' comp' : '') + (n.copy ? ' copy' : '')
                  }
                  data-tip={
                    n.copy
                      ? 'An entry of the list: its layers change with the first one'
                      : undefined
                  }
                >
                  {n.name}
                </span>
                {n.overlay && <span className="dz-ly-tag">Overlay</span>}
                {n.moves && (
                  <span className="dz-ly-mv" data-tip="Motion">
                    <Icon name="sparkle" />
                  </span>
                )}
                {n.data === 'bound' && (
                  <span className="dz-ly-data" data-tip="Shows the site’s data">
                    <Icon name="database" />
                  </span>
                )}
                {bpRows?.get(n.id) && (
                  <span
                    className="dz-ly-bp"
                    data-tip={`Changed at ${bpRows
                      .get(n.id)
                      .map((b) => (b === 'tablet' ? 'Tablet' : 'Phone'))
                      .join(' and ')}`}
                  >
                    {bpRows.get(n.id).map((b) => (
                      <i key={b} className={'is-' + b} />
                    ))}
                  </span>
                )}
              </>
            )}
            {n.id !== tree.id && (
              <span className="dz-ly-acts">
                <button
                  type="button"
                  className={'dz-ly-b' + (lock ? ' set' : '')}
                  aria-label={lock ? 'Unlock' : 'Lock'}
                  data-tip={
                    lock ? 'Unlock' : 'Lock (can’t be picked on the page)'
                  }
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(n.id);
                  }}
                >
                  <Icon name={lock ? 'lock' : 'unlock'} />
                </button>
                <button
                  type="button"
                  className={'dz-ly-b' + (off ? ' set' : '')}
                  aria-label={`${off ? 'Show' : 'Hide'}${hereLabel}`}
                  data-tip={`${off ? 'Show' : 'Hide'}${hereLabel}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleHidden(n.id);
                  }}
                >
                  <Icon name={off ? 'eye-off' : 'eye'} />
                </button>
              </span>
            )}
          </div>
        );
      })}
      {drag?.target && drag.target.where !== 'in' && lr && (
        <span
          className="dz-ly-line"
          style={{
            top:
              (drag.target.where === 'before'
                ? drag.target.r.top
                : drag.target.r.bottom) -
              lr.top +
              list.current.scrollTop -
              1,
            left: 4 + drag.target.depth * 14 + 18,
          }}
        />
      )}
    </div>
  );
}
function findNode(n, id) {
  if (n.id === id) return n;
  for (const k of n.kids) {
    const f = findNode(k, id);
    if (f) return f;
  }
  return null;
}

const ICON3 = (t) =>
  /Light/.test(t)
    ? 'bulb'
    : /Camera/.test(t)
      ? 'camera'
      : t === 'Scene'
        ? 'globe'
        : t === 'Group' || t === 'Object3D'
          ? 'group'
          : 'cube';

/** A Three.js scene's objects. */
export function SceneTree({ tree, sel, onSelect, onToggle }) {
  const [shut, setShut] = useState(() => new Set());
  if (!tree)
    return (
      <p className="as-note">
        The scene appears here once it has drawn its first frame.
      </p>
    );
  const flat = [];
  const walk = (n, depth) => {
    flat.push({ n, depth });
    if (!shut.has(n.p)) n.k.forEach((k) => walk(k, depth + 1));
  };
  walk(tree, 0);
  return (
    <div className="dz-layers" role="tree" aria-label="Scene">
      {flat.map(({ n, depth }) => (
        <div
          key={n.p || 'scene'}
          role="treeitem"
          aria-selected={sel === n.p}
          className={
            'ly dz-ly' + (sel === n.p ? ' on' : '') + (n.v ? '' : ' dim')
          }
          style={{ paddingLeft: 4 + depth * 14 }}
          onClick={() => onSelect(n.p)}
        >
          <button
            type="button"
            className={'dz-tw' + (n.k.length ? '' : ' none')}
            aria-label="Expand"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              setShut((s) => {
                const next = new Set(s);
                if (next.has(n.p)) next.delete(n.p);
                else next.add(n.p);
                return next;
              });
            }}
          >
            <Icon name={shut.has(n.p) ? 'chev-r' : 'chev-d'} />
          </button>
          <span className="dz-ly-ic">
            <Icon name={ICON3(n.t)} />
          </span>
          <span className="t">{n.n || n.t}</span>
          {n.more > 0 && <span className="s">+{n.more}</span>}
          {n.p !== '' && (
            <span className="dz-ly-acts">
              <button
                type="button"
                className={'dz-ly-b' + (n.v ? '' : ' set')}
                aria-label={n.v ? 'Hide' : 'Show'}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggle(n.p, !n.v);
                }}
              >
                <Icon name={n.v ? 'eye' : 'eye-off'} />
              </button>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** What can be added: click to put it in the selected frame (or after the
    selection). A kind of section opens its layouts to pick from, Icon the
    icon library. */
export function InsertPanel({
  items,
  onInsert,
  onDragItem = null,
  onPlaced = null,
  scenes = null,
  note = 'Click to add inside the selected frame, or after the selected layer, or drag it to where it goes.',
}) {
  const groups = [...new Set(items.map((i) => i.group))];
  // An item that asks first (an embed's link, a section's layout): { item, at }.
  const [asking, setAsking] = useState(null);
  // What goes in once it's been asked for: where it was dragged to, if it was.
  const insert = (it, input) =>
    asking?.place ? onPlaced(asking.place, it, input) : onInsert(it, input);
  const drag = (e, i) => {
    if (!onDragItem || i.agent) return;
    const tile = e.currentTarget;
    onDragItem(
      e,
      {
        label: i.label,
        section: !!(i.section || i.layouts),
        top: i.place === 'top',
      },
      (place) => {
        if (!place) return;
        if (i.layouts) return onPlaced(place, i.layouts[0]);
        if (i.ask || i.icons || i.scenes)
          return setAsking({
            item: i,
            at: tile.getBoundingClientRect(),
            place,
          });
        return onPlaced(place, i);
      },
    );
  };
  return (
    <div className="dz-insert">
      {groups.map((g) => (
        <section key={g}>
          <div className="ly-sec">{g}</div>
          <div className="dz-ins-grid">
            {items
              .filter((i) => i.group === g)
              .map((i) => (
                <button
                  key={i.key}
                  type="button"
                  className="dz-ins"
                  data-tip={i.tip}
                  aria-expanded={
                    i.ask || i.layouts || i.icons || i.scenes
                      ? asking?.item === i
                      : undefined
                  }
                  onPointerDown={(e) => drag(e, i)}
                  onClick={(e) =>
                    i.ask || i.layouts || i.icons || i.scenes
                      ? setAsking({
                          item: i,
                          at: e.currentTarget.getBoundingClientRect(),
                        })
                      : onInsert(i)
                  }
                >
                  <Icon name={i.icon} />
                  <span>{i.label}</span>
                  {i.kbd && <kbd>{i.kbd}</kbd>}
                </button>
              ))}
          </div>
        </section>
      ))}
      <p className="as-note">{note}</p>
      {asking &&
        (asking.item.scenes && scenes ? (
          <ScenePicker
            key={asking.item.key}
            anchor={asking.at}
            kind={asking.item.scenes}
            load={scenes}
            onPick={(scene) => insert({ ...asking.item, scene })}
            onClose={() => setAsking(null)}
          />
        ) : asking.item.icons ? (
          <IconPicker
            key={asking.item.key}
            anchor={asking.at}
            onPick={(icon) => insert({ ...asking.item, html: iconSvg(icon) })}
            onClose={() => setAsking(null)}
          />
        ) : asking.item.layouts ? (
          <InsertLayouts
            key={asking.item.key}
            item={asking.item}
            anchor={asking.at}
            onInsert={onInsert}
            onClose={() => setAsking(null)}
          />
        ) : (
          <InsertAsk
            key={asking.item.key}
            item={asking.item}
            anchor={asking.at}
            onInsert={insert}
            onClose={() => setAsking(null)}
          />
        ))}
    </div>
  );
}

/** A kind of section's layouts, beside its tile, each a sketch of it:
    the one clicked goes in. */
function InsertLayouts({ item, anchor, onInsert, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = async (l) => {
    if (busy) return;
    setBusy(true);
    const ok = await onInsert(l);
    setBusy(false);
    if (ok !== false) onClose();
  };
  return (
    <Popover anchor={anchor} title={item.tip} onClose={onClose} width={320}>
      <div className="dz-layouts">
        {item.layouts.map((l) => (
          <button
            key={l.key}
            type="button"
            className="dz-layout"
            disabled={busy}
            onClick={() => go(l)}
          >
            <svg
              viewBox="0 0 160 100"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: l.sketch }}
            />
            <span>{l.label}</span>
          </button>
        ))}
      </div>
      <p className="fz-varnote dz-layouts-note">
        In this page’s look: its colours, fonts and buttons.
      </p>
    </Popover>
  );
}

/** What an Insert item needs first (an embed's link or HTML), beside its
    tile: added once it's given, the popover left open when it can't be. */
function InsertAsk({ item, anchor, onInsert, onClose }) {
  const [v, setV] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await onInsert(item, v);
    setBusy(false);
    if (ok !== false) onClose();
  };
  const field = {
    value: v,
    placeholder: item.ask.ph,
    spellCheck: false,
    autoFocus: true,
    'aria-label': item.ask.label,
    onChange: (e) => setV(e.target.value),
    onKeyDown: (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && (!item.ask.area || e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        go();
      }
    },
  };
  return (
    <Popover
      anchor={anchor}
      title={item.label}
      onClose={onClose}
      width={item.ask.area ? 320 : 280}
    >
      <div className="fz-popgrid">
        <p className="fz-varnote">{item.ask.label}</p>
        {item.ask.area ? (
          <textarea
            className="fz-area mono"
            rows={6}
            style={{ gridColumn: '1 / -1' }}
            {...field}
          />
        ) : (
          <label className="fz-field text" style={{ gridColumn: '1 / -1' }}>
            <input type="text" {...field} />
          </label>
        )}
        <button
          type="button"
          className="btn btn-sm btn-primary"
          style={{ gridColumn: '1 / -1' }}
          disabled={busy || !v.trim()}
          onClick={go}
        >
          Insert
        </button>
      </div>
    </Popover>
  );
}
