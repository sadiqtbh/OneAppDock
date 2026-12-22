'use strict';
const {nativeImage,net}=require('electron');
const {validateWebsiteUrl}=require('./core.cjs');
const MAX_IMAGE=5*1024*1024;
function normalizeIcon(data){
 if(typeof data!=='string'||data.length>MAX_IMAGE*1.4||!/^data:image\/(png|jpeg|webp|x-icon|vnd.microsoft.icon);base64,/i.test(data))throw new Error('Choose a PNG, JPG, or WebP image up to 5 MB.');
 return imageData(Buffer.from(data.slice(data.indexOf(',')+1),'base64'));
}
function imageData(buffer){
 if(buffer.length>MAX_IMAGE)throw new Error('The image is too large.');
 let img=nativeImage.createFromBuffer(buffer);
 // Some favicons are ICO containers with a PNG image inside.
 if(img.isEmpty()&&buffer.length>22&&buffer.readUInt32LE(0)===0x00010000){
  const count=Math.min(buffer.readUInt16LE(4),64);
  for(let i=0;i<count&&6+(i+1)*16<=buffer.length;i++){const offset=6+i*16,size=buffer.readUInt32LE(offset+8),start=buffer.readUInt32LE(offset+12);if(start+size<=buffer.length){const bytes=buffer.subarray(start,start+size);img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())img=decodeIconBitmap(bytes);if(!img.isEmpty())break;}}
 }
 if(img.isEmpty())throw new Error('This image format could not be read. Choose PNG, JPG, or WebP.');
 const {width,height}=img.getSize();if(width>8192||height>8192)throw new Error('Choose an image smaller than 8192 × 8192 pixels.');
 const scale=Math.min(96/width,96/height,1);return img.resize({width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale)),quality:'best'}).toDataURL();
}
function decodeIconBitmap(bytes){
 const empty=()=>nativeImage.createEmpty();if(bytes.length<40)return empty();
 const header=bytes.readUInt32LE(0),width=bytes.readInt32LE(4),rawHeight=bytes.readInt32LE(8),height=Math.abs(rawHeight)/2,bits=bytes.readUInt16LE(14);
 if(header<40||width<1||width>512||height<1||height>512||!Number.isInteger(height)||![24,32].includes(bits)||bytes.readUInt32LE(16)!==0)return empty();
 const stride=Math.ceil(width*bits/32)*4,end=header+stride*height;if(end>bytes.length)return empty();
 const rgba=Buffer.alloc(width*height*4),maskStride=Math.ceil(width/32)*4;let hasAlpha=false;
 if(bits===32)for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(bytes[header+y*stride+x*4+3])hasAlpha=true;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const row=rawHeight>0?height-1-y:y,from=header+row*stride+x*(bits/8),to=(y*width+x)*4,mask=end+row*maskStride+(x>>3);
  const hidden=mask<bytes.length&&(bytes[mask]&(128>>(x%8))),alpha=hidden?0:bits===32&&hasAlpha?bytes[from+3]:255;
  rgba[to]=Math.round(bytes[from]*alpha/255);rgba[to+1]=Math.round(bytes[from+1]*alpha/255);rgba[to+2]=Math.round(bytes[from+2]*alpha/255);rgba[to+3]=alpha;
 }
 return nativeImage.createFromBitmap(rgba,{width,height});
}
function iconCandidates(html,base){
 const candidates=[];
 for(const tag of html.match(/<link\b[^>]*>/gi)||[]){
  const attributes={};for(const match of tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attributes[match[1].toLowerCase()]=match[2]??match[3]??match[4];
  if(!/(?:^|\s)(?:icon|apple-touch-icon|apple-touch-icon-precomposed)(?:\s|$)/i.test(attributes.rel||'')||!attributes.href)continue;
  try{const url=validateWebsiteUrl(new URL(attributes.href.replace(/&amp;/gi,'&'),base).href);if(!/\.svg(?:[?#]|$)/i.test(url))candidates.push({url,rank:/apple-touch/i.test(attributes.rel)?0:/png|webp|jpeg/i.test((attributes.type||'')+url)?1:2});}catch{}
 }
 candidates.sort((a,b)=>a.rank-b.rank);return [...new Set([...candidates.map(c=>c.url),new URL('/favicon.ico',base).href])].slice(0,4);
}
function requestResource(ses,url,limit,signal,credentials){return new Promise((resolve,reject)=>{
 const request=net.request({url,session:ses,useSessionCookies:false,redirect:'manual'});let done=false;
 request.setHeader('User-Agent',ses.getUserAgent());request.setHeader('Accept','text/html,image/png,image/webp,image/*,*/*;q=0.8');
 const finish=(error,result)=>{if(done)return;done=true;signal.removeEventListener('abort',abort);error?reject(error):resolve(result)};
 const abort=()=>{finish(new Error('Icon request cancelled'));request.abort()};signal.addEventListener('abort',abort,{once:true});
 request.on('login',(auth,callback)=>{const c=auth.isProxy?credentials?.(auth.host,auth.port):null;c?callback(c.username,c.password):callback()});
 request.on('redirect',(_status,_method,target)=>{finish(null,{redirect:target});request.abort()});
 request.on('error',error=>finish(error));
 request.on('response',response=>{const chunks=[];let size=0;response.on('data',chunk=>{size+=chunk.length;if(size>limit){finish(new Error('Website response is too large.'));request.abort()}else chunks.push(chunk)});response.on('error',error=>finish(error));response.on('end',()=>{if(response.statusCode<200||response.statusCode>=300)finish(new Error('Website did not return an icon.'));else finish(null,{url,buffer:Buffer.concat(chunks)})})});
 if(signal.aborted)abort();else request.end();
})}
async function readResource(ses,url,limit,signal,credentials){
 // Manual redirects prevent a website from changing the request to a non-web scheme.
 for(let i=0;i<6;i++){
  validateWebsiteUrl(url);
  const response=await requestResource(ses,url,limit,signal,credentials);
  if(response.redirect){url=new URL(response.redirect,url).href;continue;}
  return response;
 }
 throw new Error('Too many website redirects.');
}
async function fetchWebsiteIcon(ses,url,credentials){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  let candidates=[new URL('/favicon.ico',url).href];
  try{const page=await readResource(ses,url,1024*1024,controller.signal,credentials);candidates=iconCandidates(page.buffer.toString('utf8'),page.url);}catch{}
  // Binance's public root can return an empty document; its official asset CDN
  // still exposes the site favicon. This request uses the same account route.
  if(['binance.com','www.binance.com'].includes(new URL(url).hostname))candidates.push('https://bin.bnbstatic.com/static/images/common/favicon.ico');
  for(const candidate of candidates){if(controller.signal.aborted)break;try{const image=await readResource(ses,candidate,MAX_IMAGE,controller.signal,credentials);return{data:imageData(image.buffer),source:validationSource(image.url)};}catch{}}
  return null;
 }finally{clearTimeout(timer);}
}
function validationSource(url){return new URL(url).origin;}
module.exports={normalizeIcon,fetchWebsiteIcon,iconCandidates,readResource,imageData};
