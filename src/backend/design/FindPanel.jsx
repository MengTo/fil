import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui.jsx';
import { replaceable } from './findText.js';

/* Find, in the Design tab's left panel (⌘F): words, alt text and layers on
   this page and the site's other pages, each a row to go to; and those words
   replaced, one at a time or all of them. What's asked for is the studio's
   (DesignStudio.jsx), so it stays as pages change. */

const KIND_ICON = { text: 'type', alt: 'image', name: 'frame' };
// A page's rows shown before "and more".
const ROWS = 60;

function Row({ hit, on, onGo }) {
  const ref = useRef(null);
  useEffect(() => {
    if (on) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [on]);
  return (
    <button
      ref={ref}
      type="button"
      className={'dz-find-row' + (on ? ' on' : '')}
      aria-pressed={on}
      onClick={() => onGo(hit)}
    >
      <Icon name={KIND_ICON[hit.kind]} />
      <span className="dz-find-text">
        {hit.before}
        <mark>{hit.match}</mark>
        {hit.after}
      </span>
      {hit.count > 1 && <small>{hit.count}</small>}
    </button>
  );
}

function Group({ name, hits, cur, onGo }) {
  return (
    <section className="dz-find-page">
      <h4>
        <span className="lv-ellipsis">{name}</span>
        <small>{hits.length}</small>
      </h4>
      {hits.slice(0, ROWS).map((h) => (
        <Row
          key={h.path}
          hit={h}
          on={cur?.path === h.path && cur?.key === h.key}
          onGo={onGo}
        />
      ))}
      {hits.length > ROWS && (
        <p className="dz-find-more">And {hits.length - ROWS} more</p>
      )}
    </section>
  );
}

/** `find`: what's asked ({ query, to, matchCase, cur, run }) and `change(p)`
    to change it; `here` this page's name and rows, `others` other pages'
    rows, `busy` while they're being read; `onGo`, `onStep(±1)`, `onReplace`,
    `onReplaceAll` and `onClose` do the rest. `focus` changes each time ⌘F
    asks for the box. */
export default function FindPanel({
  find,
  change,
  here,
  others,
  busy,
  canReplace,
  onGo,
  onStep,
  onReplace,
  onReplaceAll,
  onClose,
  focus,
  unit = 'pages',
  hint = 'Words, alt text and layers, on this page and the site’s other pages.',
}) {
  const box = useRef(null);
  // A second press says yes to changing other pages, which undo one by one.
  const [sure, setSure] = useState(false);
  useEffect(() => {
    box.current?.focus();
    box.current?.select();
  }, [focus]);
  useEffect(() => setSure(false), [find.query, find.to, find.matchCase]);
  const asked = !!find.query.trim();
  const total =
    here.hits.length + others.reduce((n, o) => n + o.hits.length, 0);
  const all = [...here.hits, ...others.flatMap((o) => o.hits)];
  const place = find.cur
    ? all.findIndex((h) => h.key === find.cur.key && h.path === find.cur.path)
    : -1;
  const words = replaceable(all);
  const pagesWith =
    (replaceable(here.hits) ? 1 : 0) +
    others.filter((o) => replaceable(o.hits)).length;
  const running = !!find.run;
  const curHit = place >= 0 ? all[place] : null;
  const keys = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      return onClose();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      onStep(e.shiftKey ? -1 : 1);
    }
  };
  return (
    <div className="dz-find">
      <div className="dz-find-fields">
        <label className="dz-find-field">
          <Icon name="search" />
          <input
            ref={box}
            type="text"
            value={find.query}
            placeholder="Find or #ID"
            aria-label="Find"
            spellCheck={false}
            disabled={running}
            onChange={(e) => change({ query: e.target.value, cur: null })}
            onKeyDown={keys}
          />
          <button
            type="button"
            className={'dz-find-case' + (find.matchCase ? ' on' : '')}
            aria-label="Match case"
            aria-pressed={find.matchCase}
            data-tip="Match case"
            disabled={running}
            onClick={() => change({ matchCase: !find.matchCase, cur: null })}
          >
            Aa
          </button>
        </label>
        <label className="dz-find-field">
          <Icon name="pencil" />
          <input
            type="text"
            value={find.to}
            placeholder="Replace with"
            aria-label="Replace with"
            spellCheck={false}
            disabled={running}
            onChange={(e) => change({ to: e.target.value })}
            onKeyDown={keys}
          />
        </label>
      </div>
      {asked && (
        <div className="dz-find-bar">
          <span className="dz-find-count" aria-live="polite">
            {running
              ? `Replacing on ${find.run.total - find.run.pages.length + 1} of ${find.run.total} pages…`
              : total
                ? `${place >= 0 ? `${place + 1} of ` : ''}${total} ${total === 1 ? 'place' : 'places'}${others.length + (here.hits.length ? 1 : 0) > 1 ? ` in ${(here.hits.length ? 1 : 0) + others.length} ${unit}` : ''}`
                : busy
                  ? 'Looking…'
                  : 'Nothing found'}
          </span>
          {total > 1 && !running && (
            <span className="dz-find-steps">
              <button
                type="button"
                className="icon-btn"
                aria-label="Previous"
                data-tip="Previous"
                onClick={() => onStep(-1)}
              >
                <Icon name="chev-u" />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Next"
                data-tip="Next"
                onClick={() => onStep(1)}
              >
                <Icon name="chev-d" />
              </button>
            </span>
          )}
        </div>
      )}
      {asked && canReplace && words > 0 && !running && (
        <div className="dz-find-acts">
          <button
            type="button"
            className="btn btn-sm"
            disabled={curHit?.kind === 'name'}
            onClick={onReplace}
          >
            Replace
          </button>
          {sure ? (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                setSure(false);
                onReplaceAll();
              }}
            >
              Replace in {pagesWith} {unit}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => (pagesWith > 1 ? setSure(true) : onReplaceAll())}
            >
              Replace all {words}
            </button>
          )}
        </div>
      )}
      {asked ? (
        <div className="dz-find-list">
          {here.hits.length > 0 && (
            <Group
              name={here.name}
              hits={here.hits}
              cur={find.cur}
              onGo={onGo}
            />
          )}
          {others.map((o) => (
            <Group
              key={o.key}
              name={o.name}
              hits={o.hits}
              cur={find.cur}
              onGo={onGo}
            />
          ))}
        </div>
      ) : (
        <p className="dz-find-hint">{hint}</p>
      )}
    </div>
  );
}
