/* Fit content: on the Design tab's stage a page's frame is as tall as the
   page is at that width (Desktop, Tablet, Phone), as Framer and Figma Sites
   draw a breakpoint. A page whose hero is `100vh` would grow with its own
   frame for ever, so in every frame the viewport's height stays the
   breakpoint's: its viewport units (vh, svh, dvh, vmin…) and innerHeight are
   frozen at that height.

   Nothing here touches the page's own CSS text. The frozen copies live in
   constructed style sheets adopted by the document (document
   .adoptedStyleSheets), which are in no element, so the bridge's reads of
   the page (document.styleSheets, outerHTML, its CSS extraction) and the
   file the studio saves (serialize, which writes the studio's own copy)
   never see them.

   frameFit and freezeValue run inside the frame, stringified: nothing in
   them may use anything outside them. */

/** The tallest a frame fits to (a page longer than this is cut there). */
export const FIT_MAX = 20000;
/** The shortest. */
export const FIT_MIN = 120;

/** `value` (a CSS value) with its viewport-height units written in px for
    a viewport `vh` pixels tall: 100vh, 100svh, 100dvh and 100vb are `vh`
    px; vmin and vmax keep their width part (min(50vw, …)). Numbers inside
    names (var(--size-100vh)) are left alone. */
export function freezeValue(value, vh) {
  const px = (n) => {
    const r = Math.round(n * 100) / 100;
    return String(Object.is(r, -0) ? 0 : r) + 'px';
  };
  return String(value).replace(
    /(?<![\w.-])(-?(?:\d+\.?\d*|\.\d+))(?:s|l|d)?(vh|vb|vmin|vmax)\b/gi,
    (m, n, u) => {
      const x = parseFloat(n);
      const k = u.toLowerCase();
      const h = px((x * vh) / 100);
      if (k === 'vmin') return 'min(' + n + 'vw, ' + h + ')';
      if (k === 'vmax') return 'max(' + n + 'vw, ' + h + ')';
      return h;
    },
  );
}

/** The script for a frame on the stage: `cfg` is { token, vh, settle,
    min, max }. It posts { fil: token, type: 'fit', h } whenever the page's
    height changes, and once loaded and settled { ready: true, bg } too;
    { fil: token, type: 'fitVp', vh } from the studio changes the viewport
    height it freezes at. `settle`: finite animations are finished once it's
    loaded, so a preview shows the page as it comes to rest. */
export function fitScript(cfg) {
  return `(${frameFit.toString()})(${JSON.stringify(cfg)}, ${freezeValue.toString()});`.replace(
    /<\/(script)/gi,
    '<\\/$1',
  );
}

/** `html` (a page) with the fit script first in its head (after
    `after`, a tag already there, such as the bridge's). */
export function withFit(html, cfg) {
  const tag = '<script data-fil-fit>' + fitScript(cfg) + '</script>';
  const s = String(html || '');
  const head = /<head\b[^>]*>/i.exec(s);
  if (head)
    return (
      s.slice(0, head.index + head[0].length) +
      tag +
      s.slice(head.index + head[0].length)
    );
  const root = /<html\b[^>]*>/i.exec(s);
  if (root)
    return (
      s.slice(0, root.index + root[0].length) +
      '<head>' +
      tag +
      '</head>' +
      s.slice(root.index + root[0].length)
    );
  return tag + s;
}

// Runs in the page's frame.
function frameFit(cfg, freezeValue) {
  const doc = document;
  let VH = cfg.vh || 900;
  // As tall as its page, a frame has nothing to scroll: no scroll bar takes
  // room from the page's width (unless the studio sets its height).
  let fits = cfg.fit !== false;
  const post = (m) => {
    m.fil = cfg.token;
    m.type = 'fit';
    m.w = window.innerWidth;
    try {
      parent.postMessage(m, '*');
    } catch (e) {
      /* the studio went away */
    }
  };
  // Scripts that size things by the window (a full-screen canvas, a pinned
  // section) see the breakpoint's height, not the frame's.
  try {
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => VH,
    });
  } catch (e) {
    /* kept as it is */
  }
  // `allInView` (the Design agent's live view, LiveEdit.jsx): as tall as
  // its page, the frame has all of it in view, so a page's scripts asking
  // IntersectionObserver what shows (to fade sections in as they're
  // scrolled to) hear that all of it does, wherever the stage is. Each
  // version then shows every section, as the others do, and a section
  // faded in on one and not yet on another isn't taken for a change. An
  // observer of a box of the page's own (a carousel), or of a frame whose
  // height is set by hand, hears the browser.
  const Real = window.IntersectionObserver;
  if (cfg.allInView && typeof Real === 'function') {
    const told = [];
    let telling = false;
    const tell = () => {
      telling = false;
      for (const o of told.splice(0)) {
        const list = [];
        for (const el of o.fresh) {
          if (!o.els.has(el)) continue;
          const r = el.getBoundingClientRect();
          list.push({
            target: el,
            isIntersecting: true,
            intersectionRatio: 1,
            boundingClientRect: r,
            intersectionRect: r,
            rootBounds: null,
            time: performance.now(),
          });
        }
        o.fresh = [];
        if (list.length) {
          try {
            o.cb(list, o);
          } catch (e) {
            setTimeout(() => {
              throw e;
            });
          }
        }
      }
    };
    class FitObserver {
      constructor(cb, opts) {
        const o = opts || {};
        this.root = o.root || null;
        this.rootMargin = o.rootMargin || '0px 0px 0px 0px';
        this.thresholds = [].concat(o.threshold == null ? 0 : o.threshold);
        this.cb = cb;
        this.els = new Set();
        this.fresh = [];
        this.real = new Real(
          (entries) => (!fits || this.root) && cb(entries, this),
          opts,
        );
      }
      observe(el) {
        this.real.observe(el);
        if (!fits || this.root || this.els.has(el)) return;
        this.els.add(el);
        this.fresh.push(el);
        if (!told.includes(this)) told.push(this);
        if (!telling) {
          telling = true;
          setTimeout(tell, 0);
        }
      }
      unobserve(el) {
        this.els.delete(el);
        this.real.unobserve(el);
      }
      disconnect() {
        this.els.clear();
        this.real.disconnect();
      }
      takeRecords() {
        return this.real.takeRecords();
      }
    }
    try {
      window.IntersectionObserver = FitObserver;
    } catch (e) {
      /* kept as it is */
    }
  }
  const VPU =
    /(?<![\w.-])-?(?:\d+\.?\d*|\.\d+)(?:s|l|d)?(?:vh|vb|vmin|vmax)\b/i;
  const HEIGHT = /^(min-|max-)?height$/;
  let rules = null,
    inline = null;
  // The two sheets, adopted (re-adopted if the page replaced the list).
  const adopt = () => {
    try {
      if (!rules) {
        rules = new CSSStyleSheet();
        inline = new CSSStyleSheet();
      }
      const now = doc.adoptedStyleSheets;
      if (!now.includes(rules))
        doc.adoptedStyleSheets = [
          ...now.filter((s) => s !== inline),
          rules,
          inline,
        ];
      return true;
    } catch (e) {
      return false;
    }
  };
  const isRoot = (sel) => {
    try {
      return doc.documentElement.matches(sel);
    } catch (e) {
      return false;
    }
  };
  // Each style rule with the at-rules (and parent rules) around it.
  const SKIP =
    /^@(-webkit-)?(keyframes|font-face|font-feature-values|page|property|counter-style|import)/i;
  function each(list, wrap, fn) {
    for (const r of list) {
      if (r.selectorText != null && r.style) {
        fn(r, wrap);
        if (r.cssRules && r.cssRules.length)
          each(r.cssRules, wrap.concat(r.selectorText), fn);
      } else if (r.styleSheet) {
        try {
          const m = r.media && r.media.mediaText;
          each(
            r.styleSheet.cssRules,
            m ? wrap.concat('@media ' + m) : wrap,
            fn,
          );
        } catch (e) {
          /* another site's, unreadable */
        }
      } else if (r.cssRules) {
        const t = r.cssText || '';
        if (SKIP.test(t)) continue;
        const at = t.indexOf('{');
        if (at < 0) continue;
        each(r.cssRules, wrap.concat(t.slice(0, at).trim()), fn);
      }
    }
  }
  // A sheet linked from another site (a CDN's)
  // can't be read from the sandboxed page, and one drawn at `100svh` grows
  // with its frame for ever. Where that site allows it (CORS), its text is
  // fetched again and read here, so its viewport units freeze too. (Google
  // Fonts' sheets only hold fonts.)
  const far = new Map();
  const farWaits = [];
  const farSheet = (sh) => {
    const href = sh.href;
    if (
      !href ||
      !/^https?:/i.test(href) ||
      /^https:\/\/fonts\.googleapis\.com\//i.test(href)
    )
      return null;
    if (far.has(href)) return far.get(href);
    far.set(href, null);
    if (typeof fetch !== 'function') return null;
    farWaits.push(
      fetch(href, { mode: 'cors', credentials: 'omit' })
        .then((r) => (r.ok ? r.text() : ''))
        .then((t) => {
          if (!t) return;
          const s = new CSSStyleSheet();
          s.replaceSync(t);
          far.set(href, s);
          sig = '';
          schedule();
        })
        .catch(() => {
          /* that site doesn't allow it: left unfrozen */
        }),
    );
    return null;
  };
  // Each sheet's rules, with the media it's linked for.
  const sheetsOf = () => {
    const out = [];
    for (const sh of doc.styleSheets) {
      if (sh.disabled) continue;
      const m = sh.media && sh.media.mediaText;
      const wrap = m && m !== 'all' ? ['@media ' + m] : [];
      try {
        if (sh.cssRules) out.push({ rules: sh.cssRules, wrap });
      } catch (e) {
        const s = farSheet(sh);
        if (s) out.push({ rules: s.cssRules, wrap });
      }
    }
    return out;
  };
  // Every declaration of a property that somewhere uses a viewport-height
  // unit is copied, in order, with those units frozen: copies keep their
  // selectors, at-rules and importance and come after the page's own, so
  // whichever declaration won before wins again, frozen. (The page's % of
  // the window's height, on <html>, is frozen the same way.)
  function collect() {
    const sheets = sheetsOf();
    const props = new Set();
    const roots = new Set();
    for (const sh of sheets)
      each(sh.rules, sh.wrap, (r) => {
        const st = r.style;
        for (let i = 0; i < st.length; i++) {
          const p = st[i];
          const v = st.getPropertyValue(p);
          if (VPU.test(v)) props.add(p);
          else if (
            HEIGHT.test(p) &&
            v.indexOf('%') >= 0 &&
            isRoot(r.selectorText)
          ) {
            props.add(p);
            roots.add(r);
          }
        }
      });
    if (!props.size) return '';
    let out = '';
    for (const sh of sheets)
      each(sh.rules, sh.wrap, (r, wrap) => {
        const st = r.style;
        let decl = '';
        for (const p of props) {
          let v = st.getPropertyValue(p);
          if (!v) continue;
          v = freezeValue(v, VH);
          if (roots.has(r) && HEIGHT.test(p))
            v = v.replace(
              /(-?(?:\d+\.?\d*|\.\d+))%/g,
              (m, n) => (parseFloat(n) * VH) / 100 + 'px',
            );
          decl +=
            p +
            ':' +
            v +
            (st.getPropertyPriority(p) ? ' !important' : '') +
            ';';
        }
        if (!decl) return;
        out +=
          wrap.map((w) => w + '{').join('') +
          r.selectorText +
          '{' +
          decl +
          '}' +
          '}'.repeat(wrap.length) +
          '\n';
      });
    return out;
  }
  // An element's own style with a viewport unit: a rule for that element
  // (by its place in the page, so nothing is written on it) that wins over
  // it.
  const pathOf = (el) => {
    if (el === doc.documentElement) return 'html';
    const parts = [];
    for (let e = el; e && e !== doc.documentElement; e = e.parentElement) {
      if (e === doc.body) {
        parts.unshift('body');
        return parts.join('>');
      }
      let i = 1;
      for (let s = e.previousElementSibling; s; s = s.previousElementSibling)
        i++;
      parts.unshift(':nth-child(' + i + ')');
    }
    return 'html>' + parts.join('>');
  };
  // (<html>'s own % of the window's height too, as a kit drawing full
  // screen sets it from its script: frozen like a sheet's.)
  function ownStyles() {
    let out = fits
      ? 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}\n'
      : '';
    // Viewport values always include v/V. Let the selector skip the many
    // thousands of fixed pixel styles on an imported design.
    for (const el of doc.querySelectorAll('[style*="v" i],html[style*="%"]')) {
      const a = el.getAttribute('style') || '';
      const root = el === doc.documentElement && a.indexOf('%') >= 0;
      if (!(VPU.test(a) || root) || !el.style) continue;
      const st = el.style;
      let decl = '';
      for (let i = 0; i < st.length; i++) {
        const p = st[i];
        const v = st.getPropertyValue(p);
        if (st.getPropertyPriority(p)) continue;
        if (VPU.test(v)) decl += p + ':' + freezeValue(v, VH) + '!important;';
        else if (root && HEIGHT.test(p) && v.indexOf('%') >= 0)
          decl +=
            p +
            ':' +
            v.replace(
              /(-?(?:\d+\.?\d*|\.\d+))%/g,
              (m, n) => (parseFloat(n) * VH) / 100 + 'px',
            ) +
            '!important;';
      }
      if (decl) out += pathOf(el) + '{' + decl + '}\n';
    }
    return out;
  }
  // What the page's CSS is now, cheaply: its sheets, their rules and the
  // text of its style elements.
  const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++)
      h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const signature = () => {
    let s = VH + '|';
    for (const sh of doc.styleSheets) {
      try {
        s += (sh.cssRules ? sh.cssRules.length : 0) + ',';
      } catch (e) {
        s += 'x,';
      }
      const n = sh.ownerNode;
      if (n && n.localName === 'style') s += hash(n.textContent || '') + ';';
    }
    return s;
  };
  let sig = '',
    own = '';
  let lastH = 0;
  let lastOver = 0;
  // How much wider than its window the page is, when that makes it scroll
  // sideways (a page that clips its sides doesn't).
  function overBy() {
    const de = doc.documentElement;
    const by = de.scrollWidth - de.clientWidth;
    if (!(by > 1)) return 0;
    return /hidden|clip/.test(
      getComputedStyle(de).overflowX + getComputedStyle(doc.body).overflowX,
    )
      ? 0
      : by;
  }
  // How tall the page is, whatever the frame's height: the bottom of the
  // body and of what's in it (a fixed bar isn't the page).
  function measure() {
    const b = doc.body;
    if (!b) return;
    const sy = window.scrollY || 0;
    const bs = getComputedStyle(b);
    const pad =
      (parseFloat(bs.paddingBottom) || 0) +
      (parseFloat(bs.borderBottomWidth) || 0);
    let bottom =
      b.getBoundingClientRect().bottom +
      sy +
      (parseFloat(bs.marginBottom) || 0);
    // A fixed layer over the whole frame (a scene or a kit drawn full
    // screen, as tall as the frame whatever it is) makes the page at least
    // the breakpoint's height.
    const fh = doc.documentElement.clientHeight;
    for (const el of b.children) {
      if (/^(script|style|link|meta|template|noscript)$/i.test(el.localName))
        continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') continue;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (cs.position === 'fixed') {
        if (
          fh > 0 &&
          r.top <= 1 &&
          r.left <= 1 &&
          r.right >= window.innerWidth - 1 &&
          r.bottom >= fh - 1
        )
          bottom = Math.max(bottom, VH);
        continue;
      }
      bottom = Math.max(
        bottom,
        r.bottom + sy + (parseFloat(cs.marginBottom) || 0) + pad,
      );
    }
    const h = Math.max(
      cfg.min || 120,
      Math.min(cfg.max || 20000, Math.ceil(bottom)),
    );
    const over = overBy();
    if (Math.abs(h - lastH) >= 1 || over !== lastOver) {
      lastH = h;
      lastOver = over;
      post(over ? { h, over } : { h });
    }
  }
  function run() {
    if (adopt()) {
      const s = signature();
      if (s !== sig) {
        sig = s;
        try {
          rules.replaceSync(collect());
        } catch (e) {
          /* left as it was */
        }
      }
      const o = ownStyles();
      if (o !== own) {
        own = o;
        try {
          inline.replaceSync(o);
        } catch (e) {
          /* left as it was */
        }
      }
    }
    measure();
  }
  // At most every 60 ms, whatever changes.
  let queued = false,
    last = 0;
  const schedule = () => {
    if (queued) return;
    queued = true;
    setTimeout(
      () => {
        queued = false;
        last = Date.now();
        run();
      },
      Math.max(0, 60 - (Date.now() - last)),
    );
  };
  let measuring = false;
  const measureSoon = () => {
    if (measuring) return;
    measuring = true;
    setTimeout(() => {
      measuring = false;
      measure();
    }, 30);
  };
  try {
    new MutationObserver(schedule).observe(doc.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  } catch (e) {
    /* measured on its events alone */
  }
  const watchBody = () => {
    try {
      const ro = new ResizeObserver(measureSoon);
      ro.observe(doc.documentElement);
      if (doc.body) ro.observe(doc.body);
    } catch (e) {
      /* measured on its events alone */
    }
  };
  addEventListener('DOMContentLoaded', () => {
    watchBody();
    run();
  });
  // Pictures and video arriving late.
  doc.addEventListener(
    'load',
    (e) =>
      /^(img|video|iframe|object|embed)$/i.test(
        (e.target && e.target.localName) || '',
      ) && measureSoon(),
    true,
  );
  addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== parent || !m || m.fil !== cfg.token || m.type !== 'fitVp')
      return;
    const f = m.fit !== false;
    if ((m.vh > 0 && m.vh !== VH) || f !== fits) {
      if (m.vh > 0) VH = m.vh;
      fits = f;
      sig = '';
      own = '';
      run();
    }
  });
  const bg = () => {
    const c = (el) => (el ? getComputedStyle(el).backgroundColor : '');
    const clear = (v) =>
      !v || v === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(v);
    const b = c(doc.body);
    if (!clear(b)) return b;
    const h = c(doc.documentElement);
    return clear(h) ? '#ffffff' : h;
  };
  let told = false;
  const ready = () => {
    if (told) return;
    told = true;
    run();
    if (cfg.settle && doc.getAnimations)
      for (const a of doc.getAnimations()) {
        try {
          const t = a.effect && a.effect.getComputedTiming();
          if (t && Number.isFinite(t.endTime)) a.finish();
        } catch (e) {
          /* left running */
        }
      }
    const send = () => {
      lastH = 0;
      measure();
      post({ ready: true, h: lastH, bg: bg() });
    };
    // Two frames after, or a moment, whichever first (a frame off screen
    // may not draw).
    let sent = false;
    const once = () => {
      if (sent) return;
      sent = true;
      send();
    };
    requestAnimationFrame(() => requestAnimationFrame(once));
    setTimeout(once, 120);
  };
  addEventListener('load', () => {
    run();
    // Its fonts in, and any sheet from another site read, up to a moment.
    const f = doc.fonts && doc.fonts.ready;
    const waits = (f ? [f] : []).concat(farWaits);
    if (waits.length)
      Promise.race([
        Promise.all(waits),
        new Promise((r) => setTimeout(r, 1500)),
      ]).then(ready, ready);
    else ready();
  });
  if (doc.fonts && doc.fonts.addEventListener)
    doc.fonts.addEventListener('loadingdone', measureSoon);
  for (const t of [300, 1000, 2500]) setTimeout(run, t);
  // A page that never says it's loaded (a stuck request) still shows.
  setTimeout(ready, 4000);
}

/** The heights a frame reports, kept from running away: a page whose
    height follows its frame's (a script sizing it by the window, a sheet
    it can't read) grows each time the frame does. More than `limit` grows
    within `ms` and it grows no more, until `reset()` (the page changed).
    `take(h)` returns the height to use, or null to keep the one there. */
export function fitGuard({ limit = 6, ms = 3000 } = {}) {
  let grows = [];
  let held = false;
  let h0 = 0;
  return {
    take(h, now = Date.now()) {
      if (!(h > 0)) return null;
      if (h <= h0 || !h0) {
        h0 = h;
        return h;
      }
      if (held) return null;
      grows = grows.filter((t) => now - t < ms);
      grows.push(now);
      if (grows.length > limit) {
        held = true;
        return null;
      }
      h0 = h;
      return h;
    },
    reset() {
      grows = [];
      held = false;
    },
    get held() {
      return held;
    },
  };
}
