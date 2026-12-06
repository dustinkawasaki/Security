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

/* One-way Discord event bridge.
   Uses the signed-in Supabase access token. No shared HMAC secret is stored in the browser.
   The Worker verifies the token server-side and sends allowlisted event metadata only. */
(function(global){
'use strict';
const BRIDGE_ORIGIN='https://vexora-discord.dustinleon11.workers.dev';
const allowed=new Set(['motion','camera_offline','camera_online','battery_low','security_update','test_alarm']);
class VexoraDiscordEventBridge{
 constructor({url=BRIDGE_ORIGIN+'/api/security/event',getAccessToken}={}){
  const endpoint=new URL(url);
  if(endpoint.origin!==BRIDGE_ORIGIN||endpoint.pathname!=='/api/security/event'||endpoint.search||endpoint.hash)throw new TypeError('Invalid VEXORA event endpoint');
  if(typeof getAccessToken!=='function')throw new TypeError('Authenticated token provider required');
  this.url=endpoint.toString();this.getAccessToken=getAccessToken;
 }
 async send({eventType,cameraName='VEXORA Security',detail=''}){
  if(!allowed.has(eventType))throw new TypeError('Unsupported security event');
  const token=await this.getAccessToken();
  if(typeof token!=='string'||token.length<20||token.length>4096)throw new Error('Bitte zuerst bei VEXORA Security anmelden.');
  const payload={eventId:crypto.randomUUID(),eventType,cameraName:String(cameraName).replace(/[\\r\\n<>]/g,' ').slice(0,48),detail:String(detail).replace(/[\\r\\n<>]/g,' ').slice(0,140)};
  const response=await fetch(this.url,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(payload)});
  if(!response.ok)throw new Error('Worker event endpoint returned HTTP '+response.status);
  const result=await response.json();
  if(!result.ok)throw new Error('Worker rejected security event');
  return result;
 }
}
global.VexoraDiscordEventBridge=VexoraDiscordEventBridge;
})(window);
