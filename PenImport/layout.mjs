// Pen's editor reports child frames in the coordinate system of their parent.
// Coordinates are scoped to the instance path, never shared by master ID alone.
const px=n=>n+'px';
export function measurements(layout, digest) {
  if (layout == null) return new Map();
  if (layout.sourceSHA256 !== digest || !Array.isArray(layout.rows))
    throw new Error('Pen layout does not match the source');
  const table=new Map();
  for(const [id,parent,x,y,w,h,type,family,size,weight,clip,enabled] of layout.rows){
    if(typeof id!=='string' || table.has(id) || ![x,y,w,h].every(Number.isFinite) || w<0 || h<0)
      throw new Error('Invalid Pen measurements '+String(id).slice(0,80));
    table.set(id,{id,parent,x,y,w,h,type,family,size,weight,clip,enabled});
  }
  return table;
}
export function lockLayout(s,m,n,root){
  if(!m)return;
  s.position=root?'relative':'absolute';
  if(!root){s.left=px(m.x);s.top=px(m.y)}
  s.width=px(m.w);s.height=px(m.h);
  for(const attr of ['padding','gap','flex','align-items','justify-content','flex-direction'])delete s[attr];
  if(s.display==='flex')s.display='block';
  if(m.enabled===false)s.display='none';
  if(m.type==='text'){
    const size=parseFloat(s['font-size']);
    const line=Number(s['line-height'])||0;
    const rows=Math.max(1,Math.round(m.h/(size*(line||1.16))));
    if(n.textGrowth!=='fixed-width-height' && m.h>0){
      // Pen rounds each paragraph independent of CSS line metrics.
      s['line-height']=px(m.h/rows);
    }
    const explicit=String(n.content??'').split('\n').length;
    if(n.textGrowth!=='fixed-width-height' && rows<=explicit)s['white-space']='pre';
    if(n.textGrowth==='fixed-width-height' && n.textAlignVertical && n.textAlignVertical!=='top'){
      s.display='flex';s['flex-direction']='column';s['justify-content']=n.textAlignVertical==='bottom'?'flex-end':'center';
    }
  }
}
export function artboardStyle(width,height,padding) {
 const [t,r,b,l]=padding;
 const w=width+l+r,h=height+t+b;
 const pad=padding.some(Boolean)?'body>div{margin:'+padding.map(px).join(' ')+'}':'';
 if(!width)return pad;
 // Lay out at the authored size. In WebKit, zoom can enlarge small glyphs
 // back to 9px independently of their line boxes. Scale after typesetting
 // and bound the overflow so the document follows the visible artboard.
 const vw=n=>+(100*n/w).toFixed(9)+'vw';
 const fitPad=padding.some(Boolean)?'margin:'+vw(t)+' 0 0 '+vw(l)+';':'';
 return pad+'body{display:flow-root;overflow-x:clip}'+
  '@media(width < '+w+'px){html{overflow-x:clip}body{overflow:clip;height:'+vw(h)+'}'+
  'body>div[data-pen-frame]{transform-origin:0 0;scale:calc(100vw / '+w+'px);'+fitPad+'}}';
}
export const commonStyle='*{box-sizing:border-box}body{margin:0}svg{display:block}[data-pen-edge]{--pen-edge-inset:0}[data-pen-edge]::after{content:"";position:absolute;inset:var(--pen-edge-inset,0);pointer-events:none;border-radius:inherit;padding:var(--pen-edge-width);background:var(--pen-edge-fill);mask:linear-gradient(white,white) content-box,linear-gradient(white,white);mask-composite:exclude}';
export function bleed(n) {
  const edges=[0,0,0,0];
  const effects=Array.isArray(n.effect)?n.effect:[n.effect];
  const sw=!n.stroke||['inside','inner'].includes(n.strokeAlignment)?0:((typeof n.strokeWidth==="number"?n.strokeWidth:n.strokeWidth==null?1:0)*(['outside','outer'].includes(n.strokeAlignment)?1:.5));
  edges.fill(sw);
  for(const f of effects){
    if(!f||f.enabled===false||f.type!=='shadow'||f.shadowType==='inner')continue;
    const spread=sw+1.5*(Number(f.blur)||0)+(Number(f.spread)||0);
    const x=Number(f.offset?.x)||0,y=Number(f.offset?.y)||0;
    [-y,x,y,-x].forEach((v,i)=>{edges[i]=Math.max(edges[i],spread+v)});
  }
  return edges;
}

// Pen exports the outer rectangle *after* transforms. Apply CSS transforms to
// the pre-transform box. Inverting the bounding rectangle alone is ambiguous
// at 45 degrees: keep declared sides when available.
export function untransformed(m,n,warn){
  if(!m||(!n.rotation&&!n.flipX&&!n.flipY))return m;
  const r=Number.isFinite(n.rotation)?-n.rotation*Math.PI/180:0;
  const cos=Math.cos(r),sin=Math.sin(r),a=Math.abs(cos),b=Math.abs(sin);
  const det=a*a-b*b;
  let w=n.width,h=n.height;
  if(!Number.isFinite(w)||!Number.isFinite(h)){
    if(Math.abs(det)>1e-6){
      w=(a*m.w-b*m.h)/det;h=(a*m.h-b*m.w)/det;
    }else if(Number.isFinite(w))h=(m.w-a*w)/b;
    else if(Number.isFinite(h))w=(m.h-a*h)/b;
    else{warn('ambiguous-rotation');return m}
  }
  if(Math.abs(a*w+b*h-m.w)>.1||Math.abs(a*h+b*w-m.h)>.1||w<-.001||h<-.001){
    warn('rotation-review');return m;
  }
  const u=w*(n.flipX?-1:1),v=h*(n.flipY?-1:1);
  const x=m.x-Math.min(0,cos*u)-Math.min(0,-sin*v);
  const y=m.y-Math.min(0,sin*u)-Math.min(0,cos*v);
  const snap=v=>+v.toFixed(7);
  return {...m,x:snap(x),y:snap(y),w:snap(Math.max(0,w)),h:snap(Math.max(0,h))};
}
