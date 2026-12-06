/* VEXORA CAMERA ENGINE – local adapter contract.
   No vendor protocol is guessed and no remote endpoint is contacted.
   A real driver must be supplied only after the exact camera protocol is verified. */
(function(global){
'use strict';
const CAPABILITIES=Object.freeze(['liveView','listen','talk','motionDetection','cameraBeep','privacyMode']);
class VexoraCameraEngine extends EventTarget{
 constructor(){super();this.adapters=new Map();this.devices=new Map();}
 registerAdapter(adapter){
  if(!adapter||typeof adapter.id!=='string'||typeof adapter.connect!=='function')throw new TypeError('Invalid camera adapter');
  this.adapters.set(adapter.id,adapter);
 }
 async connect(camera,adapterId){
  const adapter=this.adapters.get(adapterId);
  if(!adapter)throw new DOMException('No verified local camera adapter is registered.','NotSupportedError');
  const result=await adapter.connect(camera);
  const capabilities={};for(const cap of CAPABILITIES)capabilities[cap]=!!(result&&result.capabilities&&result.capabilities[cap]);
  this.devices.set(camera.id,{camera,adapter,session:result.session||null,capabilities});
  return Object.freeze({...capabilities});
 }
 capabilities(cameraId){const d=this.devices.get(cameraId);return d?Object.freeze({...d.capabilities}):Object.freeze(Object.fromEntries(CAPABILITIES.map(k=>[k,false])));}
 async command(cameraId,capability,action,...args){
  const d=this.devices.get(cameraId);
  if(!d||!CAPABILITIES.includes(capability)||!d.capabilities[capability])throw new DOMException('Camera capability is not connected or not supported.','NotSupportedError');
  const fn=d.adapter[capability];
  if(typeof fn!=='function')throw new DOMException('Adapter does not implement this command.','NotSupportedError');
  return fn.call(d.adapter,{camera:d.camera,session:d.session,action,args});
 }
 handleMotion(cameraId,metadata={}){
  const d=this.devices.get(cameraId);if(!d||!d.capabilities.motionDetection)return false;
  this.dispatchEvent(new CustomEvent('motion',{detail:{cameraId,cameraName:d.camera.name,...metadata}}));return true;
 }
 async disconnect(cameraId){const d=this.devices.get(cameraId);if(!d)return;if(typeof d.adapter.disconnect==='function')await d.adapter.disconnect({camera:d.camera,session:d.session});this.devices.delete(cameraId);}
}
global.VexoraCameraEngine=VexoraCameraEngine;
})(window);

/* One-way Discord event bridge. This class has no camera-control or media APIs. */
(function(global){
'use strict';
const allowed=new Set(['motion','camera_offline','camera_online','battery_low','security_update','test_alarm']);
const hexBytes=value=>Uint8Array.from(value.match(/.{2}/g),x=>parseInt(x,16));
const toHex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
class VexoraDiscordEventBridge{
 constructor({url,secret}){this.url=url;this.secret=secret;}
 async send({eventType,cameraName='VEXORA Security',detail=''}) {
  if(!allowed.has(eventType))throw new TypeError('Unsupported security event');
  const endpoint=new URL(this.url);
  if(endpoint.protocol!=='https:'||endpoint.pathname!=='/api/security/event'||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw new TypeError('Invalid event endpoint');
  if(!/^[a-f0-9]{64}$/i.test(this.secret||''))throw new TypeError('Invalid 256-bit event key');
  const payload={eventId:crypto.randomUUID(),eventType,cameraName:String(cameraName).replace(/[\\r\\n<>]/g,' ').slice(0,48),detail:String(detail).replace(/[\\r\\n<>]/g,' ').slice(0,140)};
  const body=JSON.stringify(payload),timestamp=String(Math.floor(Date.now()/1000));
  const key=await crypto.subtle.importKey('raw',hexBytes(this.secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=toHex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(timestamp+'.'+body)));
  const response=await fetch(endpoint.toString(),{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-Vexora-Timestamp':timestamp,'X-Vexora-Signature':signature},body});
  if(!response.ok)throw new Error('Worker event endpoint returned HTTP '+response.status);
  const result=await response.json();
  if(!result.ok)throw new Error('Worker rejected security event');
  return result;
 }
}
global.VexoraDiscordEventBridge=VexoraDiscordEventBridge;
})(window);
