const test=require('node:test');const assert=require('node:assert/strict');const os=require('node:os');const path=require('node:path');const fs=require('node:fs');const crypto=require('node:crypto');
const {Store,validateProxy,upstreamUrl,COMPANIONS,SERVICES}=require('../src/core.cjs');
const key=crypto.randomBytes(32);const secure={isEncryptionAvailable:()=>true,encryptString:text=>{const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,cipher.update(text,'utf8'),cipher.final(),cipher.getAuthTag()]);},decryptString:data=>{const cipher=crypto.createDecipheriv('aes-256-gcm',key,data.subarray(0,12));cipher.setAuthTag(data.subarray(-16));return Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]).toString();}};
test('each account gets a unique ID and separate configuration',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oad-core-')),store=new Store(dir,secure);const a=store.add('Facebook','Personal'),b=store.add('Facebook','Work');assert.notEqual(a.id,b.id);a.proxy=store.prepareProxy(a.id,{enabled:true,protocol:'HTTP',host:'proxy.example',port:'8080',auth:true,username:'me',password:'secret!'});store.save();assert.equal(b.proxy.enabled,false);const disk=fs.readFileSync(store.file,'utf8');assert(!disk.includes('secret!'));assert(!JSON.stringify(store.publicState()).includes('secret!'));assert(!JSON.stringify(store.publicState()).includes('encryptedPassword'));assert.equal(store.password(a.proxy),'secret!');assert.equal(new Store(dir,secure).state.accounts.length,2);});
test('reject invalid hosts, ports, schemes and authentication',()=>{for(const host of ['','https://proxy.test','host/path','user@host','x y','host?x'])assert.throws(()=>validateProxy({enabled:true,protocol:'HTTP',host,port:'80'}));for(const port of ['0','65536','3.5','80x',''])assert.throws(()=>validateProxy({enabled:true,protocol:'HTTP',host:'localhost',port}));assert.throws(()=>validateProxy({enabled:true,protocol:'INVALID',host:'localhost',port:'80'}));assert.throws(()=>validateProxy({enabled:true,protocol:'HTTP',host:'localhost',port:'80',auth:true}));});
test('valid IPv6, password escaping and remote SOCKS DNS',()=>{const p=validateProxy({enabled:true,protocol:'SOCKS5',host:'::1',port:'1080',auth:true,username:'a@b'});assert.equal(upstreamUrl(p,'p:@/'),'socks5h://a%40b:p%3A%40%2F@[::1]:1080');});
test('encrypted credentials are retained when password field is blank',()=>{const store=new Store(fs.mkdtempSync(path.join(os.tmpdir(),'oad-core-')),secure),a=store.add('Gmail','Work');a.proxy=store.prepareProxy(a.id,{enabled:true,protocol:'HTTPS',host:'localhost',port:'443',auth:true,username:'u',password:'keep-me'});const changed=store.prepareProxy(a.id,{...a.proxy,port:'444',password:''});assert.equal(store.password(changed),'keep-me');});
test('does not store credentials if encryption is unavailable',()=>{const store=new Store(fs.mkdtempSync(path.join(os.tmpdir(),'oad-core-')),{isEncryptionAvailable:()=>false}),a=store.add('Gmail','Work');assert.throws(()=>store.prepareProxy(a.id,{enabled:true,protocol:'HTTP',host:'localhost',port:'80',auth:true,username:'u',password:'p'}));});
test('unknown services and invalid preference values are rejected',()=>{const store=new Store(fs.mkdtempSync(path.join(os.tmpdir(),'oad-core-')),secure);assert.throws(()=>store.add('Unknown','Test'));assert.throws(()=>store.add('Facebook',''));assert.throws(()=>store.updatePrefs({theme:'wrong'}));store.updatePrefs({theme:'dark',unknown:'ignored'});assert.equal(store.state.prefs.theme,'dark');assert.equal(store.state.prefs.unknown,undefined);});
test('custom website URLs reject executable schemes and embedded credentials without saving an account',()=>{const store=new Store(fs.mkdtempSync(path.join(os.tmpdir(),'oad-custom-')),secure);for(const url of ['javascript:alert(1)','file:///C:/secret','data:text/html,hello','https://user:password@example.com/','not a url'])assert.throws(()=>store.add('Custom website','Site',{url}));assert.equal(store.state.accounts.length,0);const a=store.add('Custom website','Example',{url:'https://example.com/path?q=1'});assert.equal(a.url,'https://example.com/path?q=1');assert.equal(a.proxy.enabled,false);});
test('passcode is salted, persists and requires the current code to disable',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oad-lock-'));const s=new Store(dir,secure);s.setPasscode('test-passcode',true);assert(s.publicState().prefs.passcode);assert(!fs.readFileSync(s.file,'utf8').includes('test-passcode'));assert(!JSON.stringify(s.publicState()).includes('hash'));const restored=new Store(dir,secure);assert(restored.verifyPasscode('test-passcode'));assert(!restored.verifyPasscode('incorrect'));assert.throws(()=>restored.setPasscode('incorrect',false));restored.setPasscode('test-passcode',false);assert(!restored.publicState().prefs.passcode);});
test('messenger URL is www.messenger.com and home companion routes correctly',()=>{
  assert.equal(COMPANIONS.Facebook.url,'https://www.messenger.com/');
  assert.equal(COMPANIONS.Facebook.secondary,'Messenger');
  assert.equal(SERVICES.Facebook,'https://www.facebook.com/');
  assert.equal(SERVICES.WhatsApp,'https://web.whatsapp.com/');
});
test('microsoft store AppX and UI icon assets exist with transparent backgrounds',()=>{
  assert(fs.existsSync(path.join(__dirname,'../assets/ui/home.png')));
  assert(fs.existsSync(path.join(__dirname,'../assets/app.ico')));
  assert(fs.existsSync(path.join(__dirname,'../build/appx/Square150x150Logo.png')));
  assert(fs.existsSync(path.join(__dirname,'../build/appx/Square44x44Logo.png')));
  assert(fs.existsSync(path.join(__dirname,'../build/appx/StoreLogo.png')));
  assert(fs.existsSync(path.join(__dirname,'../build/appx/Wide310x150Logo.png')));
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json'),'utf8'));
  assert.equal(pkg.build.appx.backgroundColor,'transparent');
  assert(pkg.build.appx.capabilities.includes('microphone'));
});
test('linux and macos assets and configurations are defined',()=>{
  assert(fs.existsSync(path.join(__dirname,'../assets/icon.png')));
  assert(fs.existsSync(path.join(__dirname,'../build/icon.icns')));
  assert(fs.existsSync(path.join(__dirname,'../build/entitlements.mac.plist')));
  for(const size of [16,24,32,48,64,128,256,512,1024]){
    assert(fs.existsSync(path.join(__dirname,`../build/icons/${size}x${size}.png`)));
  }
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json'),'utf8'));
  assert(pkg.build.mac);
  assert.equal(pkg.build.mac.icon,'build/icon.icns');
  assert(pkg.build.mac.extendInfo.NSMicrophoneUsageDescription);
  assert(pkg.build.linux);
  assert.equal(pkg.build.linux.icon,'build/icons');
  assert(pkg.build.linux.target.includes('AppImage'));
  assert(pkg.build.linux.target.includes('deb'));
  assert(pkg.build.linux.target.includes('tar.gz'));
});
