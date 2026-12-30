// Optional, explicitly packaged local font subset. Never follows source paths or URLs.
import fs from 'node:fs';
const directory = new URL('./FontKit/',import.meta.url);
const catalog = new Map(fs.existsSync(new URL('catalog.json',directory)) ?
 JSON.parse(fs.readFileSync(new URL('catalog.json',directory))).map(f=>[f.family,f]) : []);
const cache=new Map();
// The Latin subset omits Plex's fixed-pitch arrows. Without the real glyph
// even a screenshot can select a wider system fallback on the next paint.
export const plexSymbols=/[\u2190-\u2199\u21a9\u21aa\u21b0-\u21b3\u21b6\u21b7\u21ba\u21bb\u21c4\u21c6\u2260\u2264\u2265\u2713]/u;
const plexRange='U+2190-2199,U+21A9-21AA,U+21B0-21B3,U+21B6-21B7,U+21BA-21BB,U+21C4,U+21C6,U+2260,U+2264-2265,U+2713';
export function fontUsage() {
 const faces=new Set();
 function use(family,weight,style,content) {
   const choice=fontChoice(family,weight,style);
   if(!choice)return false;
   const {f,v,weightId,fontStyle}=choice;
   for(const set of ['latin','latin-ext','cyrillic','greek','symbols']){
     if(set==='symbols' && (f.id!=='ibm-plex-mono'||!plexSymbols.test(content)))continue;
     if(set==='latin-ext'&&!/[\u0100-\u024f\u1e00-\u1eff]/u.test(content)) continue;
     if(set==='cyrillic'&&!/[\u0400-\u052f]/u.test(content))continue;
     if(set==='greek'&&!/[\u0370-\u03ff]/u.test(content))continue;
     const name=faceName(f,set,weightId,fontStyle);
     if(!f.files.includes(name))continue;
     if(!cache.has(name)){
       const data=fs.readFileSync(new URL(name,directory)).toString('base64');
       cache.set(name,'@font-face{font-family:"'+f.family+'";font-style:'+fontStyle+';font-weight:'+
       (v?v.min+' '+v.max:weightId)+(set==='symbols'?';unicode-range:'+plexRange:'')+';font-display:block;src:url(data:font/woff2;base64,'+data+') format("woff2")}');
     }
     faces.add(name);
   }
   return true;
 }
 return { use, css:()=>[...faces].sort().map(key=>cache.get(key)).join(''), count:()=>faces.size };
}

function faceName(f,set,weightId,fontStyle){
   // The default metrics used by Pen match the earlier normal Latin typeface.
   const revision=f.normalLatinVersion==='1.401'&&fontStyle==='normal'&&set.startsWith('latin')?'v1401':weightId;
   return f.id+'-'+set+'-'+revision+'-'+fontStyle+'.woff2';
}
export function fontChoice(family,weight,style) {
   const f=catalog.get(family);
   if(!f)return false;
   const italic=style==='italic' && f.styles.includes(style);
   const v=f.variable?.wght;
   const w=weight==='bold'?700:Number(weight)||400;
   const weightId=v?(['bricolage-grotesque','newsreader','dm-sans','fraunces'].includes(f.id)?'standard':'wght'):f.weights.reduce((a,b)=>Math.abs(a-w)<=Math.abs(b-w)?a:b);
   const fontStyle=italic?'italic':'normal';
   return {f,v,w,weightId,fontStyle};
}
export function localFace(family,weight,style,set='latin'){
 const choice=fontChoice(family,weight,style);
 if(!choice)return;
 const {f,v,w,weightId,fontStyle}=choice;
 const name=faceName(f,set,weightId,fontStyle);
 if(!f.files.includes(name))return;
 return {file:new URL(name,directory),w:v?Math.max(+v.min,Math.min(+v.max,w)):null};
}
