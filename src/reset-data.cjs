"use strict";
const fs=require('node:fs'),path=require('node:path');
function locations(profile){const root=path.resolve(profile);if(root===path.parse(root).root||root.length<12)throw new Error('Unsafe app data directory.');return{root,marker:root+'.oneappdock-reset'};}
function markReset(profile){const {root,marker}=locations(profile);fs.writeFileSync(marker,JSON.stringify({profile:root}),{mode:0o600});}
function finishReset(profile){const {root,marker}=locations(profile);if(!fs.existsSync(marker))return false;const request=JSON.parse(fs.readFileSync(marker,'utf8'));if(request.profile!==root)throw new Error('Reset directory does not match this app profile.');if(fs.existsSync(root)){for(const entry of fs.readdirSync(root)){if(entry==='lockfile'||entry==='DevToolsActivePort')continue;const target=path.resolve(root,entry);if(path.dirname(target)!==root)throw new Error('Invalid app data path.');fs.rmSync(target,{recursive:true,force:true,maxRetries:3,retryDelay:100});}}fs.unlinkSync(marker);return true;}
module.exports={markReset,finishReset};

