import test from 'node:test';
import assert from 'node:assert/strict';
import {importPen} from './convert.mjs';
import {layoutFor} from './flow.mjs';
import {localName} from './resources.mjs';
import {untransformed} from './layout.mjs';

const bytes=v=>Buffer.from(JSON.stringify(v));
const pen=(children,values={})=>bytes({version:'2.28',children,...values});
const page=(id,children)=>({id,type:'page',name:id+' page',children});
const frame=(id,style={},children=[])=>({id,type:'frame',...style,children});
const text=(id,content,options={})=>({id,type:'text',content,fontSize:14,fill:'#fff',...options});
const image=(id,url)=>({id,type:'rectangle',width:95,height:60,fill:{type:'image',url}});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');

test('unknown document, pages, variant choice, token theme and descendant text',()=>{
 const set={type:'variants',id:'switch',reusable:{size:['tiny','wide']},children:[
   frame('compact',{reusable:{size:'tiny'},width:100,height:32},[text('one','Tiny')]),
   frame('big',{reusable:{size:'wide'},width:270,height:56,fill:'$accent'},[text('two','Default')])]};
 const book=pen([page('system',[set]),page('shop',[{id:'ref1',type:'ref',ref:'switch',variant:{size:'wide'},theme:{mode:'dark'},descendants:{two:{content:'Reserve'}}}])],{
   themes:{mode:['light','dark']},variables:{accent:{type:'color',value:[{value:'#f2f2f2'},{theme:{mode:'dark'},value:'#123456'}]}}});
 const output=importPen(book);
 assert.equal(output.report.layout.measured,0);
 assert.equal(output.report.layout.derived,7);
 assert.deepEqual(output.report.layout.unused,[]);
 assert.equal(output.report.pages.length,2);
 assert.equal(output.report.frames[1].page,'shop');
 assert.equal(output.report.frames[1].width,270);
 assert.match(output.pages[1].data,/data-pen-ref="big"/);
 assert.match(output.pages[1].data,/--pen-accent:#123456/);
 assert.match(output.pages[1].data,/>Reserve<\/div>/);
 assert.doesNotMatch(output.pages[1].data,/Default/);
 assert.ok(output.definitions.some(x=>x.id==='big'&&x.markup.includes('Default')));
});

test('auto layout preserves a badge, clipped ticker, equal fill and negative space',()=>{
 const nodes=[frame('shop',{width:390,layout:'vertical',padding:[10,15],gap:8},[
  frame('cta',{height:54,width:265,alignItems:'center'},[
    frame('first',{width:'fill_container',height:'fill_container'}),frame('cap',{width:54,height:'fill_container'})]),
  frame('strip',{width:'fill_container',height:47,clip:true},[text('ticker','News · '.repeat(60))]),
  frame('row',{width:'fill_container',height:48,gap:12,justifyContent:'space_between'},[
    frame('left',{width:'fill_container'}),frame('right',{width:'fill_container'})]),
  frame('over',{width:100,height:54,justifyContent:'center'},[frame('large',{width:220,height:40})])
 ])];
 const m=layoutFor(nodes);
 assert.equal(m.get('first').w,211);
 assert.equal(m.get('cap').x,211);
 assert.equal(m.get('cap').h,54);
 assert.equal(m.get('strip').h,47);
 assert.ok(m.get('ticker').w>m.get('strip').w);
 assert.equal(m.get('left').w,174);
 assert.equal(m.get('right').x,186);
 assert.equal(m.get('large').x,-60);
 assert.equal(m.get('shop').h,247);
 const html=importPen(pen(nodes)).pages[0].data;
 assert.match(html,/overflow:hidden/);
 assert.doesNotMatch(html,/flex-wrap:wrap/);
});

test('single-folder linked library, supplied image bytes and per-instance overrides',()=>{
 const library=pen([page('lib',[frame('panel',{reusable:true,fill:'$brand',padding:12},[text('label','Library title'),image('photo','./media/p.png')])])],
 {variables:{brand:{type:'color',value:'#334455'}}});
 const design=pen([page('product',[{type:'ref',ref:'kit:panel',id:'use',descendants:{label:{content:'Edited here'}}}])],{imports:{kit:'./ui/items.pen'}});
 const before=importPen(design);
 assert.equal(before.report.resources[0].path,'ui/items.pen');
 assert.equal(before.report.warnings['missing-reference'],1);
 const assets=new Map([['ui/items.pen',library]]);
 const halfway=importPen(design,assets);
 assert.deepEqual(halfway.report.resources,[{path:'ui/media/p.png',kind:'image'}]);
 assets.set('ui/media/p.png',png);
 const result=importPen(design,assets);
 assert.equal(result.report.resources,undefined);
 assert.ok(result.definitions[0].markup.includes('Library title'));
 assert.equal(result.report.images,1);
 assert.equal(Object.keys(result.pictures).length,1);
 assert.ok(!!result.report.layout.derived);
 assert.deepEqual(result.report.layout.unused,[]);
 assert.match(result.pages[0].data,/Edited here/);
 assert.match(result.pages[0].data,/#334455/);
 assert.match(result.pages[0].data,/url\(facet:pen-picture\/[0-9a-f]{64}\)/);
 assert.ok(!result.pages[0].data.includes('ui/media'));
});

test('rotation uses the pre-transform box and positions its four corners correctly',()=>{
 for(const degree of [0,45,60,90,135,180,-14.5])for(const flipX of [true,false]){
  const n={type:'rectangle',id:'bar',rotation:degree,flipX,width:2,height:1800,x:-1300,y:28};
  const b=layoutFor([n]).get('bar');
  const css=untransformed(b,n,k=>assert.fail(k));
  assert.deepEqual([css.x,css.y,css.w,css.h],[-1300,28,2,1800]);
 }
});

test('unknown input fails closed for scripts, missing resources, invalid data and cycles',()=>{
 for(const path of ['file:///tmp/one.png','../outside.png','.env','/etc/passwd','https://bad.invalid','a/../b.png','a\\..\\b.png','a/.secret.jpg'])assert.equal(localName(path),undefined);
 const art=pen([page('x',[image('a','logo.png'),image('b','https://bad.invalid'),{type:'script',id:'c',width:20,height:30,url:'unsafe.js'}])]);
 const out=importPen(art,new Map([['logo.png',Buffer.from('<script>alert(1)</script>')]]));
 assert.equal(out.report.images,0);
 assert.equal(out.report.resources.length,1);
 assert.equal(out.report.warnings['unsupported-node'],1);
 for(const p of out.pages)assert.doesNotMatch(p.data,/unsafe.js|bad.invalid|<script>/);
 assert.throws(()=>importPen(pen([frame('a'),frame('a')])),/Duplicate/);
 assert.throws(()=>importPen(pen([frame('a',{reusable:true},[{type:'ref',id:'r',ref:'a'}])])),/Cyclic/);
 assert.throws(()=>importPen(pen([text('price','$19')],{variables:{a:{value:'$b'},b:{value:'$a'}}})),/Circular/);
});

test('fil system variables, unused masters and independently named tokens',()=>{
 const spec=pen([page('brand',[
    frame('spare',{reusable:true,width:240,height:52,fill:'$brand/blue',cornerRadius:'$pill'},[
      text('title','Edit me',{fontFamily:'$body',fill:'$brand-blue'}),
    ]),
    {id:'dot',type:'path',geometry:'M0 0 L 10 5 L 0 10Z',fill:'$brand/blue',width:10,height:10},
 ])],{variables:{
   'brand/blue':{type:'color',value:'#334455'},'brand-blue':{type:'color',value:'#f9f9f9'},
   'pill':{type:'number',value:26},body:{type:'string',value:'DM Sans'},
 }});
 const x=importPen(spec),page1=x.pages[0].data;
 assert.equal(x.definitions.length,1);
 assert.equal(x.report.variables,4);
 assert.match(page1,/<style data-fil-tokens>/);
 assert.match(page1,/--pen-brand-blue:#334455;--pen-brand-blue-2:#f9f9f9/);
 assert.match(page1,/font-family:var\(--pen-body,&quot;DM Sans&quot;\),sans-serif/);
 assert.match(page1,/border-radius:calc\(var\(--pen-pill,26\) \* 1px\)/);
 assert.match(page1,/color:var\(--pen-brand-blue-2,#f9f9f9\)/);
});
test('hidden children retain authored coordinates and the original master offset',()=>{
 const doc=[frame('wide',{reusable:true,width:240,gap:12},[frame('lead',{width:85,height:22}),frame('part',{width:20,height:22})]),
   {type:'ref',id:'short',ref:'wide',descendants:{part:{enabled:false},lead:{width:12}}},
   frame('btn',{width:320,height:48},[frame('hidden',{x:233,y:67,enabled:false,width:42,height:12}),frame('rest',{width:18,height:10})])];
 const x=importPen(pen(doc));
 assert.match(x.pages[1].data,/data-pen-scope="short\/part"[^>]+left:97px/);
 assert.match(x.pages[2].data,/data-pen-scope="hidden"[^>]+left:233px;top:67px/);
 assert.match(x.pages[2].data,/data-pen-scope="rest"[^>]+left:0px/);
});
test('omitted variant axes are wildcards and scripts stay inert',()=>{
 const set={type:'variants',id:'kit',reusable:{size:['S','L'],tone:['warm','cold']},children:[
    frame('both',{reusable:{tone:'cold'},width:235,height:40}),frame('warm',{reusable:{tone:'warm'},width:180,height:40})]};
 const x=importPen(pen([set,{type:'ref',id:'chosen',ref:'kit',variant:{size:'L',tone:'cold'}}]));
 assert.equal(x.report.frames[1].width,235);
 assert.ok(x.definitions.some(d=>d.id==='both'));
 assert.ok(x.definitions.some(d=>d.id==='warm'));
 assert.match(x.pages[1].data,/data-pen-ref="both"/);
});
test('real SVG arcs, annuli and rounded polygon edges, both winding directions',()=>{
 for(const delta of [90,-90,270,-280,360]){
   const ring={type:'ellipse',id:'arc',width:100,height:64,innerRadius:.5,startAngle:0,sweepAngle:delta,fill:'#099'};
   const x=importPen(pen([ring]));
   assert.ok(x.report.frames[0].svg);
   assert.match(x.pages[0].data,/M100 32A50 32/);
   assert.match(x.pages[0].data,/A25 16/);
   assert.match(x.pages[0].data,/fill-rule="evenodd"/);
   assert.equal((x.pages[0].data.match(/A[0-9]/g)||[]).length,Math.abs(delta)===360?4:2);
 }
 const p=importPen(pen([{type:'polygon',id:'hex',polygonCount:6,width:64,height:64,cornerRadius:4,fill:'#eee',stroke:'#555'}]));
 assert.equal((p.pages[0].data.match(/A4 4/g)||[]).length,6);
 assert.match(p.pages[0].data,/stroke="#555"/);
});
test('text line rounding and independent symbol metrics',()=>{
 for(const [fontFamily,fontSize,expected]of [['Geist',15,19],['IBM Plex Mono',15,20],['Outfit',25,32],['Geist',55,72]]){
  assert.equal(layoutFor([text('first','Abc',{fontFamily,fontSize})]).get('first').h,expected);
 }
 const layers=['400','600','700'].map(fontWeight=>text(fontWeight,'↗'.repeat(10),{fontSize:100,fontFamily:'Instrument Sans',fontWeight}));
 const m=layoutFor(layers);
 assert.deepEqual([...m.values()].map(v=>v.w),[663,721,750]);
});
test('unsupported versions are declared, not silently reported as exact',()=>{
 const x=importPen(pen([frame('test',{width:300,height:50})],{version:'99.99'}));
 assert.equal(x.report.warnings['unknown-format'],1);
 assert.equal(x.report.verified,false);
});

test('physical proof uses vector arcs and never replaces an existing output',async (t)=>{
 const {proof}=await import('./print.mjs');
 const {convert}=await import('./convert.mjs');
 const fs=await import('node:fs'),path=await import('node:path'),os=await import('node:os');
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'pen-arc-'));
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 const file=path.join(base,'shapes.pen');
 fs.writeFileSync(file,pen([page('brand',[{type:'ellipse',id:'arc',width:100,height:64,innerRadius:.5,sweepAngle:270,fill:'#099abc'}])]));
 const {dir}=convert(file,base,85);
 await proof(file,dir,85);
 const name=path.join(dir,'001-RGB.pdf'),first=fs.readFileSync(name);
 assert.match(first.toString('latin1',0,10),/^%PDF/);
 await assert.rejects(proof(file,dir,85),/EEXIST/);
 assert.deepEqual(fs.readFileSync(name),first);
});

test('sibling media are matched only against selected bytes, HTTPS stays offline',()=>{
 const remote='https://images.example.org/object-id?token=do-not-show';
 const doc=pen([frame('test',{},[image('a','../images/photo.png'),image('b','media/photo.png'),image('c',remote),image('d','../images/photo.png')])]);
 const r=importPen(doc);
 assert.equal(r.report.resources.length,3);
 const [sibling,direct,website]=r.report.resources;
 assert.equal(sibling.relative,'../images/photo.png');
 assert.equal(direct.path,'media/photo.png');
 assert.equal(website.remote,'images.example.org/object-id');
 assert.equal(JSON.stringify(r).includes('do-not-show'),false);
 for(const f of [sibling,website])assert.equal(localName(f.path),f.path);
 assert.equal(importPen(doc,new Map([['../images/photo.png',png],[remote,png]])).report.images,0);
 const m=new Map(r.report.resources.map(v=>[v.path,png]));
 const done=importPen(doc,m);
 assert.equal(done.report.resources,undefined);
 assert.equal(done.report.images,3);
 assert.equal(Object.keys(done.pictures).length,1);
});
test('a project may select a sibling library with media relative to its own location',()=>{
 const source=pen([{type:'ref',id:'example',ref:'x:card'}],{imports:{x:'../ui/ui.pen'}});
 const kit=pen([frame('card',{reusable:true},[image('logo','./media/photo.png')])]);
 const first=importPen(source).report.resources[0];
 const picked=new Map([[first.path,kit]]);
 const next=importPen(source,picked).report.resources[0];
 assert.equal(next.relative,'../ui/media/photo.png');
 picked.set(next.path,png);
 const linked=importPen(source,picked);
 assert.equal(linked.report.images,1);
 assert.equal(linked.report.resources,undefined);
 assert.equal(linked.report.warnings['component-expanded'],1);
});

test('unwrapped type gets a bounded WebKit adjustment at a shaping boundary',()=>{
 const heading=(id,content,fontFamily='Archivo',fontSize=40,fontWeight='900',extra={})=>text(id,content,{fontFamily,fontSize,fontWeight,...extra});
 const examples=[
   heading('yellow','10-Yellow'),
   heading('walk','We Walk West','Playfair Display',56,'700'),
   heading('stable','First-Time','Archivo',44),
   heading('para','We Walk West','Playfair Display',56,'700',{textGrowth:'fixed-width',width:200}),
 ];
 const boxes=layoutFor(examples);
 assert.equal(boxes.get('yellow').w,206);
 assert.ok(Math.abs(boxes.get('yellow').webKitAdvance-211.64)<.1);
 assert.ok(Math.abs(boxes.get('walk').webKitAdvance-358.467)<.15);
 assert.equal(boxes.get('stable').webKitAdvance,undefined);
 assert.equal(boxes.get('para').webKitAdvance,undefined);
 const result=importPen(pen(examples));
 assert.deepEqual(result.pages.map(p=>p.data.includes('--pen-wk-track')), [true,true,false,false]);
});

test('standalone vector masters retain the definition, token bindings and linked instances',()=>{
 const mark=frame('logo',{reusable:true,layout:'none',width:100,height:64},[
   {type:'path',id:'wave',width:100,height:64,geometry:'M0 64C0 0 100 0 100 64Z',fill:'#127ef3'}]);
 const linked={id:'copy',type:'ref',ref:'logo'};
 const x=importPen(pen([mark,linked]));
 assert.equal(x.definitions[0].id,'logo');
 assert.deepEqual(x.pages.map(p=>p.name),['001.svg','002.html']);
 assert.match(x.pages[0].data,/<path d="M0 64C/);
 assert.match(x.pages[1].data,/data-pen-ref="logo"/);
 const iso=importPen(pen([mark]));
 assert(iso.report.frames[0].svg);
 assert.equal(iso.pages[0].name,'001.html');
 mark.children[0].fill='$brand';
 const y=importPen(pen([mark,linked],{variables:{brand:{type:'color',value:'#eb7044'}}}));
 assert.equal(y.pages[0].name,'001.html');
 assert.match(y.pages[0].data,/var\(--pen-brand/);
 assert.match(y.definitions[0].markup,/var\(--pen-brand/);
 const z=importPen(pen([{type:'rectangle',id:'card',width:160,height:90,fill:'#fff'}],
   {variables:{brand:{type:'color',value:'#1C1C1C'}}}));
 assert.equal(z.pages[0].name,'001.html');
 assert.match(z.pages[0].data,/--pen-brand/);
});

test('physical and pixel SVGs draw identical artwork at either requested print size',async()=>{
 const {inflateSync}=await import('node:zlib');
 const {vectorPdf}=await import('./vector.mjs');
 for(const [w,h,x,y] of [[85,55,850,550],[800,600,800,600]]){
   const operators=async(width,height)=>{
     const pdf=await vectorPdf('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+
       '" height="'+height+'" viewBox="0 0 '+x+' '+y+'"><rect width="'+x+'" height="'+y+
       '" fill="#1361cd"/></svg>',w,h);
     for(const m of pdf.toString('latin1').matchAll(/stream\n([\s\S]*?)\nendstream/g)){
       const s=inflateSync(Buffer.from(m[1],'latin1')).toString('latin1');
       if(s.includes('/DeviceRGB cs'))return s;
     }
     assert.fail('Missing vector content');
   };
   const physical=await operators(w+'mm',h+'mm');
   assert.equal(await operators(x,y),physical);
   assert.equal(await operators(x+'px',y+'px'),physical);
   assert(physical.includes(Number((w*96/25.4).toFixed(6))+' 0 l'));
   assert(physical.includes('0 '+Number((h*96/25.4).toFixed(6))+' l'));
 }
});

test('narrow previews scale the typeset frame and its shadow as one unit',async()=>{
 const {artboardStyle}=await import('./layout.mjs');
 const css=artboardStyle(960,440,[20,10,40,30]);
 assert.doesNotMatch(css,/zoom:|flex-wrap/);
 assert.match(css,/height:50vw/);
 assert.match(css,/scale:calc\(100vw \/ 1000px\)/);
 assert.match(css,/margin:2vw 0 0 3vw/);
 const source=pen([frame('test',{width:1440,height:5315},[text('nav','BOOK',{fontSize:12})])]);
 const popup=importPen(source).pages[0].data;
 assert.match(popup,/scale:calc\(100vw \/ 1440px\)/);
 assert.match(popup,/font-size:12px/);
});

test('Plex Mono arrows keep the original fixed pitch across paint and resize',async()=>{
 const {fontUsage,localFace}=await import('./fonts.mjs');
 const {openSync}=await import('fontkit');
 const {fileURLToPath}=await import('node:url');
 for(const style of ['normal','italic'])for(const weight of [100,200,300,400,500,600,700,800]){
   const usage=fontUsage();
   usage.use('IBM Plex Mono',weight,style,'DATA');
   assert.equal(usage.count(),1);
   usage.use('IBM Plex Mono',weight,style,' → PLAN → BUILD');
   assert.equal(usage.count(),2);
   assert.match(usage.css(),/unicode-range:U\+2190-2199/);
   const f=openSync(fileURLToPath(localFace('IBM Plex Mono',weight,style,'symbols').file));
   for(const c of '→←↗≠≤≥✓'){
     assert(f.hasGlyphForCodePoint(c.codePointAt(0)),c);
     assert.equal(f.glyphForCodePoint(c.codePointAt(0)).advanceWidth/f.unitsPerEm,.6);
   }
 }
});

test('fixed-size advances and positioned text keep independent rounding',async()=>{
 const {typesetter}=await import('./typeset.mjs');
 const measure=typesetter(k=>assert.fail(k));
 for (const [family,size,spacing,width] of [
   ['IBM Plex Mono',8,0,48],
   ['IBM Plex Mono',16,0,97],
   ['Outfit',35,.3,190],
   ['Outfit',38,.3,206],
 ]) {
   const result=measure(text('digits','1234567890',{fontFamily:family,fontSize:size,letterSpacing:spacing}));
   assert.equal(result.intrinsic,width,family+' at '+size);
 }
 const n=measure(text('caps','NNNNNNNN',{fontFamily:'Fraunces',fontWeight:'500',fontSize:50,fontStyle:'italic'}));
 assert.equal(n.intrinsic,288);
 assert.ok(Number.isFinite(n.raw) && n.raw>287 && n.raw<288);
});
