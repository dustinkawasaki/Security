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
