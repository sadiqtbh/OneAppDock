'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');
const { Server } = require('proxy-chain');

const SERVICES = {
  "Gmail": "https://mail.google.com/",
  "Yahoo": "https://mail.yahoo.com/",
  "Proton Mail": "https://mail.proton.me/",
  "Facebook": "https://www.facebook.com/",
  "Instagram": "https://www.instagram.com/",
  "X": "https://x.com/",
  "LinkedIn": "https://www.linkedin.com/",
  "Android Messages": "https://messages.google.com/web/",
  "AOL": "https://mail.aol.com/",
  "iCloud": "https://www.icloud.com/mail/",
  "ChatGPT": "https://chatgpt.com/",
  "Claude AI": "https://claude.ai/",
  "Discord": "https://discord.com/app",
  "Duolingo": "https://www.duolingo.com/",
  "Evernote": "https://www.evernote.com/client/web",
  "Google": "https://mail.google.com/",
  "Microsoft": "https://outlook.live.com/mail/",
  "Microsoft Teams": "https://teams.microsoft.com/",
  "Notion": "https://www.notion.so/",
  "Outlook": "https://outlook.live.com/mail/",
  "Pinterest": "https://www.pinterest.com/",
  "Reddit": "https://www.reddit.com/",
  "Slack": "https://app.slack.com/",
  "Snapchat": "https://web.snapchat.com/",
  "Telegram": "https://web.telegram.org/",
  "TikTok": "https://www.tiktok.com/",
  "Trello": "https://trello.com/",
  "WeChat": "https://web.wechat.com/",
  "WhatsApp": "https://web.whatsapp.com/",
  "YouTube": "https://www.youtube.com/",
  "Zoom": "https://app.zoom.us/wc/",
  "Custom website": ""
};
const COMPANIONS = Object.freeze({
  Gmail:{primary:'Gmail',secondary:'Calendar',url:'https://calendar.google.com/'},
  Google:{primary:'Gmail',secondary:'Calendar',url:'https://calendar.google.com/'},
  Outlook:{primary:'Mail',secondary:'Calendar',url:'https://outlook.live.com/calendar/'},
  Microsoft:{primary:'Mail',secondary:'Calendar',url:'https://outlook.live.com/calendar/'},
  Instagram:{primary:'Instagram',secondary:'Threads',url:'https://www.threads.com/'},
  YouTube:{primary:'YouTube',secondary:'Music',url:'https://music.youtube.com/'},
  Reddit:{primary:'Reddit',secondary:'Chat',url:'https://chat.reddit.com/'},
  iCloud:{primary:'Mail',secondary:'Calendar',url:'https://www.icloud.com/calendar/'},
  'Proton Mail':{primary:'Mail',secondary:'Calendar',url:'https://calendar.proton.me/'},
  Facebook:{primary:'Facebook',secondary:'Messenger',url:'https://www.messenger.com/'},
  Notion:{primary:'Notion',secondary:'Notion Calendar',url:'https://calendar.notion.so/'}
});
const DEFAULT_PREFS = {theme:'system',layout:'left',colorful:false,startup:'Off',notifications:true,sound:false,downloadAsk:true,onboarded:false,shortcuts:false,keyboard:false,accelerator:'Alt+E',closeToTray:false};
const emptyProxy = () => ({enabled:false,protocol:'HTTP',host:'',port:'8080',auth:false,username:'',encryptedPassword:''});
function validateWebsiteUrl(value){if(typeof value!=='string'||value.length>4096)throw new Error('Enter a valid website URL.');let url;try{url=new URL(value.trim());}catch{throw new Error('Enter the full website URL, starting with https://.');}if(!['http:','https:'].includes(url.protocol)||!url.hostname||url.username||url.password)throw new Error('Use an HTTP or HTTPS website URL without embedded credentials.');return url.href;}
function validateName(name) { if (typeof name !== 'string' || !name.trim() || name.trim().length > 48) throw new Error('Enter an account name of 1â€“48 characters.'); return name.trim(); }
function validateProxy(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid proxy settings.');
  const result = {enabled:!!input.enabled,protocol:input.protocol,host:String(input.host||'').trim(),port:String(input.port||''),auth:!!input.auth,username:String(input.username||'').trim()};
  if (!['HTTP','HTTPS','SOCKS5'].includes(result.protocol)) throw new Error('Choose HTTP, HTTPS, or SOCKS5.');
  if (result.host.length > 253 || result.username.length > 512 || (input.password && String(input.password).length > 4096)) throw new Error('Proxy values are too long.');
  if (result.enabled) {
    const hostname = result.host.replace(/^\[|\]$/g,'');
    if (!hostname || (!net.isIP(hostname) && !/^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)*[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(hostname))) throw new Error('Enter a valid proxy host or IP address, without a URL or path.');
    if (!/^\d+$/.test(result.port) || +result.port < 1 || +result.port > 65535) throw new Error('Enter a port from 1 to 65535.');
    if (result.auth && !result.username) throw new Error('Enter the proxy username.');
  }
  return result;
}
function upstreamUrl(p,password) {
  const scheme = {HTTP:'http',HTTPS:'https',SOCKS5:'socks5h'}[p.protocol];
  const hostname=p.host.replace(/^\[|\]$/g,'');
  return `${scheme}://${p.auth?encodeURIComponent(p.username)+':'+encodeURIComponent(password)+'@':''}${net.isIP(hostname)===6?'['+hostname+']':hostname}:${Number(p.port)}`;
}
class Store {
  constructor(directory,secure) {this.directory=directory;this.file=path.join(directory,'accounts.json');this.secure=secure;this.state={version:1,accounts:[],security:null,prefs:{...DEFAULT_PREFS}};
    fs.mkdirSync(directory,{recursive:true});
    if(fs.existsSync(this.file)){const data=JSON.parse(fs.readFileSync(this.file,'utf8'));if(!Array.isArray(data.accounts))throw new Error('Account data is invalid. Your saved file was preserved.');this.state={version:1,accounts:data.accounts,security:data.security||null,completedSetupToken:data.completedSetupToken||null,prefs:{...DEFAULT_PREFS,...data.prefs}};}
  }
  save(){const temp=this.file+'.tmp';fs.writeFileSync(temp,JSON.stringify(this.state,null,2),{mode:0o600});fs.renameSync(temp,this.file);}
  find(id){const a=this.state.accounts.find(a=>a.id===id);if(!a)throw new Error('Account not found.');return a;}
  publicState(){return {accounts:this.state.accounts.map(a=>({...a,proxy:{...a.proxy,encryptedPassword:undefined,hasPassword:!!a.proxy.encryptedPassword}})),prefs:{...this.state.prefs,passcode:!!this.state.security}};}
  verifyPasscode(code){if(!this.state.security)return true;if(typeof code!=='string'||code.length>256)return false;const {salt,hash}=this.state.security;const actual=crypto.scryptSync(code,salt,32);const expected=Buffer.from(hash,'hex');return expected.length===actual.length&&crypto.timingSafeEqual(actual,expected);}
  setPasscode(code,enabled){if(typeof code!=='string'||code.length<6||code.length>256)throw new Error('Use 6â€“256 characters.');if(this.state.security&&!this.verifyPasscode(code))throw new Error('Incorrect passcode.');if(enabled){const salt=crypto.randomBytes(24).toString('hex');this.state.security={salt,hash:crypto.scryptSync(code,salt,32).toString('hex')};}else this.state.security=null;this.save();}
  add(service,name,options={}){if(!Object.hasOwn(SERVICES,service))throw new Error('Unknown app.');const a={id:crypto.randomUUID(),service,name:validateName(name),proxy:emptyProxy()};if(service==='Custom website')a.url=validateWebsiteUrl(options.url);if(options.iconData){a.iconData=options.iconData;a.iconSource='custom';}this.state.accounts.push(a);this.save();return a;}
  password(proxy){if(!proxy.encryptedPassword)return '';if(!this.secure.isEncryptionAvailable())throw new Error('OS credential encryption is unavailable.');try{return this.secure.decryptString(Buffer.from(proxy.encryptedPassword,'base64'));}catch{throw new Error('Re-enter this proxy password on this device account.');}}
  prepareProxy(id,input){const a=this.find(id),p=validateProxy(input);const password=typeof input.password==='string'&&input.password.length?input.password:this.password(a.proxy);
    if(p.enabled&&p.auth&&!password)throw new Error('Enter the proxy password.');
    if(p.auth&&password){if(!this.secure.isEncryptionAvailable())throw new Error('OS credential encryption is unavailable. Password was not saved.');p.encryptedPassword=this.secure.encryptString(password).toString('base64');}else p.encryptedPassword='';
    return p;
  }
  updatePrefs(input){const p={...this.state.prefs};for(const [k,v] of Object.entries(input)){if(!(k in DEFAULT_PREFS))continue;if(typeof v!==typeof DEFAULT_PREFS[k])throw new Error('Invalid preference.');p[k]=v;}
    if(!['system','light','dark'].includes(p.theme)||!['top','left'].includes(p.layout)||!['Off','Tray','Window'].includes(p.startup))throw new Error('Invalid preference.');if(p.accelerator.length>100||! /^(?:(?:Control|Alt|Shift|Command|Cmd|CommandOrControl)\+){1,3}(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Space|Enter|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/i.test(p.accelerator))throw new Error('Use Ctrl, Alt, or Cmd with a letter, number, or function key.');this.state.prefs=p;this.save();return p;
  }
}
class ProxyRouter {
  constructor(getSession,decrypt){this.getSession=getSession;this.decrypt=decrypt;this.entries=new Map();this.locks=new Map();}
  exclusive(id,fn){const previous=this.locks.get(id)||Promise.resolve();const result=previous.catch(()=>{}).then(fn);const settled=result.catch(()=>{});this.locks.set(id,settled);settled.finally(()=>{if(this.locks.get(id)===settled)this.locks.delete(id);});return result;}
  ensure(a){return this.exclusive(a.id,async()=>{if(!this.entries.has(a.id))await this.applyInternal(a.id,a.proxy);return this.getSession(a.id);});}
  apply(id,p){return this.exclusive(id,()=>this.applyInternal(id,p));}
  async applyInternal(id,p){const ses=this.getSession(id),old=this.entries.get(id);await ses.setProxy({mode:'fixed_servers',proxyRules:'http://127.0.0.1:9',proxyBypassRules:'<-loopback>'});await ses.closeAllConnections();
    if(old?.server)await old.server.close(true);this.entries.delete(id);
    if(!p.enabled){await ses.setProxy({mode:'direct'});this.entries.set(id,{direct:true});return;}
    const username=crypto.randomBytes(18).toString('hex'),password=crypto.randomBytes(24).toString('hex');
    const upstream=upstreamUrl(p,this.decrypt(p));
    const server=new Server({host:'127.0.0.1',port:0,verbose:false,prepareRequestFunction:({username:u,password:v})=>({requestAuthentication:u!==username||v!==password,upstreamProxyUrl:upstream})});
    // No direct fallback is installed. Errors remain on the configured proxy route.
    server.on('requestFailed',()=>{});
    try{await server.listen();this.entries.set(id,{server,username,password,port:server.port});await ses.setProxy({mode:'fixed_servers',proxyRules:`http://127.0.0.1:${server.port}`,proxyBypassRules:'<-loopback>'});}catch(e){await server.close(true).catch(()=>{});this.entries.delete(id);throw new Error('Could not start this accountâ€™s proxy connection.');}
  }
  credentials(host,port){if(!['127.0.0.1','localhost'].includes(host))return null;return [...this.entries.values()].find(e=>e.port===Number(port));}
  async remove(id){await this.exclusive(id,async()=>{const e=this.entries.get(id);if(e?.server)await e.server.close(true);this.entries.delete(id);});}
  async close(){for(const id of this.entries.keys())await this.remove(id);}
}
module.exports={COMPANIONS,SERVICES,DEFAULT_PREFS,emptyProxy,validateName,validateWebsiteUrl,validateProxy,upstreamUrl,Store,ProxyRouter};
