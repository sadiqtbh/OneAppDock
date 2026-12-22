delete process.env.ELECTRON_RUN_AS_NODE;
const {_electron}=require(process.env.ONEAPPDOCK_PLAYWRIGHT_PATH||'playwright');
const path=require('path'),fs=require('fs'),assert=require('assert');const root=path.resolve(__dirname,'..');
(async()=>{const app=await _electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron.exe'),args:[root],env:{...process.env,ONEAPPDOCK_TEST_MODE:'1',ONEAPPDOCK_TEST_PROFILE:path.join(require('os').tmpdir(),'oad-live-'+Date.now())}});try{
 const p=await app.firstWindow();await p.waitForFunction(()=>!!window.appReady);await p.evaluate(()=>window.appReady);const results=[];
 for(const service of ['iCloud','Proton Mail','Facebook','Notion']){
  const id=await p.evaluate(async service=>{sync(await window.desktop.addAccount(service,service));selected=accounts.at(-1).id;paneModes[selected]='split';step=4;render();return selected},service);
  await p.waitForTimeout(12000);
  const result=await app.evaluate(async(_e,id)=>{const s=global.__oneappdock,entry=s.views.get(id);const results=[];for(const [label,pane]of [['primary',entry],['secondary',entry?.secondary]]){if(!pane){results.push({label,missing:true});continue;}const wc=pane.view.webContents;results.push({label,url:wc.getURL(),title:wc.getTitle(),error:pane.error,body:(await wc.executeJavaScript('document.body.innerText').catch(()=>'' )).slice(0,180)});s.require('fs').writeFileSync(s.require('path').join(s.require('electron').app.getAppPath(),'test-results',id+'-'+label+'.png'),(await wc.capturePage()).toPNG());}return results},id);
  results.push({service,panes:result});console.log(JSON.stringify({service,panes:result}));
 }
 fs.writeFileSync(path.join(root,'test-results/paired-live-results.json'),JSON.stringify(results,null,2));
 assert(results.every(r=>r.panes.length===2&&r.panes.every(p=>p.url.startsWith('https://')&&!p.missing)));
 console.log('PASS: all four official service pairs opened. Provider login availability is recorded separately; no sign-in was attempted.');
}finally{await app.close()}})().catch(e=>{console.error(e);process.exit(1)});
