import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('.',import.meta.url));
const env={USER:process.env.USER,LOGNAME:process.env.USER,HOME:process.env.HOME,PATH:process.env.HOME+'/.local/bin:/opt/homebrew/bin:/bin:/usr/bin'};
const run=(bin,args)=>promisify(execFile)(bin,args,{cwd,env,timeout:8500,maxBuffer:64000});
const checks={
 codex:async()=>/using ChatGPT/.test(Object.values(await run('codex',['login','status'])).join(' ')),
 claude:async()=>{const a=JSON.parse((await run('claude',['auth','status','--json'])).stdout);return a.authMethod==='claude.ai'&&a.apiProvider==='firstParty'&&a.subscriptionType==='max'&&a.loggedIn},
 google:async()=>{await run('agy',['login','--status']);return true}
};
let last=0;
http.createServer(async(req,res)=>{
 const op=req.url.slice(1);
 if(req.method!=='POST'||req.headers.host!=='127.0.0.1:4751'||req.headers.origin!=='http://127.0.0.1:4747'||req.headers['x-fil-agent']!=='native'||req.headers['sec-fetch-site']!=='same-origin'){res.writeHead(403);return res.end()}
 res.setHeader('content-type','application/json');
 try{
 if(op==='status'){const states=await Promise.all(Object.entries(checks).map(async([k,check])=>[k,await check().catch(()=>false)]));return res.end(JSON.stringify(Object.fromEntries(states)))}
 if(!Object.hasOwn(checks,op)||Date.now()-last<2000)throw Error();
 last=Date.now();
 await run('/usr/bin/open',[cwd+op+'.command']);
 res.end('{"opened":true}')
 }catch{res.writeHead(400);res.end('{}')}
}).listen(4751,'127.0.0.1');
