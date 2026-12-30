import {createHash} from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { convert } from "./convert.mjs";
import { editableCopy, outlineType } from './curvetext.mjs';
import { proof } from "./print.mjs";
const shape = {
  type: "path",
  id: "path",
  width: 100,
  height: 50,
  viewBox: [0, 0, 100, 50],
  geometry: "M0 0C0 3 6 50 100 50Z",
  fill: "#112233",
};
const sample = {
  version: "2.21",
  children: [
    {
      id: "frame",
      type: "frame",
      layout: "none",
      width: 100,
      height: 50,
      children: [shape],
    },
  ],
};
function fixture(t, doc) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ptf-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, "demo.pen");
  fs.writeFileSync(file, JSON.stringify(doc));
  return { file, root };
}
test("unchanged input, separate outputs, curves, explicit print sizes", async (t) => {
  const { file, root } = fixture(t, sample),
    { dir } = convert(file, root, 80);
  await proof(file, dir, 80);
  assert.notEqual(convert(file, root).dir, dir);
  assert.equal(fs.readFileSync(file, "utf8"), JSON.stringify(sample));
  const svg = fs.readFileSync(path.join(dir, "001.svg"), "utf8");
  assert.ok(svg.includes('height="40mm"') && svg.includes(shape.geometry));
  assert.ok(
    fs
      .readFileSync(path.join(dir, "001-RGB.pdf"), "latin1")
      .includes("/MediaBox [0 0 226.771654 113.385827]"),
  );
});
test("escape markup, keep dollar amounts, refuse linked and remote images", (t) => {
  const { file, root } = fixture(t, {
    children: [
      {
        type: "frame",
        children: [
          { type: "text", content: "$297" },
          { type: "text", content: "</div><script>1</script>" },
          ...["../private.png", "https://example.org/a.png"].map((url) => ({
            type: "rectangle",
            fill: { type: "image", url },
          })),
        ],
      },
    ],
  });
  const { dir, report } = convert(file, root, 0, true),
    html = fs.readFileSync(path.join(dir, "001.html"), "utf8");
  assert.ok(
    html.includes("$297") &&
      !html.includes("<script>") &&
      !html.includes("https:"),
  );
  assert.equal(report.images, 0);
  assert.throws(() => convert(file, root, 80));
});
test("MCP handshake, convert and reject traversal", (t) => {
  const name = "fixture-" + process.pid + ".pen";
  const inbox = path.join(import.meta.dirname, "inbox");
  const f = path.join(inbox, name);
  fs.mkdirSync(inbox, { recursive: true });
  fs.writeFileSync(f, JSON.stringify(sample), { flag: "wx" });
  t.after(() => fs.unlinkSync(f));
  const req = ["initialize", "tools/list", "tools/call", "tools/call"]
    .map((method, id) =>
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        method,
        params: {
          name: "convert_pen",
          arguments: { file: id === 3 ? "../" + name : name, width_mm: 80 },
        },
      }),
    )
    .join("\n");
  const p = spawnSync(process.execPath, [path.join(import.meta.dirname, "mcp.mjs")], {
    input: req + "\n",
    encoding: "utf8",
  });
  assert.equal(p.status, 0, p.stderr);
  const rows = p.stdout
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l).result);
  assert.equal(rows[1].tools.length, 2);
  assert.equal(rows[2].isError, false);
  assert.equal(rows[3].isError, true);
  const dir = JSON.parse(rows[2].content[0].text).dir;
  assert.equal(path.dirname(dir), path.join(import.meta.dirname,"output"));
  assert.ok(fs.existsSync(path.join(dir, "001-RGB.pdf")));
  fs.rmSync(dir, { recursive: true });
});
test("hidden masters preserve hidden paths in SVG", (t) => {
  const { file, root } = fixture(t, {
    children: [{ ...sample.children[0], enabled: false }],
  });
  const { dir } = convert(file, root);
  const svg = fs.readFileSync(path.join(dir, "001.svg"), "utf8");
  assert.ok(svg.includes('display="none"') && svg.includes(shape.geometry));
  assert.throws(() => convert(file, root, 100));
});
test("ref overrides are expanded with explicit warning", (t) => {
  const { file, root } = fixture(t, {
    children: [
      {
        type: "frame",
        id: "master",
        reusable: true,
        children: [{ type: "text", id: "name", content: "main" }],
      },
      {
        type: "ref",
        id: "second",
        ref: "master",
        descendants: { name: { content: "child" } },
      },
    ],
  });
  const { dir, report } = convert(file, root);
  assert.ok(
    fs.readFileSync(path.join(dir, "002.html"), "utf8").includes("child"),
  );
  assert.equal(report.warnings["component-expanded"], 1);
});
test("older paths use actual geometry bounds, not destination size", (t) => {
  const { file, root } = fixture(t, {
    children: [{ ...shape, geometry: "M10 12L60 37Z", viewBox: undefined }],
  });
  const { dir } = convert(file, root);
  assert.ok(
    fs
      .readFileSync(path.join(dir, "001.svg"), "utf8")
      .includes("scale(2 2) translate(-10 -12)"),
  );
});

test("browser import preserves cubics, fits the source frame and refuses filesystem references", async () => {
  const { importPen } = await import("./convert.mjs");
  const document = structuredClone(sample);
  document.children.push({
    type: "frame",
    id: "responsive",
    width: 1440,
    layout: "vertical",
    children: [
      {
        id: "img",
        type: "rectangle",
        fill: { type: "image", url: "file:///private/no" },
      },
    ],
  });
  const result = importPen(Buffer.from(JSON.stringify(document)));
  assert.ok(result.pages[0].data.includes(shape.geometry));
  assert.ok(result.pages[1].data.includes("@media(width < 1440px)"));
  assert.equal(result.report.warnings["image-not-read"], 1);
  assert.ok(!result.pages[1].data.includes("file:///"));
});
test("Pen mesh grid and separate component definitions survive conversion", async () => {
  const { importPen } = await import("./convert.mjs");
  const mesh = {
    type: "mesh_gradient",
    columns: 3,
    rows: 2,
    colors: ["#FF0000", "#00FF00", "#0000FF", "#AAAAAA", "#FFFFFF", "#000000"],
  };
  const file = (columns) =>
    Buffer.from(
      JSON.stringify({
        version: "2.21",
        children: [
          {
            id: "m",
            type: "frame",
            reusable: true,
            width: 220,
            height: 180,
            fill: { ...mesh, columns },
          },
          { type: "ref", id: "r", ref: "m" },
        ],
      }),
    );
  const result = importPen(file(3));
  assert.equal(result.definitions.length, 1);
  assert.match(result.pages[1].data, /data-pen-ref="m"/);
  assert.match(result.pages[1].data, /data-fil-shader="mesh; grid: 3 2/);
  assert.doesNotMatch(importPen(file(4)).pages[0].data, /data-fil-shader/);
});

test('only an exact offline digest can resolve a remote image', async t=>{
  const {createHash}=await import('node:crypto');
  const url='https://invalid.example/input.png';
  const {file,root}=fixture(t,{children:[{id:'p',type:'frame',width:80,height:90,fill:{type:'image',url}}]});
  const image=path.join(fs.realpathSync(root),'p.png');
  fs.writeFileSync(image,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
  const sha=createHash('sha256').update(fs.readFileSync(image)).digest('hex');
  assert.equal(convert(file,root,0,true).report.images,0);
  assert.equal(convert(file,root,0,new Map([[url,image]])).report.images,0);
  const allow=new Map([[url,{file:image,sha}]]);
  assert.equal(convert(file,root,0,allow).report.images,1);
  fs.appendFileSync(image,'a');
  assert.equal(convert(file,root,0,allow).report.images,0);
});
test("Pen mesh handles including zero offsets are preserved and unsafe values flagged", async()=>{
   const {importPen}=await import("./convert.mjs");
   const f={type:"mesh_gradient",columns:2,rows:2,colors:Array(4).fill("#223344"),points:[{position:[0,0],rightHandle:[0.3,-0.1],bottomHandle:[0,0]},[1,0],[0,1],[1,1]]};
   const run=()=>importPen(Buffer.from(JSON.stringify({version:"2.21",children:[{id:"g",type:"frame",width:540,height:310,fill:f}]})));
   const result=run();assert.match(result.pages[0].data,/handles: 0 1 0.3 -0.1 0 3 0 0/);
   f.points[0].leftHandle=["bad",1];
   assert.equal(run().report.warnings["invalid-mesh-handle"],1);
})

test('width, clipping and instance-specific child geometry survive narrow previews',async t=>{
  const {createHash}=await import('node:crypto');
  const {file,root}=fixture(t,{children:[
    {type:'frame',id:'master',width:265,height:54,reusable:true,children:[
        {type:'frame',id:'caption',width:207,height:'fill_container'},
        {type:'frame',id:'cap',width:58,height:'fill_container'}]},
    {type:'frame',id:'main',width:1440,height:47,clip:true,children:[
        {type:'ref',id:'use',ref:'master',height:44},
        {type:'text',id:'row',content:'One continuous row',fontFamily:'Archivo',fontSize:14}
    ]}]});
  const sourceSHA256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const rows=[
    ['master',null,100,0,265,54,'frame'],['caption','master',0,0,207,54,'frame'],['cap','master',207,0,58,54,'frame'],
    ['main',null,1000,0,1440,47,'frame'],['use','main',20,1,265,44,'frame'],['use/caption','use',0,0,207,44,'frame'],
    ['use/cap','use',207,0,58,44,'frame'],['row','main',1370,16,206,15,'text','Archivo',14,'800']
  ];
  const {dir,report}=convert(file,root,0,false,{sourceSHA256,rows});
  const html=fs.readFileSync(path.join(dir,'002.html'),'utf8');
  assert.match(html,/data-pen-scope="use\/cap"[^>]+width:58px;height:44px[^>]+left:207px/);
  assert.match(html,/data-pen-id="row"[^>]+white-space:pre;[^>]+left:1370px/);
  assert.ok(html.includes('overflow:hidden')&&html.includes('100vw / 1440px')&&html.includes('data:font/woff2'));
  assert.doesNotMatch(html,/flex-wrap:wrap|height:auto!important/);
  assert.deepEqual(report.layout,{measured:8,used:8,unused:[]});
  assert.throws(()=>convert(file,root,0,false,{sourceSHA256:'x',rows}),/match/);
  assert.throws(()=>convert(file,root,0,false,{sourceSHA256,rows:[...rows,rows[0]]}),/Invalid/);
});
test('hyphenated variables, layer paints and actual SVG gradient paths',t=>{
  const gradient={type:'gradient',rotation:180,colors:[{color:'#ff0000',position:0},{color:'#11335500',position:1}]};
  const {file,root}=fixture(t,{variables:{'--red':{type:'color',value:'#ff0000'}},children:[
   {type:'frame',id:'all',width:140,height:38,fill:['$--red',gradient],children:[
     {...shape,id:'one',fill:gradient,stroke:'#111111',strokeAlignment:'inner',strokeWidth:1,
      effect:{type:'shadow',blur:4,offset:{y:2},color:'#123456'}},
     {type:'note',id:'memo',content:'Editable'}]}]});
  const {dir}=convert(file,root);
  const html=fs.readFileSync(path.join(dir,'001.html'),'utf8');
  assert.match(html,/--pen---red:#ff0000/);assert.match(html,/linear-gradient\([^;]+\),var\(--pen---red/);
  assert.match(html,/<linearGradient /);assert.match(html,/fill="url\(#pen-path-one-fill\)"/);
  assert.match(html,/stop-opacity="0"/);assert.match(html,/drop-shadow/);assert.match(html,/<clipPath/);
  assert.match(html,/background:#fee484/);
});

test('a measured star rating preserves its advance and one editable text run',t=>{
  const {file,root}=fixture(t,{children:[{id:"s",type:"text",fontFamily:"Archivo",fontSize:16,content:"★★★★★"}]});
  const sourceSHA256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const {dir}=convert(file,root,0,false,{sourceSHA256,rows:[["s",null,0,0,82,17,"text","Archivo",16,"700"]]});
  const html=fs.readFileSync(path.join(dir,'001.html'),'utf8');
  assert.ok(html.includes('Zapf Dingbats')&&html.includes('calc(16.4px - 0.816em)'));
  assert.ok(html.includes('font-size:18.4px')&&html.includes('line-height:17px')&&html.includes('>★★★★★</div>'));
});

test('WebKit adjustments are bounded and apply only to measured single lines',t=>{
  const {file,root}=fixture(t,{children:[{id:"s",type:"text",fontFamily:"Archivo",fontSize:40,letterSpacing:-.5,content:"Example"}]});
  const sourceSHA256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  for(const advance of [162.6,340,155,156]){
   const {dir}=convert(file,root,0,false,{sourceSHA256,rows:[["s",null,0,0,157,44,"text","Archivo",40,"900"]],webKitAdvances:[["s",advance]]});
   const html=fs.readFileSync(path.join(dir,'001.html'),'utf8');
   assert.equal(html.includes('var(--pen-wk-track,0)'),advance===162.6);
   if(advance===162.6)assert.match(html,/0.80000px/);
  }
});

function typeFixture(label='Test &amp; Text') {
  const shape=outlineType('<text font-family="Open Sans" font-size="16">'+label+'</text>');
  const d=/<path fill="#000" d="([^"]+)"/.exec(shape)[1];
  return '<svg width="200" height="70"><g data-name="'+label+' | Open Sans" opacity="1" transform="translate(4 5) rotate(0)"><g transform="scale(0.0078125 0.0078125) translate(0 0)"><path d="'+d+'" fill="#55ABCD" fill-rule="nonzero"/></g></g></svg>';
}
test('contour-verified text is a separate editable SVG with a matching print outline',()=>{
  const svg=typeFixture(),copy=editableCopy(svg);
  assert.equal(copy.restored.length,1);assert.equal(copy.restored[0].label,'Test & Text');
  assert.equal(copy.restored[0].size,16);
  assert.match(copy.svg,/<text [^>]+>Test &amp; Text<\/text>/);
  assert.match(svg,/<path /);assert.doesNotMatch(svg,/<text /);
  const proof=outlineType(copy.svg);
  assert.ok(proof.includes(svg.match(/<path d="([^"]+)"/)[1]));
  assert.doesNotMatch(proof,/<(?:text|style)\b/);
});
test('unmatched labels, unregistered fonts and modified glyphs remain original paths',()=>{
  const svg=typeFixture('Hofheim');
  for(const s of [svg.replace('Hofheim','Hausheim'),svg.replace('Open Sans','Unknown Face'),
     svg.replace('scale(0.0078125','scale(-0.0078125'),svg.replace('d="M','d="M100 500L0 0M')]){
    assert.notEqual(s,svg);
    const copy=editableCopy(s);assert.equal(copy.restored.length,0);assert.equal(copy.svg,s);
  }
});
test('unsupported text is never silently accepted for print',()=>{
  const svg=editableCopy(typeFixture('Muster')).svg;
  assert.throws(()=>outlineType(svg.replace('<text ','<text style="display:none" ')),/Unsupported type attribute/);
  assert.throws(()=>outlineType(svg.replace('geometricPrecision','auto')),/Unknown font sheet/);
  assert.throws(()=>outlineType(svg.replace('>Muster<','>A  B<')),/Unsupported text style/);
});
