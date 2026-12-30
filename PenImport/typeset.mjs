// Font metrics for new documents. Only bundled, named font files can be opened.
import {openSync} from 'fontkit';
import {LineBreaker} from 'linebreak';
import {localFace,plexSymbols} from './fonts.mjs';
import {fileURLToPath} from 'node:url';
const faces=new Map(),variants=new Map();
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
function getFace(family,weight,style,subset='latin'){
 const choice=localFace(family,weight,style,subset);
 if(!choice)return null;
 const file=fileURLToPath(choice.file),key=file+'#'+(choice.w||'');
 if(variants.has(key))return variants.get(key);
 if(!faces.has(file))faces.set(file,openSync(file));
 const base=faces.get(file);
 const result=choice.w?base.getVariation({wght:choice.w}):base;
 if(variants.size>120)variants.clear();
 variants.set(key,result);
 return result;
}
// Variation scalars in fontkit 3 can place exact half units a few
// trillionths below their intended value. Keep the kerning that shaping
// computed and adjust only those HVAR ties, once per face and glyph.
const advanceTies=new WeakMap();
function tieAdjustment(face,glyph){
 const proc=face._variationProcessor;
 // The observed drift comes from multiplying several variation-axis
 // factors. Keep the font engine's own rounding for single-axis fonts.
 if(!proc?.getDelta||!(proc.normalizedCoords?.length>1))return 0;
 const table=face.HVAR;
 if(!table?.itemVariationStore)return 0;
 let memo=advanceTies.get(face);
 if(!memo){memo=new Map();advanceTies.set(face,memo)}
 if(memo.has(glyph))return memo.get(glyph);
 const map=table.advanceWidthMapping;
 const entry=map?.mapData?.[Math.min(glyph,map.mapCount-1)];
 const delta=proc.getDelta(table.itemVariationStore,entry?.outerIndex??0,entry?.innerIndex??glyph);
 const near=Math.round(delta*2)/2;
 const value=Math.abs(delta-near)<1e-9?Math.round(near)-Math.round(delta):0;
 memo.set(glyph,value);
 return value;
}
const supplementary=cp=>cp>=0x400&&cp<=0x52f?'cyrillic':cp>=0x370&&cp<=0x3ff?'greek':cp>255?'latin-ext':'latin';
const spaceWidth=new Map([
 ['\u2000',.5],['\u2001',1],['\u2002',.5],['\u2003',1],['\u2004',1/3],['\u2005',.25],['\u2006',1/6],['\u2009',.2],['\u200A',.1],['\u202F',.2],['\u205F',2/9]
]);
// Advance in em for common *missing* system glyphs, measured on independent
// character samples. Use the actual face first whenever it has the glyph.
const symbolAdvance=new Map([['★',.96],['☆',1.034],['✦',.87],['✧',.87],
 ['✓',.829],['▾',.37],['▴',.37],['▸',.37],['◂',.37],['⟶',1.558]]);
// Weight-dependent advances for characters missing from WOFF2 subsets.
// Samples of the corresponding full variable fonts at 400,500,…,800.
const extraWidths={
 'Instrument Sans':{'↗':[663,692,721,750,750],'→':[850,857,863,870,870]},
 'Geist':{'↗':[621,626,632,637,643],'→':[800,798,796,794,792],'≤':[544,548,553,557,562]},
 'DM Sans':{'↗':[629,636,646,652,655],'≤':[550,559,571,579,582]},
 'Inter':{'↗':[776,778,781,783,786],'⌘':[1001,991,980,969,956],
     '≤':[662,668,673,679,686],'✓':[885,884,883,883,882],'∅':[685,687,688,690,692]}
};
function missingAdvance(c,family,weight){
 const samples=Object.hasOwn(extraWidths,family)&&extraWidths[family][c==='≥'?'≤':c];
 if(Array.isArray(samples)){
   const index=Math.max(0,Math.min(4,((weight==='bold'?700:Number(weight)||400)-400)/100));
   return samples[index]/1000;
 }
 if(/[\u200B-\u200F\uFE0E\uFE0F]/u.test(c))return 0;
 if(c==='∅')return family==='Inter'?.685:family==='Archivo'?.66:.838;
 if(c==='⌘')return family==='Inter'?1:.814;
 if(c==='≤'||c==='≥')return {'Archivo':.66,'Inter':.662,'Geist':.545,'Geist Mono':.60,'DM Sans':.55,'Roboto Condensed':c==='≤'?.446:.461,'Instrument Sans':.573}[family]??.66;
 if(family==='Inter'&&'★☆✓→↗♥☀⚠❤▶▷'.includes(c))
    return {'★':1.045,'☆':1.045,'✓':.885,'→':.955,'↗':.776,'♥':1.023,'☀':1.069,'⚠':1.039,'❤':1.023,'▶':.917,'▷':.917}[c];
 if(family==='IBM Plex Mono'&&'→↗✓≤≥≠±÷⌘'.includes(c))return .60;
 if(c==='↗')return {'Instrument Sans':.663,'Geist':.621,'DM Sans':.629}[family]??1.27;
 if(c==='→')return {'Instrument Sans':.85,'Geist':.80,'DM Sans':.78}[family]??1;
 if(symbolAdvance.has(c))return symbolAdvance.get(c);
 return /\p{Extended_Pictographic}/u.test(c)?1.27:1;
}
const pointCount=s=>Array.from(s).length;
export function typesetter(warn=()=>{}){
 const memo=new Map();
 return function metrics(n){
   const family=n.fontFamily||'Inter',weight=/^(normal|bold|[1-9]00)$/.test(n.fontWeight)?n.fontWeight:'normal',style=n.fontStyle||'normal';
   const size=Math.max(0,finite(n.fontSize,14)),spacing=finite(n.letterSpacing);
   const id=JSON.stringify([family,weight,style,size,spacing]);
   let font;
   try{font=getFace(family,weight,style)}catch{}
   if(!font)font=getFace('Inter',weight,style);
   const em=font.unitsPerEm;
   // Pen's renderer scales ascent and descent separately as singles before
   // rounding the line height. Summing the em ratios first moves half pixels.
   const scaled=value=>Math.fround(size*Math.fround(value/em));
   const natural=scaled(font.ascent)-scaled(font.descent)+scaled(font.lineGap);
   const line=finite(n.lineHeight)>0?size*n.lineHeight:natural;
   const str=typeof n.content==='string'?n.content:'';
   if(str.length>180000)throw Error('Text layer exceeds 180,000 characters');
   function width(s){
     if(!s)return 0;
     const key=id+s;
     if(memo.has(key))return memo.get(key);
     let w=0,advance=0,chunk='',face=font;
     // FreeType converts design units with a 16.16 scale for a 26.6
     // pixel size. Linear advances are 16.16 pixels; accumulate as singles
     // before rounding the line. Tiny differences matter at an integer edge.
     // https://freetype.org/freetype2/docs/reference/ft2-sizing_and_scaling.html
     // https://freetype.org/freetype2/docs/tutorial/step2.html
     function flush(){
       if(!chunk)return;
       try{
         const scale=Math.round(Math.round(size*64)*65536/face.unitsPerEm);
         const run=face.layout(chunk);
         // Keep pair positioning in design units for shaped proportional runs.
         const kerned=run.positions.some((p,i)=>p.xAdvance!==run.glyphs[i].advanceWidth);
         let shaped=0;
         for(let i=0;i<run.positions.length;i++){
           const units=run.positions[i].xAdvance+tieAdjustment(face,run.glyphs[i].id);
           if(kerned){shaped+=units;continue}
           const linearAdvance=Math.round(units*scale/64)/65536;
           advance=Math.fround(advance+linearAdvance);
         }
         if(kerned)w+=shaped/face.unitsPerEm;
       }
       catch{warn('font-metric-review');w+=pointCount(chunk)*.6}
       chunk='';
     }
     for(const c of s){
       if(spaceWidth.has(c)){
         // Keep kerning against the adjoining letters; change only the
         // advance of the blank, not the shape of the surrounding word.
         if(face!==font){flush();face=font}
         chunk+=' ';
         w+=spaceWidth.get(c)-font.glyphForCodePoint(32).advanceWidth/em;
         continue;
       }
       const cp=c.codePointAt(0);
       let subset=font;
       if(cp>126&&!font.hasGlyphForCodePoint(cp)){
          const set=family==='IBM Plex Mono'&&plexSymbols.test(c)?'symbols':supplementary(cp);
          if(set!=='latin')subset=getFace(family,weight,style,set);
          if(!subset?.hasGlyphForCodePoint(cp)){
             flush();
             w+=missingAdvance(c,family,weight);
             continue;
          }
       }
       if(subset!==face){flush();face=subset}
       chunk+=c;
     }
     flush();
     const result=Math.fround(advance+w*size+pointCount(s)*spacing);
     if(memo.size<50000)memo.set(key,result);
     return result;
   }
   function wrapped(text,limit){
     if(!text||limit<=0||width(text)<=limit+.001)return 1;
     const walker=new LineBreaker(text);
     let rows=1,last=0,used=0,b;
     while((b=walker.nextBreak())){
       const unit=text.slice(last,b.position),trim=unit.trimEnd();
       last=b.position;
       // Pen shapes the whole paragraph before breaking lines. A dash
       // followed by a capital may be kerned even across that break.
       const tail=unit.at(-1),next=text.at(last);
       let kern=0;
       if(next && tail && /[-\u2010\u2013\u2014]/u.test(tail))
         kern=width(tail+next)-width(tail)-width(next);
       const bare=width(trim)+kern;
       if(used>0&&used+bare>limit+.001){rows++;used=0}
       if(bare>limit+.001){
         for(const c of trim){
           const advance=width(c);
           if(used>0&&used+advance>limit+.001){rows++;used=0}
           used+=advance;
         }
         used+=width(unit.slice(trim.length));
       }else used+=width(unit)+kern;
     }
     return rows;
   }
   const paragraphs=str.split(/\r\n?|\n/);
   const raw=paragraphs.reduce((a,p)=>Math.max(a,width(p)),0);
   const rows=w=>n.textGrowth==='fixed-width'?paragraphs.reduce((c,p)=>c+wrapped(p,w),0):paragraphs.length;
   // WebKit can split a line into shaping runs after spaces and hyphens.
   // CoreText then drops the kerning across each break, even in a label
   // that fits on one line. Keep the Pen box, estimate only that excess.
   let webKitAdvance;
   if(paragraphs.length===1 && (!n.textGrowth||n.textGrowth==='auto') &&
      str.length<=4096 && /[- ]\p{L}/u.test(str)){
     let projected=raw;
     for(const [,boundary,letter]of str.matchAll(/([ -])(?=(\p{L}))/gu))
       projected+=width(boundary)+width(letter)-width(boundary+letter);
     if(projected-Math.ceil(raw)>3)webKitAdvance=projected;
   }
   return {family,weight,size,line,width,raw,webKitAdvance,intrinsic:Math.ceil(raw),rows,height:w=>Math.max(0,Math.round(line)*rows(w))};
 };
}
