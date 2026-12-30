import {outlineType} from './curvetext.mjs';
import {calibrate} from './srgb.mjs';
import PDFDocument from 'pdfkit';
import draw from 'svg-to-pdfkit';
export async function vectorPdf(svg,width,height){
 svg=outlineType(svg);
 if(typeof svg!=='string'|| ![width,height].every(x=>Number.isFinite(x)&&x>0&&x<=5080) || /(?:href|url\s*\(|<!|<\?|<\/?(?!svg\b|g\b|path\b|rect\b|circle\b|polygon\b|polyline\b|line\b|ellipse\b)[a-z])/i.test(svg))throw Error('Only self-contained vector shapes supported');
 const w=width*72/25.4,h=height*72/25.4;
 const pdf=new PDFDocument({size:[w,h],margin:0}),chunks=[];
 calibrate(pdf);
 const denied=()=>{throw Error('Unsupported SVG')};
 const done=new Promise((resolve,reject)=>{pdf.on('data',d=>chunks.push(d));pdf.on('end',()=>resolve(Buffer.concat(chunks)));pdf.on('error',reject)});
 // Supplying only width and height leaves the SVG's original pixel
 // viewport in force. Fit the outer viewport to the chosen physical page,
 // retaining deliberate alignment and preserving nested SVG coordinates.
 const outer=/^\s*<svg\b[^>]*>/i.exec(svg)?.[0]||'';
 const ratio=/\spreserveAspectRatio\s*=\s*["']\s*(none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max)(?:\s+(?:meet|slice))?)\s*["']/.exec(outer)?.[1];
 draw(pdf,svg,0,0,{width:w,height:h,preserveAspectRatio:ratio||'xMidYMid meet',
     imageCallback:denied,documentCallback:denied,warningCallback:denied});
 pdf.end();return done;
}
