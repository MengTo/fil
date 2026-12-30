import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';

const root=fs.realpathSync('macos/build/Fil.app/Contents/Resources/Runtime');
const temp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'bundle-')));
const listener=net.createServer().listen(0,'127.0.0.1');
await once(listener,'listening');
const port=listener.address().port;
await new Promise(resolve=>listener.close(resolve));
const origin='http://127.0.0.1:'+port;
const proc=spawn('/usr/bin/sandbox-exec',['-D','PRIVATE='+os.homedir(),'-D','RUNTIME='+root,'-D','DATA='+temp,'-D','CACHE='+temp,'-f',root+'/Runtime.sb',root+'/runtime/bin/node',root+'/App/server/start.js'],{
  cwd:temp,env:{PATH:'/usr/bin:/bin',HOME:temp,FIL_DATA:temp,FIL_BUNDLED:'1',FIL_OFFLINE:'1',PORT:String(port)},stdio:'inherit'
});
const closed=once(proc,'exit');
try{
  const req=(url,body,kind='application/json')=>fetch(origin+url,{method:body?'POST':'GET',headers:{origin,'content-type':kind},body,redirect:'error',signal:AbortSignal.timeout(10000)});
  for(let i=0;i<120;i++){
    assert.equal(proc.exitCode,null);
    if(await req('/').catch(()=>false))break;
    await wait(250);
  }
  assert.equal(await (await req('/')).text(),fs.readFileSync(root+'/App/dist/index.html','utf8'));
  assert.equal((await (await req('/.well-known/oauth-authorization-server')).json()).issuer,origin);
  assert.equal((await req('/mcp',JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'}))).status,401);
  const auth=await (await req('/auth/v1/local','{}')).json();
  const headers={origin,'content-type':'application/json',authorization:'Bearer '+auth.access_token,apikey:'local'};
  const studio=(params)=>fetch(origin+'/api/studio',{method:'POST',headers,body:JSON.stringify({action:'filChatTools',...params})});
  assert.equal((await req('/api/studio',JSON.stringify({action:'filChatTools'}))).status,401);
  const catalog=await (await studio({})).json();
  const full=await (await studio({billing:'api'})).json();
  assert.ok(full.tools.length>=64);
  assert.ok(catalog.tools.length>=53);
  assert.ok(catalog.tools.some(t=>t.name==='get_canvas'));
  for(const name of ['generate','edit_image','split_gear','turn_into_skill']) {
    assert.ok(full.tools.some(t=>t.name===name));
    assert.ok(!catalog.tools.some(t=>t.name===name));
  }
  const rows=await (await fetch(origin+'/rest/v1/memberships?select=workspace_id',{headers})).json();
  const workspaceId=rows[0].workspace_id;
  assert.equal((await studio({name:'list_canvases',arguments:{}})).status,403);
  const run=async(name,args)=>(await studio({workspaceId,name,arguments:args})).json();
  for(const [name,args] of [['generate',{}],['split_gear',{}],['edit_video',{max_cents:1}]]) {
    const blocked=await run(name,args);
    assert.equal(blocked.ok,false);
    assert.match(blocked.text,/No charge/);
  }
  console.log('PASS subscription catalog and paid dispatch guards');
  const created=await run('create_canvas',{name:'Native chat fixture'});
  assert.equal(created.ok,true);
  const id=created.text.match(/[0-9a-f-]{36}/)?.[0];
  assert.ok(id);
  assert.match((await run('list_canvases',{})).text,/Native chat fixture/);
  assert.equal((await run('get_canvas',{canvas_id:id})).ok,true);
  assert.notEqual((await run('unknown_action',{})).ok,true);
  console.log('PASS authenticated chat catalog, workspace guard and create/read cycle');
  const input={version:'2.28',children:[{id:'sample',type:'frame',width:200,height:100,children:[{id:'greeting',type:'text',content:'Hello sample',fontSize:15}]}]};
  const pen=await req('/api/pen-import',JSON.stringify(input),'application/octet-stream');
  assert.equal(pen.status,200);
  assert.match((await pen.json()).pages[0].data,/Hello sample/);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 85 55"><circle cx="20" cy="20" r="8"/></svg>';
  const pdf=await req('/api/vector-pdf',JSON.stringify({width:85,height:55,svg}));
  assert.equal(pdf.status,200);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  console.log('PASS isolated app runtime, OAuth metadata, MCP authentication boundary, Pen import and vector PDF');
} finally {
  proc.kill();
  const timer=setTimeout(()=>proc.kill('SIGKILL'),5000);
  await closed;
  clearTimeout(timer);
  fs.rmSync(temp,{recursive:true,force:true});
}
