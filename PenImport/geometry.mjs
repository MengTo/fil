import { svgPathBbox } from "svg-path-bbox";
export function bounds(n) {
  if (
    Array.isArray(n.viewBox) &&
    n.viewBox.length === 4 &&
    n.viewBox.every(Number.isFinite) &&
    n.viewBox[2] > 0 &&
    n.viewBox[3] > 0
  )
    return n.viewBox;
  const [x, y, a, b] = svgPathBbox(n.geometry);
  if (![x, y, a, b].every(Number.isFinite)) throw Error("Missing path bounds");
  return [x, y, a - x || 1, b - y || 1];
}

// Pen angles run counterclockwise in a y-down coordinate system. Construct
// real SVG contours so Fil can edit the curves of ring segments and polygons.
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
const f=x=>+x.toFixed(7);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
function ring(n,w,h){
  const x=w/2,y=h/2,inner=clamp(finite(n.innerRadius),0,1);
  const a=finite(n.startAngle),delta=clamp(finite(n.sweepAngle,360),-360,360);
  if(!delta||inner===1)return 'M0 0';
  const full=Math.abs(delta)===360,dir=delta<0?1:0;
  function point(angle,r){
    const t=angle*Math.PI/180;
    return f(x+x*r*Math.cos(t))+' '+f(y-y*r*Math.sin(t));
  }
  function arc(r,rev){
    const at=rev?a+delta:a,step=rev?-delta:delta;
    const cmd='A'+f(x*r)+' '+f(y*r)+' 0 ';
    const flag=rev?1-dir:dir;
    return full?cmd+'0 '+flag+' '+point(at+step/2,r)+cmd+'0 '+flag+' '+point(at+step,r):
      cmd+(Math.abs(step)>180?1:0)+' '+flag+' '+point(at+step,r);
  }
  let d='M'+point(a,1)+arc(1,false);
  if(inner)d+=(full?'ZM':'L')+point(a+delta,inner)+arc(inner,true);
  else if(!full)d+='L'+f(x)+' '+f(y);
  return d+'Z';
}
function regular(n,w,h,warn){
  const k=n.polygonCount;
  if(!Number.isInteger(k)||k<3||k>2048){warn('invalid-polygon');return 'M0 0'}
  const pts=Array.from({length:k},(_,i)=>[w*(1+Math.sin(i*2*Math.PI/k))/2,h*(1-Math.cos(i*2*Math.PI/k))/2]);
  const xy=p=>p.map(f).join(' ');
  const radius=Math.max(0,finite(n.cornerRadius));
  if(!radius)return 'M'+pts.map(xy).join('L')+'Z';
  return pts.map(([x,y],i)=>{
    const towards=([a,b])=>{
      const dx=a-x,dy=b-y,len=Math.hypot(dx,dy);
      return [dx/len,dy/len,len];
    };
    const [ux,uy,l]=towards(pts[(i+k-1)%k]),[vx,vy,r]=towards(pts[(i+1)%k]);
    const tan=Math.tan(Math.acos(clamp(ux*vx+uy*vy,-1,1))/2);
    const distance=Math.min(radius/tan,l/2,r/2),rad=f(distance*tan);
    return (i?'L':'M')+xy([x+distance*ux,y+distance*uy])+'A'+rad+' '+rad+' 0 0 1 '+xy([x+distance*vx,y+distance*vy]);
  }).join('')+'Z';
}
export function penOutline(n,w,h,warn=()=>{}){
  if(!(w>0&&h>0))return {...n,type:'path',geometry:'M0 0',viewBox:[0,0,1,1]};
  const geometry=n.type==='ellipse'?ring(n,w,h):regular(n,w,h,warn);
  return {...n,type:'path',geometry,viewBox:[0,0,w,h],fillRule:'evenodd'};
}
