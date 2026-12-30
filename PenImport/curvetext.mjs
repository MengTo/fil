// Optional, reversible upgrade of labelled, outlined type. No OCR and no
// guessing. Only restore text after checking every contour point. Keep the
// source SVG intact, return a separate editable copy.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openSync } from 'fontkit';
import svgpath from 'svgpath';
import { svgPathBbox } from 'svg-path-bbox';
const faceFile = fileURLToPath(new URL('./FontKit/open-sans-latin-wght-normal.woff2',import.meta.url));
// Local opt-in typefaces live outside the installer. Only the user's
// registered font files are loaded. Never open a path from an uploaded SVG.
const fonts = new Map([['Open Sans', {file:faceFile, kind:'woff2'}]]);
let ready=false;
function registered(family) {
  if(!ready && !fonts.has(family)){
    ready=true;
    const dir=path.join(process.env.FIL_PEN_SNAPSHOTS || path.join(import.meta.dirname,'snapshots05'),'type');
    if(existsSync(dir)&&lstatSync(dir).isDirectory()){
      for(const name of readdirSync(dir).slice(0,32)){
        const valid=/^([a-f0-9]{64})\.(woff2?)$/.exec(name);
        if(!valid)continue;
        const file=path.join(dir,name);
        try{
          const info=lstatSync(file);
          if(!info.isFile()||info.size>2e6||
             createHash('sha256').update(readFileSync(file)).digest('hex')!==valid[1])continue;
          const face=openSync(file);
          if(/^[A-Za-z0-9][A-Za-z0-9 .-]{0,62}$/.test(face.familyName)&&!fonts.has(face.familyName))
            fonts.set(face.familyName,{file,face,kind:valid[2]});
        } catch { /* Optional, unavailable faces leave outlines untouched. */ }
      }
    }
  }
  const f=fonts.get(family);
  if(f)f.face??=openSync(f.file);
  return f;
}
const textOf = s => s.replace(/&(?:lt|gt|amp|quot|apos|#39);/g, ch =>
  ({'&lt;':'<','&gt;':'>','&quot;':'"','&amp;':'&','&apos;':"'",'&#39;':"'"})[ch]);
const xml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num = n => Number(n.toFixed(7));
function typeRun(label,spacing=0,family='Open Sans') {
  if (!label || label.length>220 || /[\u0000-\u001f]/u.test(label)) return;
  const f=registered(family)?.face;
  if(!f)return;
  if (![...label].every(c=>f.hasGlyphForCodePoint(c.codePointAt(0)))) return;
  const run=f.layout(label);
  let d='', x=0;
  run.glyphs.forEach((g,i)=>{
    const a=run.positions[i];
    d+=svgpath(g.path.toSVG()).translate(x+a.xOffset,a.yOffset).scale(1,-1).toString();
    x+=a.xAdvance+spacing;
  });
  return {d,em:f.unitsPerEm,count:run.glyphs.length};
}
// Compare in the original coordinate system after expanding shorthand.
// FontTools can omit the line segment back to a contour's initial point.
function points(d) {
  const shape=svgpath(d).abs().unshort();
  if(shape.err)throw Error('Invalid outline');
  let sx,sy,pts=[];
  shape.iterate((s,i,x,y)=>{
    if(s[0]==='M'){sx=s[1];sy=s[2];}
    if(s[0]==='H')s=['L',s[1],y];
    if(s[0]==='V')s=['L',x,s[1]];
    if(s[0]==='Z'){
      const v=pts.at(-1);
      if(v?.[0]==='L' && Math.hypot(sx-v[1],sy-v[2])<0.008)pts.pop();
    }
    pts.push(s);
  });
  return pts;
}
export function identify(label,d,scaleX,scaleY,tx,ty,family='Open Sans') {
  if(![scaleX,scaleY,tx,ty].every(Number.isFinite)||scaleX<=0||scaleY<=0||d.length>260000)return;
  const run=typeRun(label,0,family);
  if(!run?.d)return;
  let a=svgPathBbox(run.d), b=svgPathBbox(d);
  const sy=(b[3]-b[1])/(a[3]-a[1]);
  const sx=sy*scaleY/scaleX;
  let spacing=run.count>1?((b[2]-b[0])/sx-(a[2]-a[0]))/(run.count-1):0;
  if (Math.abs(spacing*scaleX*sx)<.001)spacing=0;
  if(!Number.isFinite(spacing)||Math.abs(spacing)>run.em)return;
  if(spacing){
    run.d=typeRun(label,spacing,family).d;
    a=svgPathBbox(run.d);
  }
  if(![sx,sy].every(x=>Number.isFinite(x)&&x>0)||Math.abs(scaleX*sx/(scaleY*sy)-1)>0.001)return;
  const x=b[0]-a[0]*sx, y=b[1]-a[1]*sy;
  const p=points(svgpath(run.d).scale(sx,sy).translate(x,y).toString());
  const q=points(d);
  if(p.length!==q.length)return;
  let error=0;
  for(let i=0;i<q.length;i++){
    if(q[i][0]!==p[i][0]||q[i].length!==p[i].length)return;
    for(let n=1;n<q[i].length;n++)
      error=Math.max(error,Math.abs((q[i][n]-p[i][n])*(n%2?scaleX:scaleY)));
  }
  if(!(error<=0.06))return;
  return {spacing:num(spacing*scaleX*sx),size:num(run.em*scaleY*sy),x:num((x+tx)*scaleX),y:num((y+ty)*scaleY),error};
}
export function editableCopy(svg) {
  const restored=[],kept=[],used=new Set();
  // The exact structure emitted by convert.mjs only, no external SVG inputs.
  const row=/<g data-name="([^"]{1,512}) \| ([a-zA-Z0-9][a-zA-Z0-9 .-]{0,62})" opacity="([\d.]+)" transform="(translate\([-\d.]+ [-\d.]+\) rotate\([-\d.]+\))"><g transform="scale\(([-.e\d]+) ([-.e\d]+)\) translate\(([-.e\d]+) ([-.e\d]+)\)"><path d="([^"]+)" fill="(#[\dA-Fa-f]{6,8})" fill-rule="nonzero"\/><\/g><\/g>/g;
  const body=svg.replace(row,(original,escaped,family,alpha,tr,sx,sy,tx,ty,d,fill)=>{
    if(!registered(family))return original;
    const label=textOf(escaped);
    let pos;
    try{pos=identify(label,d,+sx,+sy,+tx,+ty,family)}catch{ /* Keep the original. */ }
    if(!pos){kept.push(label);return original}
    used.add(family);
    restored.push({label,family,...pos});
    return '<text opacity="'+alpha+'" transform="'+tr+'" font-family="'+family+'" font-size="'+pos.size+
      '" letter-spacing="'+pos.spacing+'" fill="'+fill+'" x="'+pos.x+'" y="'+pos.y+'">'+xml(label)+'</text>';
  });
  if(!restored.length)return {svg,restored,kept};
  return {svg:body.replace(/^(<svg\b[^>]+>)/,(_,tag)=>tag+[...used].map(fontStyle).join('')),restored,kept};
}
function fontStyle(family){
  const reg=registered(family);
  if(!reg)throw Error('Missing local typeface');
  return '<style data-fil-type="1">@font-face{font-family:"'+family+'";font-weight:400;src:url(data:font/'+reg.kind+';base64,'+
    readFileSync(reg.file).toString('base64')+') format("'+reg.kind+'")}text{text-rendering:geometricPrecision}</style>';
}

// At print time use the current text, never a hidden or stale copy of the
// original outlines. Reject unsupported typography instead of substituting it.
export function outlineType(svg){
  if(typeof svg!=='string'||!svg.includes('<text'))return svg;
  if(svg.length>8*1024*1024)throw Error('Large text artwork');
  let budget=8000;
  let plain=svg.replace(/<style data-fil-type="1">[^<]*?<\/style>/g,css=>{
    const fam=css.match(/@font-face\{font-family:"([^"]+)"/)?.[1];
    if(!fam||css!==fontStyle(fam))throw Error('Unknown font sheet');
    return '';
  });
  return plain.replace(/<text\b([^<>]*)>([^<>]*)<\/text>/g,(_,attrs,body)=>{
    const a=Object.create(null);
    const rest=attrs.replace(/\s+([a-zA-Z-]+)="([^"]*)"/g,(_,key,value)=>{
      if(Object.hasOwn(a,key)||!['font-family','font-size','letter-spacing','opacity','transform','x','y','fill','data-name','id'].includes(key))throw Error('Unsupported type attribute');
      a[key]=value;
      return '';
    });
    const label=textOf(body);
    if(!label.trim())return '';
    budget-=label.length;
    const x=Number(a.x??0),y=Number(a.y??0),size=Number(a['font-size']),spacing=Number(a['letter-spacing']??0),
      opacity=Number(a.opacity??1),family=a['font-family'],fill=a.fill??'#000',transform=a.transform||'';
    if(budget<0||rest.trim()||![x,y,size,spacing,opacity].every(Number.isFinite)||size<=0||size>10000||
       !/^#[a-f0-9]{3,8}$/i.test(fill)||!(/^(?:(?:matrix|scale|translate|rotate)\([-+., \de]+\)\s*)*$/.test(transform))||
       !family||!registered(family)||/^\s|\s$|\s\s/u.test(label)||/&(?!amp;|lt;|gt;|quot;|apos;|#39;)/.test(body))throw Error('Unsupported text style');
    const scale=size/registered(family).face.unitsPerEm;
    const run=typeRun(label,spacing/scale,family);
    if(!run?.d)throw Error('Unsupported characters');
    return '<g opacity="'+opacity+'" transform="'+transform+'"><g transform="translate('+x+' '+y+') scale('+scale+' '+scale+')"><path fill="'+fill+'" d="'+run.d+'"/></g></g>';
  });
}
