import { family } from './vectorColors.js';
import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  useMemo,
  useId,
} from 'react';

// Use the same hit map for direct picking, thumbnails, focus previews and edits.
// A thumbnail never mounts SVG markup supplied by a document.
function ShapeIcon({ regions, item }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const draw = () => regions.thumbnail(canvas, item);
    if (!('IntersectionObserver' in window)) {
      draw();
      return;
    }
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      draw();
      watcher.disconnect();
    });
    watcher.observe(canvas);
    return () => watcher.disconnect();
  }, [regions, item]);
  return <canvas aria-hidden="true" ref={ref} width={66} height={66} />;
}

function colorNames(color) {
  const name = family(color).replace(/^(muted|pale)-/, '');
  const labels = {
    red: 'rot',
    orange: 'orange',
    yellow: 'gelb',
    lime: 'limette grün',
    green: 'grün gruen',
    teal: 'türkis tuerkis',
    cyan: 'türkis tuerkis',
    blue: 'blau',
    purple: 'violett lila',
    magenta: 'magenta',
    pink: 'rosa',
    brown: 'braun',
    gray: 'grey grau',
    white: 'weiß weiss',
    black: 'schwarz',
  };
  return name + ' ' + (labels[name] || '');
}

function position(item, size, de) {
  const x = (item.x + item.endX) / (2 * size),
    y = (item.y + item.endY) / (2 * size);
  const a =
    y < 0.38
      ? de
        ? 'Oben'
        : 'Top'
      : y > 0.62
        ? de
          ? 'Unten'
          : 'Bottom'
        : '';
  const b =
    x < 0.38
      ? de
        ? 'links'
        : 'left'
      : x > 0.62
        ? de
          ? 'rechts'
          : 'right'
        : '';
  const label = [a, b].filter(Boolean).join(' ') || (de ? 'Mitte' : 'Center');
  return label[0].toUpperCase() + label.slice(1);
}

export default function ShapePicker({
  regions,
  selected,
  disabled,
  de,
  pick,
  preview,
}) {
  const button = useRef(null),
    panel = useRef(null),
    search = useRef(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const items = useMemo(
    () =>
      [...regions.items.values()]
        .sort((a, b) => a.code - b.code)
        .map((item) => ({ ...item, label: position(item, regions.size, de) })),
    [regions, de],
  );
  const filtered = items.filter((r) =>
    [
      r.label,
      position(r, regions.size, !de),
      r.color,
      colorNames(r.color),
      r.code,
    ]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const label = de ? 'Formen' : 'Shapes';
  const marked = items.filter((r) => selected.has(r.code));
  function close(focus = false) {
    setOpen(false);
    preview(null);
    setQuery('');
    if (focus) button.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const pane = panel.current;
    const place = () => {
      const b = button.current.getBoundingClientRect();
      const frame = button.current
        .closest('.lv-editor')
        ?.querySelector('.lv-ed-frame')
        ?.getBoundingClientRect();
      const gutter = pane.offsetWidth + 20;
      const right = frame && frame.right + gutter < window.innerWidth;
      const left = frame && frame.left > gutter;
      const side = left || right;
      pane.style.left =
        (left
          ? 10
          : right
            ? window.innerWidth - gutter + 10
            : Math.max(10, Math.min(b.left, window.innerWidth - gutter + 10))) +
        'px';
      pane.style.bottom =
        (side ? Math.max(10, window.innerHeight - b.bottom) : 10) + 'px';
      pane.style.maxHeight =
        (side
          ? Math.max(100, b.bottom - 20)
          : Math.min(190, window.innerHeight - 20)) + 'px';
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(button.current.closest('form') || button.current);
    search.current.focus({ preventScroll: true });
    function outside(e) {
      if (!pane.contains(e.target) && !button.current.contains(e.target))
        close();
    }
    function key(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    }
    window.addEventListener('keydown', key, true);
    window.addEventListener('resize', place);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      resize.disconnect();
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', place);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      preview(null);
    };
  }, [open, regions, preview]);
  useEffect(() => {
    if (disabled) close();
  }, [disabled]);
  function navigate(e) {
    if (e.key === 'Enter' || (e.key === ' ' && e.target !== search.current)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.target !== search.current) e.target.click();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key))
      return;
    if (e.target === search.current && e.key !== 'ArrowDown') return;
    e.preventDefault();
    e.stopPropagation();
    const rows = [...panel.current.querySelectorAll('[data-shape]')];
    const i = rows.indexOf(e.target);
    const step = { ArrowDown: 4, ArrowUp: -4, ArrowLeft: -1, ArrowRight: 1 }[
      e.key
    ];
    const next = i < 0 ? 0 : i + step;
    if (next < 0) search.current.focus();
    else rows[Math.min(next, rows.length - 1)]?.focus();
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        className="btn btn-sm lv-shapes-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {marked.slice(0, 3).map((r) => (
          <i key={r.code} style={{ background: r.color }} />
        ))}
        {label} <span aria-hidden="true">{open ? '⌃' : '⌄'}</span>
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={label}
          ref={panel}
          className="lv-shapes"
          onKeyDown={navigate}
        >
          <div className="lv-shapes-top">
            <input
              ref={search}
              type="search"
              value={query}
              aria-label={de ? 'Formen filtern' : 'Filter shapes'}
              onFocus={() => preview(null)}
              placeholder={de ? 'Position oder Farbe' : 'Position or color'}
              onChange={(e) => {
                preview(null);
                setQuery(e.target.value);
              }}
            />
            <button
              className="btn btn-sm"
              type="button"
              onClick={() => close(true)}
            >
              {de ? 'Fertig' : 'Done'}
            </button>
          </div>
          <div className="lv-shapes-grid" onMouseLeave={() => preview(null)}>
            {filtered.map((r) => (
              <button
                type="button"
                key={r.code}
                data-shape={r.code}
                aria-pressed={selected.has(r.code)}
                aria-label={r.label + ' · ' + r.color + ' · ' + r.code}
                title={r.label + ' · ' + r.color}
                onClick={() => pick(r, selected.has(r.code))}
                onMouseEnter={() => preview(r.code)}
                onFocus={() => preview(r.code)}
                onBlur={() => preview(null)}
              >
                <ShapeIcon item={r} regions={regions} />
                <span>{r.label}</span>
              </button>
            ))}
          </div>
          <span>
            {!filtered.length
              ? de
                ? 'Keine Treffer'
                : 'No matches'
              : selected.size +
                ' ' +
                (de
                  ? 'ausgewählt · Zum Umschalten klicken'
                  : 'selected · Click to toggle')}
          </span>
        </div>
      )}
    </>
  );
}
