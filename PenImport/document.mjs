// Read JSON only. No evaluation of scripts, browser nodes or imported URLs.
export const localRoot=Symbol('localRoot');
export const component = Symbol('component');
export const themeTokens = Symbol('themeTokens');
export const sources = Symbol('sources');
const page = Symbol('page');
const own=(o,k)=>o&&Object.hasOwn(o,k);
export function unpackPages(doc,warn=()=>{}){
 if(!doc||typeof doc!=='object'||!Array.isArray(doc.children))throw Error('Missing document children');
 const roots=[],info=[];
 let serial=0;
 function validate(n,depth=0){
   if(depth>100||++serial>100000||!n||typeof n!=='object'||Array.isArray(n))throw Error('Invalid Pen tree or depth');
   if(n.id==null)n.id='generated-'+serial;
   if(typeof n.id!=='string'||!n.id||n.id.length>384||own(Object.prototype,n.id))throw Error('Invalid layer id');
   if(n.children!=null&&!Array.isArray(n.children))throw Error('Invalid children');
   for(const c of n.children||[])validate(c,depth+1);
 }
 for(const p of doc.children){
  validate(p);
  if(p.type!=='page'){roots.push(p);continue}
  const group={id:p.id,name:String(p.name||p.id),count:p.children?.length||0};
  info.push(group);
  if(!group.count)warn('empty-page');
  for(const n of p.children||[]){
   n[page]=group;
   roots.push(n);
  }
 }
 if(!roots.length)throw Error('No Pen frames');
 return {roots,info};
}
export function parentPage(n){return n[page]}

const fallback={number:0,boolean:false,color:'#000000',string:''};
function selected(values,env,type){
 if(!Array.isArray(values))return values;
 for(let i=values.length-1;i>=0;i--){
  const def=values[i];
  if(def&&Object.entries(def.theme||{}).every(([k,v])=>env[k]===v))return def.value;
 }
 return fallback[type];
}
export function tokenTable(doc){
 const defaults=Object.fromEntries(Object.entries(doc.themes||{}).map(([k,v])=>[k,v?.[0]]));
 const vars=doc.variables||{};
 function value(key,env,seen=new Set()){
   if(!own(vars,key)&&own(vars,'color-'+key))key='color-'+key;
   if(!own(vars,key))return;
   if(seen.has(key)||seen.size>80)throw Error('Circular variable');
   seen.add(key);
   const v=selected(vars[key].value,env,vars[key].type);
   return typeof v==='string'&&v.startsWith('$')?value(v.slice(1),env,seen):v;
 }
 const table=new Map(Object.keys(vars).map(k=>[k,value(k,defaults)]));
 return {defaults,value,table};
}
function choice(set,axes={}){
 const rules=Object.fromEntries(Object.entries(set.reusable||{}).map(([key,v])=>[key,v?.[0]]));
 const desired={...rules,...axes};
 function first(n){
   if(n.reusable&&n.reusable!==true){
    return Object.entries(n.reusable).every(([k,v])=>desired[k]===v)?n:null;
   }
   for(const c of n.children||[]){const candidate=first(c);if(candidate)return candidate}
 }
 for(const c of set.children||[]){const candidate=first(c);if(candidate)return candidate}
}
const literal=new Set(['type','id','name','content','url','href','geometry','ref','metadata','icon','iconFontName','slot','reusable','theme','variant']);
const paints=new Set(['fill','stroke','color']);
export function expandDocument(doc,byId,warn,libraries=[]){
 const tokens=tokenTable(doc);
 const mains=new Map(),refs=new Set();
 let expanded=0;
 function properties(obj,env,depth=0,k=''){
   if(depth>85)throw Error('Property nesting too deep');
   if(typeof obj==='string'&&obj.startsWith('$')&&!literal.has(k)){
     const token=obj.slice(1);
     const v=tokens.value(token,env);
     if(v===undefined){warn('unresolved-variable');return undefined}
     if(paints.has(k)&&typeof v==='string'&&v.startsWith('#'))return obj;
     if(['opacity','innerRadius'].includes(k)&&typeof v==='number')return v/100;
     return v;
   }
   if(!obj||typeof obj!=='object')return obj;
   if(Array.isArray(obj))return obj.map(v=>properties(v,env,depth+1,k));
   const entries=[];
   for(const [key,v] of Object.entries(obj)){
     if(key==='descendants'||key==='children')continue;
     entries.push([key,literal.has(key)?v:properties(v,env,depth+1,key)]);
   }
   return Object.fromEntries(entries);
 }
 function visit(raw,env,changes={},stack=[],depth=0,local=false){
   if(depth>100||++expanded>160000)throw Error('Cyclic or excessive references');
   const change=own(changes,raw.id)?changes[raw.id]:null;
   let src=change?.type?{...change,id:change.id||raw.id}:{...raw,...change};
   let inherited=changes,refKey;
   if(src.type==='ref'){
     let master=byId.get(src.ref);
     if(master?.type==='variants')master=choice(master,src.variant);
     if(!master){
       warn('missing-reference');
       return {type:'frame',id:src.id,name:src.name||'Unresolved component',width:src.width||0,height:src.height||0,layout:'none',children:[]};
     }
     if(stack.includes(master.id))throw Error('Cyclic component reference');
     stack=[...stack,master.id];refKey=master.id;refs.add(refKey);
     const overrides=new Map(Object.entries(raw.descendants||{}));
     const merge=(k,v)=>overrides.set(k,v?.type?v:{...overrides.get(k),...v});
     for(const [k,v]of Object.entries(src.descendants||{}))merge(k,v);
     for(const [k,v]of Object.entries(changes))if(k.startsWith(raw.id+'/'))merge(k.slice(raw.id.length+1),v);
     const ns=master.id.includes(':')?master.id.split(':')[0]+':':'';
     inherited=Object.fromEntries([...overrides].map(([key,v])=>[
       ns?key.split('/').map(k=>k.includes(':')?k:ns+k).join('/'):key,v]));
     src={...master,...src,id:raw.id,type:master.type,ref:master.ref,reusable:false};
     if(src.type==='ref'){
       src.descendants=inherited;
       return visit(src,env,{},stack,depth+1,true);
     }
   }
   const context=src.theme?{...env,...src.theme}:env;
   const node=properties(src,context);
   node[sources]=src;
   if(refKey)node[component]=refKey;
   if(stack.length<=1&&change?.type&&change.id&&change.id!==raw.id)node[localRoot]=true;
   if(raw[page])node[page]=raw[page];
   if(src.theme){
     const vars={};
     for(const [key] of tokens.table){
       const color=tokens.value(key,context);
       if(typeof color==='string'&&/^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(color))vars[key]=color;
     }
     node[themeTokens]=vars;
   }
   if(node.type==='variants'){node.type='frame';node.reusable=false;warn('variant-set-as-frames')}
   if(src.children){
     node.children=src.children.map(c=>visit(c,context,inherited,stack,depth+1,local||!!refKey));
     if(stack.length<=1&&refKey&&raw.children)for(const child of node.children)child[localRoot]=true;
   }
   if(!local)mains.set(raw.id,node);
   return node;
 }
 const roots=doc.children.map(n=>visit(n,tokens.defaults));
 const used=new Set([...refs].filter(k=>k.includes(':')).map(k=>k.split(':')[0]));
 const libraryRoots=libraries.filter(n=>used.has(n.id.split(':')[0])).map(n=>visit(n,tokens.defaults));
 return {roots,libraryRoots,mains,refs,defaults:tokens.table};
}
