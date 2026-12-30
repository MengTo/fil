// Offline conversion of an explicitly staged document. Measurement packages
// are private data beside the tool, never a path supplied in the .pen file.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {convert} from './convert.mjs';

const root=path.join(import.meta.dirname,'calibrated');
const sha=b=>createHash('sha256').update(b).digest('hex');
function localFile(file,limit){
  const s=fs.lstatSync(file);
  if(!s.isFile()||s.nlink!==1||s.size>limit||fs.realpathSync(file)!==file)
    throw Error('Unsafe or oversized local calibration');
}

export function convertMeasured(source,out,width=0,include=false,base=root){
  if (!/\.pen$/i.test(source) || fs.statSync(source).size>32*1024*1024)
    throw Error('Expected .pen up to 32 MiB');
  const hash=sha(fs.readFileSync(source));
  const file=path.join(base,hash+'.json');
  if(!fs.existsSync(file))return convert(source,out,width,include);
  localFile(file,32*1024*1024);
  const {layout,pictures}=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!layout||layout.sourceSHA256!==hash||!Array.isArray(layout.rows)||!Array.isArray(pictures))
    throw Error('Invalid Pen measurements');
  const map=new Map();
  if(include===true)for(const [url,name] of pictures){
    if(typeof url!=='string'||typeof name!=='string'||!/^[a-f0-9]{64}\.(png|jpeg|webp)$/.test(name))
      throw Error('Invalid local image reference');
    const src=path.join(base,'images',name);
    localFile(src,32e6);
    if(sha(fs.readFileSync(src))!==name.slice(0,64))throw Error('Local image changed');
    map.set(url,{sha:name.slice(0,64),file:src});
  }
  return convert(source,out,width,include===true?map:false,layout);
}
