'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const invoke=(channel,...args)=>ipcRenderer.invoke(channel,...args).then(r=>{if(!r.ok)throw new Error(r.error);return r.data;});
contextBridge.exposeInMainWorld('desktop',Object.freeze({
 clearAllData:()=>invoke('data:reset'),getState:()=>invoke('state:get'),completeSetup:()=>invoke('setup:complete'),setPasscode:(code,enabled)=>invoke('security:set',code,enabled),unlock:code=>invoke('security:unlock',code),addAccount:(service,name,setupProxy=false,options={})=>invoke('account:add',service,name,setupProxy,options),renameAccount:(id,name,options={})=>invoke('account:rename',id,name,options),removeAccount:id=>invoke('account:remove',id),reorderAccounts:ids=>invoke('account:reorder',ids),
 saveProxy:(id,config)=>invoke('proxy:save',id,config),testProxy:(id,config)=>invoke('proxy:test',id,config),setPreferences:changes=>invoke('prefs:set',changes),
 showAccount:(id,bounds,secondaryBounds,options={})=>invoke('view:show',id,bounds,secondaryBounds,options),hideAccount:()=>invoke('view:hide'),setBounds:bounds=>invoke('view:bounds',bounds),navigate:(action,secondary=false)=>invoke('view:navigate',action,secondary),
 windowsAction:action=>invoke('windows:action',action),getDownloads:()=>invoke('downloads:get'),openDownload:id=>invoke('downloads:open',id),notify:()=>invoke('notification:show'),saveFeedback:text=>invoke('feedback:save',text),
 onLaunch:fn=>{ipcRenderer.on('account:launch',(_,id)=>fn(id));},
 onView:fn=>{const handler=(_,value)=>fn(value);ipcRenderer.on('view:state',handler);return()=>ipcRenderer.removeListener('view:state',handler);},
 onDownloads:fn=>{const handler=()=>fn();ipcRenderer.on('downloads:changed',handler);return()=>ipcRenderer.removeListener('downloads:changed',handler);}
}));
