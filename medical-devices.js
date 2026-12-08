(()=>{'use strict';
const SERVICE={
 heartRate:'0000180d-0000-1000-8000-00805f9b34fb',
 pulseOx:'00001822-0000-1000-8000-00805f9b34fb',
 thermometer:'00001809-0000-1000-8000-00805f9b34fb',
 bloodPressure:'00001810-0000-1000-8000-00805f9b34fb',
 deviceInfo:'0000180a-0000-1000-8000-00805f9b34fb'
};
const CHAR={
 heartRate:'00002a37-0000-1000-8000-00805f9b34fb',
 plxSpot:'00002a5e-0000-1000-8000-00805f9b34fb',
 plxContinuous:'00002a5f-0000-1000-8000-00805f9b34fb',
 temperature:'00002a1c-0000-1000-8000-00805f9b34fb',
 bloodPressureMeasurement:'00002a35-0000-1000-8000-00805f9b34fb',
 manufacturer:'00002a29-0000-1000-8000-00805f9b34fb',
 model:'00002a24-0000-1000-8000-00805f9b34fb'
};
const $=id=>document.getElementById(id);
let device=null,server=null,connected=[],lastValues={};
function status(message,kind='notice'){const el=$('medicalDeviceStatus');if(el){el.className=kind;el.textContent=message}}
function render(){const box=$('medicalDeviceList');if(!box)return;box.replaceChildren();if(!device){box.textContent='Noch kein Gerät verbunden.';return}const row=document.createElement('div');row.className='medical-reading';const name=document.createElement('strong');name.textContent=device.name||'Bluetooth-Gerät';const state=document.createElement('span');state.textContent=device.gatt?.connected?'Verbunden':'Getrennt';row.append(name,state);box.append(row);for(const item of connected){const r=document.createElement('div');r.className='medical-reading';const a=document.createElement('strong');a.textContent=item;const b=document.createElement('span');b.textContent='Aktiv';r.append(a,b);box.append(r)}}
function sfloat(view,offset){const raw=view.getUint16(offset,true),mantissa=raw&0x0fff,exp=(raw>>12)&0x0f;const signedMantissa=mantissa&0x0800?mantissa-0x1000:mantissa;const signedExp=exp&0x08?exp-0x10:exp;return signedMantissa*Math.pow(10,signedExp)}
function float32(view,offset){const raw=view.getUint32(offset,true);let mantissa=raw&0xffffff;if(mantissa&0x800000)mantissa-=0x1000000;let exponent=(raw>>>24)&0xff;if(exponent&0x80)exponent-=0x100;return mantissa*Math.pow(10,exponent)}
function emit(id,value){if(!Number.isFinite(value))return;lastValues[id]=value;window.dispatchEvent(new CustomEvent('vexora:medical-reading',{detail:{id,value,source:device?.name||'Bluetooth-Gerät',at:Date.now()}}))}
function onHeartRate(event){const v=event.target.value;const flags=v.getUint8(0);const bpm=flags&1?v.getUint16(1,true):v.getUint8(1);emit('pulse',bpm)}
function onPulseOx(event){const v=event.target.value;const flags=v.getUint8(0);let offset=1;if(flags&1)offset+=7;if(flags&2)offset+=2;if(flags&4)offset+=3;if(flags&8)offset+=2;if(flags&16)offset+=1;if(offset+4>v.byteLength)return;const spo2=sfloat(v,offset);const pulse=sfloat(v,offset+2);if(spo2>=0&&spo2<=100)emit('spo2',Math.round(spo2*10)/10);if(pulse>=0&&pulse<=300)emit('pulse',Math.round(pulse*10)/10)}
function onBloodPressure(event){const v=event.target.value;const flags=v.getUint8(0);const unit=(flags&1)?7.50062:1;const systolic=sfloat(v,1)*unit;const diastolic=sfloat(v,3)*unit;if(systolic>0&&systolic<300)emit('sys',Math.round(systolic));if(diastolic>0&&diastolic<200)emit('dia',Math.round(diastolic))}
function onTemperature(event){const v=event.target.value;const flags=v.getUint8(0);const raw=float32(v,1);const c=(flags&1)?(raw-32)*5/9:raw;if(c>=25&&c<=45)emit('temp',Math.round(c*10)/10)}
async function subscribe(serviceId,charId,handler,label){try{const service=await server.getPrimaryService(serviceId);const ch=await service.getCharacteristic(charId);await ch.startNotifications();ch.addEventListener('characteristicvaluechanged',handler);connected.push(label);render();return true}catch(error){return false}}
async function readInfo(){try{const service=await server.getPrimaryService(SERVICE.deviceInfo);for(const [id,label] of [[CHAR.manufacturer,'Hersteller'],[CHAR.model,'Modell']]){try{const c=await service.getCharacteristic(id);const v=await c.readValue();const name=new TextDecoder().decode(v.buffer).trim();if(name)connected.push(label+': '+name)}catch{}}}catch{}}
async function connect(){const button=$('medicalConnectDevice');if(!navigator.bluetooth){status('Dieser Browser bietet keine Web-Bluetooth-Unterstützung. Nutze einen kompatiblen Chromium-Browser unter HTTPS.','notice');return}button.disabled=true;status('Bluetooth-Geräte werden gesucht. Wähle dein Messgerät im Systemdialog aus …');try{device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[SERVICE.heartRate,SERVICE.pulseOx,SERVICE.thermometer,SERVICE.bloodPressure,SERVICE.deviceInfo]});device.addEventListener('gattserverdisconnected',()=>{status('Gerät getrennt. Live-Messwerte werden nicht mehr aktualisiert.','notice');server=null;connected=[];render()});server=await device.gatt.connect();connected=[];await readInfo();await subscribe(SERVICE.heartRate,CHAR.heartRate,onHeartRate,'Herzfrequenz');await subscribe(SERVICE.pulseOx,CHAR.plxSpot,onPulseOx,'Pulsoximeter · Spot-Messung');await subscribe(SERVICE.pulseOx,CHAR.plxContinuous,onPulseOx,'Pulsoximeter · Live-Messung');await subscribe(SERVICE.thermometer,CHAR.temperature,onTemperature,'Temperatur');await subscribe(SERVICE.bloodPressure,CHAR.bloodPressureMeasurement,onBloodPressure,'Blutdruck');render();if(!connected.some(x=>/Herzfrequenz|Pulsoximeter|Temperatur/.test(x))){status('Verbunden mit '+(device.name||'Gerät')+', aber kein unterstütztes Standard-Messprofil gefunden. Dieses Gerät kann ein herstellerspezifisches Protokoll verwenden.','notice')}else{status('Verbunden mit '+(device.name||'Messgerät')+'. Unterstützte Messwerte werden automatisch übertragen, sobald das Gerät sie sendet.','notice good')}}catch(error){device=null;server=null;connected=[];render();const msg=error?.name==='NotFoundError'?'Kein Gerät ausgewählt.':error?.name==='SecurityError'?'Bluetooth-Zugriff blockiert. Prüfe HTTPS und Browser-Berechtigungen.':String(error?.message||error);status('Verbindung fehlgeschlagen: '+msg,'notice')}finally{button.disabled=false}}
function disconnect(){try{if(device?.gatt?.connected)device.gatt.disconnect()}catch{}device=null;server=null;connected=[];lastValues={};render();status('Gerät getrennt.')}
function init(){const button=$('medicalConnectDevice');if(!button)return;button.addEventListener('click',connect);$('medicalDisconnectDevice')?.addEventListener('click',disconnect);render();if(!navigator.bluetooth)status('Web Bluetooth ist in diesem Browser nicht verfügbar. Die Geräteverbindung benötigt einen kompatiblen Chromium-Browser unter HTTPS.','notice')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();