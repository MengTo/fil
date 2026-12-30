// A document can refer to sidecars, but does not confer access to them.
// Web imports only use bytes explicitly picked by the user. CLI imports can
// opt in to regular files beneath the source directory. No remote requests.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {unpackPages} from './document.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const formats={image:/\.(?:jpe?g|png|webp)$/i,library:/\.pen$/i,shader:/\.glsl$/i};
export function localName(input){
 if(typeof input!=='string'||input.length>1600||/[\u0000-\u001f:\\?#]/.test(input)||input.startsWith('/'))return;
 const segments=input.split('/').filter(s=>s!=='.');
 if(!segments.length||segments.some(s=>!s||s.startsWith('.')||s.startsWith('~')))return;
 return segments.join('/');
}
// A resource outside the document's own directory is a selection request,
// never a file path for the host. In the browser the selected file travels
// under an opaque key. Remote resources always require an explicit choice.
function companion(kind,input,selectedOnly) {
 const name=localName(input);
 if(name&&formats[kind].test(name))return {path:name,kind};
 if(!selectedOnly||typeof input!=='string'||input.length>8192)return;
 const link=digest(input);
 const alias=ext=>'linked-'+link+'.'+ext;
 const rest=input.replace(/^(?:\.\.\/)+/,'');
 if(rest!==input&&localName(rest)===rest&&formats[kind].test(rest)&&input.length<=1600)
   return {path:alias(rest.split('.').at(-1).toLowerCase()),kind,relative:input,link};
 if(kind==='image'&&/^https:\/\//i.test(input)){
   try{
     const u=new URL(input);
     if(u.username||u.password||u.pathname==='/')return;
     // Keep query strings, fragments and credentials out of all reports.
     const remote=u.hostname+'/'+u.pathname.split('/').filter(Boolean).at(-1).slice(0,100);
     return {path:alias('png'),kind,remote,link};
   }catch{}
 }
}
function imageType(b){
 if(b.toString('hex',0,8)==='89504e470d0a1a0a')return 'png';
 if(b.toString('hex',0,3)==='ffd8ff')return 'jpeg';
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';
}
export function sidecars(root,attached,local=false){
 const required=new Map(),loaded=new Map(),pictures={};
 let total=0;
 function lookup(kind,input){
   const resource=companion(kind,input,attached instanceof Map&&!root);
   if(!resource)return;
   const name=resource.path;
   if(loaded.has(name))return loaded.get(name);
   if(!required.has(name))required.set(name,resource);
   if(required.size+loaded.size>4096)throw Error('Too many linked resources');
   const max=kind==='shader'?256*1024:32*1024*1024;
   let b=attached?.get(name);
   if(!b&&root&&local){
     const f=path.resolve(root,name);
     try{
       if(root===path.parse(root).root||!f.startsWith(root+path.sep)||fs.realpathSync(f)!==f)return;
       const s=fs.lstatSync(f);
       if(!s.isFile()||s.nlink!==1||s.size>max)return;
       b=fs.readFileSync(f);
     }catch{return}
   }
   if(!Buffer.isBuffer(b)||b.length>max)return;
   if(kind==='image'&&!imageType(b))return;
   if((total+=b.length)>96*1024*1024)throw Error('Attachments exceed 96 MiB');
   required.delete(name);
   loaded.set(name,b);
   return b;
 }
 function picture(url){
   let b;
   if(typeof url==='string'&&url.length<44e6&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(url)){
      b=Buffer.from(url.slice(url.indexOf(',')+1),'base64');
      if(!imageType(b)||b.length>32*1024*1024)return;
      if((total+=b.length)>96*1024*1024)throw Error('Embedded pictures exceed 96 MiB');
   }else if(attached)b=lookup('image',url);
   if(!b)return;
   const key=digest(b),uri='data:image/'+imageType(b)+';base64,'+b.toString('base64');
   if(!attached)return uri;
   pictures[key]=uri;
   return 'facet:pen-picture/'+key;
 }
 function shader(url){
   const bytes=lookup('shader',url);
   // Only pre-implemented, audited equivalents. Never run imported source.
   if(bytes&&digest(bytes)===process.env.FIL_GLASS_SHADER_SHA256)return 'glass-planes';
 }
 return {lookup,picture,shader,required,pictures,loaded};
}

// Qualify IDs and tokens from one explicitly selected library. The Pen
// document format specifies that imports are not transitive.
export function attachLibraries(doc,source,warn){
 const roots=[];
 let imports=0;
 for(const [alias,url] of Object.entries(doc.imports||{})){
   if(++imports>64)throw Error('Too many libraries');
   if(!/^[\p{L}\d_.-]{1,100}$/u.test(alias)){warn('external-library');continue}
   const file=source.lookup('library',url);
   if(!file){warn('external-library');continue}
   const library=JSON.parse(file),prefix=alias+':';
   if(library.imports&&Object.keys(library.imports).length)warn('nested-library');
   const base=path.posix.dirname(localName(url)||url);
   const token=v=>typeof v==='string'&&v.startsWith('$')?'$'+prefix+v.slice(1):v;
   const label=v=>prefix+v;
   const route=id=>id.split('/').map(label).join('/');
   function qualify(v,k='',d=0){
     if(d>160)throw Error('Library nesting too deep');
     if(v===null||typeof v!=='object'){
       if(typeof v!=='string')return v;
       if(k==='id'||k==='ref')return label(v);
       if(k==='url'){
         if(base==='.'||(!localName(v)&&!v.startsWith('../')))return v;
         const target=path.posix.join(base,v);
         return localName(target)||target.startsWith('../')?target:v;
       }
       return ['content','name','href','geometry','icon','type'].includes(k)?v:token(v);
     }
     if(Array.isArray(v))return v.map(x=>qualify(x,k,d+1));
     return Object.fromEntries(Object.entries(v).map(([field,x])=>[
       k==='descendants'?route(field):field,qualify(x,field,d+1)]));
   }
   const libraryRoots=unpackPages(library,warn).roots;
   for(const n of libraryRoots)roots.push(qualify(n));
   doc.variables??={};
   for(const [name,value] of Object.entries(library.variables||{})){
     if(Object.hasOwn(doc.variables,label(name)))throw Error('Ambiguous library variable');
     doc.variables[label(name)]=qualify(value);
   }
   doc.themes={...library.themes,...doc.themes};
 }
 return roots;
}
