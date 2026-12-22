'use strict';
const {app,BrowserWindow,WebContentsView,session,ipcMain,safeStorage,nativeTheme,dialog,shell,Notification,Menu,Tray,globalShortcut,net:electronNet}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const net=require('node:net');
const {pathToFileURL}=require('node:url');
const {SERVICES,COMPANIONS,Store,ProxyRouter,validateName,validateWebsiteUrl}=require('./core.cjs');
const {normalizeIcon,fetchWebsiteIcon}=require('./site-icons.cjs');
const IS_MAC=process.platform==='darwin',IS_WIN=process.platform==='win32',IS_LINUX=process.platform==='linux';
const ROOT=path.join(__dirname,'..'),ICON_ICO=app.isPackaged?path.join(process.resourcesPath,'app.ico'):path.join(ROOT,'assets','app.ico'),ICON_PNG=app.isPackaged?path.join(process.resourcesPath,'icon.png'):path.join(ROOT,'assets','icon.png'),ICON=IS_WIN?ICON_ICO:ICON_PNG;
const TEST_MODE=!app.isPackaged&&process.env.ONEAPPDOCK_TEST_MODE==='1';
const requestedProfile=app.commandLine.getSwitchValue('user-data-dir');
if(requestedProfile&&path.isAbsolute(requestedProfile))app.setPath('userData',requestedProfile);
else if(TEST_MODE&&process.env.ONEAPPDOCK_TEST_PROFILE)app.setPath('userData',process.env.ONEAPPDOCK_TEST_PROFILE);
else app.setPath('userData',path.join(app.getPath('appData'),'OneAppDock Desktop'));
const PRODUCT_NAME="OneAppDock";
app.setName(PRODUCT_NAME);
function setupToken(){try{return fs.readFileSync(path.join(process.resourcesPath,'setup-token.txt'),'utf8').trim();}catch{return 'release-'+app.getVersion();}}
app.commandLine.appendSwitch('disable-quic');
const BROWSER_UA=IS_MAC?`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`:IS_LINUX?`Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`:`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;
const INDEX=pathToFileURL(path.join(__dirname,'index.html')).href;
let mainWindow,store,router,tray,quitting=false,active=null,viewGeneration=0,locked=false,unlockAfter=0;
const views=new Map(),sessions=new Map(),popupAccounts=new Map(),downloads=new Map();
const websiteFor=a=>a.service==='Custom website'?validateWebsiteUrl(a.url):SERVICES[a.service];
async function refreshAccountIcon(a){
 if(a.service!=='Custom website'||a.proxyPending||a.iconSource==='custom')return;
 const originalURL=a.url;
 try{const ses=await router.ensure(a),icon=await fetchWebsiteIcon(ses,a.url,(host,port)=>router.credentials(host,port));if(icon&&store.state.accounts.includes(a)&&a.url===originalURL&&a.iconSource!=='custom'){a.iconData=icon.data;a.iconSource='website';a.iconOrigin=icon.source;store.save();}}catch{}
}
const {finishReset,markReset}=require('./reset-data.cjs');
const instance=app.requestSingleInstanceLock();
if(instance)finishReset(app.getPath('userData'));
if(!instance)app.quit();
app.on('second-instance',(_event,argv)=>{const id=argv.find(a=>a.startsWith('--account='))?.slice(10);if(id&&!locked)emit('account:launch',id);mainWindow?.show();mainWindow?.restore();mainWindow?.focus();});
app.on('login',(event,webContents,details,authInfo,callback)=>{
 if(!authInfo.isProxy)return;
 const credentials=router?.credentials(authInfo.host,authInfo.port);
 event.preventDefault();if(credentials)callback(credentials.username,credentials.password);else callback();
});
function emit(channel,value){if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send(channel,value);}
function panes(entry){return entry?[entry,entry.secondary].filter(Boolean):[];}
function webState(id,extra={},secondary=false){const e=views.get(id),v=secondary?e?.secondary:e;if(!v||v.view.webContents.isDestroyed())return;const wc=v.view.webContents;if(Object.hasOwn(extra,'error'))v.error=extra.error;emit('view:state',{id,secondary,url:wc.getURL(),title:wc.getTitle(),loading:wc.isLoading(),error:v.error||null,canBack:wc.navigationHistory.canGoBack(),canForward:wc.navigationHistory.canGoForward(),...extra});}
function configureContents(wc,accountId){
 wc.setUserAgent(BROWSER_UA);
 const a=store?.state?.accounts?.find(acc=>acc.id===accountId);
 if(a?.proxy?.enabled){
  wc.setWebRTCIPHandlingPolicy('disable_non_proxied_udp');
 }else{
  wc.setWebRTCIPHandlingPolicy('default');
 }
 wc.setWindowOpenHandler(({url})=>{
  if(!/^https?:\/\//i.test(url))return {action:'deny'};
  return {action:'allow',overrideBrowserWindowOptions:{parent:mainWindow,width:1000,height:760,autoHideMenuBar:true,icon:ICON,webPreferences:{session:wc.session,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false}}};
 });
 wc.on('will-navigate',(e,url)=>{if(!/^https?:\/\//i.test(url))e.preventDefault();});
 wc.on('will-redirect',(e,url)=>{if(!/^https?:\/\//i.test(url))e.preventDefault();});
 wc.on('will-attach-webview',e=>e.preventDefault());
 wc.on('did-create-window',popup=>{popupAccounts.set(popup.id,{popup,accountId});configureContents(popup.webContents,accountId);popup.on('closed',()=>popupAccounts.delete(popup.id));});
}
function getSession(id){if(sessions.has(id))return sessions.get(id);const ses=session.fromPartition(id.startsWith('test-')?id:'persist:account-'+id,{cache:true});ses.setUserAgent(BROWSER_UA);sessions.set(id,ses);
 const grants=new Set();
 ses.setDevicePermissionHandler(()=>true);
 ses.setPermissionCheckHandler((wc,permission,origin)=>{
  if(permission==='notifications')return !!store?.state.prefs.notifications;
  const isMedia=['media','microphone','camera','audio-capture'].includes(permission);
  if(isMedia){
   if(origin.includes('whatsapp.com')||origin.includes('messenger.com')||grants.has(origin+'|media')||grants.has(origin+'|microphone'))return true;
  }
  return grants.has(origin+'|'+permission);
 });
 ses.setPermissionRequestHandler(async(wc,permission,callback,details)=>{
  if(permission==='notifications'){callback(!!store?.state.prefs.notifications);return;}
  const isMedia=['media','microphone','camera','audio-capture'].includes(permission);
  const origin=details.requestingUrl?new URL(details.requestingUrl).origin:'This site';
  if(isMedia&&(origin.includes('whatsapp.com')||origin.includes('messenger.com')||grants.has(origin+'|media')||grants.has(origin+'|microphone'))){
   grants.add(origin+'|media');grants.add(origin+'|microphone');grants.add(origin+'|camera');grants.add(origin+'|audio-capture');callback(true);return;
  }
  if(!isMedia&&!['fullscreen','clipboard-sanitized-write','clipboard-read'].includes(permission)){callback(false);return;}
  if(permission==='fullscreen'){callback(true);return;}
  const {response}=await dialog.showMessageBox(mainWindow,{type:'question',title:'Site permission',message:`Allow ${origin} to use ${isMedia?'your microphone or camera':'the clipboard'}?`,buttons:['Deny','Allow'],defaultId:1,cancelId:0});
  const allowed=response===1;
  if(allowed){
   grants.add(origin+'|'+permission);
   if(isMedia){grants.add(origin+'|media');grants.add(origin+'|microphone');grants.add(origin+'|camera');grants.add(origin+'|audio-capture');}
  }
  callback(allowed);
 });
 ses.on('will-download',(_event,item)=>{const id=crypto.randomUUID();const record={id,name:item.getFilename(),received:0,total:item.getTotalBytes(),state:'progressing',path:''};downloads.set(id,record);item.setSaveDialogOptions({title:'Save download',defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))});item.on('updated',()=>{record.received=item.getReceivedBytes();record.total=item.getTotalBytes();emit('downloads:changed');});item.once('done',(_e,state)=>{record.state=state;record.path=state==='completed'?item.getSavePath():'';emit('downloads:changed');});emit('downloads:changed');});
 return ses;
}
function hideViews(){viewGeneration++;for(const entry of views.values())for(const p of panes(entry))p.view.setVisible(false);active=null;}
function cleanBounds(input){if(!input||!['x','y','width','height'].every(k=>Number.isFinite(input[k])))throw new Error('Invalid content position.');const [w,h]=mainWindow.getContentSize();const topMin=IS_LINUX?0:36;const x=Math.max(0,Math.min(w,Math.round(input.x))),y=Math.max(topMin,Math.min(h,Math.round(input.y)));return{x,y,width:Math.max(0,Math.min(w-x,Math.round(input.width))),height:Math.max(0,Math.min(h-y,Math.round(input.height)))};}
function createPane(id,ses,secondary=false){
 const view=new WebContentsView({webPreferences:{session:ses,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,backgroundThrottling:false}});
 const pane={view,lastUsed:Date.now(),loaded:false,error:null};
 mainWindow.contentView.addChildView(view);view.setVisible(false);configureContents(view.webContents,id);
 view.webContents.on('focus',()=>{if(mainWindow&&!mainWindow.isDestroyed()){if(mainWindow.isMinimized())mainWindow.restore();if(!mainWindow.isVisible())mainWindow.show();}});
 view.webContents.on('did-start-loading',()=>webState(id,{error:null},secondary));
 for(const event of ['did-stop-loading','did-navigate','did-navigate-in-page','page-title-updated'])view.webContents.on(event,()=>webState(id,{},secondary));
 view.webContents.on('did-fail-load',(_e,code,description,url,isMainFrame)=>{if(isMainFrame&&code!==-3)webState(id,{error:'This page could not load. Check this account’s connection and try Reload.',loading:false},secondary);});
 view.webContents.on('render-process-gone',()=>{view.setVisible(false);pane.loaded=false;webState(id,{error:'The page stopped. Select this account again to reopen it.',loading:false},secondary);});
 return pane;
}
async function showAccount(id,bounds,secondaryBounds,options={}){
 const a=store.find(id);if(a.proxyPending)throw new Error('Set up this account’s proxy before opening its website.');
 const primaryRect=cleanBounds(bounds),pair=COMPANIONS[a.service],secondRect=pair&&secondaryBounds?cleanBounds(secondaryBounds):null;
 const cached=views.get(id),mode=secondRect?'split':options.secondary===true&&pair?'secondary':'primary';
 if(active===id&&cached?.displayMode===mode){cached.view.setBounds(primaryRect);if(cached.secondary&&mode!=='primary')cached.secondary.view.setBounds(secondRect||primaryRect);cached.lastUsed=Date.now();return;}
 const generation=++viewGeneration;for(const entry of views.values())for(const p of panes(entry))p.view.setVisible(false);active=null;
 const ses=await router.ensure(a);if(generation!==viewGeneration)return;
 let entry=views.get(id);if(!entry){entry=createPane(id,ses);views.set(id,entry);}
 const secondaryOnly=!!pair&&options.secondary===true&&!secondRect;active=id;entry.displayMode=mode;entry.lastUsed=Date.now();entry.view.setBounds(primaryRect);entry.view.setVisible(!secondaryOnly);
 if(!secondaryOnly&&!entry.loaded){entry.loaded=true;entry.view.webContents.loadURL(websiteFor(a)).catch(()=>{});}webState(id);
 if(secondRect||secondaryOnly){
  if(!entry.secondary)entry.secondary=createPane(id,ses,true);
  const p=entry.secondary;p.view.setBounds(secondRect||primaryRect);p.view.setVisible(true);
  if(!p.loaded){p.loaded=true;p.view.webContents.loadURL(pair.url).catch(()=>{});}webState(id,{},true);
 }
 const inactive=[...views.entries()].filter(([key])=>key!==id).sort((a,b)=>a[1].lastUsed-b[1].lastUsed);
 while([...views.values()].reduce((n,e)=>n+panes(e).length,0)>6&&inactive.length)destroyAccountView(inactive.shift()[0]);
}
function destroyAccountView(id){const entry=views.get(id);views.delete(id);for(const p of panes(entry)){if(!p.view.webContents.isDestroyed()){p.view.webContents.stop();mainWindow.contentView.removeChildView(p.view);p.view.webContents.close();}}for(const {popup,accountId}of popupAccounts.values())if(accountId===id)popup.close();if(active===id)active=null;}
function trusted(event){if(event.sender!==mainWindow?.webContents||event.senderFrame!==mainWindow.webContents.mainFrame||event.senderFrame.url!==INDEX)throw new Error('This request is not allowed.');}
function handle(channel,fn){ipcMain.handle(channel,async(event,...args)=>{try{trusted(event);if(locked&&!['state:get','security:unlock'].includes(channel))throw new Error('Unlock OneAppDock first.');return{ok:true,data:await fn(...args)};}catch(e){return{ok:false,error:e.message||'The operation could not be completed.'};}});}
function state(){if(locked)return{locked:true};return {...store.publicState(),setupRequired:!store.state.prefs.onboarded||store.state.completedSetupToken!==setupToken(),companions:COMPANIONS,launchAccount:process.argv.find(a=>a.startsWith('--account='))?.slice(10),version:app.getVersion(),platform:process.platform};}
function requestText(ses,url,timeout=15000){return new Promise((resolve,reject)=>{const request=electronNet.request({url,session:ses,method:'GET',useSessionCookies:false});let done=false;const timer=setTimeout(()=>{finish(new Error('Connection test timed out.'));request.abort();},timeout);function finish(error,result){if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(result);}request.on('login',(authInfo,callback)=>{const c=authInfo.isProxy?router.credentials(authInfo.host,authInfo.port):null;c?callback(c.username,c.password):callback();});request.on('error',error=>finish(error));request.on('response',response=>{let text='',size=0;response.on('data',chunk=>{size+=chunk.length;if(size>65536){finish(new Error('Unexpected connection-test response.'));request.abort();}else text+=chunk.toString('utf8');});response.on('error',error=>finish(error));response.on('end',()=>finish(null,{statusCode:response.statusCode,text}));});request.end();});}
function updateNativeTheme(){nativeTheme.themeSource=store.state.prefs.theme;if(IS_WIN&&mainWindow&&typeof mainWindow.setTitleBarOverlay==='function'){mainWindow.setTitleBarOverlay({color:nativeTheme.shouldUseDarkColors?'#21212b':'#eae9e7',symbolColor:nativeTheme.shouldUseDarkColors?'#eeeeff':'#20202d',height:36});}}
function configureShortcut(){if(TEST_MODE)return;globalShortcut.unregisterAll();if(store.state.prefs.keyboard&&!globalShortcut.register(store.state.prefs.accelerator,()=>{mainWindow?.show();mainWindow?.restore();mainWindow?.focus();}))throw new Error('This keyboard shortcut is already in use. Choose another combination.');}
function syncShortcuts(){if(TEST_MODE)return;if(IS_WIN){const folder=path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','OneAppDock Accounts');if(!store.state.prefs.shortcuts){if(fs.existsSync(folder))for(const f of fs.readdirSync(folder))if(/^OneAppDock-[0-9a-f-]{36}\.lnk$/.test(f))fs.unlinkSync(path.join(folder,f));return;}fs.mkdirSync(folder,{recursive:true});const owned=new Set(store.state.accounts.map(a=>'OneAppDock-'+a.id+'.lnk'));for(const f of fs.readdirSync(folder))if(/^OneAppDock-[0-9a-f-]{36}\.lnk$/.test(f)&&!owned.has(f))fs.unlinkSync(path.join(folder,f));for(const a of store.state.accounts){if(!shell.writeShortcutLink(path.join(folder,'OneAppDock-'+a.id+'.lnk'),{target:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath,args:'--account='+a.id,icon:ICON,iconIndex:0,description:a.name+' — OneAppDock',appUserModelId:'com.oneappdock.desktop.new'}))throw new Error('Windows could not create account shortcuts.');}}else if(IS_LINUX){const folder=path.join(app.getPath('home'),'.local','share','applications');if(!store.state.prefs.shortcuts){if(fs.existsSync(folder))for(const f of fs.readdirSync(folder))if(/^oneappdock-[0-9a-f-]{36}\.desktop$/.test(f))fs.unlinkSync(path.join(folder,f));return;}fs.mkdirSync(folder,{recursive:true});const owned=new Set(store.state.accounts.map(a=>'oneappdock-'+a.id+'.desktop'));for(const f of fs.readdirSync(folder))if(/^oneappdock-[0-9a-f-]{36}\.desktop$/.test(f)&&!owned.has(f))fs.unlinkSync(path.join(folder,f));const execPath=process.env.APPIMAGE||process.execPath;for(const a of store.state.accounts){const entry=`[Desktop Entry]\nType=Application\nName=${a.name} — OneAppDock\nComment=Launch ${a.name} in OneAppDock\nExec="${execPath}" --account=${a.id}\nIcon=oneappdock\nTerminal=false\nCategories=Network;Chat;\n`;fs.writeFileSync(path.join(folder,'oneappdock-'+a.id+'.desktop'),entry,'utf8');}}}
function setupIPC(){
 handle('state:get',state);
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
 });
 handle('setup:complete',()=>{store.state.prefs.onboarded=true;store.state.completedSetupToken=setupToken();store.save();return state();});
 handle('security:set',(code,enabled)=>{store.setPasscode(code,enabled===true);return state();});
 handle('security:unlock',code=>{if(Date.now()<unlockAfter)throw new Error('Please wait before trying again.');if(!store.verifyPasscode(code)){unlockAfter=Date.now()+1500;throw new Error('Incorrect passcode.');}locked=false;return state();});
 handle('account:add',async(service,name,setupProxy=false,options={})=>{const iconData=options.iconData?normalizeIcon(options.iconData):'';const a=store.add(service,name,{url:options.url,iconData});if(setupProxy===true){a.proxyPending=true;a.proxy.enabled=true;store.save();}await refreshAccountIcon(a);syncShortcuts();return state();});
 handle('account:rename',async(id,name,options={})=>{const a=store.find(id),newName=validateName(name),url=a.service==='Custom website'?validateWebsiteUrl(options.url??a.url):null,iconData=Object.hasOwn(options,'iconData')?(options.iconData?normalizeIcon(options.iconData):''):null;if(url&&a.url!==url){destroyAccountView(id);a.url=url;if(a.iconSource!=='custom'){delete a.iconData;delete a.iconSource;}}a.name=newName;if(iconData!==null){a.iconData=iconData;a.iconSource=iconData?'custom':'';delete a.iconOrigin;}store.save();await refreshAccountIcon(a);syncShortcuts();return state();});
 handle('account:reorder',ids=>{if(!Array.isArray(ids)||ids.length!==store.state.accounts.length||new Set(ids).size!==ids.length||ids.some(id=>!store.state.accounts.some(a=>a.id===id)))throw new Error('Invalid account order.');store.state.accounts=ids.map(id=>store.find(id));store.save();syncShortcuts();return state();});
 handle('account:remove',async id=>{store.find(id);destroyAccountView(id);const ses=getSession(id);await ses.setProxy({mode:'fixed_servers',proxyRules:'http://127.0.0.1:9',proxyBypassRules:'<-loopback>'});await ses.closeAllConnections();await router.remove(id);await ses.clearStorageData();await ses.clearCache();store.state.accounts=store.state.accounts.filter(a=>a.id!==id);store.save();syncShortcuts();return state();});
 handle('proxy:save',async(id,input)=>{const a=store.find(id),previous=a.proxy,p=store.prepareProxy(id,input),pending=a.proxyPending;destroyAccountView(id);try{await router.apply(id,p);a.proxy=p;a.proxyPending=false;store.save();}catch(e){a.proxy=previous;a.proxyPending=pending;if(!pending)await router.apply(id,previous).catch(()=>{});throw e;}await refreshAccountIcon(a);return state();});
 handle('proxy:test',async(id,input)=>{store.find(id);const p=store.prepareProxy(id,input),testId='test-'+crypto.randomUUID(),ses=getSession(testId);const started=Date.now();try{await router.apply(testId,p);const response=await requestText(ses,'https://api.ipify.org?format=json');if(response.statusCode!==200)throw new Error('The connection test returned an error.');const result=JSON.parse(response.text);if(!net.isIP(result.ip))throw new Error('The connection test returned an invalid IP address.');return{ip:result.ip,milliseconds:Date.now()-started,proxied:p.enabled};}catch(e){throw new Error('Connection failed. Check the proxy host, port, credentials, and internet connection. No direct fallback was used.');}finally{await ses.closeAllConnections();await router.remove(testId);await ses.clearStorageData();sessions.delete(testId);}});
 handle('prefs:set',changes=>{const old={...store.state.prefs};try{store.updatePrefs(changes);configureShortcut();syncShortcuts();}catch(e){store.state.prefs=old;store.save();configureShortcut();throw e;}updateNativeTheme();if(!TEST_MODE&&Object.hasOwn(changes,'startup'))app.setLoginItemSettings({openAtLogin:changes.startup!=='Off',path:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath,args:changes.startup==='Tray'?['--hidden']:[]});return state();});
 handle('view:show',showAccount);handle('view:hide',hideViews);handle('view:bounds',bounds=>{if(active&&views.has(active))views.get(active).view.setBounds(cleanBounds(bounds));});
 handle('view:navigate',(action,secondary=false)=>{const entry=views.get(active),wc=(secondary===true?entry?.secondary:entry)?.view.webContents;if(!wc)return;const a=store.find(active);if(action==='back'&&wc.navigationHistory.canGoBack())wc.navigationHistory.goBack();else if(action==='forward'&&wc.navigationHistory.canGoForward())wc.navigationHistory.goForward();else if(action==='reload')wc.reload();else if(action==='home')wc.loadURL(secondary===true?COMPANIONS[a.service]?.url:websiteFor(a)).catch(()=>{});});
 handle('windows:action',async action=>{if(action==='Website'){await shell.openExternal('https://www.oneappdock.com/');return 'Download and update website opened in your browser.';}if(action==='Icons8'){await shell.openExternal('https://icons8.com/');return 'Icons8 opened in your browser.';}if(action==='Pin to Start'||action==='Desktop shortcut'){if(IS_WIN){const folder=action==='Pin to Start'?path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs'):app.getPath('desktop');fs.mkdirSync(folder,{recursive:true});const ok=shell.writeShortcutLink(path.join(folder,'OneAppDock.lnk'),{target:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath,icon:ICON,iconIndex:0,description:PRODUCT_NAME,appUserModelId:'com.oneappdock.desktop.new'});if(!ok)throw new Error('Could not create the shortcut.');return action==='Pin to Start'?'OneAppDock was added to your Start menu.':'Desktop shortcut created.';}else if(IS_LINUX){const dir=action==='Pin to Start'?path.join(app.getPath('home'),'.local','share','applications'):app.getPath('desktop');fs.mkdirSync(dir,{recursive:true});const execPath=process.env.APPIMAGE||process.execPath;const entry=`[Desktop Entry]\nType=Application\nName=OneAppDock\nComment=Multiple accounts, multiple proxies, zero hassle.\nExec="${execPath}"\nIcon=oneappdock\nTerminal=false\nCategories=Network;Chat;Office;\n`;fs.writeFileSync(path.join(dir,'oneappdock.desktop'),entry,{mode:0o755});return action==='Pin to Start'?'OneAppDock added to your application menu.':'Desktop launcher created.';}else if(IS_MAC){return 'Drag OneAppDock to Applications or your Dock.';}}if(action==='Pin to taskbar'){if(IS_MAC)return 'Right-click OneAppDock in your Mac Dock and choose Options > Keep in Dock.';if(IS_LINUX)return 'Right-click OneAppDock in your application dock/panel and choose "Add to Favorites" or "Pin".';return 'Right-click OneAppDock in the Windows taskbar and choose “Pin to taskbar”.';}if(action==='Open settings'){if(IS_MAC){await shell.openExternal('x-apple.systempreferences:');return 'macOS System Settings opened.';}else if(IS_LINUX){await shell.openExternal('x-scheme-handler/mailto').catch(()=>{});return 'System default application settings opened.';}else{await shell.openExternal('ms-settings:defaultapps');return 'Windows default-app settings opened.';}}throw new Error('Unknown action.');});
 handle('downloads:get',()=>[...downloads.values()].map(({path,...d})=>d));handle('downloads:open',async id=>{const d=downloads.get(id);if(!d?.path||d.state!=='completed')throw new Error('Download is not complete.');shell.showItemInFolder(d.path);});
 handle('notification:show',()=>{
  if(!store.state.prefs.notifications)throw new Error('Notifications are turned off.');
  if(!Notification.isSupported())throw new Error('Desktop notifications are not supported on this system.');
  const notif=new Notification({title:'OneAppDock',body:'Your accounts are ready in one workspace.',icon:ICON,silent:!store.state.prefs.sound});
  notif.on('click',()=>{if(mainWindow&&!mainWindow.isDestroyed()){if(mainWindow.isMinimized())mainWindow.restore();if(!mainWindow.isVisible())mainWindow.show();mainWindow.focus();}});
  notif.show();
 });
 handle('feedback:save',async text=>{if(typeof text!=='string'||!text.trim()||text.length>2000)throw new Error('Write up to 2,000 characters of feedback.');const {filePath}=await dialog.showSaveDialog(mainWindow,{title:'Save feedback',defaultPath:'OneAppDock-feedback.txt',filters:[{name:'Text',extensions:['txt']}]});if(filePath)fs.writeFileSync(filePath,text,'utf8');return !!filePath;});
}
function createWindow(){
  const winOpts={width:1360,height:950,minWidth:880,minHeight:640,title:PRODUCT_NAME,icon:ICON,show:false,backgroundColor:'#f7f7fa',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}};
  if(IS_WIN){winOpts.titleBarStyle='hidden';winOpts.titleBarOverlay={color:nativeTheme.shouldUseDarkColors?'#21212b':'#eae9e7',symbolColor:nativeTheme.shouldUseDarkColors?'#eeeeff':'#20202d',height:36};}
  else if(IS_MAC){winOpts.titleBarStyle='hiddenInset';winOpts.trafficLightPosition={x:16,y:16};}
  else{winOpts.frame=true;}
  mainWindow=new BrowserWindow(winOpts);
  if(IS_MAC){
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:PRODUCT_NAME,submenu:[{role:'about'},{type:'separator'},{role:'services'},{type:'separator'},{role:'hide'},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit'}]},
      {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
      {label:'View',submenu:[{role:'reload'},{role:'forceReload'},{role:'toggleDevTools'},{type:'separator'},{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{type:'separator'},{role:'togglefullscreen'}]},
      {label:'Window',submenu:[{role:'minimize'},{role:'zoom'},{type:'separator'},{role:'front'},{type:'separator'},{role:'close'}]}
    ]));
  }else{
    Menu.setApplicationMenu(null);
  }
  mainWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  mainWindow.webContents.on('will-navigate',(e,url)=>{if(url!==INDEX)e.preventDefault();});
  mainWindow.webContents.on('will-attach-webview',e=>e.preventDefault());
  mainWindow.loadFile(path.join(__dirname,'index.html'));
  mainWindow.once('ready-to-show',()=>{updateNativeTheme();if(state().setupRequired||!process.argv.includes('--hidden'))mainWindow.show();});
  mainWindow.on('close',e=>{if(!quitting&&store.state.prefs.closeToTray){e.preventDefault();mainWindow.hide();}});
  mainWindow.on('closed',()=>{for(const entry of views.values())for(const v of panes(entry))if(!v.view.webContents.isDestroyed())v.view.webContents.close();views.clear();mainWindow=null;if(!IS_MAC)app.quit();});
  if(!TEST_MODE){
    tray=new Tray(ICON);
    tray.setToolTip('OneAppDock');
    tray.setContextMenu(Menu.buildFromTemplate([
      {label:'Open OneAppDock',click:()=>{mainWindow?.show();mainWindow?.focus();}},
      {label:'Quit',click:()=>{quitting=true;app.quit();}}
    ]));
    tray.on('double-click',()=>mainWindow?.show());
  }
}
if(instance)app.whenReady().then(()=>{
  if(IS_WIN&&!process.windowsStore)app.setAppUserModelId('com.oneappdock.desktop.new');
  store=new Store(app.getPath('userData'),safeStorage);
  locked=!!store.state.security;
  router=new ProxyRouter(getSession,p=>store.password(p));
  setupIPC();
  createWindow();
  configureShortcut();
  nativeTheme.on('updated',updateNativeTheme);
  if(TEST_MODE)global.__oneappdock={require,store,router,getSession,views,requestText,getWindow:()=>mainWindow};
}).catch(error=>{dialog.showErrorBox('OneAppDock could not start',error.message);app.quit();});
app.on('activate',()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();}else if(BrowserWindow.getAllWindows().length===0){createWindow();}});
app.on('before-quit',()=>{quitting=true;globalShortcut.unregisterAll();router?.close().catch(()=>{});});
app.on('window-all-closed',()=>{if(!IS_MAC)app.quit();});
