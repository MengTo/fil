import { drawGrid, meshControls } from './meshGrid.js';
/* Animated backgrounds on a page's frames, drawn by a shader. Like motion
   (motion.js) a file keeps only an attribute on the layer, a preset and what's
   changed from it:

     data-fil-shader="mesh; colors: #ff7a59 #7c5cff #1d2a22 #f3efe4; speed: 0.5"

   Colours can be the design system's (var(--color-accent)), and follow it.
   What draws them (shaderScript) is added wherever the page is shown or leaves
   Fil, with motion's (withMotion), never into the file: a canvas goes behind
   the layer's content, and one WebGL context per page draws every canvas on it,
   so a page of them doesn't run out of contexts. Where a page has no script, or
   the browser no WebGL, the layer keeps a gradient of the same colours
   (shaderFallback), written on it when the shader is added. In the Design tab
   it draws one frame and redraws when it changes; a preview plays it. Reduced
   motion draws one frame and leaves it. Pure: the studio and the server share
   it. */

// The noise and colour every preset can use.
const COMMON = `precision highp float;
uniform vec2 M0,M1,M2,M3;uniform float Manual;uniform vec2 R;uniform float T,Z,G;uniform vec3 A,B,C,D;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 ramp(float t){t=clamp(t,0.,1.)*3.;return t<1.?mix(A,B,t):t<2.?mix(B,C,t-1.):mix(C,D,t-2.);}
vec3 grain(vec3 c,vec2 p){return c+(h(p+fract(T)*7.)-.5)*G*.35;}
`;

/* Each preset: what it's called, its colours, how fast and how large it is by
   default, how much grain, and the body of its fragment shader, `uv` being the
   layer's corner to corner with its shape kept. */
export const SHADERS = {
  'glass-planes': {
    label: 'Glass planes',
    colors: ['#070B0F', '#18304B', '#7791AB', '#DADEE2'],
    speed: 1,
    scale: 1,
    grain: 0,
    prelude: `float planeDistance(vec2 p) {
  return max(abs(p.x)-0.43, (abs(p.y-0.43*p.x)-0.172)/1.0886);
}
vec3 room(vec2 p) {
  float ceiling=exp(-3.0*length(p-vec2(0.35,0.52)));
  return vec3(0.028,0.043,0.060)+vec3(0.042,0.061,0.086)*ceiling;
}
vec3 pane(vec3 under,vec2 p,float tint,float aa) {
  float d=planeDistance(p);
  float back=planeDistance(p-vec2(0.027,-0.034));
  float face=1.0-smoothstep(-aa,aa,d);
  float side=(1.0-smoothstep(-aa,aa,back))*(1.0-face);
  vec3 color=mix(under,vec3(0.075,0.105,0.15),side);
  float edge=1.0-smoothstep(0.001,0.014,abs(d));
  float inside=clamp(-d/0.033,0.0,1.0);
  float bevel=1.0-inside;
  float travel=sin(T*0.13)*0.17;
  float x=p.x+p.y*0.48+travel;
  float reflection=exp(-pow(abs((x-0.08)/0.16),2.0));
  float silk=exp(-pow(abs((x+0.28)/0.032),2.0));
  float edgeLight=0.35+0.65*smoothstep(-0.28,0.24,p.y);
  vec3 glass=room(p+vec2(0.25,0.14))*.75;
  glass+=vec3(0.11,0.18,0.27)*(0.65+0.35*tint);
  glass+=Z*(vec3(0.29,0.34,0.39)*reflection+vec3(0.20,0.24,0.29)*silk);
  glass+=bevel*vec3(0.08,0.13,0.20)*edgeLight;
  glass+=edge*vec3(0.43,0.50,0.57)*edgeLight;
    glass+=vec3(0.10,0.008,0.014)*exp(-pow(abs((p.x-0.39)/0.018),2.0))*tint;
  return mix(color,glass,face);
}
`,
    frag: `
  vec2 p=(gl_FragCoord.xy-R*.5)/R.y*1.3;
  float aa=1.8/R.y;
  vec3 color=room(p);
  color=pane(color,p-vec2(-0.12,0.20),0.0,aa);
  color=pane(color,p-vec2(0.125,-0.195),1.0,aa);
  vec3 c=color;`,
  },
  mesh: {
    label: 'Mesh gradient',
    colors: ['#FF8A5C', '#F4C7D4', '#7C8CFF', '#F6EDE0'],
    speed: 0.35,
    scale: 1,
    grain: 0,
    frag: `vec2 q=uv*Z;float a=n(q*1.2+vec2(T*.13,-T*.09));float b=n(q*1.7+vec2(-T*.11,T*.15)+4.);vec3 c=mix(mix(A,B,smoothstep(.15,.85,a)),mix(C,D,smoothstep(.2,.8,a)),smoothstep(.2,.8,b));
    if(Manual>0.5){
      vec2 u=gl_FragCoord.xy/R;u.y=1.-u.y;
      vec4 r=vec4(distance(u,M0),distance(u,M1),distance(u,M2),distance(u,M3));
      vec4 w=1./max(r*r,vec4(.00001));
      c=(A*w.x+B*w.y+C*w.z+D*w.w)/dot(w,vec4(1.));
    }`,
  },
  aurora: {
    label: 'Aurora',
    colors: ['#071426', '#14B8A6', '#7C3AED', '#A7F3D0'],
    speed: 0.4,
    scale: 1,
    grain: 0.12,
    frag: `vec2 q=uv*Z;float w=fbm(vec2(q.x*2.+T*.12,T*.08));float y=q.y-.35-w*.5;float band=exp(-y*y*14.);float fine=fbm(vec2(q.x*9.+T*.2,q.y*1.5));vec3 c=mix(A,mix(B,C,w),band*(.55+fine*.7));c+=D*pow(band,4.)*.28;`,
  },
  silk: {
    label: 'Silk',
    colors: ['#1B1033', '#5B2A86', '#E0607E', '#FFD7C2'],
    speed: 0.3,
    scale: 1,
    grain: 0.08,
    frag: `vec2 q=uv*Z*1.6;float a=fbm(q+T*.08);float b=fbm(q+a*2.4+vec2(1.7,9.2)-T*.06);float d=fbm(q+b*2.4+vec2(8.3,2.8));float s=sin((d+b)*6.2831+T*.2)*.5+.5;vec3 c=ramp(mix(d,s,.45));`,
  },
  dither: {
    label: 'Dither',
    colors: ['#0B0F14', '#2B3A55', '#7C8CFF', '#E7ECFF'],
    speed: 0.3,
    scale: 1,
    grain: 0,
    frag: `vec2 q=uv*Z;float v=fbm(q*1.4+vec2(T*.1,-T*.07))*1.25-.1;vec2 g=floor(gl_FragCoord.xy/max(2.,R.y/220.));float m=mod(g.x,4.)*4.+mod(g.y,4.);m=mod(m*7.+mod(g.x+g.y,2.)*3.,16.)/16.;float l=floor(clamp(v,0.,.999)*4.+m)/3.;vec3 c=ramp(l);`,
  },
  halftone: {
    label: 'Halftone',
    colors: ['#F3EFE4', '#F3EFE4', '#1D2A22', '#1D2A22'],
    speed: 0.25,
    scale: 1,
    grain: 0,
    frag: `vec2 q=uv*Z;float v=fbm(q*1.3+T*.08);float cells=R.y/9.;vec2 p=fract(gl_FragCoord.xy/cells*vec2(1.)*2.)-.5;float r=smoothstep(.15,.75,v)*.62;float dotty=smoothstep(r,r-.06,length(p));vec3 c=mix(A,D,dotty);`,
  },
  liquid: {
    label: 'Liquid',
    colors: ['#101317', '#5C6470', '#C7CED8', '#FFFFFF'],
    speed: 0.3,
    scale: 1,
    grain: 0.05,
    frag: `vec2 q=uv*Z*1.4;float a=fbm(q+vec2(T*.09,0.));float b=fbm(q*1.8+a*2.+vec2(0.,T*.07));float e=.008;float x=fbm(q*1.8+a*2.+vec2(e,T*.07))-b,y=fbm(q*1.8+a*2.+vec2(0.,T*.07+e))-b;vec3 N=normalize(vec3(x/e*.35,y/e*.35,1.));float l=pow(max(0.,dot(N,normalize(vec3(.4,.6,.7)))),3.);float r=abs(sin((N.x+N.y)*3.4+b*4.));vec3 c=ramp(mix(l,r,.42));`,
  },
};
export const SHADER_FIRST = 'mesh';

const NUMBERS = new Set(['speed', 'scale', 'grain']);

/** `value` (the attribute's) as { preset, own }: the preset it names, or null
    for none it knows, and what it sets itself. */
function validateGrid(own, preset) {
  const g = own.grid;
  // Refuse ambiguous sides, out-of-range indices and non-finite offsets.
  const h = own.handles;
  if (h != null) {
    const count = g?.[0] * g?.[1],
      keys = new Set();
    if (
      !Array.isArray(h) ||
      h.length === 0 ||
      h.length % 4 ||
      h.length > count * 16
    )
      delete own.handles;
    else
      for (let k = 0; k < h.length; k += 4) {
        const i = h[k],
          d = h[k + 1],
          id = i * 4 + d;
        if (
          !Number.isInteger(i) ||
          i < 0 ||
          i >= count ||
          !Number.isInteger(d) ||
          d < 0 ||
          d > 3 ||
          ![h[k + 2], h[k + 3]].every(
            (v) => Number.isFinite(v) && Math.abs(v) <= 4,
          ) ||
          keys.has(id)
        ) {
          delete own.handles;
          break;
        }
        keys.add(id);
      }
  }
  if (
    preset === 'mesh' &&
    g?.length === 2 &&
    g.every((v) => Number.isInteger(v) && v >= 2 && v <= 64) &&
    own.points?.length === g[0] * g[1] * 2 &&
    (own.colors?.length === g[0] * g[1] || (!own.colors && g[0] * g[1] === 4))
  )
    return;
  if (g || preset !== 'mesh' || own.points?.length !== 8) delete own.points;
  delete own.handles;
  delete own.grid;
  if (own.colors) own.colors = own.colors.slice(0, 4);
}
export function parseShader(value) {
  let preset = null;
  const own = {};
  for (const raw of String(value ?? '').split(';')) {
    const part = raw.trim();
    if (!part) continue;
    const at = part.indexOf(':');
    if (at < 0) {
      if (!preset) preset = part.toLowerCase();
      continue;
    }
    const key = part.slice(0, at).trim().toLowerCase();
    const v = part.slice(at + 1).trim();
    if (key === 'grid') {
      own.grid = v.split(/\s+/).map(Number);
    } else if (key === 'handles') {
      own.handles = v.split(/\s+/, 65537).map(Number);
    } else if (key === 'points') {
      const points = v.split(/\s+/).map(Number);
      if (points.length <= 8192 && points.every((x) => x >= 0 && x <= 1))
        own.points = points;
    } else if (NUMBERS.has(key)) {
      const n = parseFloat(v);
      if (Number.isFinite(n)) own[key] = n;
    } else if (key === 'colors') {
      // (Spaces inside var() and rgb() stay inside.)
      const list = v.match(/(?:[a-z-]+\([^)]*\)|[^\s]+)/gi) || [];
      if (list.length) own.colors = list.slice(0, 4096);
    }
  }
  validateGrid(own, preset);
  return { preset: preset && SHADERS[preset] ? preset : null, own };
}

/** Everything it draws with: { preset, colors (four), speed, scale, grain }. */
export function resolveShader(value) {
  const { preset, own } = parseShader(value);
  const p = SHADERS[preset || SHADER_FIRST];
  const colors = [...(own.colors || [])];
  while (colors.length < 4) colors.push(p.colors[colors.length]);
  return {
    preset: preset || SHADER_FIRST,
    colors,
    ...(own.handles ? { handles: own.handles } : {}),
    ...(own.grid ? { grid: own.grid } : {}),
    ...(own.points ? { points: own.points } : {}),
    speed: own.speed ?? p.speed,
    scale: own.scale ?? p.scale,
    grain: own.grain ?? p.grain,
  };
}

/** The attribute for `preset` with `own` values: only what differs from it. */
export function formatShader(preset, own = {}) {
  const p = SHADERS[preset] ? preset : SHADER_FIRST;
  const d = SHADERS[p];
  const parts = [p];
  own = { ...own };
  validateGrid(own, p);
  if (own.handles) parts.push('handles: ' + own.handles.join(' '));
  if (own.grid) parts.push('grid: ' + own.grid.join(' '));
  if (p === 'mesh' && own.points) parts.push('points: ' + own.points.join(' '));
  if (
    own.colors?.length &&
    own.colors.some(
      (c, i) => String(c).toLowerCase() !== d.colors[i]?.toLowerCase(),
    )
  )
    parts.push(`colors: ${own.colors.join(' ')}`);
  for (const k of ['speed', 'scale', 'grain'])
    if (own[k] != null && Number(own[k]) !== d[k])
      parts.push(`${k}: ${Math.round(own[k] * 1000) / 1000}`);
  return parts.join('; ');
}

/** The gradient a layer keeps of its colours, where nothing draws it. */
export const shaderFallback = (colors, points) =>
  points
    ? colors
        .slice(0, 16)
        .map(
          (c, i) =>
            `radial-gradient(ellipse at ${points[2 * i] * 100}% ${points[2 * i + 1] * 100}%, ${c}, transparent 76%)`,
        )
        .join(',') + `,linear-gradient(${colors[3]},${colors[3]})`
    : `linear-gradient(135deg, ${colors.slice(0, 3).join(', ')})`;

/** What it's called. */
export const shaderLabel = (value) =>
  SHADERS[resolveShader(value).preset].label;

// An attribute in a tag, not the words in a page.
const ATTR_RE = /<[a-z][^>]*\sdata-fil-shader(?=[\s=/>])/i;
export const hasShader = (html) => ATTR_RE.test(String(html ?? ''));

const SOURCES = Object.fromEntries(
  Object.entries(SHADERS).map(([k, s]) => [k, [s.prelude || '', s.frag]]),
);

// Runs in the page: nothing here may use anything outside it. `F`, each
// preset's fragment body; `HEAD`, what they all start with; `D`, each preset's
// defaults; `still`, the Design tab's copy.
function shaderRuntime(
  F,
  HEAD,
  D,
  still,
  validateGrid,
  drawGrid,
  meshControls,
) {
  const w = window,
    d = document;
  if (w.filShaders) return;
  const ATTR = 'data-fil-shader';
  const reduce = !!(
    w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const items = new Map();
  let gl = null,
    glBox = null,
    programs = {},
    buffer = null,
    alive = 0,
    raf = 0,
    last = 0;
  const parse = (value) => {
    let name = null;
    const own = {};
    String(value == null ? '' : value)
      .split(';')
      .forEach((raw) => {
        const part = raw.trim();
        if (!part) return;
        const at = part.indexOf(':');
        if (at < 0) {
          if (!name) name = part.toLowerCase();
          return;
        }
        const k = part.slice(0, at).trim().toLowerCase(),
          v = part.slice(at + 1).trim();
        if (k === 'grid') {
          own.grid = v.split(/\s+/).map(Number);
        } else if (k === 'handles') {
          own.handles = v.split(/\s+/, 65537).map(Number);
        } else if (k === 'points') {
          const pts = v.split(/\s+/).map(Number);
          if (pts.length <= 8192 && pts.every((x) => x >= 0 && x <= 1))
            own.points = pts;
        } else if (k === 'colors')
          own.colors = (v.match(/(?:[a-z-]+\([^)]*\)|[^\s]+)/gi) || []).slice(
            0,
            4096,
          );
        else if (k === 'speed' || k === 'scale' || k === 'grain') {
          const n = parseFloat(v);
          if (isFinite(n)) own[k] = n;
        }
      });
    const p = D[name] ? name : 'mesh';
    validateGrid(own, p);
    const colors = (own.colors || []).slice();
    while (colors.length < 4) colors.push(D[p].colors[colors.length]);
    return {
      preset: p,
      grid: own.grid,
      handles: own.handles,
      points: own.points,
      colors,
      speed: own.speed != null ? own.speed : D[p].speed,
      scale: own.scale != null ? own.scale : D[p].scale,
      grain: own.grain != null ? own.grain : D[p].grain,
    };
  };
  // A colour as the page has it (a variable's too), 0 to 1.
  const rgb = (canvas, c) => {
    canvas.style.color = '';
    canvas.style.color = c;
    const m = (
      getComputedStyle(canvas).color.match(/[\d.]+/g) || [0, 0, 0]
    ).map(Number);
    // (color(srgb r g b) reads 0 to 1 already.)
    return /^color\(/.test(getComputedStyle(canvas).color)
      ? [m[0], m[1], m[2]]
      : [m[0] / 255, m[1] / 255, m[2] / 255];
  };
  function context() {
    if (gl && !gl.isContextLost()) return gl;
    glBox = d.createElement('canvas');
    gl = glBox.getContext('webgl', {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    programs = {};
    buffer = null;
    if (!gl) return null;
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    return gl;
  }
  function program(name) {
    if (programs[name]) return programs[name];
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(
      p,
      compile(
        gl.VERTEX_SHADER,
        'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',
      ),
    );
    gl.attachShader(
      p,
      compile(
        gl.FRAGMENT_SHADER,
        HEAD +
          F[name][0] +
          'void main(){vec2 uv=gl_FragCoord.xy/min(R.x,R.y);' +
          F[name][1] +
          'gl_FragColor=vec4(grain(c,gl_FragCoord.xy),1.);}',
      ),
    );
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {};
    [
      'R',
      'T',
      'Z',
      'G',
      'A',
      'B',
      'C',
      'D',
      'Manual',
      'M0',
      'M1',
      'M2',
      'M3',
    ].forEach((k) => (u[k] = gl.getUniformLocation(p, k)));
    return (programs[name] = { p, u });
  }
  function size(it) {
    const r = it.el.getBoundingClientRect();
    const box = it.el.offsetWidth
      ? [it.el.offsetWidth, it.el.offsetHeight]
      : [r.width, r.height];
    const fixed = it.s.preset === 'mesh' && (!!it.s.points || it.s.speed === 0);
    const dpr = Math.min(
      w.devicePixelRatio || 1,
      fixed ? 2 : (w.innerWidth || 1200) < 700 ? 1 : 1.5,
    );
    let cw = Math.max(1, Math.round(box[0] * dpr)),
      ch = Math.max(1, Math.round(box[1] * dpr));
    const most = Math.max(cw, ch);
    // Static gradients are drawn only on a change. Retain Retina detail
    // without forcing every moving preset to refresh a 5K texture.
    const maxSide = fixed ? 5120 : 1280;
    const factor = Math.min(1, maxSide / most, Math.sqrt(15000000 / (cw * ch)));
    cw = Math.max(1, Math.round(cw * factor));
    ch = Math.max(1, Math.round(ch * factor));
    if (it.c.width !== cw) it.c.width = cw;
    if (it.c.height !== ch) it.c.height = ch;
  }
  function draw(it, t) {
    if (it.s.grid) {
      size(it);
      const key = [
        it.c.width,
        it.c.height,
        it.el.getAttribute(ATTR),
        it.rgb,
      ].join('|');
      if (key !== it.gridKey) {
        drawGrid(
          it.ctx,
          it.s.grid,
          it.s.points,
          it.rgb,
          it.s.grain,
          it.s.handles,
          meshControls,
        );
        it.gridKey = key;
      }
      return true;
    }
    size(it);
    const fixed = it.s.preset === 'mesh' && (!!it.s.points || it.s.speed === 0);
    const key = fixed
      ? [it.c.width, it.c.height, it.el.getAttribute(ATTR), it.rgb].join('|')
      : null;
    if (fixed && key === it.gridKey) return true;
    it.gridKey = null;
    if (!context()) return false;
    const P = program(it.s.preset);
    if (!P) return false;
    const cw = it.c.width,
      ch = it.c.height;
    if (glBox.width < cw) glBox.width = cw;
    if (glBox.height < ch) glBox.height = ch;
    gl.viewport(0, 0, cw, ch);
    gl.useProgram(P.p);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(P.u.R, cw, ch);
    gl.uniform1f(
      P.u.T,
      fixed
        ? 3
        : t * it.s.speed + (it.s.preset === 'glass-planes' ? 0 : it.seed),
    );
    gl.uniform1f(P.u.Z, it.s.scale);
    gl.uniform1f(P.u.G, it.s.grain);
    const pts = it.s.points;
    gl.uniform1f(P.u.Manual, pts ? 1 : 0);
    if (pts)
      for (let i = 0; i < 4; i++)
        gl.uniform2f(P.u['M' + i], pts[2 * i], pts[2 * i + 1]);
    ['A', 'B', 'C', 'D'].forEach((k, i) => gl.uniform3fv(P.u[k], it.rgb[i]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    it.ctx.clearRect(0, 0, cw, ch);
    // GL's first row is its lowest; only the corner drawn.
    it.ctx.drawImage(glBox, 0, glBox.height - ch, cw, ch, 0, 0, cw, ch);
    it.gridKey = key;
    return true;
  }
  function read(it) {
    it.s = parse(it.el.getAttribute(ATTR));
    it.rgb = it.s.colors.map((c) => rgb(it.c, c));
  }
  function add(el) {
    if (items.has(el)) return read(items.get(el));
    const c = d.createElement('canvas');
    c.setAttribute('data-fil-shader-canvas', '');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit;display:block;';
    const ctx = c.getContext('2d');
    if (!ctx) return;
    el.appendChild(c);
    const it = { el, c, ctx, seen: true, seed: still ? 3 : Math.random() * 20 };
    items.set(el, it);
    read(it);
    if (io) io.observe(el);
    if (ro) ro.observe(el);
  }
  function remove(el) {
    const it = items.get(el);
    if (!it) return;
    it.c.remove();
    items.delete(el);
    if (io) io.unobserve(el);
    if (ro) ro.unobserve(el);
  }
  const io = w.IntersectionObserver
    ? new IntersectionObserver((es) =>
        es.forEach((e) => {
          const it = items.get(e.target);
          if (it) it.seen = e.isIntersecting;
        }),
      )
    : null;
  const ro = w.ResizeObserver
    ? new ResizeObserver((es) =>
        es.forEach((e) => {
          const it = items.get(e.target);
          if (it && (still || reduce)) draw(it, 0);
        }),
      )
    : null;
  function scan() {
    d.querySelectorAll('[' + ATTR + ']').forEach(add);
    items.forEach((it, el) => {
      if (!el.isConnected || !el.hasAttribute(ATTR)) remove(el);
      // (Its content was written again.)
      else if (!it.c.isConnected) el.appendChild(it.c);
    });
  }
  // 30 frames a second, of what's in view; none while the tab's away.
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (d.hidden || now - last < 33) return;
    last = now;
    const t = now / 1000;
    items.forEach((it) => {
      if (it.seen) draw(it, t);
    });
  }
  function once() {
    items.forEach((it) => draw(it, 0));
    release();
  }
  // Design's frames draw and let go: a stage of pages stays within the
  // browser's contexts.
  function release() {
    if (!still || alive) return;
    const lose = gl && gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    gl = null;
    programs = {};
  }
  /** A preview in the Design tab: `el` moves for a few seconds. */
  function preview(el) {
    const it = items.get(el);
    if (!it) return;
    alive++;
    const t0 = performance.now();
    const step = (now) => {
      draw(it, (now - t0) / 1000);
      if (now - t0 < 5000) requestAnimationFrame(step);
      else {
        alive--;
        release();
      }
    };
    requestAnimationFrame(step);
  }
  w.filShaders = { preview, scan };
  function start() {
    scan();
    if (still) {
      once();
      // Added, changed or written over as the page is edited.
      let t = 0;
      new MutationObserver((ms) => {
        if (
          !ms.some(
            (m) =>
              m.type === 'attributes' ||
              [].some.call(
                m.removedNodes,
                (n) =>
                  n.nodeType === 1 &&
                  n.hasAttribute &&
                  n.hasAttribute('data-fil-shader-canvas'),
              ) ||
              [].some.call(
                m.addedNodes,
                (n) =>
                  n.nodeType === 1 &&
                  !(n.hasAttribute && n.hasAttribute('data-fil-shader-canvas')),
              ),
          )
        )
          return;
        clearTimeout(t);
        t = setTimeout(() => {
          scan();
          once();
        }, 30);
      }).observe(d.documentElement, {
        attributes: true,
        attributeFilter: [ATTR],
        childList: true,
        subtree: true,
      });
      return;
    }
    // Layers a script adds later (a React app's).
    let later = 0;
    new MutationObserver(() => {
      clearTimeout(later);
      later = setTimeout(() => {
        scan();
        if (reduce) items.forEach((it) => draw(it, 0));
      }, 120);
    }).observe(d.documentElement, {
      attributes: true,
      attributeFilter: [ATTR],
      childList: true,
      subtree: true,
    });
    if (reduce) return items.forEach((it) => draw(it, 0));
    raf = requestAnimationFrame(frame);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start);
  else start();
}

const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const DEFAULTS = Object.fromEntries(
  Object.entries(SHADERS).map(([k, { colors, speed, scale, grain }]) => [
    k,
    { colors, speed, scale, grain },
  ]),
);

/** The script that draws a page's shaders; `still` for the Design tab's frame.
    (Marked as motion's, so everything that strips that strips this.) */
export function shaderScript({ still = false } = {}) {
  return `<script data-fil-motion data-fil-shaders${still ? ' data-still' : ''}>(${shaderRuntime.toString()})(${json(SOURCES)}, ${json(COMMON)}, ${json(DEFAULTS)}, ${still}, ${validateGrid.toString()}, ${drawGrid.toString()}, ${meshControls.toString()});</script>`;
}

/** A shader on a canvas of its own, one frame, for the picker's tiles. */
export function drawShaderTile(canvas, preset) {
  // On a canvas of its own, then copied: letting go of its context, as a
  // picker of them must, clears what it drew.
  const box = document.createElement('canvas');
  box.width = canvas.width;
  box.height = canvas.height;
  const gl = box.getContext('webgl', {
    antialias: false,
    preserveDrawingBuffer: true,
  });
  const to = canvas.getContext('2d');
  if (!gl || !to) return false;
  const s = SHADERS[preset];
  const compile = (type, src) => {
    const x = gl.createShader(type);
    gl.shaderSource(x, src);
    gl.compileShader(x);
    return x;
  };
  const p = gl.createProgram();
  gl.attachShader(
    p,
    compile(
      gl.VERTEX_SHADER,
      'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',
    ),
  );
  gl.attachShader(
    p,
    compile(
      gl.FRAGMENT_SHADER,
      COMMON +
        (s.prelude || '') +
        'void main(){vec2 uv=gl_FragCoord.xy/min(R.x,R.y);' +
        s.frag +
        'gl_FragColor=vec4(grain(c,gl_FragCoord.xy),1.);}',
    ),
  );
  gl.bindAttribLocation(p, 0, 'p');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const rgb = (hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(p, 'R'), canvas.width, canvas.height);
  gl.uniform1f(gl.getUniformLocation(p, 'T'), 3);
  gl.uniform1f(gl.getUniformLocation(p, 'Z'), s.scale);
  gl.uniform1f(gl.getUniformLocation(p, 'G'), s.grain);
  ['A', 'B', 'C', 'D'].forEach((k, i) =>
    gl.uniform3fv(gl.getUniformLocation(p, k), rgb(s.colors[i])),
  );
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  to.drawImage(box, 0, 0);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
}

/* ---------- ready-made surfaces, as plain layers and CSS ---------- */

// Fine noise, an SVG tile, so it's crisp at any size and needs no script.
const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** A noise layer over a frame's content: its Opacity is how strong it is. */
export const noiseLayer = () =>
  `<div data-name="Noise" data-fil-noise aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none; border-radius: inherit; background-image: ${NOISE.replace(/"/g, '&quot;')}; background-size: 220px; mix-blend-mode: overlay; opacity: 0.4;"></div>`;

/** A frame's foot blurred more and more towards its edge: backdrop blurs in
    steps, each masked, as one layer to move and size. */
export function progressiveBlurLayer() {
  const steps = [
    [1, 0, 25],
    [2, 12, 40],
    [4, 25, 55],
    [8, 40, 70],
    [16, 55, 85],
    [32, 70, 100],
  ];
  const parts = steps
    .map(([blur, a, b]) => {
      const mask = `linear-gradient(to bottom, transparent ${a}%, black ${b}%)`;
      return `<div style="position: absolute; inset: 0; backdrop-filter: blur(${blur}px); -webkit-backdrop-filter: blur(${blur}px); mask-image: ${mask}; -webkit-mask-image: ${mask};"></div>`;
    })
    .join('');
  return `<div data-name="Progressive blur" data-fil-progressive aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 0; height: 40%; pointer-events: none; border-radius: inherit;">${parts}</div>`;
}

/** Glass: what it writes on a frame, each field its own to change after. */
export const GLASS = {
  'backdrop-filter': 'blur(18px) saturate(1.6)',
  '-webkit-backdrop-filter': 'blur(18px) saturate(1.6)',
  'background-color': 'rgba(255, 255, 255, 0.14)',
  border: '1px solid rgba(255, 255, 255, 0.28)',
  'box-shadow':
    'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 12px 32px rgba(0, 0, 0, 0.14)',
};

/** For the agent. */
export const shaderGuide = () =>
  `A frame can have an animated shader behind its content with data-fil-shader, a preset and any changes after semicolons: data-fil-shader="aurora; colors: #071426 #14B8A6 #7C3AED #A7F3D0; speed: 0.4" (colours can be var(--color-accent); scale and grain too). Presets: ${Object.keys(SHADERS).join(', ')}. Set position: relative; isolation: isolate on that frame and a background of the same colours for where it doesn't draw. Use one on a hero or a single section at most.`;
