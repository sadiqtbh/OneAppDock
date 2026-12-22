from pathlib import Path
import json
r=Path.cwd()
p=r/'src/main.cjs';s=p.read_text(encoding='utf-8-sig');s=s.replace("ICON=path.join(ROOT,'assets','app.ico')","ICON=app.isPackaged?path.join(process.resourcesPath,'app.ico'):path.join(ROOT,'assets','app.ico')")
s=s.replace("const instance=app.requestSingleInstanceLock();","const {finishReset,markReset}=require('./reset-data.cjs');\nconst instance=app.requestSingleInstanceLock();\nif(instance)finishReset(app.getPath('userData'));" )
s=s.replace(" handle('state:get',state);",''' handle('state:get',state);
 handle('data:reset',async()=>{
  const result=await dialog.showMessageBox(mainWindow,{type:'warning',title:'Clear all OneAppDock data',message:'Remove all accounts and app data?',detail:'This permanently removes saved sign-ins, cookies, proxies, passwords, preferences, and cached data. OneAppDock will restart at Welcome. Downloaded files outside the app remain on your computer.',buttons:['Cancel','Clear all data'],defaultId:0,cancelId:0,noLink:true});
  if(result.response!==1)return false;
  hideViews();for(const id of [...views.keys()])destroyAccountView(id);
  for(const ses of sessions.values()){await ses.closeAllConnections();}
  await router.close();
  store.state.prefs.shortcuts=false;syncShortcuts();globalShortcut.unregisterAll();
  if(!TEST_MODE)app.setLoginItemSettings({openAtLogin:false,path:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath});
  markReset(app.getPath('userData'));quitting=true;
  setTimeout(()=>{app.relaunch({args:process.argv.slice(1).filter(x=>x!=='--hidden'&&!x.startsWith('--account='))});app.exit(0);},100);
  return true;
 });''');p.write_text(s,encoding='utf-8')
(r/'src/reset-data.cjs').write_text('''"use strict";
const fs=require('node:fs'),path=require('node:path');
function locations(profile){const root=path.resolve(profile);if(root===path.parse(root).root||root.length<12)throw new Error('Unsafe app data directory.');return{root,marker:root+'.oneappdock-reset'};}
function markReset(profile){const {root,marker}=locations(profile);fs.writeFileSync(marker,JSON.stringify({profile:root}),{mode:0o600});}
function finishReset(profile){const {root,marker}=locations(profile);if(!fs.existsSync(marker))return false;const request=JSON.parse(fs.readFileSync(marker,'utf8'));if(request.profile!==root)throw new Error('Reset directory does not match this app profile.');if(fs.existsSync(root)){for(const entry of fs.readdirSync(root)){const target=path.resolve(root,entry);if(path.dirname(target)!==root)throw new Error('Invalid app data path.');fs.rmSync(target,{recursive:true,force:true,maxRetries:3,retryDelay:100});}}fs.unlinkSync(marker);return true;}
module.exports={markReset,finishReset};
''',encoding='utf-8')
p=r/'src/preload.cjs';s=p.read_text();s=s.replace("getState:()=>", "clearAllData:()=>invoke('data:reset'),getState:()=>");p.write_text(s)
p=r/'src/reference-ui.js';s=p.read_text(encoding='utf-8');s+='''
const settingsBeforeReset=settingsContent;
settingsContent=function(){return settingsBeforeReset()+(setting==='General'?`<section class="card pad" style="margin-top:24px"><h2>Clear all app data</h2><p>Remove all accounts, sign-ins, proxies, preferences, and cache, then restart at Welcome. Downloaded files are kept.</p><button class="danger" data-act="clear-all-data">${ico('trash')} Clear all app data</button></section>`:'');};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="clear-all-data"]');if(!b)return;b.disabled=true;try{const reset=await window.desktop.clearAllData();if(reset)toast('Clearing app data and restarting…');}catch(error){toast(error.message)}finally{b.disabled=false;}});
''';p.write_text(s,encoding='utf-8')
for f in ['package.json','package-lock.json']:
 p=r/f;d=json.loads(p.read_text());d['version']='1.3.1'
 if f=='package.json':d['build']['extraResources']=[{'from':'assets/app.ico','to':'app.ico'}]
 else:d['packages']['']['version']='1.3.1'
 p.write_text(json.dumps(d,indent=2))
p=r/'tests/packaged-check.cjs';s=p.read_text().replace("'1.3.0'","'1.3.1'");p.write_text(s)
