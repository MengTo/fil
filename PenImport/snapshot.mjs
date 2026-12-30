// Reuse a measured local Pen export only for a byte-for-byte match.
// The cache never travels inside an app, a DMG or a repository.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {importPen} from './convert.mjs';
export function localPen(bytes,attachments=new Map()) {
  const sha=createHash('sha256').update(bytes).digest('hex');
  const root=process.env.FIL_PEN_SNAPSHOTS || path.join(import.meta.dirname,'snapshots05');
  const file=path.join(root,sha+'.json.gz');
  if(!fs.existsSync(file))return importPen(bytes,attachments);
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.size>96*1024*1024)throw Error('Invalid Pen cache');
  const raw=gunzipSync(fs.readFileSync(file),{maxOutputLength:128*1024*1024});
  const result=JSON.parse(raw);
  if(result.report?.sourceSHA256!==sha || !Array.isArray(result.pages)
    || result.pages.length!==result.report?.frames?.length
    || result.pages.some(f=>!/^\d+\.(svg|html)$/.test(f.name)||typeof f.data!=='string'))
    throw Error('Mismatched Pen cache');
  for(const [key,data] of Object.entries(result.pictures||{})) {
    if(!/^data:image\/(?:png|webp|jpeg);base64,/.test(data)||
       createHash('sha256').update(Buffer.from(data.split(',')[1],'base64')).digest('hex')!==key)
       throw Error('Invalid Pen picture');
  }
  if(result.report?.warnings?.["missing-or-unsafe-image"]){
    // A formerly missing image can be supplied later, without touching the
    // immutable copy. Recompile rather than mixing old and new picture sets.
    if(attachments.size)return importPen(bytes,attachments);
    const r=importPen(bytes).report.resources;
    if(r?.length)result.report.resources=r;
  }
  return result;
}
