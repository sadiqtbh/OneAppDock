delete process.env.ELECTRON_RUN_AS_NODE;
const {_electron}=require(process.env.ONEAPPDOCK_PLAYWRIGHT_PATH||'playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=path.join(require('os').tmpdir(),'oad-split-'+Date.now()),out=path.join(root,'test-results');
fs.mkdirSync(profile,{recursive:true});
// Simulate an existing installation which previously skipped Welcome.
fs.writeFileSync(path.join(profile,'accounts.json'),JSON.stringify({accounts:[],prefs:{onboarded:true,layout:'top'},completedSetupToken:'old-install'}));
const options={executablePath:path.join(root,'node_modules/electron/dist/electron.exe'),args:[root,'--hidden'],env:{...process.env,ONEAPPDOCK_TEST_MODE:'1',ONEAPPDOCK_TEST_PROFILE:profile}};
(async()=>{let app=await _electron.launch(options);try{
 let p=await app.firstWindow();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>!!window.appReady);await p.evaluate(()=>window.appReady);
 assert(await p.getByRole('button',{name:'Add your first app',exact:true}).isVisible());assert(await app.evaluate(()=>global.__oneappdock.getWindow().isVisible()));
 await p.screenshot({path:path.join(out,'120-welcome.png')});
 const ids=await p.evaluate(async()=>{for(const service of ['iCloud','Proton Mail','Facebook','Notion','iCloud'])await window.desktop.addAccount(service,service+' test '+Math.random().toString(36).slice(2,5));sync(await window.desktop.getState());return accounts.map(a=>a.id)});
 // Local deterministic web pages exercise real native web views, regardless of provider outages.
 await app.evaluate(async()=>{const {getSession,store,require}=global.__oneappdock;const {net}=require('electron');for(const a of store.state.accounts){const ses=getSession(a.id);await ses.protocol.handle('https',request=>new Response('<!doctype html><title>'+new URL(request.url).hostname+'</title><body style="font:18px Segoe UI;background:#fafafa;padding:32px"><h1>'+a.service+'</h1><p>'+new URL(request.url).hostname+new URL(request.url).pathname+'</p><p>Local integration fixture · '+a.name+'</p></body>',{headers:{'Content-Type':'text/html'}}));}});
 for(const id of ids.slice(0,4)){
  await p.evaluate(id=>{selected=id;paneModes[id]='split';step=4;render()},id);
  await p.waitForFunction(()=>document.querySelectorAll('.web-pane').length===2);
  await app.evaluate(async(_e,id)=>{const {views}=global.__oneappdock;for(let i=0;i<100&&!views.get(id)?.secondary;i++)await new Promise(r=>setTimeout(r,30));},id);
  const result=await app.evaluate(async(_e,id)=>{const {views,getSession}=global.__oneappdock;const v=views.get(id),a=v.view.webContents,b=v.secondary.view.webContents;await a.session.cookies.set({url:'https://fixture.example',name:'shared',value:id});return{same:a.session===b.session,visible:v.view.getVisible()&&v.secondary.view.getVisible(),first:v.view.getBounds(),second:v.secondary.view.getBounds(),other:(await getSession('test-unrelated').cookies.get({name:'shared'})).length,preload:b.getLastWebPreferences().preload,node:b.getLastWebPreferences().nodeIntegration};},id);
  assert(result.same&&result.visible);assert.equal(result.other,0);assert.equal(result.node,false);assert(!result.preload);assert(result.first.width>200&&result.second.width>200);assert(result.second.x>=result.first.x+result.first.width);
 }
 await p.evaluate(id=>{selected=id;paneModes[id]='split';step=4;render()},ids[0]);await p.waitForTimeout(250);
 for(const [width,height,layout,theme]of [[1360,900,'top','light'],[880,640,'top','dark'],[1280,840,'left','light']]){
  await app.evaluate((_e,s)=>global.__oneappdock.getWindow().setSize(...s),[width,height]);
  await p.evaluate(async({layout,theme})=>{prefs.layout=layout;prefs.theme=theme;await persist();render()},{layout,theme});await p.waitForTimeout(300);
  const g=await p.evaluate(()=>({w:innerWidth,h:innerHeight,rail:document.querySelector('.rail').getBoundingClientRect().toJSON(),main:document.querySelector('.workspace').getBoundingClientRect().toJSON(),panes:[...document.querySelectorAll('.web-surface')].map(e=>e.getBoundingClientRect().toJSON()),overflow:document.body.scrollWidth>innerWidth}));
  assert(!g.overflow);assert(g.main.bottom<=g.h+1);assert(g.main.height>450);assert(g.panes.every(r=>r.width>200&&r.height>370));if(layout==='top'){assert(g.rail.width>width-30);assert.equal(g.rail.height,64);assert(g.main.y>=g.rail.bottom)}
  const accountsBounds=await p.locator('.rail-accounts').boundingBox();assert(accountsBounds.width>45);assert(accountsBounds.height>45);assert(await p.locator('.rail-accounts [data-act="select"]').first().isVisible());
  await p.screenshot({path:path.join(out,`120-split-${layout}-${theme}-${width}.png`)});
 }
 await p.locator('#split-ratio').fill('65');await p.waitForTimeout(200);
 const widths=await app.evaluate((_e,id)=>{const e=global.__oneappdock.views.get(id);return[e.view.getBounds().width,e.secondary.view.getBounds().width]},ids[0]);assert(widths[0]>widths[1]);
 await p.getByRole('button',{name:'Account options',exact:true}).click();assert(await app.evaluate((_e,id)=>{const e=global.__oneappdock.views.get(id);return !e.view.getVisible()&&!e.secondary.view.getVisible()},ids[0]));
 await p.getByRole('menuitem',{name:'Proxy settings',exact:true}).click();assert(await p.locator('#proxy-form').isVisible());
 await p.evaluate(async()=>sync(await window.desktop.completeSetup()));assert.equal((await p.evaluate(()=>window.desktop.getState())).setupRequired,false);
 await app.close();app=await _electron.launch(options);p=await app.firstWindow();await p.waitForFunction(()=>!!window.appReady);await p.evaluate(()=>window.appReady);const state=await p.evaluate(()=>window.desktop.getState());assert.equal(state.setupRequired,false);assert.equal(state.accounts.length,5);assert.equal(await p.evaluate(()=>step),4);
 assert.deepEqual(errors,[]);console.log('PASS: installation Welcome migration, 4 service pairs in native views, shared session within account, account isolation, top/left geometry at 880–1360, adjustable panes, menus hide both views, setup completion persists without losing accounts.');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
