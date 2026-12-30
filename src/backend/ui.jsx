import {
  Component,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { IC, LOGO } from '../data/icons.js';
import { MARK, PALETTE, TYPE_VARS } from '../data/brand.js';
import {
  MODES,
  THEMES,
  THEME_PROPS,
  themeSwatch,
  themeTokens,
} from '../data/themes.js';
import { isStaleBuild } from './newBuild.js';
import { asksForKey } from '../data/providerKeys.js';
import { menuFind } from './menuFind.js';
import {
  fullHeight,
  onSeenChange,
  placeMenu,
  placePanel,
  seenArea,
} from './menuPlace.js';

/** The logo of an agent client (Claude Code, Codex, Cursor…) from its
    name, or a terminal for any other. */
export function ClientLogo({ client = '' }) {
  const name = /claude/i.test(client)
    ? 'claude'
    : /codex|openai|chatgpt/i.test(client)
      ? 'openai'
      : /cursor/i.test(client)
        ? 'cursor'
        : /vs ?code/i.test(client)
          ? 'vscode'
          : /windsurf/i.test(client)
            ? 'windsurf'
            : null;
  if (!name) return <Icon name="terminal" />;
  return (
    <svg
      className="i"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={LOGO[name]} />
    </svg>
  );
}

/* Shared primitives for the live studio. They render the prototype's own
   markup (menu, toast, tip, scrim/modal) so studio.css styles them unchanged. */

export function Icon({ name, className = 'i', style }) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: IC[name] || '' }}
    />
  );
}

export const KCOL = {
  text: 'var(--fg-3)',
  image: 'var(--c1)',
  video: 'var(--c2)',
  '3d': 'var(--c3)',
  code: 'var(--ok)',
  audio: 'var(--c5)',
  // A file kind only: a PDF (Media's PdfFile).
  pdf: 'var(--fg-3)',
  // A file kind only: a Drive's file (drive.js).
  file: 'var(--fg-3)',
  // A video edit (src/backend/video).
  movie: 'var(--c2)',
  // A drawing (src/backend/draw).
  draw: 'var(--c1)',
  // A Drive (DriveNode.jsx): files kept together.
  drive: 'color-mix(in srgb, var(--c3) 55%, var(--ok))',
  // Clips cut from a read video (ClipsNode.jsx): 9:16 shorts to keep.
  clips: 'color-mix(in srgb, var(--c2) 60%, var(--c1))',
};
export const KICON = {
  text: 'type',
  image: 'image',
  video: 'film',
  '3d': 'cube',
  code: 'terminal',
  audio: 'music',
  pdf: 'book',
  file: 'file',
  movie: 'clapper',
  draw: 'scribble',
  drive: 'drive',
  clips: 'scissors',
};
export const KLABEL = {
  text: 'Prompt',
  image: 'Image',
  video: 'Video',
  '3d': '3D',
  code: 'Code',
  audio: 'Audio',
  pdf: 'PDF',
  file: 'File',
  movie: 'Video edit',
  draw: 'Drawing',
  drive: 'Drive',
  clips: 'Clips',
};

export const BrandMark = ({ style }) => (
  <span
    className="bm"
    style={style}
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: MARK }}
  />
);

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('fx.' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('fx.' + k, JSON.stringify(v));
    } catch {
      /* Storage can be unavailable in private windows. */
    }
  },
};

// The look: a mode (system, light or dark, src/data/themes.js) and a colour
// theme, kept per browser and shared by every page and tab. `theme` is the
// mode as shown, light or dark.
const darkQuery =
  typeof matchMedia === 'function'
    ? matchMedia('(prefers-color-scheme: dark)')
    : null;
const readLook = () => {
  const mode = store.get('mode', 'system');
  const shown =
    mode === 'light' || mode === 'dark'
      ? mode
      : darkQuery?.matches === false
        ? 'light'
        : 'dark';
  return { mode, tint: store.get('tint', 'fil'), theme: shown };
};
let look = readLook();
const lookSubs = new Set();
const relook = () => {
  const next = readLook();
  if (
    next.mode === look.mode &&
    next.tint === look.tint &&
    next.theme === look.theme
  )
    return;
  look = next;
  lookSubs.forEach((f) => f());
};
function subscribeLook(f) {
  if (!lookSubs.size) {
    darkQuery?.addEventListener?.('change', relook);
    addEventListener('storage', relook);
  }
  lookSubs.add(f);
  return () => {
    lookSubs.delete(f);
    if (lookSubs.size) return;
    darkQuery?.removeEventListener?.('change', relook);
    removeEventListener('storage', relook);
  };
}
/** Sets the mode ('system', 'light' or 'dark') and/or the colour theme. */
export function setLook({ mode, tint }) {
  if (mode) store.set('mode', mode);
  if (tint) store.set('tint', tint);
  relook();
}
function applyLook({ mode, theme, tint }) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.themeMode = mode;
  Object.entries(TYPE_VARS).forEach(([p, v]) => root.style.setProperty(p, v));
  PALETTE[theme === 'light' ? 'light' : 'dark'].forEach((c, i) =>
    root.style.setProperty(`--c${i + 1}`, c),
  );
  // The colour theme's ground and accent over the stylesheet's, the last
  // one's cleared first.
  THEME_PROPS.forEach((p) => root.style.removeProperty(p));
  const tokens = themeTokens(tint, theme);
  if (tokens)
    Object.entries(tokens).forEach(([p, v]) => root.style.setProperty(p, v));
  if (tokens) root.dataset.tint = tint;
  else delete root.dataset.tint;
}
export function useLook() {
  const now = useSyncExternalStore(subscribeLook, () => look);
  useLayoutEffect(() => applyLook(now), [now]);
  return [now.theme, now];
}

/** Opens the theme picker (System, Light or Dark, and the colour themes)
    at `anchor`: an element, or nothing for one under the top middle. */
export function useThemePicker() {
  const { openPanel } = useUI();
  return useCallback(
    (anchor) =>
      openPanel(
        anchor || {
          getBoundingClientRect: () => {
            const x = innerWidth / 2 - 150,
              y = Math.min(140, innerHeight / 5);
            return { left: x, right: x, top: y, bottom: y };
          },
        },
        () => <ThemePicker />,
        { label: 'Theme', className: 'lv-theme-panel' },
      ),
    [openPanel],
  );
}

/** The mode and colour theme, as the picker and Settings show them. */
export function ThemePicker() {
  const [theme, { mode, tint }] = useLook();
  return (
    <div className="lv-theme">
      <div className="lv-theme-h">Theme</div>
      <div className="seg lv-theme-modes" role="group" aria-label="Mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setLook({ mode: m.id })}
          >
            <Icon name={m.icon} />
            {m.name}
          </button>
        ))}
      </div>
      <div className="lv-theme-h">Color</div>
      <div className="lv-theme-grid" role="radiogroup" aria-label="Color theme">
        {THEMES.map((t) => {
          const s = themeSwatch(t.id, theme);
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tint === t.id}
              className="lv-theme-sw"
              onClick={() => setLook({ tint: t.id })}
            >
              <span
                className="lv-theme-prev"
                style={{
                  '--sw-bg': s.bg,
                  '--sw-surface': s.surface,
                  '--sw-fg': s.fg,
                  '--sw-accent': s.accent,
                }}
              >
                <i />
                <i />
                <i />
              </span>
              <span className="lv-theme-name">{t.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Delayed hover tips for [data-tip] (and [data-rtip] on the icon rail),
// above the element or, with data-tip-side="right", beside it.
function useTips() {
  useEffect(() => {
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    let timer = null,
      owner = null,
      // When the pointer last left a tip's element: moving straight on to
      // the next one shows its tip at once, as macOS's do (a click, a
      // scroll or leaving the window doesn't).
      gone = -Infinity;
    const hide = () => {
      clearTimeout(timer);
      owner = null;
      tip.classList.remove('on');
    };
    const leave = () => {
      if (tip.classList.contains('on')) gone = performance.now();
      hide();
    };
    const press = () => {
      gone = -Infinity;
      hide();
    };
    const show = (t) => {
      // Gone, or its tip taken away meanwhile: no empty tip.
      if (!document.contains(t) || !(t.dataset.tip || t.dataset.rtip)) return;
      tip.textContent = t.dataset.tip || t.dataset.rtip;
      if (t.dataset.key) {
        const k = document.createElement('kbd');
        k.textContent = t.dataset.key;
        tip.append(k);
      }
      tip.classList.add('on');
      const r = t.getBoundingClientRect();
      const w = tip.offsetWidth,
        h = tip.offsetHeight;
      // The icon rail's, and a tip asked for at the side (data-tip-side).
      if (
        !t.dataset.tip ||
        (t.dataset.tipSide === 'right' && innerWidth > 640)
      ) {
        tip.style.left = r.right + 10 + 'px';
        tip.style.top =
          Math.max(
            8,
            Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2),
          ) + 'px';
        return;
      }
      let top = r.top - h - 8;
      if (top < 8) top = r.bottom + 8;
      tip.style.left =
        Math.max(
          8,
          Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2),
        ) + 'px';
      tip.style.top = top + 'px';
    };
    const over = (e) => {
      const t =
        e.target.closest?.('[data-tip]') ||
        e.target.closest?.('#v-app.rail [data-rtip]');
      if (t === owner) return;
      leave();
      if (!t || e.pointerType === 'touch') return;
      owner = t;
      // The icon rail's icons have only their tips to say what they are,
      // so theirs come sooner.
      const wait =
        performance.now() - gone < 400 ? 0 : t.dataset.tip ? 420 : 200;
      if (wait) timer = setTimeout(() => show(t), wait);
      else show(t);
    };
    // Leaving it: into a frame (whose pages never tell this document where
    // the pointer is) or out of the window, the tip goes too.
    const out = (e) => {
      if (owner && !owner.contains(e.relatedTarget)) leave();
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('pointerdown', press, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      hide();
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      window.removeEventListener('blur', hide);
      document.removeEventListener('pointerdown', press, true);
      window.removeEventListener('scroll', hide, true);
      tip.remove();
    };
  }, []);
}

const UI = createContext(null);
export const useUI = () => useContext(UI);
// The toast of the UI shown now, for code outside React (a download that
// didn't happen, media.jsx followDownload). Nothing before one is shown.
let toastShown = null;
export const toastNow = (msg, o) => toastShown?.(msg, o);

/* What's open elsewhere, as classes rather than body:has() or :root:has()
   rules: with one of those matched once (a menu opened), Chrome restyled
   much of an open editor, the video editor's thousands of elements, on every
   change in it. */
const MENU_OVER = [
  ['.dz-pop', 'menu-over-dz'],
  ['.fz-pop', 'menu-over-fz'],
  ['.lv-sn-pop', 'menu-over-snpop'],
  ['.lv-sn-scrim', 'menu-over-sn'],
];
/** A menu's classes for what it opens over in document `doc` (a site's
    panel, a design popover, a survey's popover or full view), so it sits
    above them. */
export const menuOver = (
  doc = typeof document === 'undefined' ? null : document,
) =>
  doc
    ? MENU_OVER.map(([sel, cls]) =>
        doc.querySelector(sel) ? ' ' + cls : '',
      ).join('')
    : '';

// Whether the pointer is heading for an open submenu rather than for the row
// below it: its slopes to the submenu's near corners spread apart as it moves
// toward them (the menu-aim test macOS menus use).
function aiming(from, to, r, left) {
  const f = left ? -1 : 1;
  const edge = f * (left ? r.right : r.left);
  if (!from || edge - f * from.x <= 0 || edge - f * to.x <= 0) return false;
  const slope = (p, y) => (y - p.y) / (edge - f * p.x);
  return (
    slope(to, r.top) < slope(from, r.top) &&
    slope(to, r.bottom) > slope(from, r.bottom)
  );
}

const OFF = { top: -9999, left: -9999 };

function MenuLayer({ menu, close, update }) {
  const ref = useRef(null),
    subRef = useRef(null);
  const [pos, setPos] = useState(null);
  // An item with `items` opens them in a second column on hover, like a
  // macOS submenu, or from its arrow or the right arrow key. The one marked
  // `on` starts open. Clicking the item itself picks its own `v`, if it has
  // one.
  const [hover, setHover] = useState(null);
  // A menu with `find` (its placeholder) opens with a field to type in
  // first, narrowing its rows as you type (menuFind.js).
  const findRef = useRef(null);
  const [found, setFound] = useState(null);
  const q = menu?.find && found?.id === menu.id ? found.q : '';
  const items = !menu ? [] : q ? menuFind(menu.items, q) : menu.items;
  const open = !menu
    ? -1
    : hover?.id === menu.id && hover.q === q
      ? hover.i
      : q
        ? -1
        : items.findIndex((it) => it.items && it.on);
  const kids = open >= 0 ? items[open]?.items : null;
  const setOpen = (i) => setHover({ id: menu.id, q, i });
  // Where it first opened: finding narrows it in place, keeping its side
  // of the anchor and its width, rather than jumping as it shrinks.
  const placed = useRef(null);
  // Counts changes to what can be seen (a phone's keyboard), placing it
  // again.
  const [seenAt, setSeenAt] = useState(0);
  const [sub, setSub] = useState(null);
  const trail = useRef([]),
    timer = useRef(0),
    focusSub = useRef(false);
  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const a = menu.anchor;
    const r = a.getBoundingClientRect
      ? a.getBoundingClientRect()
      : { left: a.x, right: a.x, top: a.y, bottom: a.y };
    const mh = fullHeight(ref.current),
      mw = ref.current.offsetWidth;
    // Below its anchor when it fits, else above; a long list too tall for
    // either takes the roomier side and scrolls. Within what can be seen:
    // on a phone, above the keyboard (menuPlace.js), placed again as it
    // comes up or goes, when it may change sides.
    const seen = seenArea();
    const was = placed.current?.id === menu.id ? placed.current : null;
    const same =
      was && was.seen.top === seen.top && was.seen.bottom === seen.bottom;
    const at = placeMenu(r, {
      h: mh,
      w: mw,
      seen,
      down: same ? was.down : null,
    });
    placed.current = {
      id: menu.id,
      down: at.down,
      width: was ? was.width : mw,
      seen,
    };
    setPos({
      top: at.top,
      left: at.left,
      maxHeight: at.maxHeight,
      minWidth: menu.find ? placed.current.width : undefined,
    });
  }, [menu, q, seenAt]);
  // Its find field takes the keys from the start; what's found is shown
  // from the top.
  useLayoutEffect(() => {
    if (menu?.find) findRef.current?.focus({ preventScroll: true });
  }, [menu]);
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [q]);
  // A list that scrolls opens on the item that's picked.
  useLayoutEffect(() => {
    const el = ref.current;
    const on = pos && el?.scrollTop === 0 && el.querySelector('button.on');
    if (on && on.offsetTop + on.offsetHeight > el.clientHeight)
      el.scrollTop = on.offsetTop - (el.clientHeight - on.offsetHeight) / 2;
  }, [pos]);
  // Beside its row, its first item level with it: to the right, else to the
  // left. Too narrow for either (a phone), it stacks below the menu, or above
  // where there's more room, so the rows stay in reach. Offsets ignore the
  // opening animation.
  useLayoutEffect(() => {
    const s = subRef.current,
      row = ref.current?.querySelector(`[data-i="${open}"]`);
    if (!pos || !s || !row) return setSub(null);
    const w = s.offsetWidth,
      h = s.scrollHeight,
      mw = ref.current.offsetWidth,
      mh = ref.current.offsetHeight;
    // Within what can be seen, as the menu is (above a phone's keyboard).
    const v = seenArea();
    const level = (top) => Math.max(v.top + 8, Math.min(top, v.bottom - h - 8));
    let next;
    if (pos.left + mw + 4 + w <= v.right - 8)
      next = { left: pos.left + mw + 4, side: 'right' };
    else if (pos.left - w - 4 >= v.left + 8)
      next = { left: pos.left - w - 4, side: 'left' };
    if (next)
      next.top = level(pos.top + row.offsetTop - ref.current.scrollTop - 5);
    else {
      const below = v.bottom - 8 - (pos.top + mh + 4),
        above = pos.top - 12 - v.top;
      const down = below >= Math.min(h, above);
      const maxHeight = down ? below : above;
      next = {
        left: Math.max(v.left + 8, Math.min(pos.left, v.right - w - 8)),
        top: down ? pos.top + mh + 4 : pos.top - 4 - Math.min(h, maxHeight),
        maxHeight,
        side: 'stacked',
      };
    }
    setSub(next);
    if (focusSub.current) {
      focusSub.current = false;
      s.querySelector('button:not(:disabled)')?.focus();
    }
  }, [menu, open, pos]);
  useEffect(() => () => clearTimeout(timer.current), [menu]);
  useEffect(() => {
    if (!menu) return;
    const down = (e) => {
      if (ref.current?.contains(e.target)) return;
      if (subRef.current?.contains(e.target)) return;
      if (menu.anchor.contains?.(e.target)) return;
      close();
    };
    const key = (e) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    // A keyboard coming up places it again; a window changing width
    // closes it.
    const stop = onSeenChange({
      moved: () => setSeenAt((n) => n + 1),
      closed: close,
    });
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      stop();
    };
  }, [menu, close]);
  if (!menu) return null;
  const rows = () => [
    ...(ref.current?.querySelectorAll(':scope > button:not(:disabled)') || []),
  ];
  // In the find field: Down goes to the rows, Return picks the first (or
  // opens its submenu), Escape clears what's typed before it closes.
  const findKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      rows()[0]?.focus();
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (q) rows()[0]?.click();
    } else if (e.key === 'Escape' && q) {
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation?.();
      setFound({ id: menu.id, q: '' });
    }
  };
  // Hovering a row opens its submenu (or closes the open one), unless the
  // pointer is crossing it on the way into the open submenu.
  const hoverRow = (i) => {
    const want = items[i]?.items ? i : -1;
    clearTimeout(timer.current);
    if (want === open) return;
    const t = trail.current;
    const r = subRef.current?.getBoundingClientRect();
    if (
      r &&
      sub?.side !== 'stacked' &&
      aiming(t[0], t[t.length - 1], r, sub?.side === 'left')
    )
      timer.current = setTimeout(() => setOpen(want), 300);
    else setOpen(want);
  };
  const openSub = (i, focus) => {
    if (i !== open) {
      focusSub.current = focus;
      return setOpen(i);
    }
    if (focus) subRef.current?.querySelector('button:not(:disabled)')?.focus();
  };
  const row = (it, i, inSub) =>
    it.sep ? (
      <div key={i} className="msep" role="separator" />
    ) : it.h ? (
      <div key={i} className="mh">
        {it.h}
      </div>
    ) : (
      <button
        key={i}
        type="button"
        role="menuitem"
        data-i={inSub ? undefined : i}
        className={
          (it.on && !it.items ? 'on' : '') + (it.danger ? ' danger' : '')
        }
        disabled={it.disabled}
        aria-haspopup={it.items ? 'menu' : undefined}
        aria-expanded={it.items ? i === open : undefined}
        onClick={(e) => {
          // The arrow opens the submenu (and a keyboard press focuses it).
          if (it.items && (it.v == null || e.target.closest('.lv-sub-go')))
            return openSub(i, !e.detail);
          // A `keep` item (a toggle) leaves the menu open, showing the
          // items onPick returns.
          if (!it.keep) close();
          const next = menu.onPick(it.v, it);
          if (it.keep && Array.isArray(next)) update(next);
        }}
      >
        {typeof it.icon === 'string' ? (
          <Icon name={it.icon} style={it.color && { color: it.color }} />
        ) : (
          it.icon
        )}
        <span className="mt">
          {it.label}
          {it.sub && <small>{it.sub}</small>}
        </span>
        {it.kbd && <span className="mk">{it.kbd}</span>}
        {it.items ? (
          <span className="lv-sub-go">
            <Icon name="chev-r" />
          </span>
        ) : (
          it.on && <Icon name="check" className="i ck" />
        )}
      </button>
    );
  return (
    <>
      <div
        ref={ref}
        className={
          'menu on lv-menu' + (menu.find ? ' lv-menu-find' : '') + menuOver()
        }
        role="menu"
        style={pos || OFF}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const t = trail.current;
          t.push({ x: e.clientX, y: e.clientY });
          if (t.length > 4) t.shift();
          const b = e.target.closest('button[data-i]');
          if (b) hoverRow(+b.dataset.i);
        }}
        onKeyDown={(e) => {
          // A menu you can find in: Up and Down step through its rows (Up
          // from the first back to the field), and typing goes on finding.
          if (menu.find && e.target.matches('button[data-i]')) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const all = rows(),
                at = all.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
              return at < 0
                ? findRef.current?.focus()
                : all[Math.min(at, all.length - 1)]?.focus();
            }
            if (
              (e.key.length === 1 || e.key === 'Backspace') &&
              !e.metaKey &&
              !e.ctrlKey &&
              !e.altKey &&
              e.key !== ' '
            )
              return findRef.current?.focus();
          }
          const b = e.target.closest('button[aria-haspopup]');
          if (e.key !== 'ArrowRight' || !b) return;
          e.preventDefault();
          openSub(+b.dataset.i, true);
        }}
      >
        {menu.find && (
          <label className="lv-mfind" role="none">
            <Icon name="search" />
            <input
              ref={findRef}
              type="text"
              value={q}
              placeholder={menu.find}
              aria-label={menu.find}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setFound({ id: menu.id, q: e.target.value })}
              onKeyDown={findKey}
            />
          </label>
        )}
        {items.map((it, i) => row(it, i))}
        {q && !items.length && (
          <div className="mh lv-mfind-none">Nothing called “{q.trim()}”</div>
        )}
      </div>
      {kids && (
        <div
          ref={subRef}
          className={'menu on lv-submenu' + menuOver()}
          role="menu"
          aria-label={items[open].label}
          style={
            sub
              ? { top: sub.top, left: sub.left, maxHeight: sub.maxHeight }
              : OFF
          }
          onPointerEnter={() => clearTimeout(timer.current)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft') return;
            e.preventDefault();
            ref.current.querySelector(`[data-i="${open}"]`)?.focus();
          }}
        >
          {kids.map((it, i) => row(it, i, true))}
        </div>
      )}
    </>
  );
}

/** A floating panel of the caller's own content (`render(close)`), placed
    and dismissed like a menu: below its anchor, or above where there's more
    room, and closed by Escape, a click outside or the window changing width. */
function PanelLayer({ panel, close }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  // Placed within what can be seen, again as a phone's keyboard comes up
  // (menuPlace.js): a panel's field brings it up.
  const [seenAt, setSeenAt] = useState(0);
  useLayoutEffect(() => {
    if (!panel || !ref.current) return setPos(null);
    const r = panel.anchor.getBoundingClientRect();
    setPos(
      placePanel(r, {
        h: fullHeight(ref.current),
        w: ref.current.offsetWidth,
        seen: seenArea(),
      }),
    );
  }, [panel, seenAt]);
  useEffect(() => {
    if (!panel) return;
    const down = (e) => {
      if (ref.current?.contains(e.target)) return;
      if (panel.anchor.contains?.(e.target)) return;
      close();
    };
    const key = (e) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    const stop = onSeenChange({
      moved: () => setSeenAt((n) => n + 1),
      closed: close,
    });
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      stop();
    };
  }, [panel, close]);
  if (!panel) return null;
  return (
    <div
      ref={ref}
      key={panel.id}
      className={'menu on lv-panel ' + (panel.className || '') + menuOver()}
      role="dialog"
      aria-label={panel.label}
      style={pos || OFF}
    >
      {panel.render(close)}
    </div>
  );
}

let menuSeq = 0;
export function UIProvider({ children }) {
  const [menu, setMenu] = useState(null);
  const [panel, setPanel] = useState(null);
  const [toasts, setToasts] = useState([]);
  useTips();
  const closeMenu = useCallback(() => setMenu(null), []);
  const updateMenu = useCallback(
    (items) => setMenu((m) => m && { ...m, items }),
    [],
  );
  const closePanel = useCallback(() => setPanel(null), []);
  // The app's own question, in place of the browser's confirm (AskLayer):
  // `ask({ title, text, confirm, danger })` resolves true for its button,
  // false for Cancel, Esc or a click outside. One at a time: a new one
  // answers the last no.
  const [asked, setAsked] = useState(null);
  const askNow = useRef(null);
  const ask = useCallback(
    (q) =>
      new Promise((resolve) => {
        askNow.current?.resolve(false);
        askNow.current = { ...q, resolve, id: ++menuSeq };
        setAsked(askNow.current);
      }),
    [],
  );
  const answer = useCallback((yes) => {
    const q = askNow.current;
    askNow.current = null;
    setAsked(null);
    q?.resolve(!!yes);
  }, []);
  /** Opens a panel (see PanelLayer) at `anchor`, or closes it if that
      anchor's panel is open. `o`: label, className. */
  const openPanel = useCallback((anchor, render, o = {}) => {
    setMenu(null);
    setPanel((p) =>
      p && p.anchor === anchor ? null : { anchor, render, ...o, id: ++menuSeq },
    );
  }, []);
  /** `o.find`: a field to find rows in, focused as it opens, with these
      words in it till you type (MenuLayer). */
  const openMenu = useCallback((anchor, items, onPick, o = {}) => {
    setPanel(null);
    setMenu((m) =>
      m && m.anchor === anchor
        ? null
        : { anchor, items, onPick, find: o.find, id: ++menuSeq },
    );
  }, []);
  // `o.action` ({ label, run }) adds a button, such as Undo, and keeps the
  // toast up long enough to use it. `o.ms`: how long it stays, if not that.
  const toast = useCallback((msg, o = {}) => {
    // A feature with no key says which it needs: here's where to add it.
    if (!o.action && asksForKey(msg))
      o = {
        ...o,
        action: {
          label: 'Add key',
          run: () =>
            window.dispatchEvent(
              new CustomEvent('fil:settings', { detail: 'keys' }),
            ),
        },
      };
    const id = Math.random().toString(36).slice(2);
    // The same words again (a refusal repeated, a save failing twice) show
    // once, for as long as the newest asks, rather than stacked.
    setToasts((t) =>
      [
        { id, msg, ...o },
        ...t.filter((x) => o.action || x.action || x.msg !== msg),
      ].slice(0, 3),
    );
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      o.ms || (o.bad || o.action ? 6000 : 2600),
    );
  }, []);
  useEffect(() => {
    toastShown = toast;
    return () => {
      if (toastShown === toast) toastShown = null;
    };
  }, [toast]);
  return (
    <UI value={{ openMenu, closeMenu, openPanel, closePanel, toast, ask }}>
      {children}
      <MenuLayer menu={menu} close={closeMenu} update={updateMenu} />
      <PanelLayer panel={panel} close={closePanel} />
      {asked && <AskLayer key={asked.id} q={asked} answer={answer} />}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={'toast' + (t.bad ? ' bad' : '')}
            role={t.bad ? 'alert' : 'status'}
          >
            {t.img ? (
              <img src={t.img} alt="" />
            ) : t.bad ? (
              <Icon name="warn" />
            ) : t.quiet ? null : (
              <Icon name="check" />
            )}
            <span>{t.msg}</span>
            {t.action && (
              <button
                type="button"
                className="toast-act"
                onClick={() => {
                  setToasts((list) => list.filter((x) => x.id !== t.id));
                  t.action.run();
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </UI>
  );
}

/** `useUI().ask`'s question over everything: its title and words, Cancel
    and its button (focused: Enter answers yes); Esc, Cancel or a click
    outside answers no. Focus goes back where it was. */
function AskLayer({ q, answer }) {
  const yes = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    yes.current?.focus();
    // On the window, ahead of a dialog or popover under it that also
    // closes on Escape.
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      answer(false);
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      prev?.focus?.();
    };
  }, [answer]);
  return (
    <div
      className="scrim on lv-uiask"
      onPointerDown={(e) => e.target === e.currentTarget && answer(false)}
    >
      <div
        className="modal lv-modal lv-uiask-box"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="lvAskT"
        aria-describedby={q.text ? 'lvAskD' : undefined}
      >
        <div className="modal-h">
          <h2 id="lvAskT">{q.title}</h2>
        </div>
        {q.text && (
          <div className="modal-b">
            <p id="lvAskD" className="lv-uiask-text">
              {q.text}
            </p>
          </div>
        )}
        <div className="modal-f">
          <button type="button" className="btn" onClick={() => answer(false)}>
            Cancel
          </button>
          <button
            ref={yes}
            type="button"
            className={'btn ' + (q.danger ? 'lv-danger' : 'btn-primary')}
            onClick={() => answer(true)}
          >
            {q.confirm || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Catches an error while the parts below it draw, logs it, and shows
    `fallback` in their place (or `fallback(error)`), so one failing part
    can't blank the studio.
    A part of an older build that's gone (newBuild.js) says Fil has a new
    version there, with Reload. */
export class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(
      `Fil: ${this.props.name || 'a part of the page'} hit a problem.`,
      error,
      info.componentStack,
    );
  }
  render() {
    if (!this.state.error) return this.props.children;
    const { fallback } = this.props;
    return typeof fallback === 'function'
      ? fallback(this.state.error)
      : fallback;
  }
}

/** React's lazy() for a part of the studio loaded on demand (`load`, its
    import). One whose file a new build of Fil took away (newBuild.js)
    opens as a window saying so, with Reload, in its place, rather than
    taking down what's around it: only that part waits for a reload, and
    what's going elsewhere carries on. */
export const lazyPart = (load) =>
  lazy(() =>
    load().catch((error) => {
      if (!isStaleBuild(error)) throw error;
      return {
        default: (props) => (
          <StalePart close={props.onClose || props.close} error={error} />
        ),
      };
    }),
  );
// Its window: Close goes back as the part's own would, else just closes.
function StalePart({ close, error }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const shut = typeof close === 'function' ? close : () => setOpen(false);
  return (
    <Modal
      title="Reload Fil"
      onClose={shut}
      top="over"
      footer={<TroubleActions onClose={shut} />}
    >
      <Trouble error={error} />
    </Modal>
  );
}

/** What a window says when what's in it failed to draw (`error`): a new
    version of Fil to reload onto, or a problem. */
function Trouble({ error }) {
  const stale = isStaleBuild(error);
  return (
    <div className="lv-warn-card" data-tone="warn" role="alert">
      <span className="lv-warn-mark" aria-hidden="true">
        <Icon name="warn" />
      </span>
      <p>
        <b>{stale ? 'Fil has a new version.' : 'This window hit a problem.'}</b>
        <span>
          {stale
            ? 'Reload to open this, or close it to keep working.'
            : 'Close it to keep working, or reload Fil to try again.'}
        </span>
      </p>
    </div>
  );
}

function TroubleActions({ onClose }) {
  return (
    <>
      <button type="button" className="btn" onClick={onClose}>
        Close
      </button>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </>
  );
}

/** A dialog component (`dialog`, given the rest of the props) that can't
    take the studio down: if it fails to draw, a small window says so, and
    Close calls the dialog's own `onClose` or `close`. */
export function Guarded({ dialog: Dialog, ...props }) {
  const close = props.onClose || props.close;
  return (
    <Boundary
      name={Dialog.name || 'a window'}
      fallback={(error) => (
        <Modal
          title={isStaleBuild(error) ? 'Reload Fil' : 'Something went wrong'}
          onClose={close}
          top="over"
          footer={<TroubleActions onClose={close} />}
        >
          <Trouble error={error} />
        </Modal>
      )}
    >
      <Dialog {...props} />
    </Boundary>
  );
}

/** The last resort, for the whole app: a failure anywhere else ends here. */
// What broke, said under a failure, so a picture of it says what to fix.
const whyOf = (error) =>
  String(error?.message || error || '')
    .split('\n')[0]
    .slice(0, 240);
// (A part of an older build gone is no problem: Fil has a new version.)
export function AppTrouble({ error }) {
  const stale = isStaleBuild(error);
  const why = stale ? '' : whyOf(error);
  return (
    <div className="fs-loading" role="alert">
      <div className="lv-warn-card lv-app-trouble" data-tone="warn">
        <span className="lv-warn-mark" aria-hidden="true">
          <Icon name="warn" />
        </span>
        <p>
          <b>{stale ? 'Fil has a new version.' : 'Fil hit a problem.'}</b>
          <span>
            {stale ? 'Reload to open it.' : 'Reload to open it again.'}
          </span>
          {why && <small className="lv-trouble-why">{why}</small>}
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </div>
    </div>
  );
}

/** A part that failed to draw, in its place (the video editor, its
    agent): `what` hit a problem, what broke, and Close (`onClose`, back to
    what was before it) or Reload. */
export function PartTrouble({ what, error, onClose }) {
  const stale = isStaleBuild(error);
  const why = stale ? '' : whyOf(error);
  return (
    <div className="lv-warn-card lv-app-trouble" data-tone="warn" role="alert">
      <span className="lv-warn-mark" aria-hidden="true">
        <Icon name="warn" />
      </span>
      <p>
        <b>{stale ? 'Fil has a new version.' : `${what} hit a problem.`}</b>
        <span>
          {stale
            ? onClose
              ? 'Reload to open this, or close it to keep working.'
              : 'Reload to open this.'
            : onClose
              ? 'Close it to keep working, or reload Fil to try again.'
              : 'Reload Fil to try again.'}
        </span>
        {why && <small className="lv-trouble-why">{why}</small>}
      </p>
      {onClose && (
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      )}
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </div>
  );
}

/** A dialog. `top` keeps it above a full-screen view (the Design tab) that
    is open behind it. */
// The dialogs open now, the last on top: Escape closes only that one.
const openModals = [];

export function Modal({
  title,
  onClose,
  onSubmit,
  children,
  footer,
  wide,
  top,
  center,
}) {
  // An occluded Mac window may never run the first animation frame.
  // Mount the dialog in its interactive state so clicks cannot fall through.
  const [on, setOn] = useState(
    () =>
      typeof document !== 'undefined' &&
      (document.hidden || document.documentElement.dataset.filMac === '1'),
  );
  const ref = useRef(null);
  // Callers pass inline handlers; keep the latest without re-running focus setup.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement;
    const raf = requestAnimationFrame(() => setOn(true));
    // A field marked data-nofocus (say, a name shown for editing) isn't
    // where typing should start.
    const first = ref.current?.querySelector(
      'input:not([type=hidden]):not([data-nofocus]),textarea',
    );
    (first || ref.current)?.focus();
    const me = {};
    openModals.push(me);
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openModals.at(-1) !== me) return;
        e.stopImmediatePropagation();
        close.current();
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key, true);
      openModals.splice(openModals.indexOf(me), 1);
      prev?.focus?.();
    };
  }, []);
  const Tag = onSubmit ? 'form' : 'div';
  return (
    <div
      className={
        'scrim' +
        (on ? ' on' : '') +
        (top ? ' lv-top' : '') +
        (top === 'over' ? ' lv-over' : '') +
        (center ? ' lv-center' : '')
      }
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <Tag
        ref={ref}
        className={'modal lv-modal' + (wide ? ' lv-wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onSubmit={
          onSubmit &&
          ((e) => {
            e.preventDefault();
            onSubmit(new FormData(e.currentTarget));
          })
        }
      >
        <div className="modal-h">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        {/* A part that fails to draw leaves the window, title and all. */}
        <Boundary
          name={title}
          fallback={(error) => (
            <>
              <div className="modal-b">
                <Trouble error={error} />
              </div>
              <div className="modal-f">
                <TroubleActions onClose={onClose} />
              </div>
            </>
          )}
        >
          <div className="modal-b">{children}</div>
          {footer && <div className="modal-f">{footer}</div>}
        </Boundary>
      </Tag>
    </div>
  );
}

/** Someone's avatar: their photo (`src`: one they uploaded, or Google's),
    else the first letter of their name on their colour. A photo that won't
    load falls back to the letter. */
export function Avatar({
  name,
  color,
  className = 'pav lv-av',
  title,
  src,
  size,
}) {
  const [broken, setBroken] = useState(null);
  const photo = src && broken !== src ? sizedPhoto(src, size) : null;
  return (
    <span
      className={className + (photo ? ' lv-av-photo' : '')}
      style={{ '--pc': color || 'var(--ok)' }}
      data-tip={title}
    >
      {photo ? (
        <img
          src={photo}
          alt=""
          draggable={false}
          decoding="async"
          // Google's photos refuse some referrers.
          referrerPolicy="no-referrer"
          onError={() => setBroken(src)}
        />
      ) : (
        (name || '·').trim()[0]?.toUpperCase()
      )}
    </span>
  );
}

/** A Google photo at about `px` across (they come at 96), for big avatars. */
export function sizedPhoto(src, px) {
  if (!px || !/^https:\/\/lh\d\.googleusercontent\.com\//.test(src)) return src;
  const want = Math.min(512, Math.ceil(px * 2));
  return /=s\d+(-c)?$/.test(src)
    ? src.replace(/=s\d+(-c)?$/, `=s${want}-c`)
    : src;
}

const PEER = [
  'var(--c1)',
  'var(--c2)',
  'var(--c3)',
  'var(--accent)',
  'var(--ok)',
];
export function peerColor(id = '') {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PEER[h % PEER.length];
}

/** A canvas swatch's style: its cover once its first generation has made one
    (a tiny WebP data URL), otherwise `fallback`. */
export const boardStyle = (canvas, fallback) =>
  canvas?.cover
    ? { backgroundImage: `url("${canvas.cover}")` }
    : { background: fallback };

export function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 50) return 'now';
  if (s < 3600) return Math.round(s / 60) + 'm';
  if (s < 86400) return Math.round(s / 3600) + 'h';
  if (s < 172800) return 'yesterday';
  return Math.round(s / 86400) + 'd';
}
