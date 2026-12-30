import {unpackPages} from "./document.mjs";
import {calibrate} from "./srgb.mjs";
import { bounds,penOutline } from "./geometry.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { pipeline } from "node:stream/promises";

// For flat path artwork only. Avoid treating CSS pixels as physical units.
export async function proof(source, dir, width, bleed = 0) {
  const raw = fs.readFileSync(source);
  const doc = JSON.parse(raw);
  const report = JSON.parse(fs.readFileSync(path.join(dir, "report.json")));
  if (
    report.sourceSHA256 !== createHash("sha256").update(raw).digest("hex") ||
    !Number.isFinite(bleed) ||
    bleed < 0 ||
    !Number.isFinite(width) ||
    width <= 0
  )
    throw Error("Check source or dimensions");
  if (!width || !report.frames.every((f) => f.svg))
    throw Error("Only fixed vector pages with physical dimensions");
  const roots=unpackPages(doc).roots;
  if(roots.length!==report.frames.length)throw Error('Page count changed');
  function check(v){
    if(v.enabled===false)return;
    if(!['frame','rectangle','polygon','ellipse','path'].includes(v.type)||
       ![v.width,v.height].every(value=>Number.isFinite(value)&&value>=0)||
       (v.opacity!=null&&v.opacity!==1)||v.stroke||v.effect||v.flipX||v.flipY||
       (v.fill&&!/^#[\da-f]{6}$/i.test(v.fill.color||v.fill)))
      throw Error('Proof requires opaque, fixed RGB vector artwork');
    if(v.type==='polygon'&&(!Number.isInteger(v.polygonCount)||v.polygonCount<3||v.polygonCount>2048))
      throw Error('Invalid polygon');
    for(const c of v.children||[])check(c);
  }
  for(const [i,n] of roots.entries()){
    if(!/^\d+$/.test(report.frames[i].id)||!n.width||!n.height)throw Error('Invalid proof frame');
    if(bleed&&(!/^#[\da-f]{6}$/i.test(n.fill)||n.type!=='frame'||n.cornerRadius))
      throw Error('Bleed requires a solid rectangular background');
    check(n);
  }
  for (const [i, n] of roots.entries()) {
    const w = (width * 72) / 25.4,
      h = (w * n.height) / n.width;
    const pad = (bleed * 72) / 25.4;
    if (Math.max(w, h) + 2 * pad > 14400) throw Error("Exceeds PDF size limit");
    const pdf = new PDFDocument({
      size: [w + pad * 2, h + pad * 2],
      margin: 0,
      info: { Title: "Vector proof — RGB" },
    });
    calibrate(pdf,pad);
    const output = path.join(dir, report.frames[i].id + "-RGB.pdf");
    // A previous proof must stay intact if the exclusive open fails.
    const fd = fs.openSync(output,"wx",0o600);
    const done = pipeline(
      pdf,
      fs.createWriteStream(output,{fd,autoClose:true}),
    );
    function draw(v, root = false) {
      if (v.enabled === false) return;
      if(v.type==='ellipse'||v.type==='polygon')
        v=penOutline(v,v.width,v.height);
      pdf.save();
      if (!root) pdf.translate(v.x || 0, v.y || 0);
      if (v.rotation) pdf.rotate(-v.rotation);
      if (v.fill) {
        const c = v.fill.color || v.fill;
        if (!/^#[\da-f]{6}$/i.test(c) || (v.opacity != null && v.opacity !== 1))
          throw Error("Proof requires opaque RGB");
        if (v.type === "path") {
          const [x, y, a, b] = bounds(v);
          pdf.scale(v.width / a, v.height / b).translate(-x, -y);
          pdf
            .path(v.geometry)
            .fill(c, v.fillRule === "evenodd" ? "even-odd" : "non-zero");
        } else
          pdf.roundedRect(0, 0, v.width, v.height, v.cornerRadius || 0).fill(c);
      }
      for (const child of v.children || []) draw(child);
      pdf.restore();
    }
    try {
      if (pad) {
        pdf.page.dictionary.data.TrimBox = [pad, pad, pad + w, pad + h];
        pdf.page.dictionary.data.BleedBox = [0, 0, w + pad * 2, h + pad * 2];
        pdf.rect(0, 0, w + 2 * pad, h + 2 * pad).fill(n.fill);
        pdf.translate(pad, pad);
      }
      pdf.scale(w / n.width);
      draw(n, true);
      pdf.end();
      await done;
    } catch (e) {
      pdf.destroy();
      await done.catch(() => {});
      fs.rmSync(output, { force: true });
      throw e;
    }
  }
}
