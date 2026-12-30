// An offline .pen layout pass. It never consults previous imports or starts Pen.
// Measure widths first, then wrapped text and heights. Pen rows do not wrap.
import {component,localRoot} from './document.mjs';
import {typesetter} from './typeset.mjs';

const number=(n,f=0)=>Number.isFinite(n)?n:f;
const dim=(n,d)=>n[d?'height':'width'];
const position=(n,d)=>number(n[d?'y':'x']);
const fill=v=>typeof v==='string' && /^fill_container(?:\(|$)/.test(v);
function fallback(v,f=0){
  const m=typeof v==='string'&&v.match(/^(?:fill_container|fit_content)\(([\d.]+)\)$/);
  return m?number(Number(m[1]),f):f;
}
function padding(v){
  const [t=0,r=t,b=t,l=r]=Array.isArray(v)?v:[v];
  return [[number(l),number(r)],[number(t),number(b)]];
}
function property(n,d){
  if(n.type==='text'&&(!n.textGrowth||n.textGrowth==='auto'||(d&&n.textGrowth==='fixed-width')))return 'text';
  return dim(n,d);
}
export function layoutFor(roots,warn=()=>{}){
  const table=new Map(),hiddenCopies=[],typeset=typesetter(warn);
  function build(n,parent,prefix){
    if(n[localRoot])prefix='';
    const id=prefix+n.id;
    if(table.has(id))throw Error('Repeated layer scope '+id.slice(0,100));
    const text=n.type==='text'?typeset(n):null;
    const axis=n.type==='frame'&&n.layout!=='none'?Number(n.layout==='vertical'):-1;
    const justify=n.justifyContent;
    const box={n,id,text,axis,pad:padding(n.padding),origin:[0,0],size:[0,0],
      gap:justify==='space_between'||justify==='space_around'?0:number(n.gap),
      values:[property(n,0),property(n,1)]};
    const m=box.m={id,parent:parent?.id??null,type:n.type,enabled:n.enabled!==false};
    if(text)Object.assign(m,{family:text.family,size:text.size,weight:text.weight});
    if(text?.webKitAdvance)m.webKitAdvance=text.webKitAdvance;
    table.set(id,m);
    if(!m.enabled&&id!==n.id)hiddenCopies.push([m,n.id]);
    box.children=(n.children||[]).map(c=>build(c,box,n[component]?id+'/':prefix));
    box.normal=axis<0?[]:box.children.filter(c=>c.n.layoutPosition!=='absolute');
    box.items=box.normal.filter(c=>c.m.enabled);
    if(box.items.some(c=>fill(c.values[axis])))box.gap=number(n.gap);
    return box;
  }
  function measure(b,d){
    const {n,axis,items,size,values,pad,gap,text,children}=b;
    for(const c of children)measure(c,d);
    const v=values[d];
    if(n.type==='note'){
      if(!d)size[d]=Math.max(250,number(n.width,250));
      else{
        const t=typeset({...n,textGrowth:'fixed-width',fontFamily:'Instrument Sans',fontSize:15,fontWeight:'500'});
        size[1]=Math.max(219,48+22*t.rows(size[0]-48));
      }
    }else if(n.type==='group'){
      let min=Infinity,max=-Infinity;
      for(const c of children)if(c.m.enabled){
        const x=position(c.n,d)+c.origin[d];
        min=Math.min(min,x);max=Math.max(max,x+c.size[d]);
      }
      if(min!==Infinity){b.origin[d]=min;size[d]=max-min}
    }else if(Number.isFinite(v))size[d]=Math.max(0,v);
    else if(v==='text'&&text)size[d]=d?text.height(size[0]):text.intrinsic;
    else if(fill(v)||axis<0||!items.length||items.every(c=>fill(c.values[d])))size[d]=fallback(v);
    else{
      let length=0;
      for(const c of items){
        const own=fill(c.values[d])?0:c.size[d];
        length=axis===d?length+own:Math.max(length,own);
      }
      size[d]=Math.max(0,length+pad[d][0]+pad[d][1]+(axis===d?Math.max(0,items.filter(c=>!fill(c.values[d])).length-1)*number(n.gap):0));
    }
  }
  function distribute(b,d){
    const {axis,size,pad,items,gap,children}=b;
    const main=axis===d;
    if(items.length){
      const available=size[d]-pad[d][0]-pad[d][1];
      let free=available-gap*(items.length-1),count=0;
      for(const c of items){
        if(fill(c.values[d]))count++;
        else free-=c.size[d];
      }
      for(const c of b.normal)if(fill(c.values[d]))c.size[d]=Math.max(1,main?free/Math.max(count,1):available);
    }
    for(const c of children)distribute(c,d);
  }
  function visual(b,flow=false){
    const {m,n}=b;
    if(number(n.rotation)||n.flipX||n.flipY){
       const r=-number(n.rotation)*Math.PI/180,u=Math.cos(r),v=Math.sin(r);
       const dx=m.w*u*(n.flipX?-1:1),dy=m.w*v*(n.flipX?-1:1),hx=-m.h*v*(n.flipY?-1:1),hy=m.h*u*(n.flipY?-1:1);
       if(!flow)m.x+=Math.min(dx,0)+Math.min(hx,0);
       if(!flow)m.y+=Math.min(dy,0)+Math.min(hy,0);
       m.w=Math.abs(dx)+Math.abs(hx);m.h=Math.abs(dy)+Math.abs(hy);
    }
    for(const c of b.children)visual(c,b.axis>=0&&c.n.layoutPosition!=="absolute");
  }
  function place(b){
    const {n,axis,children,items,pad,m,size,origin}=b;
    [m.w,m.h]=size;
    m.x=position(n,0)+origin[0];m.y=position(n,1)+origin[1];
    if(!size.every(x=>Number.isFinite(x)&&x>=0&&x<=1e7))throw Error('Invalid layer dimensions');
    for(const c of children)place(c);
    if(!items.length)return;
    const cross=1-axis,justify=items.some(c=>fill(c.values[axis]))?'start':n.justifyContent;
    let offset=pad[axis][0],gap=b.gap;
    const space=size[axis]-offset-pad[axis][1]-gap*(items.length-1)-items.reduce((v,c)=>v+c.size[axis],0);
    if(justify==='space_between'&&items.length>1)gap=space/(items.length-1);
    if(justify==='space_around'){gap=space/items.length;offset+=gap/2}
    if(justify==='center')offset+=space/2;
    if(justify==='end')offset+=space;
    for(const c of items){
      let side=pad[cross][0];
      const spare=size[cross]-side-pad[cross][1]-c.size[cross];
      if(n.alignItems==='center')side+=spare/2;
      if(n.alignItems==='end')side+=spare;
      c.m.x=axis?side:offset;c.m.y=axis?offset:side;
      offset+=c.size[axis]+gap;
    }
  }
  for(const n of roots){
    const b=build(n,null,'');
    for(const d of [0,1]){measure(b,d);distribute(b,d)}
    place(b);visual(b);
  }
  // The flow does not lay out disabled children. A hidden part of an
  // instance keeps the position calculated on the master, even if the
  // instance changed its text, gaps or alignment.
  for(const [copy,part] of hiddenCopies){
    const master=table.get(part);
    if(master){copy.x=master.x;copy.y=master.y}
  }
  return table;
}
