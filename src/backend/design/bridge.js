import { designOps } from './ops.js';
import { paperLayers } from './paperLayers.js';
import { describePage } from './pageDescribe.js';
import { pageLayers } from './pageLayers.js';

/* The Design tab shows the page live, in the same sandboxed frame as its
   preview: scripts run, but with an opaque origin the page can't reach the
   studio. The studio can't reach into it either, so this script goes first in
   the page's head and answers the studio's messages: where elements are,
   what's under the pointer, where a dragged layer would land, each element's
   computed style, the same changes the studio makes to its copy (ops.js),
   typing into text in place, all of the page described for a prompt
   (pageDescribe.js), and, for a Three.js scene, its objects.

   Messages carry a token, and the studio only reads messages from this
   frame's window, as data. The page itself could read the token and send
   messages too; the most it could do is confuse its own editor. */

/** The bridge's source, for a <script> first in the page's head. */
export function bridgeScript(cfg) {
  return `(${bridge.toString()})(${JSON.stringify(cfg)}, ${designOps.toString()}, ${describePage.toString()}, ${pageLayers.toString()}, ${paperLayers.toString()});`.replace(
    /<\/(script)/gi,
    '<\\/$1',
  );
}

// Runs in the page's frame: nothing here may use anything outside it.
function bridge(cfg, makeOps, describePage, pageLayers, paperLayers) {
  const O = makeOps();
  const ID = O.ID;
  const doc = document;
  const post = (m) => {
    m.fil = cfg.token;
    parent.postMessage(m, '*');
  };
  const byId = (id) => O.byId(doc, id);
  const root = () =>
    cfg.mode === 'svg' ? doc.querySelector('svg[' + ID + ']') : doc.body;
  const known = (e) => {
    while (e && !(e.getAttribute && e.getAttribute(ID))) e = e.parentElement;
    const r = root();
    return e && r && (e === r || r.contains(e)) ? e : null;
  };
  const rectOf = (e) => {
    const r = e.getBoundingClientRect();
    return [r.left, r.top, r.width, r.height];
  };
  let design = true;
  let watch = [];
  let boxId = null;
  let last = '';
  let editing = null;
  let passing = false;
  // After a press that ended typing, the rest of that click is the studio's.
  let swallow = 0;

  /* ---------- Three.js ---------- */
  // Three announces every scene and renderer it makes on
  // __THREE_DEVTOOLS__, for its browser extension. Listening there finds
  // them whichever copy of the library the page loaded.
  const three = {
    scene: null,
    camera: null,
    renderer: null,
    size: 0,
    sel: null,
    lib: null,
    told: false,
    drag: null,
    libP: null,
    born: null,
  };
  try {
    const dt =
      window.__THREE_DEVTOOLS__ ||
      (window.__THREE_DEVTOOLS__ = new EventTarget());
    dt.addEventListener('observe', (e) => {
      const o = e.detail;
      if (o && o.isWebGLRenderer) hookRenderer(o);
      else if (o && o.isScene) noteBirths(o);
    });
  } catch {
    /* No Three.js tools: the page still edits as HTML. */
  }
  /* Where in the page each object is made from here on (its stack when
     three names it, first thing), so Open in 3D editor can name a part as
     the page's code did (`const pot = new THREE.Mesh(…)`: Pot). */
  function noteBirths(s) {
    if (three.born) return;
    let proto = Object.getPrototypeOf(s);
    while (
      proto &&
      !(
        Object.prototype.hasOwnProperty.call(proto, 'traverse') &&
        Object.prototype.hasOwnProperty.call(proto, 'updateMatrixWorld')
      )
    )
      proto = Object.getPrototypeOf(proto);
    if (!proto || Object.getOwnPropertyDescriptor(proto, 'name')) return;
    const born = (three.born = new WeakMap());
    let left = 20000;
    try {
      Object.defineProperty(proto, 'name', {
        configurable: true,
        get() {
          return '';
        },
        set(v) {
          try {
            Object.defineProperty(this, 'name', {
              value: v,
              writable: true,
              enumerable: true,
              configurable: true,
            });
            if (left > 0) {
              left--;
              born.set(this, new Error().stack);
            }
          } catch {
            /* a sealed object keeps no name of ours */
          }
        },
      });
    } catch {
      three.born = null;
    }
  }
  const count = (s) => {
    let n = 0;
    s.traverse(() => n++);
    return n;
  };
  function hookRenderer(r) {
    if (r.__filHooked) return;
    r.__filHooked = true;
    const render = r.render;
    r.render = function (scene, camera) {
      // (Not one drawn for an environment, PMREM's or a CubeCamera's: a
      // square 90° view into a target, never the page's own view.)
      const env =
        camera &&
        camera.fov === 90 &&
        camera.aspect === 1 &&
        r.getRenderTarget &&
        r.getRenderTarget();
      if (scene && scene.isScene && !env) {
        if (scene === three.scene) three.camera = camera;
        else {
          const n = count(scene);
          if (!three.scene || n > three.size) {
            three.scene = scene;
            three.camera = camera;
            three.renderer = r;
            three.size = n;
          }
        }
      }
      const out = render.apply(this, arguments);
      if (three.scene && !three.told) {
        three.told = true;
        post({ type: 'three' });
        loadLib();
      }
      return out;
    };
  }
  function loadLib() {
    if (window.THREE && window.THREE.Raycaster) three.lib = window.THREE;
    else if (cfg.threeSpec)
      try {
        // The page's own copy, through its import map. Written as text so
        // the studio's bundler leaves the import alone.
        three.libP = new Function('s', 'return import(s)')(cfg.threeSpec).then(
          (m) => (three.lib = m),
          () => {},
        );
      } catch {
        /* Picking falls back to bounds. */
      }
  }
  const objAt = (path) => {
    let o = three.scene;
    if (!o) return null;
    if (path === '') return o;
    for (const i of String(path).split('.')) {
      o = o && o.children[+i];
    }
    return o || null;
  };
  const pathOf = (o) => {
    const parts = [];
    while (o && o !== three.scene) {
      const p = o.parent;
      if (!p) return null;
      parts.unshift(p.children.indexOf(o));
      o = p;
    }
    return o === three.scene ? parts.join('.') : null;
  };
  function tree3(o, path, budget) {
    budget.n--;
    const kids = [];
    for (let i = 0; i < o.children.length && budget.n > 0; i++)
      kids.push(
        tree3(o.children[i], path === '' ? String(i) : path + '.' + i, budget),
      );
    return {
      p: path,
      n: o.name || '',
      t: o.type,
      v: o.visible,
      k: kids,
      more: o.children.length - kids.length,
    };
  }
  const hex = (c) => (c && c.isColor ? '#' + c.getHexString() : null);
  const deg = (r) => (r * 180) / Math.PI;
  // A turn shown between -180° and 180°.
  const turn = (r) => ((((deg(r) + 180) % 360) + 360) % 360) - 180;
  function props3(o) {
    const r = {
      type: o.type,
      name: o.name || '',
      visible: o.visible,
      position: [o.position.x, o.position.y, o.position.z],
      rotation: [turn(o.rotation.x), turn(o.rotation.y), turn(o.rotation.z)],
      scale: [o.scale.x, o.scale.y, o.scale.z],
      castShadow: o.castShadow,
      receiveShadow: o.receiveShadow,
    };
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m)
      r.material = {
        type: m.type,
        color: hex(m.color),
        emissive: hex(m.emissive),
        emissiveIntensity: m.emissiveIntensity,
        metalness: m.metalness,
        roughness: m.roughness,
        opacity: m.opacity,
        transparent: m.transparent,
        wireframe: m.wireframe,
      };
    if (o.isLight)
      r.light = {
        color: hex(o.color),
        groundColor: hex(o.groundColor),
        intensity: o.intensity,
        distance: o.distance,
        angle: o.angle != null ? deg(o.angle) : undefined,
      };
    if (o.isCamera) r.camera = { fov: o.fov, near: o.near, far: o.far };
    if (o.isScene)
      r.scene = {
        background: hex(o.background),
        fog: o.fog
          ? { color: hex(o.fog.color), near: o.fog.near, far: o.fog.far }
          : null,
      };
    return r;
  }
  let ColorCtor = null;
  function colorCtor() {
    if (ColorCtor) return ColorCtor;
    three.scene.traverse((o) => {
      if (ColorCtor) return;
      const c = (o.material && o.material.color) || o.color;
      if (c && c.isColor) ColorCtor = c.constructor;
    });
    return ColorCtor;
  }
  function set3(o, prop, v) {
    const [head, key] = prop.split('.');
    if (head === 'position' || head === 'scale') o[head][key] = +v;
    else if (head === 'rotation') o.rotation[key] = (+v * Math.PI) / 180;
    else if (head === 'material') {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) {
        if (!m) continue;
        if (m[key] && m[key].isColor) m[key].set(v);
        else m[key] = typeof m[key] === 'boolean' ? !!v : +v;
        m.needsUpdate = true;
      }
    } else if (head === 'light') {
      if (o[key] && o[key].isColor) o[key].set(v);
      else if (key === 'angle') o.angle = (+v * Math.PI) / 180;
      else o[key] = +v;
    } else if (head === 'camera') {
      o[key] = +v;
      if (o.updateProjectionMatrix) o.updateProjectionMatrix();
    } else if (head === 'scene') {
      if (key === 'background') {
        if (!v) o.background = null;
        else if (o.background && o.background.isColor) o.background.set(v);
        else if (colorCtor()) o.background = new ColorCtor(v);
      }
    } else if (
      head === 'visible' ||
      head === 'castShadow' ||
      head === 'receiveShadow'
    )
      o[head] = !!v;
    else if (head === 'name') o.name = String(v);
  }
  function get3(o, prop) {
    const p = props3(o);
    const [head, key] = prop.split('.');
    if (head === 'position' || head === 'rotation' || head === 'scale')
      return p[head]['xyz'.indexOf(key)];
    if (key) return p[head] ? p[head][key] : undefined;
    return p[head];
  }
  // The box an object covers on the page, from its bounds' corners.
  function screen3(o) {
    const cam = three.camera,
      el = three.renderer && three.renderer.domElement;
    if (!cam || !el) return null;
    const r = el.getBoundingClientRect();
    const V = o.position.constructor;
    let pts = [];
    let Box = null;
    o.traverse((x) => {
      if (Box || !x.geometry) return;
      if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
      Box = x.geometry.boundingBox && x.geometry.boundingBox.constructor;
    });
    if (Box) {
      const b = new Box().setFromObject(o);
      if (!b.isEmpty())
        for (const x of [b.min.x, b.max.x])
          for (const y of [b.min.y, b.max.y])
            for (const z of [b.min.z, b.max.z]) pts.push(new V(x, y, z));
    }
    if (!pts.length) pts = [o.getWorldPosition(new V())];
    const xs = [],
      ys = [];
    let zmin = 2;
    for (const p of pts) {
      p.project(cam);
      if (p.z > 1) continue;
      zmin = Math.min(zmin, p.z);
      xs.push(r.left + ((p.x + 1) / 2) * r.width);
      ys.push(r.top + ((1 - p.y) / 2) * r.height);
    }
    if (!xs.length) return null;
    const x = Math.min(...xs),
      y = Math.min(...ys);
    const w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    return {
      r: [x, y, Math.max(w, 1), Math.max(h, 1)],
      z: zmin,
      point: pts.length === 1,
    };
  }
  function shown3(o) {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  }
  function pick3(x, y) {
    const cam = three.camera,
      el = three.renderer && three.renderer.domElement;
    if (!three.scene || !cam || !el) return null;
    const r = el.getBoundingClientRect();
    const nx = ((x - r.left) / r.width) * 2 - 1,
      ny = -((y - r.top) / r.height) * 2 + 1;
    const lib = three.lib;
    if (lib && lib.Raycaster) {
      const rc = new lib.Raycaster();
      rc.setFromCamera(new lib.Vector2(nx, ny), cam);
      const hits = rc
        .intersectObject(three.scene, true)
        .filter((h) => shown3(h.object) && pathOf(h.object) != null);
      return hits.length ? pathOf(hits[0].object) : null;
    }
    // Without the library: the smallest object whose bounds cover the point.
    let best = null;
    three.scene.traverse((o) => {
      if (!o.isMesh || !shown3(o)) return;
      const s = screen3(o);
      if (!s) return;
      const [bx, by, bw, bh] = s.r;
      if (x < bx || x > bx + bw || y < by || y > by + bh) return;
      if (!best || bw * bh < best.a) best = { o, a: bw * bh };
    });
    return best ? pathOf(best.o) : null;
  }
  // Dragging an object slides it along the ground (the level plane at its
  // height), as in 3D tools; with ⇧ it moves in the plane facing the
  // camera, so it can go up and down.
  function drag3(path, dx, dy, start, upright) {
    const o = objAt(path),
      cam = three.camera,
      el = three.renderer && three.renderer.domElement;
    if (!o || !cam || !el) return null;
    const r = el.getBoundingClientRect();
    const V = o.position.constructor;
    if (start || !three.drag || three.drag.path !== path) {
      const w = o.getWorldPosition(new V());
      three.drag = { path, world: w, ndc: w.clone().project(cam) };
    }
    const d = three.drag;
    const nx = d.ndc.x + (2 * dx) / r.width,
      ny = d.ndc.y - (2 * dy) / r.height;
    let w = null;
    if (!upright) {
      // Where the pointer's ray meets the level plane through the object.
      const a = new V(nx, ny, -1).unproject(cam),
        b = new V(nx, ny, 1).unproject(cam);
      const dir = b.clone().sub(a);
      if (Math.abs(dir.y) > 1e-6) {
        const t = (d.world.y - a.y) / dir.y;
        if (t > 0) w = a.add(dir.multiplyScalar(t));
      }
    }
    if (!w) w = new V(nx, ny, d.ndc.z).unproject(cam);
    if (o.parent) o.parent.worldToLocal(w);
    o.position.copy(w);
    return [w.x, w.y, w.z];
  }

  /* ---------- the page ---------- */
  function frame() {
    const rects = {};
    for (const id of watch) {
      const e = byId(id);
      if (e) rects[id] = rectOf(e);
    }
    let box = null;
    const b = boxId && byId(boxId);
    if (b && b.nodeType === 1 && !(b instanceof SVGElement)) {
      const cs = getComputedStyle(b);
      const four = (k, s = '') =>
        ['Top', 'Right', 'Bottom', 'Left'].map(
          (x) => parseFloat(cs[k + x + s]) || 0,
        );
      box = {
        m: four('margin'),
        p: four('padding'),
        b: four('border', 'Width'),
      };
    }
    let o3 = null;
    if (three.sel != null && three.scene) {
      const o = objAt(three.sel);
      const s = o && screen3(o);
      if (s) o3 = s;
    }
    const key = JSON.stringify([
      rects,
      box,
      o3,
      scrollX,
      scrollY,
      innerWidth,
      innerHeight,
    ]);
    if (key !== last) {
      last = key;
      post({ type: 'rects', rects, box, box3: o3 });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function hit(x, y) {
    const out = [];
    for (const e of doc.elementsFromPoint(x, y)) {
      const k = known(e);
      const id = k && k.getAttribute(ID);
      if (id && !out.includes(id)) out.push(id);
    }
    return out;
  }

  // The layers a marquee box touches (in page order), with their boxes:
  // shown ones on the page, never the page itself. The studio picks among
  // them (selectTools.js marqueePick).
  const UNSEEN = /^(script|style|link|meta|noscript|template|title|head|br)$/i;
  function touching(b) {
    const ids = [];
    const rects = {};
    const r0 = root();
    if (!r0) return { ids, rects };
    for (const e of r0.querySelectorAll('[' + ID + ']')) {
      if (UNSEEN.test(e.localName)) continue;
      const r = e.getBoundingClientRect();
      if (!(r.width > 0 || r.height > 0)) continue;
      if (
        r.right < b[0] ||
        r.left > b[0] + b[2] ||
        r.bottom < b[1] ||
        r.top > b[1] + b[3]
      )
        continue;
      if (getComputedStyle(e).visibility === 'hidden') continue;
      const id = e.getAttribute(ID);
      ids.push(id);
      rects[id] = rectOf(e);
    }
    return { ids, rects };
  }

  const VOID =
    /^(img|input|br|hr|meta|link|area|base|col|embed|source|track|wbr|textarea|select|video|audio|iframe|canvas|picture|object)$/i;
  const LEAF =
    /^(p|h[1-6]|a|span|button|label|em|strong|b|i|u|s|small|code|pre|cite|q|sub|sup|mark|abbr|time|figcaption|caption|option|legend|text|tspan|textpath|path|rect|circle|ellipse|line|polyline|polygon|image|use|stop|lineargradient|radialgradient)$/i;
  const canHold = (e) =>
    !!e &&
    !VOID.test(e.localName) &&
    !LEAF.test(e.localName) &&
    (cfg.mode !== 'svg' || /^(svg|g|a|switch)$/i.test(e.localName));
  const shown = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  };
  function axisOf(e) {
    if (cfg.mode === 'svg') return 'y';
    const cs = getComputedStyle(e);
    if (/flex/.test(cs.display))
      return /^row/.test(cs.flexDirection) ? 'x' : 'y';
    if (/grid/.test(cs.display)) return 'x';
    const k = [...e.children].find((c) => c.getAttribute(ID) && shown(c));
    return k && /^inline/.test(getComputedStyle(k).display) ? 'x' : 'y';
  }
  // Where a layer may land, as the studio's own rules have it (guardOps,
  // dataEdit's fanOut): never into a component instance (its layers are
  // its main's), and never into a list's entry it isn't already in (the
  // entries are copies of one design); a list holds only its own entries.
  const instOf = (e) => {
    const r = e && e.closest ? e.closest('[data-fil-component]') : null;
    return r && !r.closest('[data-fil-main]') ? r : null;
  };
  const entryOf = (e) => {
    for (; e && e.parentElement; e = e.parentElement)
      if (e.parentElement.hasAttribute('data-fil-each')) return e;
    return null;
  };
  // A layer whose place is fixed: inside an instance (not the instance).
  const fixedIn = (d) => {
    const i = instOf(d);
    return !!i && (i !== d || !!instOf(i.parentElement));
  };
  // Into an entry it isn't in (a layer from outside the list, or from
  // another entry).
  const foreign = (host, dragged) => {
    const at = entryOf(host);
    return !!at && dragged.some((d) => entryOf(d.parentElement) !== at);
  };
  function canLand(host, dragged) {
    if (!host || instOf(host)) return false;
    if (!dragged.length) return true;
    if (foreign(host, dragged)) return false;
    if (
      host.hasAttribute('data-fil-each') &&
      (!dragged.length || dragged.some((d) => d.parentElement !== host))
    )
      return false;
    return true;
  }
  // The layer to put it beside instead: the instance, the entry (for the
  // list's own entries) or the list.
  function besideOf(host, dragged) {
    const i = instOf(host);
    if (i) return i;
    if (foreign(host, dragged)) {
      const at = entryOf(host);
      return dragged.every((d) => d.parentElement === at.parentElement)
        ? at
        : at.parentElement;
    }
    return host;
  }
  /** Frame `id`'s spacing, for the stage to draw and drag: its padding, its
     gaps as bands between what's in it, and a grid's tracks. */
  function spacing(id) {
    const e = byId(id);
    if (!e) return null;
    const s = getComputedStyle(e);
    if (
      s.display === 'none' ||
      s.display === 'inline' ||
      s.display === 'contents'
    )
      return null;
    const num = (v) => parseFloat(v) || 0;
    const rect = rectOf(e);
    if (!(rect[2] > 0 && rect[3] > 0)) return null;
    const flex = /flex/.test(s.display);
    const grid = /grid/.test(s.display);
    const kids = [...e.children]
      .filter(
        (k) =>
          k.getAttribute(ID) &&
          shown(k) &&
          !/absolute|fixed/.test(getComputedStyle(k).position),
      )
      .map(rectOf)
      .filter((r) => r[2] > 0 && r[3] > 0);
    const pad = [
      num(s.paddingTop),
      num(s.paddingRight),
      num(s.paddingBottom),
      num(s.paddingLeft),
    ];
    const column = flex && /column/.test(s.flexDirection);
    const gaps = [];
    if (flex || grid) {
      for (let i = 0; i + 1 < kids.length; i++) {
        const a = kids[i];
        const b = kids[i + 1];
        const beside = b[0] >= a[0] + a[2] - 1 && Math.abs(b[1] - a[1]) < a[3];
        const below = b[1] >= a[1] + a[3] - 1;
        if (beside && (!flex || !column))
          gaps.push({
            axis: 'x',
            prop: 'column-gap',
            rect: [
              a[0] + a[2],
              rect[1] + pad[0],
              Math.max(0, b[0] - a[0] - a[2]),
              Math.max(0, rect[3] - pad[0] - pad[2]),
            ],
          });
        else if (below && (!flex || column))
          gaps.push({
            axis: 'y',
            prop: 'row-gap',
            rect: [
              rect[0] + pad[3],
              a[1] + a[3],
              Math.max(0, rect[2] - pad[1] - pad[3]),
              Math.max(0, b[1] - a[1] - a[3]),
            ],
          });
      }
    }
    const tracks =
      grid && s.gridTemplateColumns !== 'none'
        ? s.gridTemplateColumns
            .split(/\s+/)
            .map(parseFloat)
            .filter((n) => n >= 0)
        : null;
    return {
      rect,
      pad,
      layout: flex || grid,
      gapX: num(s.columnGap),
      gapY: num(s.rowGap),
      gaps,
      tracks: tracks && tracks.length > 1 ? tracks : null,
      content: [
        rect[0] + pad[3],
        rect[1] + pad[0],
        rect[2] - pad[1] - pad[3],
        rect[3] - pad[0] - pad[2],
      ],
    };
  }
  /** The page's CSS for layer `id` and what's in it (`own`: it alone), its
     states and media queries with it. */
  function cssFor(id, own) {
    const e = byId(id);
    if (!e) return '';
    const all = own ? [e] : [e, ...e.querySelectorAll('*')];
    const hits = (sel) => {
      const bare = sel
        .replace(
          /::?(?:hover|focus-visible|focus-within|focus|active|visited|before|after|placeholder|disabled|checked|marker)\b/g,
          '',
        )
        .trim();
      try {
        return all.some((x) => x.matches(bare || '*'));
      } catch (err) {
        return false;
      }
    };
    const out = [];
    const walk = (rules, media) => {
      for (const r of rules) {
        if (r.selectorText) {
          if (r.selectorText.split(',').some((s) => hits(s.trim())))
            out.push(
              media
                ? '@media ' + media + ' {\n  ' + r.cssText + '\n}'
                : r.cssText,
            );
        } else if (r.media && r.cssRules) walk(r.cssRules, r.media.mediaText);
      }
    };
    for (const sheet of doc.styleSheets) {
      try {
        walk(sheet.cssRules, '');
      } catch (err) {
        /* another site's stylesheet: it can't be read */
      }
    }
    return out.join('\n');
  }
  /** How layer `id` shows when nothing hides it: a bare copy, without the
     Design tab's class and display, asks the page's own CSS. */
  function naturalDisplay(id) {
    const e = byId(id);
    if (!e || !e.parentNode) return null;
    const c = e.cloneNode(false);
    c.style.removeProperty('display');
    c.removeAttribute('hidden');
    for (const k of [...c.classList]) if (/^fd-/.test(k)) c.classList.remove(k);
    e.parentNode.insertBefore(c, e);
    const v = getComputedStyle(c).display;
    c.remove();
    return v === 'none' ? null : v;
  }
  /** What's dragged onto the page, at (x, y): where it would go, and the
     picture or video under it of the tags it can replace. */
  function dropAt(x, y, edge, tags) {
    let over = null;
    if (tags.length)
      for (const e of doc.elementsFromPoint(x, y)) {
        const k = known(e);
        if (!k) continue;
        if (tags.includes(k.localName))
          over = { id: k.getAttribute(ID), rect: rectOf(k) };
        break;
      }
    return { drop: over ? null : drop(x, y, [], edge), over };
  }
  /** The line showing a place (`parent`, `before`), as `drop` draws it. */
  function placeLine(parent, before) {
    const host = byId(parent);
    if (!host) return null;
    const next = before ? byId(before) : null;
    const axis = axisOf(host);
    const kids = [...host.children].filter(
      (k) => k.getAttribute(ID) && shown(k),
    );
    const hr = host.getBoundingClientRect();
    const ref = next && kids.includes(next) ? next : kids[kids.length - 1];
    let line = [hr.left + 4, hr.top + 4, Math.max(hr.width - 8, 0), 0];
    if (ref) {
      const kr = ref.getBoundingClientRect();
      const end = !next || !kids.includes(next);
      line =
        axis === 'x'
          ? [end ? kr.right : kr.left, kr.top, 0, kr.height]
          : [kr.left, end ? kr.bottom : kr.top, kr.width, 0];
    }
    return { parent, before: before || null, line, host: rectOf(host) };
  }
  function drop(x, y, ids, edge, nest) {
    const dragged = ids.map(byId).filter(Boolean);
    if (dragged.some(fixedIn)) return null;
    const inDrag = (e) => dragged.some((d) => d === e || d.contains(e));
    const r0 = root();
    let target = null;
    for (const e of doc.elementsFromPoint(x, y)) {
      let k = known(e);
      while (k && inDrag(k)) k = known(k.parentElement);
      if (k) {
        target = k;
        break;
      }
    }
    if (!target) target = r0;
    let place = spot(target, x, y, dragged, edge, nest, false);
    // Not allowed there: beside the instance or the list it's in, as far
    // up as it takes.
    for (let n = 0; place && !canLand(place.host, dragged) && n < 40; n++) {
      const b = besideOf(place.host, dragged);
      if (!b || b === r0) {
        place = null;
        break;
      }
      place = spot(b, x, y, dragged, edge, nest, true);
    }
    if (!place) return null;
    const { host, before } = place;
    // The line where it would go.
    const axis = axisOf(host);
    const kids = [...host.children].filter(
      (k) => k.getAttribute(ID) && !inDrag(k) && shown(k),
    );
    const hr = host.getBoundingClientRect();
    let line;
    const ref =
      before && kids.includes(before) ? before : kids[kids.length - 1];
    if (ref) {
      const kr = ref.getBoundingClientRect();
      const end = !before || !kids.includes(before);
      line =
        axis === 'x'
          ? [end ? kr.right : kr.left, kr.top, 0, kr.height]
          : [kr.left, end ? kr.bottom : kr.top, kr.width, 0];
    } else line = [hr.left + 4, hr.top + 4, Math.max(hr.width - 8, 0), 0];
    return {
      parent: host.getAttribute(ID),
      before: before ? before.getAttribute(ID) : null,
      line,
      host: rectOf(host),
    };
  }
  /** Where a layer dropped at (x, y) over `target` goes: into it, or
      beside it (`beside` forces that). */
  function spot(target, x, y, dragged, edge, nest, beside) {
    const r0 = root();
    const inDrag = (e) => dragged.some((d) => d === e || d.contains(e));
    const r = target.getBoundingClientRect();
    // Over one of its own siblings, a layer moves beside it; ⌘ puts it in.
    const sibling =
      !nest && dragged.some((d) => d.parentElement === target.parentElement);
    const inside =
      !beside &&
      (target === r0 ||
        (!sibling &&
          x > r.left + edge &&
          x < r.right - edge &&
          y > r.top + edge &&
          y < r.bottom - edge));
    let host, before;
    if (canHold(target) && inside) {
      host = target;
      const axis = axisOf(host);
      const kids = [...host.children].filter(
        (k) => k.getAttribute(ID) && !inDrag(k) && shown(k),
      );
      before = null;
      for (const k of kids) {
        const kr = k.getBoundingClientRect();
        const first =
          axis === 'x'
            ? y < kr.top || (y <= kr.bottom && x < kr.left + kr.width / 2)
            : y < kr.top + kr.height / 2;
        if (first) {
          before = k;
          break;
        }
      }
    } else {
      host = known(target.parentElement) || r0;
      const axis = axisOf(host);
      const after =
        axis === 'x' ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
      before = target;
      if (after) {
        before = target.nextElementSibling;
        while (before && (!before.getAttribute(ID) || inDrag(before)))
          before = before.nextElementSibling;
      }
    }
    return host ? { host, before } : null;
  }

  /* ---------- a design system's unsaved changes ---------- */
  // Shown over the page and never part of it (systemDraft.js): an adopted
  // stylesheet, which the page's own stylesheets don't list, and the fonts
  // it needs. What the studio saves is its own copy of the file.
  const look = { sheet: null, links: [] };
  function setLook(css, fonts) {
    try {
      if (!look.sheet && css) {
        look.sheet = new CSSStyleSheet();
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, look.sheet];
      }
      if (look.sheet) look.sheet.replaceSync(css || '');
    } catch {
      /* no constructed stylesheets here: the page shows as it is */
    }
    const want = css
      ? fonts.filter((f) => /^https:\/\/fonts\.googleapis\.com\//.test(f))
      : [];
    for (const l of look.links)
      if (!want.includes(l.getAttribute('href'))) l.remove();
    look.links = look.links.filter((l) => l.isConnected);
    const have = new Set(
      [...doc.querySelectorAll('link[href]')].map((l) =>
        l.getAttribute('href'),
      ),
    );
    for (const href of want) {
      if (have.has(href) || !doc.head) continue;
      const l = doc.createElement('link');
      l.setAttribute('rel', 'stylesheet');
      l.setAttribute('href', href);
      doc.head.appendChild(l);
      look.links.push(l);
    }
  }
  // Read as the page has it, without them: a component made from a layer
  // goes in the system's file.
  function asItIs(fn) {
    const s = look.sheet;
    const on = !!s && !s.disabled;
    if (on) s.disabled = true;
    try {
      return fn();
    } finally {
      if (on) s.disabled = false;
    }
  }

  /* ---------- typing in place ---------- */
  function startEdit(id) {
    finishEdit();
    const e = byId(id);
    if (!e || cfg.mode === 'svg') return;
    // (A preview of its words has them cut up: back first.)
    if (window.filMotion) window.filMotion.stop(e);
    editing = { e, id, was: e.innerHTML };
    e.setAttribute('contenteditable', 'true');
    e.focus({ preventScroll: true });
    const range = doc.createRange();
    range.selectNodeContents(e);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(range);
    post({ type: 'editing', id });
  }
  function finishEdit(cancel) {
    if (!editing) return;
    const { e, id, was } = editing;
    editing = null;
    e.removeAttribute('contenteditable');
    if (cancel) e.innerHTML = was;
    const html = e.innerHTML;
    try {
      getSelection().removeAllRanges();
      e.blur();
    } catch {
      /* already gone */
    }
    post({ type: 'edited', id, html: html !== was ? html : null });
  }
  // While text is typed into, the page's own handlers hear nothing; a press
  // outside the text ends the typing and goes to the studio.
  // The text as it's typed, a moment at a time, for the page's other
  // breakpoints on the stage (nothing is in the file until typing ends).
  let typedAt = 0;
  const typed = () => {
    if (typedAt) return;
    typedAt = setTimeout(() => {
      typedAt = 0;
      if (editing)
        post({ type: 'typing', id: editing.id, html: editing.e.innerHTML });
    }, 40);
  };
  const stop = (ev) => {
    if (passing) return;
    if (!editing) {
      if (swallow > Date.now()) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
      }
      return;
    }
    if (ev.type === 'input') typed();
    ev.stopImmediatePropagation();
    if (
      /^(pointer|mouse)down$/.test(ev.type) &&
      !editing.e.contains(ev.target)
    ) {
      ev.preventDefault();
      const x = ev.clientX,
        y = ev.clientY;
      finishEdit();
      swallow = Date.now() + 400;
      post({ type: 'pressOut', x, y });
    }
  };
  for (const t of [
    'pointerdown',
    'mousedown',
    'pointerup',
    'mouseup',
    'click',
    'dblclick',
    'pointermove',
    'mousemove',
    'keyup',
    'input',
    'wheel',
    'touchstart',
  ])
    addEventListener(t, stop, true);
  addEventListener(
    'keydown',
    (ev) => {
      // Trying the page: Esc goes back to designing, unless a field has it.
      if (!design && ev.key === 'Escape') {
        const t = ev.target;
        if (
          !(
            t &&
            t.closest &&
            t.closest('input,textarea,select,[contenteditable]')
          )
        )
          post({ type: 'key', key: 'Escape' });
        return;
      }
      if (!editing) return;
      ev.stopImmediatePropagation();
      const mod = ev.metaKey || ev.ctrlKey;
      if (ev.key === 'Escape' || (ev.key === 'Enter' && mod)) {
        ev.preventDefault();
        finishEdit();
      } else if (ev.key === 'Enter') {
        // A new line in the text, not a new block inside it.
        ev.preventDefault();
        doc.execCommand('insertLineBreak');
      } else if (
        ev.key === ' ' &&
        !mod &&
        editing.e.closest &&
        editing.e.closest('button,summary')
      ) {
        // In a button the browser takes a space as a press: typed, here.
        ev.preventDefault();
        doc.execCommand('insertText', false, ' ');
      } else if (mod && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        finishEdit();
        post({ type: 'key', key: 's', mod: true });
      } else if (mod && ev.key.toLowerCase() === 'f') {
        ev.preventDefault();
        finishEdit();
        post({ type: 'key', key: 'f' });
      } else if (
        mod &&
        /^[zy]$/i.test(ev.key) &&
        editing.e.innerHTML === editing.was
      ) {
        // Nothing typed (or all of it undone): ⌘Z leaves the text and
        // undoes what came before, as in Figma (a heading just inserted
        // goes); ⇧⌘Z redoes.
        ev.preventDefault();
        finishEdit(true);
        post({
          type: 'key',
          key: 'z',
          redo: ev.shiftKey || ev.key.toLowerCase() === 'y',
        });
      }
    },
    true,
  );
  addEventListener(
    'paste',
    (ev) => {
      if (!editing) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const text = ev.clipboardData
        ? ev.clipboardData.getData('text/plain')
        : '';
      doc.execCommand('insertText', false, text);
    },
    true,
  );
  // Typing ends when the page loses focus, as when the studio's own
  // buttons are pressed, so nothing typed is left behind.
  addEventListener('blur', () => editing && finishEdit());
  // Links and forms never leave the page: the frame would lose the editor.
  // Trying the page, a link to a place on it scrolls there, and any other
  // goes to the studio (another page of the site, or another site in a new
  // tab).
  addEventListener(
    'click',
    (ev) => {
      const a = ev.target.closest && ev.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (/^\s*javascript:/i.test(href)) return;
      ev.preventDefault();
      if (design || ev.button !== 0) return;
      if (href.charAt(0) === '#') {
        const id = decodeURIComponent(href.slice(1));
        const to =
          id && (doc.getElementById(id) || doc.getElementsByName(id)[0]);
        if (to) to.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else if (!id || id === 'top') scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      post({ type: 'link', href });
    },
    true,
  );
  addEventListener('submit', (ev) => ev.preventDefault(), true);

  function wheel(x, y, dx, dy) {
    const t = doc.elementFromPoint(x, y) || doc.body;
    passing = true;
    let ok = true;
    try {
      ok = t.dispatchEvent(
        new WheelEvent('wheel', {
          deltaX: dx,
          deltaY: dy,
          clientX: x,
          clientY: y,
          bubbles: true,
          cancelable: true,
        }),
      );
    } finally {
      passing = false;
    }
    // A page that scrolls itself (smooth-scroll libraries) took it.
    if (!ok) return;
    for (
      let e = t;
      e && e !== doc.body && e !== doc.documentElement;
      e = e.parentElement
    ) {
      const cs = getComputedStyle(e);
      if (
        /(auto|scroll|overlay)/.test(cs.overflowY + cs.overflowX) &&
        ((dy && e.scrollHeight > e.clientHeight + 1) ||
          (dx && e.scrollWidth > e.clientWidth + 1))
      ) {
        e.scrollBy(dx, dy);
        return;
      }
    }
    (doc.scrollingElement || doc.documentElement).scrollBy(dx, dy);
  }

  function behindOf(e) {
    // What's under it on the page, top first (a11y.js): the colours, or null
    // when a picture or a gradient is there and no one colour can be said.
    var r = e.getBoundingClientRect();
    var at = document.elementsFromPoint
      ? document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      : [];
    var list = at.indexOf(e) >= 0 ? at.slice(at.indexOf(e)) : [];
    if (!list.length) for (var n = e; n; n = n.parentElement) list.push(n);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (
        i &&
        /^(img|video|canvas|picture|svg|iframe|embed|object)$/i.test(
          list[i].localName,
        )
      )
        return null;
      var s = getComputedStyle(list[i]);
      if (s.backgroundClip === 'text') continue;
      if (s.backgroundImage !== 'none') return null;
      var m = /rgba?\(([^)]+)\)/.exec(s.backgroundColor);
      var parts = m ? m[1].split(/[\s,/]+/).filter(Boolean) : [];
      var a = parts.length > 3 ? parseFloat(parts[3]) : 1;
      if (!m || !(a > 0)) continue;
      out.push(s.backgroundColor);
      if (a >= 1) break;
    }
    return out.slice(0, 8);
  }
  function computed(id, props, bound) {
    const e = byId(id);
    if (!e) return null;
    const cs = getComputedStyle(e);
    const values = {};
    for (const p of props) values[p] = cs.getPropertyValue(p);
    const par = e.parentElement;
    const pcs = par ? getComputedStyle(par) : null;
    // Where an absolute layer is placed from: its nearest positioned
    // ancestor's padding box, else the page.
    let cb = e.parentElement;
    while (cb && cb !== doc.body && getComputedStyle(cb).position === 'static')
      cb = cb.parentElement;
    const root = doc.scrollingElement || doc.documentElement;
    let origin = [-scrollX, -scrollY, innerWidth, root.scrollHeight];
    if (cb && cb !== doc.body) {
      const r = cb.getBoundingClientRect(),
        c = getComputedStyle(cb);
      origin = [
        r.left + (parseFloat(c.borderLeftWidth) || 0),
        r.top + (parseFloat(c.borderTopWidth) || 0),
        cb.clientWidth,
        cb.clientHeight,
      ];
    }
    const out = {
      behind: behindOf(e),
      values,
      rect: rectOf(e),
      prect: par ? rectOf(par) : null,
      origin,
      parent: pcs
        ? {
            display: pcs.display,
            dir: pcs.flexDirection,
            align: pcs.alignItems,
            justify: pcs.justifyContent,
            wrap: pcs.flexWrap,
          }
        : null,
      text: e.children.length === 0 ? e.textContent : null,
    };
    if (e instanceof SVGGraphicsElement && e.getBBox) {
      try {
        const b = e.getBBox();
        out.bbox = [b.x, b.y, b.width, b.height];
      } catch {
        /* not rendered */
      }
      const m = par && par.getScreenCTM && par.getScreenCTM();
      if (m) out.ctm = [m.a, m.b, m.c, m.d, m.e, m.f];
    }
    if (bound?.length) out.bound = boundVars(e, bound);
    if (e.localName === 'img') {
      out.natural = [e.naturalWidth, e.naturalHeight];
      out.src = e.currentSrc || e.getAttribute('src') || '';
    }
    return out;
  }
  const ownWords = (e) =>
    [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const isShape = (e) =>
    typeof SVGElement !== 'undefined' && e instanceof SVGElement;
  // A colour that's there to see.
  const seen = (c) =>
    !!c &&
    c !== 'none' &&
    c !== 'transparent' &&
    !/^url/.test(c) &&
    !/,\s*0\)$/.test(c) &&
    !/\/\s*0\)$/.test(c);
  /** Every colour `ids` and what's inside them use, the most used first:
      [{ color, uses: [[id, property]…] }], at most 800 layers read. */
  function coloursOf(ids) {
    const found = new Map();
    const note = (c, id, p) => {
      if (!seen(c)) return;
      if (!found.has(c)) found.set(c, []);
      found.get(c).push([id, p]);
    };
    const done = new Set();
    const look = (e) => {
      if (done.has(e) || done.size >= 800) return;
      done.add(e);
      if (/^(script|style|defs|title|metadata)$/i.test(e.localName)) return;
      const id = e.getAttribute(ID);
      if (id && e.getClientRects().length) {
        const cs = getComputedStyle(e);
        if (isShape(e)) {
          if (e.localName !== 'svg') {
            note(cs.fill, id, 'fill');
            note(cs.stroke, id, 'stroke');
          }
        } else {
          note(cs.backgroundColor, id, 'background-color');
          if (ownWords(e)) note(cs.color, id, 'color');
          for (const side of ['top', 'right', 'bottom', 'left'])
            if (
              parseFloat(cs.getPropertyValue('border-' + side + '-width')) >
                0 &&
              cs.getPropertyValue('border-' + side + '-style') !== 'none'
            )
              note(
                cs.getPropertyValue('border-' + side + '-color'),
                id,
                'border-' + side + '-color',
              );
        }
      }
      for (const c of e.children) look(c);
    };
    for (const id of ids) {
      const e = byId(id);
      if (e) look(e);
    }
    return [...found.entries()]
      .map(([color, uses]) => ({ color, uses }))
      .sort((a, b) => b.uses.length - a.uses.length)
      .slice(0, 40);
  }
  /** The layers with what `id` has of `by` ('fill', 'stroke' or 'font'), in
      the order of the page, itself among them. */
  function matching(id, by) {
    const e = byId(id);
    if (!e) return [];
    const keyOf = (x) => {
      const cs = getComputedStyle(x);
      if (by === 'font')
        return ownWords(x)
          ? cs.fontFamily + '|' + cs.fontSize + '|' + cs.fontWeight
          : null;
      if (by === 'stroke') {
        if (isShape(x))
          return seen(cs.stroke) ? cs.stroke + '|' + cs.strokeWidth : null;
        return parseFloat(cs.borderTopWidth) > 0 &&
          cs.borderTopStyle !== 'none' &&
          seen(cs.borderTopColor)
          ? cs.borderTopColor + '|' + cs.borderTopWidth
          : null;
      }
      const c = isShape(x)
        ? cs.fill
        : ownWords(x)
          ? cs.color
          : cs.backgroundColor;
      return seen(c) ? c : null;
    };
    const want = keyOf(e);
    if (!want) return [];
    const out = [];
    for (const x of root().querySelectorAll('[' + ID + ']')) {
      if (
        /^(script|style|defs|title|metadata)$/i.test(x.localName) ||
        !x.getClientRects().length
      )
        continue;
      if (keyOf(x) === want) out.push(x.getAttribute(ID));
    }
    return out;
  }
  // The rectangles to snap to: the parent's, and its other children's.
  function context(id, snap = true) {
    const e = byId(id);
    if (!e) return null;
    const par = known(e.parentElement);
    const sibs = [];
    // Stop reading layout when the snapping limit is reached. Keyboard
    // nudges need just the selected element, never any snap candidates.
    if (snap && par) {
      for (let k = par.firstElementChild; k && sibs.length < 60; k = k.nextElementSibling) {
        if (k === e || !k.getAttribute(ID)) continue;
        const r = rectOf(k);
        if (r[2] > 0 || r[3] > 0) sibs.push(r);
      }
    }
    const cs = getComputedStyle(e);
    const off = e.offsetParent;
    return {
      rect: rectOf(e),
      parent: par ? rectOf(par) : null,
      sibs,
      pos: cs.position,
      left: cs.left,
      top: cs.top,
      right: cs.right,
      bottom: cs.bottom,
      width: cs.width,
      height: cs.height,
      off: off ? rectOf(off) : [0, 0, innerWidth, innerHeight],
      offLeft: e.offsetLeft,
      offTop: e.offsetTop,
      bs: cs.boxSizing,
      padX:
        (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0),
      padY:
        (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0),
      borX:
        (parseFloat(cs.borderLeftWidth) || 0) +
        (parseFloat(cs.borderRightWidth) || 0),
      borY:
        (parseFloat(cs.borderTopWidth) || 0) +
        (parseFloat(cs.borderBottomWidth) || 0),
      // SVG: user units to the page, of the parent and of the element.
      ctm: matrix(e.parentNode),
      self: matrix(e),
    };
  }
  function matrix(n) {
    const m = n && n.getScreenCTM && n.getScreenCTM();
    return m ? [m.a, m.b, m.c, m.d, m.e, m.f] : null;
  }
  // The properties the page's own responsive CSS sets for each element:
  // rules inside an @media with a width condition that match it. The
  // Design tab's own stylesheet doesn't count.
  function media(ids) {
    const rules = [];
    const walk = (list, width) => {
      for (const r of list) {
        if (r.cssRules && !r.selectorText) {
          const cond = r.conditionText || (r.media && r.media.mediaText) || '';
          walk(r.cssRules, width || (!!r.media && /width/.test(cond)));
        } else if (width && r.selectorText && r.style) rules.push(r);
      }
    };
    for (const sh of doc.styleSheets) {
      const own = sh.ownerNode;
      if (own && own.hasAttribute && own.hasAttribute('data-fil-design'))
        continue;
      try {
        walk(sh.cssRules, false);
      } catch {
        /* another origin's stylesheet */
      }
    }
    const out = {};
    for (const id of ids) {
      const e = byId(id);
      if (!e) continue;
      const set = new Set();
      for (const r of rules) {
        let hit = false;
        try {
          hit = e.matches(r.selectorText);
        } catch {
          /* a pseudo-element */
        }
        if (hit) for (let i = 0; i < r.style.length; i++) set.add(r.style[i]);
      }
      out[id] = [...set];
    }
    return out;
  }
  // The fonts the page brings itself (its @font-face rules and links): a
  // font among them is drawn on any computer.
  function served() {
    const set = new Set();
    try {
      for (const f of doc.fonts) set.add(f.family.replace(/^["']|["']$/g, ''));
    } catch {
      /* no font list */
    }
    return [...set];
  }
  function fonts() {
    const set = new Set();
    try {
      for (const f of doc.fonts) set.add(f.family.replace(/^["']|["']$/g, ''));
    } catch {
      /* no font list */
    }
    let n = 0;
    for (const e of doc.querySelectorAll('body *')) {
      if (n++ > 400) break;
      const f = getComputedStyle(e).fontFamily.split(',')[0].trim();
      if (f) set.add(f.replace(/^["']|["']$/g, ''));
    }
    return [...set];
  }
  // Selectors split at their own commas, not those inside :is() and such.
  const split = (s) => {
    const out = [];
    let depth = 0,
      from = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(' || s[i] === '[') depth++;
      else if (s[i] === ')' || s[i] === ']') depth--;
      else if (s[i] === ',' && !depth) {
        out.push(s.slice(from, i).trim());
        from = i + 1;
      }
    }
    out.push(s.slice(from).trim());
    return out.filter(Boolean);
  };
  // A selector's specificity, as one number.
  const specOf = (s) => {
    const x = s
      .replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '')
      .replace(/:(?:not|is|has|matches)\(((?:[^()]|\([^()]*\))*)\)/g, ' $1 ');
    const a = (x.match(/#[\w-]+/g) || []).length;
    const b = (x.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) || []).length;
    const c = (
      x
        .replace(/\[[^\]]*\]/g, '')
        .match(/(^|[\s>+~(])[a-zA-Z][\w-]*|::[\w-]+/g) || []
    ).length;
    return a * 1e6 + b * 1e3 + c;
  };
  // A longhand's shorthands, read when only a shorthand is written.
  const SHORT = {
    'background-color': ['background'],
    'border-top-color': ['border-top', 'border-color', 'border'],
    'outline-color': ['outline'],
    'border-top-left-radius': ['border-radius'],
    'padding-top': ['padding'],
    'padding-left': ['padding'],
    'row-gap': ['gap'],
    'column-gap': ['gap'],
  };
  const shortOf = (style, prop) => {
    for (const p of SHORT[prop] || []) {
      const v = style.getPropertyValue(p);
      if (v) return { v, p };
    }
    return null;
  };
  const INHERITS =
    /^(color|font-family|font-size|font-weight|font-style|line-height|letter-spacing)$/;
  /** What the page's CSS writes for `prop` on `e`, as written (var(--x)
      rather than the colour it is), by the cascade: its inline style, then
      its rules by !important, specificity and order, in the conditions
      that hold now; a shorthand's value when the longhand isn't written.
      An inherited property that `e` doesn't set is its parent's.
      {v, el, short} or null. */
  function declared(e, prop) {
    let best = null;
    let order = 0;
    const consider = (v, imp, spec, short) => {
      order++;
      if (!v) return;
      const rank = [imp ? 1 : 0, spec, order];
      if (
        !best ||
        rank[0] > best.rank[0] ||
        (rank[0] === best.rank[0] &&
          (rank[1] > best.rank[1] ||
            (rank[1] === best.rank[1] && rank[2] > best.rank[2])))
      )
        best = { v: v.trim(), rank, short };
    };
    const look = (list) => {
      for (const r of list) {
        if (r.selectorText != null) {
          let spec = -1;
          for (const sel of split(r.selectorText)) {
            try {
              if (e.matches(sel)) spec = Math.max(spec, specOf(sel));
            } catch {
              /* a selector this browser doesn't know */
            }
          }
          if (spec < 0) continue;
          const long = r.style.getPropertyValue(prop);
          const sh = long ? null : shortOf(r.style, prop);
          consider(
            long || sh?.v,
            r.style.getPropertyPriority(long ? prop : sh?.p || prop) ===
              'important',
            spec,
            !long && !!sh,
          );
        } else if (r.cssRules) {
          if (r.type === 4 && !matchMedia(r.media.mediaText).matches) continue;
          if (
            r.type === 12 &&
            r.conditionText &&
            !CSS.supports(r.conditionText)
          )
            continue;
          if (r.type === 7 || r.type === 5) continue;
          look(r.cssRules);
        }
      }
    };
    for (const sh of doc.styleSheets) {
      try {
        look(sh.cssRules);
      } catch {
        /* another origin's stylesheet */
      }
    }
    // Inline beats the rules (but not their !important).
    if (e.style) {
      const long = e.style.getPropertyValue(prop);
      const sh = long ? null : shortOf(e.style, prop);
      if (long || sh)
        consider(
          long || sh.v,
          e.style.getPropertyPriority(long ? prop : sh.p) === 'important',
          1e12,
          !long,
        );
    }
    if (best) return { v: best.v, el: e, short: best.short };
    return INHERITS.test(prop) && e.parentElement
      ? declared(e.parentElement, prop)
      : null;
  }
  /** The variable each of `props` is set from on element `id`, where it's
      one variable as the whole page has it: {prop: '--name'}. A shorthand
      counts when its one variable is a colour (background: var(--bg)). */
  function boundVars(e, props) {
    const out = {};
    const rootCs = getComputedStyle(doc.documentElement);
    for (const p of props) {
      const d = declared(e, p);
      if (!d) continue;
      const names = [...d.v.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
      if (names.length !== 1) continue;
      const n = names[0];
      const whole = /^var\(\s*--[\w-]+\s*(,.*)?\)$/s.test(d.v);
      const val = rootCs.getPropertyValue(n).trim();
      if (!whole && !(d.short && CSS.supports('color', val))) continue;
      // Not where an element above sets its own value of it.
      if (getComputedStyle(d.el).getPropertyValue(n).trim() !== val) continue;
      out[p] = n;
    }
    return out;
  }
  // The page's variables: each with its value now and as it's written
  // (the last :root rule's, outside @media).
  function vars() {
    const out = [];
    const seen = new Map();
    const cs = getComputedStyle(doc.documentElement);
    const read = (rules, cond) => {
      for (const r of rules) {
        if (r.cssRules && !r.selectorText) {
          read(r.cssRules, cond || r.type === 4 || r.type === 12);
          continue;
        }
        if (!/^(:root|html)$/.test((r.selectorText || '').trim())) continue;
        for (const p of r.style) {
          if (!p.startsWith('--')) continue;
          const raw = r.style.getPropertyValue(p).trim();
          if (seen.has(p)) {
            if (!cond) seen.get(p).raw = raw;
            continue;
          }
          const v = {
            name: p,
            value: cs.getPropertyValue(p).trim(),
            raw: cond ? '' : raw,
          };
          seen.set(p, v);
          out.push(v);
        }
      }
    };
    for (const s of doc.styleSheets) {
      try {
        read(s.cssRules);
      } catch {
        /* another origin's stylesheet */
      }
    }
    return out.slice(0, 200);
  }

  // A component's CSS, from the page (Create component): every rule that
  // styles the layer or anything in it, put on a class of the component's
  // own for each element (fc-<key> for the layer, fc-<key>__n inside), in
  // the order the page's cascade applies them (specificity, then source),
  // inside their @media and @supports; the keyframes and font faces they
  // use; and, first, the type and colour the layer inherits, as the page's
  // variables where they match one. Returns {css, classes: {id: class}}.
  function extract(id, key) {
    const top = byId(id);
    if (!top) return null;
    const els = [top, ...top.querySelectorAll('*')];
    const names = new Map();
    let n = 0;
    const nameOf = (e) => {
      if (!names.has(e))
        names.set(e, e === top ? 'fc-' + key : 'fc-' + key + '__' + ++n);
      return names.get(e);
    };
    const DYN =
      /:(hover|focus-visible|focus-within|focus|active|visited|link|checked|disabled|enabled|placeholder-shown|target|any-link)\b/g;
    const PSEUDO_EL =
      /::?(before|after|placeholder|marker|selection|first-line|first-letter|backdrop|file-selector-button)\b|::[\w-]+(\([^)]*\))?/g;
    const rules = [];
    const frames = new Map();
    const faces = [];
    let order = 0;
    const strip = (c) => c.replace(PSEUDO_EL, '').replace(DYN, '');
    const walk = (list, wrap) => {
      for (const r of list) {
        if (r.type === 7 /* keyframes */) frames.set(r.name, r.cssText);
        else if (r.type === 5 /* font-face */) faces.push(r.cssText);
        else if (r.selectorText != null) {
          for (const s of split(r.selectorText)) {
            // Its compounds and the combinators between them.
            const parts = s.split(/\s*([\s>+~])\s*(?![^(]*\))/);
            const last = parts[parts.length - 1] || '';
            const base = parts
              .map((p, i) =>
                i % 2
                  ? p.trim()
                    ? ' ' + p.trim() + ' '
                    : ' '
                  : strip(p) || '*',
              )
              .join('');
            const dyn = (last.match(DYN) || []).join('');
            const pel = (last.match(PSEUDO_EL) || []).join('');
            // A state on an element further up (.card:hover .title): kept
            // when that element is in the layer too.
            let j = -1;
            for (let i = parts.length - 3; i >= 0; i -= 2)
              if (parts[i].search(DYN) >= 0) {
                j = i;
                break;
              }
            for (const e of els) {
              let hit = false;
              try {
                hit = e.matches(base);
              } catch {
                /* a selector this browser doesn't know */
              }
              if (!hit) continue;
              let ctx = '';
              if (j >= 0) {
                const want = strip(parts[j]) || '*';
                let a = e.parentElement,
                  found = null;
                for (; a; a = a.parentElement) {
                  try {
                    if (a.matches(want)) found = a;
                  } catch {
                    /* as above */
                  }
                  if (found || a === top) break;
                }
                if (!found || !(found === top || top.contains(found))) continue;
                ctx =
                  ':where(.' +
                  nameOf(found) +
                  (parts[j].match(DYN) || []).join('') +
                  ') ';
              }
              // Every selector weighs the same (states go in :where), so
              // the order below is the page's cascade.
              rules.push({
                spec: specOf(s),
                order: order++,
                wrap,
                sel:
                  ctx +
                  '.' +
                  nameOf(e) +
                  (dyn ? ':where(' + dyn + ')' : '') +
                  pel,
                body: r.style.cssText,
              });
            }
          }
        } else if (r.cssRules) {
          // @media, @supports, @container… keep their condition; a layer
          // or scope is unwrapped.
          const text = r.cssText || '';
          const prelude = text.slice(0, text.indexOf('{')).trim();
          walk(
            r.cssRules,
            !prelude || /^@(layer|scope)\b/i.test(prelude)
              ? wrap
              : [...wrap, prelude],
          );
        }
      }
    };
    for (const s of doc.styleSheets) {
      try {
        walk(s.cssRules, []);
      } catch {
        /* another origin's stylesheet */
      }
    }
    // What the layer inherits, as the page's variables where one matches.
    const probe = doc.createElement('i');
    doc.body.appendChild(probe);
    const colour = (v) => {
      probe.style.color = '';
      probe.style.color = v;
      return probe.style.color ? getComputedStyle(probe).color : null;
    };
    const tokens = vars().map((v) => ({
      name: v.name,
      value: v.value,
      rgb: colour(v.value),
    }));
    probe.remove();
    // A line height as an ancestor writes it: a plain number inherits as
    // one (relative to each element's own size), unlike the computed px.
    const written = (prop) => {
      for (let a = top.parentElement; a; a = a.parentElement) {
        const inline = a.style?.getPropertyValue(prop);
        if (inline) return inline;
        let found = '';
        const look = (list) => {
          for (const r of list) {
            if (r.selectorText != null) {
              try {
                if (r.style.getPropertyValue(prop) && a.matches(r.selectorText))
                  found = r.style.getPropertyValue(prop);
              } catch {
                /* as above */
              }
            } else if (
              r.cssRules &&
              !(r.type === 4 && !matchMedia(r.media.mediaText).matches)
            )
              look(r.cssRules);
          }
        };
        for (const sh of doc.styleSheets) {
          try {
            look(sh.cssRules);
          } catch {
            /* another origin's stylesheet */
          }
        }
        if (found) return found;
      }
      return '';
    };
    const cs = getComputedStyle(top);
    const inherit = [];
    for (const p of [
      'color',
      'font-family',
      'font-size',
      'font-weight',
      'font-style',
      'line-height',
      'letter-spacing',
      'text-transform',
    ]) {
      let v = cs.getPropertyValue(p);
      if (!v) continue;
      if (p === 'line-height') {
        const w = written(p).trim();
        if (/^(\d*\.?\d+|normal)$/.test(w)) v = w;
      }
      const t =
        p === 'color'
          ? tokens.find((x) => x.rgb && x.rgb === v)
          : p === 'font-family'
            ? tokens.find(
                (x) =>
                  x.value.replace(/["']/g, '').replace(/\s+/g, '') ===
                  v.replace(/["']/g, '').replace(/\s+/g, ''),
              )
            : null;
      if (t) v = 'var(' + t.name + ')';
      inherit.push(p + ': ' + v + ';');
    }
    // Variables its rules use that an element above sets (not the page's
    // own, which the system's tokens carry).
    const rootCs = getComputedStyle(doc.documentElement);
    const used = new Set();
    for (const r of rules)
      for (const m of r.body.matchAll(/var\(\s*(--[\w-]+)/g)) used.add(m[1]);
    for (const n of used) {
      const here = cs.getPropertyValue(n).trim();
      if (
        here &&
        here !== rootCs.getPropertyValue(n).trim() &&
        !/[<>{};]/.test(here)
      )
        inherit.push(n + ': ' + here + ';');
    }
    rules.sort((a, b) => a.spec - b.spec || a.order - b.order);
    const anims = new Set();
    const body = rules.map((r) => {
      for (const m of r.body.matchAll(/animation(?:-name)?\s*:\s*([^;]+)/g))
        for (const w of m[1].split(/[\s,]+/)) anims.add(w);
      let text = r.sel + ' { ' + r.body + ' }';
      for (let i = r.wrap.length - 1; i >= 0; i--)
        text = r.wrap[i] + ' { ' + text + ' }';
      return text;
    });
    const fontsUsed = (body.join('\n') + inherit.join('')).toLowerCase();
    const css = [
      ...faces.filter((f) => {
        const fam = /font-family\s*:\s*["']?([^"';]+)/i.exec(f)?.[1];
        return fam && fontsUsed.includes(fam.toLowerCase());
      }),
      ...[...frames].filter(([k]) => anims.has(k)).map(([, v]) => v),
      '.fc-' + key + ' { ' + inherit.join(' ') + ' }',
      ...body,
    ].join('\n');
    const classes = {};
    for (const [e, c] of names) {
      const eid = e.getAttribute(ID);
      if (eid) classes[eid] = c;
    }
    return { css, classes };
  }

  addEventListener('message', (ev) => {
    const m = ev.data;
    if (ev.source !== parent || !m || m.fil !== cfg.token) return;
    const reply = (data) => {
      data.type = 'reply';
      data.seq = m.seq;
      post(data);
    };
    if (m.type === 'ops') {
      if (editing && m.ops.some((o) => o.id === editing.id)) finishEdit();
      // (The timeline's held layers go back first, so a change meets the
      // page as it is; it holds them again, as they are now.)
      if (window.filMotion) window.filMotion.release();
      for (const op of m.ops) {
        if (op.t === 'three') {
          const o = objAt(op.path);
          if (o) set3(o, op.p, op.v);
        } else
          try {
            O.apply(doc, op);
          } catch {
            /* the live page differs; the studio's copy is still right */
          }
      }
    } else if (m.type === 'watch') {
      watch = m.ids || [];
      boxId = m.box || null;
      three.sel = m.three != null ? m.three : null;
      last = '';
    } else if (m.type === 'hit') reply({ ids: hit(m.x, m.y) });
    else if (m.type === 'drop')
      reply({ drop: drop(m.x, m.y, m.ids || [], m.edge || 6, m.nest) });
    else if (m.type === 'naturalDisplay')
      reply({ display: naturalDisplay(m.id) });
    else if (m.type === 'cssFor') reply({ css: cssFor(m.id, m.own) });
    else if (m.type === 'spacing') reply({ spacing: spacing(m.id) });
    else if (m.type === 'dropAt')
      reply(dropAt(m.x, m.y, m.edge || 6, m.replace || []));
    else if (m.type === 'placeLine')
      reply({ drop: placeLine(m.parent, m.before) });
    else if (m.type === 'computed')
      reply({ out: computed(m.id, m.props || [], m.bound) });
    else if (m.type === 'colours') reply({ colours: coloursOf(m.ids || []) });
    else if (m.type === 'matching') reply({ ids: matching(m.id, m.by) });
    else if (m.type === 'context') reply({ ctx: context(m.id, m.snap) });
    else if (m.type === 'rectsOf') {
      const rects = {};
      for (const id of m.ids || []) {
        const e = byId(id);
        if (e) rects[id] = rectOf(e);
      }
      reply({ rects });
    } else if (m.type === 'marquee') reply(touching(m.box || [0, 0, 0, 0]));
    else if (m.type === 'fonts') reply({ fonts: fonts(), served: served() });
    else if (m.type === 'media') reply({ media: media(m.ids || []) });
    else if (m.type === 'vars') reply({ vars: vars() });
    // As it shows, with a design system's unsaved changes.
    else if (m.type === 'describe') {
      try {
        reply({ desc: describePage(doc, { vars: vars() }) });
      } catch (err) {
        reply({ desc: null, error: String(err?.message || err) });
      }
    }
    // As layers, for Figma and Framer (pageLayers.js).
    else if (m.type === 'layers') {
      try {
        reply({
          layers: pageLayers(doc, {
            url: m.url || '',
            title: m.title || '',
            textStyles: m.textStyles,
          }),
        });
      } catch (err) {
        reply({ layers: null, error: String(err?.message || err) });
      }
    } else if (m.type === 'extract')
      reply({ out: asItIs(() => extract(m.id, m.key)) });
    // A layer's motion, played once on the page (motion.js, run still here).
    else if (m.type === 'shader') {
      const e = byId(m.id);
      if (e && window.filShaders) window.filShaders.preview(e);
    } else if (m.type === 'motion') {
      const e = byId(m.id);
      if (e && window.filMotion) window.filMotion.preview(e, m.kind);
    } else if (m.type === 'motionSeek') {
      if (window.filMotion)
        for (const it of m.items || [])
          window.filMotion.seek(byId(it.id), it.kind, m.at);
    } else if (m.type === 'motionRest') {
      if (window.filMotion) window.filMotion.release();
    }
    // The overlay being edited, open, and what the selection is in that
    // the page keeps closed, shown (interactions.js, run still here).
    else if (m.type === 'overlay') {
      if (window.filClick && window.filClick.show)
        window.filClick.show(m.id || null, m.sel || null);
    } else if (m.type === 'clickState') {
      if (window.filClick && window.filClick.state)
        window.filClick.state(m.ids || null, m.to || null);
    } else if (m.type === 'look')
      setLook(String(m.css || ''), Array.isArray(m.fonts) ? m.fonts : []);
    else if (m.type === 'wheel') wheel(m.x, m.y, m.dx || 0, m.dy || 0);
    else if (m.type === 'edit') startEdit(m.id);
    else if (m.type === 'endEdit') finishEdit(m.cancel);
    else if (m.type === 'design') {
      design = !!m.on;
      if (!design) finishEdit();
    } else if (m.type === 'reveal') {
      const e = byId(m.id);
      if (!e) return;
      const r = e.getBoundingClientRect();
      // The frame's own viewport: on a site's stage it's as tall as its
      // page (its innerHeight is the breakpoint's, frameFit.js), so nothing
      // is out of view, and scrolling it into view would scroll the
      // studio's box around the frame instead, leaving white under the
      // page.
      const vw = doc.documentElement.clientWidth || innerWidth,
        vh = doc.documentElement.clientHeight || innerHeight;
      // With whole: all of it in view (a component opened to be looked at).
      const out = m.whole
        ? r.top < 0 || r.bottom > vh || r.left < 0 || r.right > vw
        : r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw;
      if (out)
        e.scrollIntoView({
          block: r.height > vh ? 'start' : 'center',
          inline: 'nearest',
        });
    } else if (m.type === 'scrollTo') {
      (doc.scrollingElement || doc.documentElement).scrollTo(
        m.x || 0,
        m.y || 0,
      );
    } else if (m.type === 'tree3')
      reply({ tree: three.scene ? tree3(three.scene, '', { n: 1500 }) : null });
    else if (m.type === 'props3') {
      const o = objAt(m.path);
      reply({ props: o ? props3(o) : null });
    } else if (m.type === 'run3') {
      // The studio's own code on the scene (Open in 3D editor:
      // model3d/pageGrab.js), its answer sent back as data.
      if (!three.scene)
        return reply({ error: 'This page’s Three.js scene hasn’t drawn yet.' });
      Promise.resolve(three.libP)
        .then(() =>
          new Function('return ' + m.code)()(
            {
              scene: three.scene,
              camera: three.camera,
              renderer: three.renderer,
              lib: three.lib,
              born: three.born,
            },
            m.opts || {},
          ),
        )
        .then(
          (out) => reply({ out }),
          (e) => reply({ error: String((e && e.message) || e) }),
        );
    } else if (m.type === 'pick3') reply({ path: pick3(m.x, m.y) });
    else if (m.type === 'drag3')
      reply({ pos: drag3(m.path, m.dx, m.dy, m.start, m.upright) });
    else if (m.type === 'check3') {
      // Whether the scene's own code sets a property every frame.
      const o = objAt(m.path);
      if (!o) return;
      const want = get3(o, m.p);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const now = get3(o, m.p);
          reply({ animated: JSON.stringify(now) !== JSON.stringify(want) });
        }),
      );
    }
  });
  const ready = () => {
    if (cfg.mode === 'html' && cfg.fit) paperLayers(doc);
    post({ type: 'ready' });
  };
  if (doc.readyState === 'loading')
    doc.addEventListener('DOMContentLoaded', ready);
  else ready();
  addEventListener('load', () => post({ type: 'loaded' }));
}
