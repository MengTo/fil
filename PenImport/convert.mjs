import {sidecars,attachLibraries} from "./resources.mjs";
import {layoutFor} from "./flow.mjs";
import {expandDocument,unpackPages,component,localRoot,themeTokens,parentPage,sources} from "./document.mjs";
import {artboardStyle,measurements,lockLayout,commonStyle,bleed,untransformed} from "./layout.mjs";
import {fontUsage} from "./fonts.mjs";
import { bounds,penOutline } from "./geometry.mjs";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const num = (n, f = 0) => (typeof n === "number" && Number.isFinite(n) ? n : f);
const px = (n) => num(n) + "px";
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const safeName = (v) => String(v ?? "").replace(/[^a-zA-Z0-9_-]/g, "-");
function icon(n) {
  const family = n.library || n.iconFontFamily || "";
  const set =
    { lucide: "lucide", feather: "feather", phosphor: "ph" }[family] ||
    (/^Material Symbols/.test(family) ? "material-symbols" : null);
  if (!set || typeof set !== "string") return;
  const pack = require("@iconify-json/" + set + "/icons.json");
  let key = String(n.icon ?? n.iconFontName).replaceAll("_", "-");
  let suffix = family.endsWith("Rounded")
    ? "-rounded"
    : family.endsWith("Sharp")
      ? "-sharp"
      : family.endsWith("Outlined")
        ? "-outline"
        : "";
  const item =
    pack.icons[key + suffix] ||
    pack.icons[key] ||
    pack.icons[pack.aliases?.[key]?.parent];
  if (item?.body)
    return (
      '<svg width="100%" height="100%" viewBox="0 0 ' +
      (item.width || pack.width || 16) +
      " " +
      (item.height || pack.height || 16) +
      '">' +
      item.body +
      "</svg>"
    );
}
export function convert(source, dest, widthMM = 0, assets = false,layout = null) {
  if (!/\.pen$/i.test(source) || fs.statSync(source).size > 32 * 1024 * 1024)
    throw Error("Expected .pen up to 32 MiB");
  const bytes = fs.readFileSync(source);
  const root = fs.realpathSync(path.dirname(source));
  let dir;
  function write(name, data) {
    if (!dir) {
      fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
      dir = fs.mkdtempSync(path.join(dest, "pen-"));
    }
    fs.writeFileSync(path.join(dir, name), data, { flag: "wx", mode: 0o600 });
  }
  const report = compile(bytes, write, widthMM, root, assets,layout);
  write("original.pen", bytes);
  return { dir, report };
}

// Only accepts bytes. No local paths, writes, or network access for browser imports.
export function importPen(bytes,attachments=new Map()) {
  const deps=sidecars(null,attachments);
  const files = new Map();
  let total = 0;
  const report = compile(bytes, (name, value) => {
    if ((total += Buffer.byteLength(value)) > 64e6)
      throw Error("Output exceeds 64 MB");
    files.set(name, value);
  },0,null,false,null,deps);
  const definitions = JSON.parse(files.get("components.json") || "[]");
  // Keep bindings on live Fil pages. The CLI can also write a standalone
  // vector copy. A design system needs at least one editable HTML page.
  const live = report.frames.map(f=>!f.svg || (report.variables>0 &&
      files.get(f.id+".html").split("<body>").at(-1).includes("var(--pen-")));
  if ((definitions.length || report.variables) && !live.some(Boolean)) live[0]=true;
  return {
    report,
    ...(Object.keys(deps.pictures).length?{pictures:deps.pictures}:{}),
    definitions,
    pages: report.frames.map((f,i) => {
      const name = f.id + (live[i] ? ".html" : ".svg");
      return { name, data: files.get(name) };
    }),
  };
}
function compile(bytes, write, widthMM = 0, root = null, assets = false,layout = null,deps = sidecars(root,null,!!assets)) {
  if (bytes.length > 32 * 1024 * 1024) throw Error("Input too large");
  const doc = JSON.parse(bytes);
  const sourceSHA256=createHash('sha256').update(bytes).digest('hex');
  let metrics=measurements(layout,sourceSHA256);
  const appearance=new Map(layout?.paints||[]);
  const bindings=new Map(layout?.bindings||[]);
  const urlByDigest=new Map();
  if(assets instanceof Map)for(const [url,ref] of assets)if(ref?.sha)urlByDigest.set(ref.sha,url);
  const matched=new Set();
  let fonts=fontUsage(),needsTracking=false;
  const advances=new Map(layout?.webKitAdvances||[]);
  const extent=new Map();
  if (!Number.isFinite(widthMM) || widthMM < 0 || widthMM > 10000)
    throw Error("Invalid width");
  if (!doc.children?.length || !Array.isArray(doc.children))
    throw Error("No Pen frames");
  const byId = new Map(),
    types = {},
    warnings = {},
    frames = [],
    variables = new Map(),
    images = new Map();
  let visited = 0,
    inlineBytes = 0,
    hit = 0;
  function warn(k) {
    warnings[k] = (warnings[k] || 0) + 1;
  }
  if(doc.version!=null&&!/^2\.(?:[0-9]|1[0-9]|2[0-8])$/.test(String(doc.version)))warn('unknown-format');
  const pages=layout!=null?null:unpackPages(doc,warn);
  if(pages)doc.children=pages.roots;
  function index(n, depth = 0) {
    if (depth > 100 || ++visited > 100000) throw Error("Too complex");
    if (!/^[a-z_]+$/.test(n.type) || Object.hasOwn(Object.prototype, n.type))
      throw Error("Bad type");
    types[n.type] = (types[n.type] || 0) + 1;
    if(pages&&byId.has(n.id))throw Error("Duplicate Pen layer id");
    byId.set(n.id, n);
    for (const c of n.children || []) index(c, depth + 1);
  }
  for (const n of doc.children) index(n);
  const libraries=pages?attachLibraries(doc,deps,warn):[];
  if(!pages && doc.imports)warn("external-library");
  for(const n of libraries)index(n);
  const auto=pages?expandDocument(doc,byId,warn,libraries):null;
  if(auto){
    doc.children=auto.roots;
    metrics=layoutFor(doc.children,warn);
    if(auto.libraryRoots.length)auto.libraryMetrics=layoutFor(auto.libraryRoots,warn);
    for(const [k,v]of auto.defaults)variables.set(k,v);
  }else if (doc.themes) warn("theme-default-only");
  if(!auto)for (const [k, v] of Object.entries(doc.variables || {})) {
    let a = v.value;
    if (Array.isArray(a)) {
      a = a[0]?.value;
      warn("theme-default-only");
    }
    variables.set(k, a);
  }
  function resolve(v) {
    const seen = new Set();
    while (typeof v === "string" && /^\$[^\s$]+$/.test(v)) {
      if (!variables.has(v.slice(1)) && variables.has("color-" + v.slice(1))) {
        warn("inferred-color-alias");
        v = "$color-" + v.slice(1);
      }
      if (seen.has(v) || !variables.has(v.slice(1))) {
        warn("unresolved-variable");
        return null;
      }
      seen.add(v);
      v = variables.get(v.slice(1));
    }
    return v;
  }
  const col = (v) =>
    /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(resolve(v))
      ? resolve(v)
      : "transparent";
  // Keep the original spelling when Fil accepts it. Slug collisions and
  // reserved renderer variables must not alias two different Pen tokens.
  const names=new Map(),claimed=new Set(['wk-track','edge-inset','edge-fill','edge-width']);
  for(const key of variables.keys()){
    const stem=safeName(key).slice(0,84)||'token';
    let name=stem,suffix=1;
    while(claimed.has(name))name=stem+'-'+(++suffix);
    claimed.add(name);names.set(key,'--pen-'+name);
  }
  const token=(v)=>{
    if(typeof v!=='string'||!v.startsWith('$'))return;
    return names.get(v.slice(1))??names.get('color-'+v.slice(1));
  };
  const paint = v=>token(v)?'var('+token(v)+','+col(v)+')':col(v);
  const familyText=s=>String(s??'').replace(/[^\p{L}\p{N} _-]/gu,'');
  const cssLiteral=v=>typeof v==='number'?v:
    typeof v==='boolean'?(v?1:0):/^#/.test(v)?col(v):'"'+familyText(v)+'"';
  const defs = [...names].map(([key,name])=>name+':'+cssLiteral(resolve('$'+key))).join(';');
  const tokenCSS=defs?'<style data-fil-tokens>:root{'+defs+'}</style>':'';
  const unlinked=!defs&&![...byId.values()].some(n=>n.reusable||n.type==='ref');
  function lengthToken(raw,value){
    const ref=token(raw);
    return ref&&Number.isFinite(value)&&resolve(raw)===value
      ? 'calc(var('+ref+','+value+') * 1px)' : px(value);
  }
  function picture(url) {
    if(!layout){
      if(images.has(url))return images.get(url);
      const picked=deps.picture(url);
      if(picked){images.set(url,picked);return picked}
    }
    const attested = assets instanceof Map ? assets.get(url) : undefined;
    const verified = attested && typeof attested === "object" &&
      typeof attested.file === "string" && /^[a-f0-9]{64}$/.test(attested.sha);
    // Browser imports never receive a trusted map. A URL may only resolve to an
    // explicitly provided, checksum-verified local file. No network request.
    if (!assets || typeof url !== "string" || (/^(?:[a-z]+:|\/)/i.test(url) &&
        !(verified && /^https:\/\//.test(url)))) {
      warn("image-not-read");
      return "";
    }
    if (images.has(url)) return images.get(url);
    try {
      const restored = verified ? attested.file : attested;
      const filename = restored || path.resolve(root, url);
      if (restored && !verified) warn("relocated-image");
      const safeRoot = restored
        ? path.dirname(filename)
        : assets === true || assets instanceof Map
          ? root
          : fs.realpathSync(assets);
      if (!safeRoot || safeRoot === path.parse(safeRoot).root) throw Error();
      if (!filename.startsWith(safeRoot + path.sep)) {
        warn("outside-image-directory");
        return "";
      }
      const f = fs.realpathSync(filename);
      if (
        f !== filename ||
        !f.startsWith(safeRoot + path.sep) ||
        fs.statSync(f).nlink !== 1 ||
        !fs.statSync(f).isFile() ||
        fs.statSync(f).size > (verified ? 32e6 : 12e6)
      )
        throw Error();
      const b = fs.readFileSync(f);
      if (verified && createHash("sha256").update(b).digest("hex") !== attested.sha)
        throw Error("Image changed");
      const mime =
        b.toString("hex", 0, 8) === "89504e470d0a1a0a"
          ? "png"
          : b.toString("hex", 0, 3) === "ffd8ff"
            ? "jpeg"
            : b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"
              ? "webp"
              : null;
      if (!mime || inlineBytes + b.length > 64e6) throw Error();
      inlineBytes += b.length;
      const data = "data:image/" + mime + ";base64," + b.toString("base64");
      images.set(url, data);
      return data;
    } catch {
      warn("missing-or-unsafe-image");
      return "";
    }
  }
  function fill(n, m) {
    const items = list(n.fill).filter((x) => x != null && x.enabled !== false);
    const layers=items.map(f=>layer(f,m)).filter(x=>x!=="transparent").reverse();
    return layers.map((v,i)=>i===layers.length-1||/^(?:url|(?:radial|conic|linear)-gradient)\(/.test(v)?v:"linear-gradient("+v+","+v+")").join(",")||"transparent";
  }
  const shaderType=f=>layout?.shader?.url===f.url&&layout?.shader?.preset?layout.shader.preset:(!layout?deps.shader(f.url):null);
  function layer(f,m){
    if (!f) return "transparent";
    if (f.type === "shader") {
      if(shaderType(f)==="glass-planes")return "#080d13";
      warn("shader-not-executed");
      return "transparent";
    }
    if (typeof f === "string" || f.type === "color") return paint(f.color || f);
    if (f.type === "image") {
      const data = picture(f.url);
      if (f.transform || (f.opacity != null && f.opacity !== 1))
        warn("image-transform");
      return data
        ? "url(" +
            data +
            ") center / " +
            (f.mode === "contain" || f.mode === "fit"
              ? "contain"
              : f.mode === "stretch"
                ? "100% 100%"
                : "cover") +
            " no-repeat"
        : "transparent";
    }
    if (f.type === "mesh_gradient") return "transparent";
    if (f.type === "gradient") {
      const rad = num(f.rotation)*Math.PI/180;
      const dx=-Math.sin(rad),dy=-Math.cos(rad);
      const span=Math.abs(dx)+Math.abs(dy);
      const cx=num(f.center?.x,.5),cy=num(f.center?.y,.5);
      const scale=num(f.size?.height,1);
      const linear=!f.gradientType||f.gradientType==="linear";
      if(linear && (!m?.w || !m?.h))warn("gradient-unmeasured");
      const angle=Math.atan2(dx/(m?.w||1),-dy/(m?.h||1))*180/Math.PI;
      const stops=list(f.colors).map(stop=>{
        const position=num(stop.position);
        const v=linear?.5+((position-.5)*scale+(cx-.5)*dx+(cy-.5)*dy)/span:position;
        return paint(stop.color)+" "+(v*100)+"%";
      }).join(",");
      if(f.gradientType==="radial")
        return "radial-gradient(ellipse "+num(f.size?.width,1)*50+"% "+scale*50+"% at "+cx*100+"% "+cy*100+"%,"+stops+")";
      if(!linear) return "conic-gradient(from "+(-num(f.rotation))+"deg at "+cx*100+"% "+cy*100+"%,"+stops+")";
      return "linear-gradient("+angle+"deg,"+stops+")";
    }
    warn("unsupported-fill");
    return "transparent";
  }
  const box = (n) => {
    if (!n.viewBox) warn("computed-bounds");
    return bounds(n).join(" ");
  };
  function pathTag(n,scope) {
    if (
      typeof n.geometry !== "string" ||
      !/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]*$/.test(n.geometry)
    )
      throw Error("Invalid path data");
    const key="pen-path-"+safeName(scope??n.id);
    let defs="";
    function ink(value,suffix){
      const f=list(value).filter(y=>y&&y.enabled!==false).at(-1);
      if(f?.type!=="gradient") return scope?paint(f?.color??f):col(f?.color??f);
      const id=key+"-"+suffix,r=num(f.rotation)*Math.PI/180,radial=f.gradientType==="radial";
      const dx=-Math.sin(r),dy=-Math.cos(r),len=num(f.size?.height,1)/2,wide=num(f.size?.width,1)/2;
      const transform=[dx*len,dy*len,dy*wide,-dx*wide,num(f.center?.x,.5),num(f.center?.y,.5)].map(x=>Math.abs(x)<1e-10?0:x);
      const stops=list(f.colors).map(x=>{
        const color=col(x.color);const c=color.length===9?color.slice(0,7):color;
        return '<stop offset="'+num(x.position)+'" stop-color="'+c+'" stop-opacity="'+(color.length===9?parseInt(color.slice(7),16)/255:1)+'"/>';
      }).join("");
      const tag=radial?"radialGradient":"linearGradient";
      defs+='<'+tag+' id="'+id+'" '+(radial?'cx="0" cy="0" r="1"':'x1="-1" y1="0" x2="1" y2="0"')+' gradientTransform="matrix('+transform.join(" ")+')">'+stops+'</'+tag+'>';
      return 'url(#'+id+')';
    }
    const fillColor=ink(n.fill,"fill"), stroke=n.stroke;
    const rule=n.fillRule==="evenodd"?"evenodd":"nonzero";
    let attrs='';
    if(stroke&&stroke.enabled!==false){
      const strokeColor=ink(stroke.fill||stroke,"stroke");
      const align=n.strokeAlignment??stroke.align,inner=align==="inner"||align==="inside",outer=align==="outside"||align==="outer";
      const width=num(resolve(n.strokeWidth??stroke.thickness),1);
      attrs+=' stroke="'+strokeColor+'" stroke-width="'+(width*(inner||outer?2:1))+'"';
      if(inner){
        defs+='<clipPath id="'+key+'-clip"><path clip-rule="'+rule+'" d="'+esc(n.geometry)+'"/></clipPath>';
        attrs+=' clip-path="url(#'+key+'-clip)"';
      }else if(outer)attrs+=' paint-order="stroke fill"';
      if(["round","square"].includes(n.strokeCap??n.strokeLinecap))attrs+=' stroke-linecap="'+(n.strokeCap??n.strokeLinecap)+'"';
      if(["round","bevel"].includes(n.strokeJoin??n.strokeLinejoin))attrs+=' stroke-linejoin="'+(n.strokeJoin??n.strokeLinejoin)+'"';
    }
    return (defs?"<defs>"+defs+"</defs>":"")+'<path d="'+esc(n.geometry)+'" fill="'+fillColor+'" fill-rule="'+rule+'"'+attrs+'/>';
  }
  function vector(n, isRoot = false) {
    if(n.type==='ellipse'||n.type==='polygon')n=penOutline(n,n.width,n.height,warn);
    if (n.enabled === false) warn("hidden-layer");
    const x = isRoot ? 0 : num(n.x),
      y = isRoot ? 0 : num(n.y),
      w = num(n.width),
      h = num(n.height);
    const a =
      (n.enabled === false ? ' display="none"' : "") +
      ' data-name="' +
      esc(n.name || n.id) +
      '" opacity="' +
      num(n.opacity, 1) +
      '" transform="translate(' +
      x +
      " " +
      y +
      ") rotate(" +
      -num(n.rotation) +
      ')"';
    if (n.type === "path") {
      const [u, v, bw, bh] = box(n).split(" ").map(Number);
      return (
        "<g" +
        a +
        '><g transform="scale(' +
        w / (bw || 1) +
        " " +
        h / (bh || 1) +
        ") translate(" +
        -u +
        " " +
        -v +
        ')">' +
        pathTag(n) +
        "</g></g>"
      );
    }
    const b = n.fill
      ? '<rect width="' +
        w +
        '" height="' +
        h +
        '" rx="' +
        num(n.cornerRadius) +
        '" fill="' +
        col(n.fill?.color || n.fill) +
        '"/>'
      : "";
    return (
      "<g" +
      a +
      ">" +
      b +
      (n.children || []).map((c) => vector(c)).join("") +
      "</g>"
    );
  }
  function pure(n) {
    return (
      !(auto&&(n[component]||n[themeTokens])) &&
      ["path", "rectangle", "frame", "polygon", "ellipse"].includes(n.type) &&
      (!n.children || n.layout === "none") &&
      !n.effect &&
      !n.stroke &&
      !n.flipX &&
      !n.flipY &&
      !Array.isArray(n.cornerRadius) &&
      (!n.fill || typeof n.fill === "string" || n.fill.type === "color") &&
      Number.isFinite(n.width) &&
      Number.isFinite(n.height) &&
      (n.children || []).every(pure)
    );
  }
  // Only restore styles measured on the very same source. Keep a token
  // binding when its resolved value agrees with the active Pen theme.
  function appearanceFor(n,key){
    const baked=appearance.get(key);
    if(!baked)return n;
    const tokens=bindings.get(key)||{};
    function property(value,ref,original){
      if(typeof ref==="string"&&ref.startsWith("$")&&ref.length>1&&typeof value==="string"&&value.startsWith("#")&&resolve(ref)===value)return ref;
      if(Array.isArray(value))return value.map((child,j)=>property(child,ref?.[j],original?.[j]));
      if(value&&typeof value==="object"){
        const out=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,property(v,ref?.[k],original?.[k])]));
        if(value.type==="image"){
          const sha=String(ref?.url||"").replace(/^\.\//,"").split(".")[0];
          out.url=urlByDigest.get(sha)||original?.url||"";
        }
        return out;
      }
      return value;
    }
    const result={...n};
    for (const k of ["fill","stroke","strokeWidth","cornerRadius","effect","opacity","enabled","clip","textAlign","textAlignVertical","fontStyle","content","lineHeight","letterSpacing","rotation","flipX","flipY","icon","library","weight","strokeAlignment","strokeLinecap","strokeLinejoin","polygonCount","fillRule"]){
      if(Object.hasOwn(baked,k))result[k]=property(baked[k],tokens[k],n[k]);
    }
    return result;
  }
  const instance = component,measuredKey=Symbol();
  function mesh(f) {
    const w = f.columns,
      h = f.rows,
      n = w * h;
    if (
      ![w, h].every((v) => Number.isInteger(v) && v >= 2 && v <= 64) ||
      f.colors?.length !== n ||
      !Array.isArray(f.colors) ||
      (f.points && (!Array.isArray(f.points) || f.points.length !== n))
    ) {
      warn("invalid-grid");
      return "";
    }
    const points =
      f.points ||
      f.colors.map((_, i) => [(i % w) / (w - 1), Math.floor(i / w) / (h - 1)]);
    const coords = points.map((v) => (Array.isArray(v) ? v : v?.position));
    if (
      !coords.every(
        (v) =>
          Array.isArray(v) &&
          v.length === 2 &&
          v.every((x) => Number.isFinite(x) && x >= 0 && x <= 1),
      )
    ) {
      warn("invalid-grid");
      return "";
    }
    const handles=[];
    const sides=["leftHandle","rightHandle","topHandle","bottomHandle"];
    points.forEach((v,i)=>sides.forEach((key,d)=>{
      const h=v?.[key];
      if(h===undefined)return;
      if(!Array.isArray(h)||h.length!==2||!h.every(t=>Number.isFinite(t)&&Math.abs(t)<=4)){
        warn("invalid-mesh-handle"); return;
      }
      handles.push(i,d,h[0],h[1]);
    }));
    if (
      (f.opacity != null && f.opacity !== 1) ||
      f.blendMode ||
      f.colors.some((v) => !/^#[0-9a-f]{6}$/i.test(col(v)))
    )
      warn("mesh-opacity-or-color-review");
    return (
      "mesh; grid: " +
      w +
      " " +
      h +
      "; points: " +
      coords.flat().join(" ") +
      (handles.length ? "; handles: "+handles.join(" ") : "") +
      "; colors: " +
      f.colors.map(paint).join(" ") +
      "; grain: 0"
    );
  }
  function render(input, parent = null, depth = 0, overrides = {},prefix="") {
    if (depth > 90 || ++hit > 160000)
      throw Error("Cyclic or excessive references");
    let n = { ...input, ...overrides[input.id] };
    if(input.descendants&&overrides[input.id]?.descendants){
      const inherited=input.descendants;
      const specific=overrides[input.id].descendants;
      n.descendants={...inherited,...Object.fromEntries(Object.entries(specific).map(([k,v])=>[k,{...inherited[k],...v}]))};
    }
    if (n.type === "ref") {
      const ref = byId.get(n.ref);
      if (!ref) {
        warn("missing-reference");
        return "";
      }
      warn("component-expanded");
      return render(
        { ...ref, ...n, type: ref.type, ref: ref.ref, [instance]: n.ref },
        parent,
        depth + 1,
        {...(n.descendants||{}),...Object.fromEntries(Object.entries(overrides).filter(([k])=>k.startsWith(n.id+"/")).map(([k,v])=>[k.substring(n.id.length+1),v]))},
        prefix,
      );
    }
    if(n[localRoot])prefix="";
    if(auto&&n[instance])warn("component-expanded");
    if (n.reusable) warn("component-definition");
    const parentKey=parent?.[measuredKey]??null;
    const candidates=[prefix+n.id,n.id];
    // An override can replace an inherited subtree with *local* ids.
    let m=candidates.map(k=>metrics.get(k)??auto?.libraryMetrics?.get(k)).find(row=>row && (!parent||row.parent===parentKey));
    const scope=m?.id??candidates[0];
    if(m&&parent?.type==="group"){
      // Groups have a derived extent. Their children use the *unshifted*
      // local coordinate system, not the top left of the union of bounds.
      const gm=metrics.get(parentKey)??auto?.libraryMetrics?.get(parentKey);
      if(gm)m={...m,x:m.x-gm.x+num(parent.x),y:m.y-gm.y+num(parent.y)};
    }
    const original=bindings.get(scope)??n[sources]??n;
    n=appearanceFor(n,scope);
    n[measuredKey]=scope;
    if(metrics.size&&!m)warn("unmeasured-layer");
    if(m){
      if(m.type!==n.type&&!(m.type==="icon"&&n.type==="icon_font"))warn("measurement-type");
      if(metrics.has(scope))matched.add(scope);
    }
    const cssBox=untransformed(m,n,warn);
    const size=m||{w:num(n.width),h:num(n.height)};
    const own=bleed(n);
    const edges=[-own[0],size.w+own[1],size.h+own[2],-own[3]];
    extent.set(scope,edges);
    const t = n.type,
      s = {},
      vertical = parent?.layout === "vertical",
      abs =
        parent && (parent.layout === "none" || n.layoutPosition === "absolute");
    if(n[themeTokens])for(const [k,v]of Object.entries(n[themeTokens]))if(names.has(k))s[names.get(k)]=v;
    s.position = abs ? "absolute" : "relative";
    if (abs) {
      s.left = px(n.x);
      s.top = px(n.y);
    }
    const dim = (v, main) => {
      v = resolve(v);
      if (typeof v === "number") return px(v);
      if (v === "fill_container") {
        if (main && !abs) {
          s.flex = "1 1 0%";
          return "0px";
        }
        return "100%";
      }
      return main ? "max-content" : "fit-content";
    };
    s.width = dim(n.width, !vertical);
    s.height = dim(n.height, vertical);
    if (!s.flex) s.flex = "none";
    if (n.clip) s.overflow = "hidden";
    if (n.opacity != null) s.opacity = num(resolve(n.opacity), 1);
    if (n.rotation || n.flipX || n.flipY) {
      s.transform =
        "rotate(" +
        -num(n.rotation) +
        "deg) scale(" +
        (n.flipX ? -1 : 1) +
        "," +
        (n.flipY ? -1 : 1) +
        ")";
      s["transform-origin"] = "0 0";
      warn("transform-review");
    }
    if (n.cornerRadius)
      s["border-radius"] = list(resolve(n.cornerRadius)).map((v,i)=>lengthToken(list(original.cornerRadius)[i],resolve(v))).join(" ");
    const curve=t==='polygon'||(t==='ellipse'&&(n.innerRadius||n.sweepAngle!=null));
    const flatShape=curve&&list(n.fill).every(f=>!f||typeof f==='string'||['color','gradient'].includes(f.type));
    if(flatShape)delete s['border-radius'];
    if (t === "ellipse"&&!flatShape){
      s["border-radius"] = "50%";
      if(curve)warn("unsupported-ellipse");
    }
    if (t === "polygon"&&!flatShape) {
      warn("polygon-review");
      const k = Math.max(3, Math.min(60, num(n.polygonCount, 3)));
      s["clip-path"] =
        "polygon(" +
        Array.from(
          { length: k },
          (_, i) =>
            50 +
            50 * Math.sin((i * 2 * Math.PI) / k) +
            "% " +
            (50 - 50 * Math.cos((i * 2 * Math.PI) / k)) +
            "%",
        ).join(",") +
        ")";
    }
    if (n.stroke && t !== "path"&&!flatShape) {
      const v = resolve(n.strokeWidth ?? n.stroke.thickness ?? 1);
      const alignment=n.strokeAlignment??n.stroke?.align;
      const stroke = n.stroke.fill ?? n.stroke;
      if(n.stroke.enabled!==false&&v){
        const widths=typeof v==="object"?["top","right","bottom","left"].map(k=>num(resolve(v[k]))):[num(resolve(v))];
        s["--pen-edge-width"]=widths.map(px).join(" ");
        s["--pen-edge-fill"]=fill({fill:stroke},size);
        if(!n.clip&&(!alignment||alignment==="outside"||alignment==="outer"||alignment==="center"))
          s["--pen-edge-inset"]=widths.map(w=>px(-w*(!alignment||alignment==="center"?.5:1))).join(" ");
      }
    }
    for (const fx of list(n.effect)) {
      if(fx?.enabled===false)continue;
      if(fx.type==="blur"){s.filter="blur("+px(num(fx.radius??fx.blur)/2)+")";continue;}
      if(fx.type==="background_blur"){s["backdrop-filter"]="blur("+px(fx.radius??fx.blur)+")";continue;}
      if(fx.type!=="shadow"){warn("effect-review");continue;}
      if(["path","text","icon","icon_font"].includes(t)&&fx.shadowType!=="inner"){
        const shadow="drop-shadow("+px(fx.offset?.x)+" "+px(fx.offset?.y)+" "+px(num(fx.blur)/2)+" "+paint(fx.color)+")";
        s.filter=[s.filter,shadow].filter(Boolean).join(" ");continue;
      }
      if (fx.type === "shadow")
        s["box-shadow"] = [
          s["box-shadow"],
          [
            fx.shadowType === "inner" ? "inset" : "",
            px(fx.offset?.x),
            px(fx.offset?.y),
            px(fx.blur),
            px(fx.spread),
            paint(fx.color),
          ].join(" "),
        ]
          .filter(Boolean)
          .join(",");
    }
    let body = "";
    if (t === "text" || t === "note") {
      if(t==="note")n={...n,fill:n.fill||"#4F4930",fontFamily:n.fontFamily||"Instrument Sans",fontSize:n.fontSize||15,fontWeight:n.fontWeight||"500"};
      if (typeof n.content !== "string") warn("rich-text-review");
      // Text content is literal in Pen, even when it happens to equal
      // the name of a token. The token stays in the root stylesheet.
      body=esc(n.content);
      const color=fill(n,size);
      if(color.includes("gradient(")){
        s.background=color;s["background-clip"]="text";s.color="transparent";
      }else s.color=color;
      const face=familyText(m?.family||resolve(n.fontFamily)||'Inter');
      const familyToken=token(original.fontFamily);
      const familyCSS='"'+face+'"';
      s["font-family"]=(familyToken&&resolve(original.fontFamily)===face?'var('+familyToken+','+familyCSS+')':familyCSS)+',sans-serif';
      s["font-size"] = px(num(m?.size,num(resolve(n.fontSize), 16)));
      s["font-weight"] = /^(normal|bold|[1-9]00)$/.test(m?.weight??resolve(n.fontWeight))
        ? m?.weight??resolve(n.fontWeight)
        : "400";
      if (n.fontStyle === "italic") s["font-style"] = "italic";
      if(!fonts.use(m?.family||resolve(n.fontFamily)||"Inter",s['font-weight'],n.fontStyle,body))warn("font-unavailable");
      s["white-space"] = n.width && n.textGrowth!=="auto" ? "pre-wrap" : "pre";
      s["line-height"] = num(resolve(n.lineHeight)) || "normal";
      s["letter-spacing"] = px(resolve(n.letterSpacing));
      // Preserve the measured advance of repeated symbols. On macOS, the
      // solid star in Apple Symbols is only about 2/3 em wide. Dingbats
      // matches the original drawing more closely at 1.15x (.816 em).
      if(m?.w && /^([★☆▾▴▸◂])\1*$/u.test(body)){
        const star=body.startsWith("★");
        if(star)s["font-synthesis"]="none";
        s["font-family"]=star?'"Zapf Dingbats",sans-serif':'"Apple Symbols",sans-serif';
        s["letter-spacing"]="calc("+px(m.w/body.length)+(star?" - 0.816em)":" - 1em)");
      }
      s["text-align"] = ["center", "right", "justify"].includes(n.textAlign)
        ? n.textAlign
        : "left";
      if(["Bricolage Grotesque","Newsreader","DM Sans","Fraunces"].includes(m?.family??resolve(n.fontFamily)))s["font-optical-sizing"]="none";
      if(t==="note"){
        s.padding="24px";s["line-height"]="22px";s.background="#fee484";s["border-radius"]="24px";
        s["white-space"]="pre-wrap";s["overflow-wrap"]="anywhere";
      }
      if (n.textAlignVertical&&!m) warn("vertical-text");
    } else if (t === "path" || flatShape) {
      const shape=flatShape?penOutline(n,cssBox?.w??size.w,cssBox?.h??size.h,warn):n;
      body =
        '<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="' +
        box(shape) +
        '">' +
        pathTag(shape,scope) +
        "</svg>";
    } else if (t === "icon" || t === "icon_font") {
      s.color = paint(n.fill);
      body = icon(n) || "";
      if (!body) warn("unmapped-icon");
      else warn("icon-variant-review");
    } else {
      if (!["frame", "group", "rectangle", "ellipse", "polygon"].includes(t))
        warn("unsupported-node");
      s.background = fill(n,size);
      if (t === "frame" && n.layout !== "none") {
        s.display = "flex";
        s["flex-direction"] = n.layout === "vertical" ? "column" : "row";
        s.gap = px(resolve(n.gap));
        s.padding = list(n.padding ?? 0)
          .map((v) => px(resolve(v)))
          .join(" ");
        s["align-items"] = ["center", "end", "start"].includes(n.alignItems)
          ? n.alignItems
          : "start";
        s["justify-content"] = [
          "start",
          "end",
          "center",
          "space_between",
          "space_around",
        ].includes(n.justifyContent)
          ? n.justifyContent.replace("_", "-")
          : "start";
      }
      body = (n.children || [])
        .map((c) => render(c, n, depth + 1, overrides,n[instance]?scope+"/":prefix))
        .join("");
    }
    if(m&&parent&&m.enabled!==false&&!parent.clip){
      const ext=extent.get(parentKey);
      if(ext){
        ext[0]=Math.min(ext[0],m.y+edges[0]);
        ext[1]=Math.max(ext[1],m.x+edges[1]);
        ext[2]=Math.max(ext[2],m.y+edges[2]);
        ext[3]=Math.min(ext[3],m.x+edges[3]);
      }
    }
    const padNote=s.padding;
    lockLayout(s,cssBox,n,!parent);
    if(t==="note")s.padding=padNote;
    // Keep an unwrapped run editable when CoreText advances differ from
    // the original. Only adjust an overrun, never a wrapped line.
    const advance=advances.get(scope)??m?.webKitAdvance;
    if(t==="text"&&m?.w&&s["white-space"]==="pre"&&
       Number.isFinite(advance)&&advance>m.w&&body.length>1&&
       !/[\n&<>]/.test(body)&&/^-?[\d.]+px$/.test(s["letter-spacing"])){
      const trim=(advance-m.w)/Array.from(body).length;
      if(trim<parseFloat(s["font-size"])*.03){
        needsTracking=true;
        s["letter-spacing"]="calc("+s["letter-spacing"]+" - "+trim.toFixed(5)+"px * var(--pen-wk-track,0))";
      }
    }
    if(t==="text"&&m?.w&&/^★+$/u.test(body))
      s["font-size"]=px(+(parseFloat(s["font-size"])*1.15).toFixed(4));
    if (n.enabled === false) {
      s.display = "none";
      warn("hidden-html-layer");
    }
    const f = list(n.fill)
      .filter((x) => x && x.enabled !== false)
      .at(-1);
    const shader=f?.type==="shader" && shaderType(f)==="glass-planes" ? "glass-planes; scale: "+num(f.uniforms?.u_light,1)+"; grain: 0" :
      f?.type === "mesh_gradient" ? mesh(f) : "";
    if (shader) {
      s.isolation = "isolate";
      if(f?.type!=="shader")s.background = "transparent";
    }
    const style = Object.entries(s)
      .map(([k, v]) => k + ":" + v)
      .join(";");
    return (
      (s.flex === "1 1 0%"
        ? '<div data-flex="" data-name="'
        : typeof n.height === "number" && n.height <= 48 && n.width === n.height
          ? '<div data-fixed="" data-name="'
          : '<div data-name="') +
      esc(n.name || n.id) +
      '" data-pen-id="' +
      esc(n.id) +
      (!parent&&m?'" data-pen-frame="'+esc(+(edges[1]-edges[3]).toFixed(5))+" "+esc(+(edges[2]-edges[0]).toFixed(5)):'') +
      (t==="group"?'" data-pen-gx="'+num(n.x)+'" data-pen-gy="'+num(n.y):'') +
      (m?'" data-pen-scope="'+esc(scope):'') +
      (s["--pen-edge-width"]?'" data-pen-edge="':'') +
      (n[instance]
        ? '" data-pen-ref="' + esc(n[instance])
        : n.reusable
          ? '" data-pen-main="' + esc(n.id)
          : "") +
      (shader ? '" data-fil-shader="' + esc(shader) : "") +
      '" data-pen-type="' +
      esc(t) +
      '" data-flow="' +
      (abs
        ? "absolute"
        : t === "frame" && n.layout !== "none" && n.children?.length
          ? n.layout === "vertical"
            ? "column"
            : "row"
          : "leaf") +
      '" style="' +
      esc(style) +
      '">' +
      body +
      "</div>"
    );
  }
  if (types.text&&!metrics.size) warn("font-layout-review");
  if (types.frame&&!metrics.size) warn("layout-review");

  if (
    widthMM &&
    doc.children.some(
      (n) => !pure(n) || n.enabled === false || n.width <= 0 || n.height <= 0,
    )
  )
    throw Error("Physical width requires all roots to be fixed vector frames");
  for (const [i, n] of doc.children.entries()) {
    const previous = { ...warnings };
    const m=metrics.get(n.id);
    const w = m?.w??num(n.width),
      h = m?.h??num(n.height),
      id = String(i + 1).padStart(3, "0");
    fonts=fontUsage();needsTracking=false;
    const content=render(n);
    const ext=extent.get(n.id);
    const inset=ext&&m?[-ext[0],ext[1]-w,ext[2]-h,-ext[3]].map(x=>Math.max(0,+x.toFixed(5))):bleed(n);
    const html =
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      tokenCSS+'<style>'+(unlinked?':root{}':'')+commonStyle+fonts.css()+
      (needsTracking?"@supports (font:-apple-system-body) and (-webkit-nbsp-mode:space){:root{--pen-wk-track:1}}":"")+
      artboardStyle(w,h,inset) +
      "</style></head><body>" +
      content +
      "</body></html>";
    write(id + ".html", html);
    const page=parentPage(n);
    const frame = {
      id,
      name: (page?page.name+' · ':'')+String(n.name || n.id || id),
      ...(page?{page:page.id,pageName:page.name}:{}),
      node:n.id,inset,fonts:fonts.count(),
      hidden: n.enabled === false,
      width: w || null,
      height: h || null,
      htmlBytes: Buffer.byteLength(html),
      svg: false,
    };
    if (frame.htmlBytes > 2e6) warn("large-html-review");
    if (pure(n) && w > 0 && h > 0) {
      const size = widthMM
        ? [widthMM + "mm", (widthMM * h) / w + "mm"]
        : [w, h];
      write(
        id + ".svg",
        '<svg xmlns="http://www.w3.org/2000/svg" width="' +
          size[0] +
          '" height="' +
          size[1] +
          '" viewBox="0 0 ' +
          w +
          " " +
          h +
          '">' +
          vector(n, true) +
          "</svg>",
      );
      frame.svg = true;
      frame.size = size;
    }
    frame.warnings = Object.fromEntries(
      Object.entries(warnings)
        .map(([k, v]) => [k, v - (previous[k] || 0)])
        .filter(([, v]) => v),
    );
    frames.push(frame);
  }
  const previous = { ...warnings };
  const definitions = [];
  const need = auto?auto.refs:new Set(
    [...byId.values()].filter((n) => n.type === "ref").map((n) => n.ref),
  );
  // Unused main components must remain available for the designer's next use.
  // Referenced components stay first to preserve keys on an existing board.
  for(const [id,n] of auto?auto.mains:byId)
    if(n.reusable && n.type!=='ref' && n.type!=='variants' && byId.get(id)?.type!=='ref')need.add(id);
  for (const id of need) {
    const n = auto?auto.mains.get(id):byId.get(id);
    if (n && n.type !== "ref")
      definitions.push({ id, name: n.name || id, markup: render(n) });
  }
  if (definitions.length) write("components.json", JSON.stringify(definitions));
  for (const k in warnings) delete warnings[k];
  Object.assign(warnings, previous);
  const report = {
    version: "0.6.0",
    sourceSHA256,
    ...(deps.required.size?{resources:[...deps.required.values()]}:{}),
    ...(pages?.info.length?{pages:pages.info}:{}),
    layout:{measured:auto?0:metrics.size,...(auto?{derived:metrics.size}:{}),used:matched.size,unused:[...metrics.keys()].filter(k=>!matched.has(k))},
    penVersion: doc.version,
    types,
    variables: variables.size,
    images: images.size,
    frames,
    warnings,
    components:definitions.length,
    verified: false,
  };
  write("report.json", JSON.stringify(report, null, 2));
  return report;
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [src, dest, width = "0", flag] = process.argv.slice(2);
  if (!src || !dest)
    throw Error(
      "node convert.mjs source.pen destination [width_mm] [--assets]",
    );
  const { convertMeasured } = await import("./measured.mjs");
  const { dir } = convertMeasured(src, dest, Number(width), flag === "--assets");
  console.log(dir);
  if (Number(width))
    await (await import("./print.mjs")).proof(src, dir, Number(width));
}
