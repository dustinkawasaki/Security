(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='vexora.security.v1';
const ALARM_KEY='vexora.security.demoAlarm.v1';
const initial={cameras:[],events:[],tokenHash:null,tokenCreated:false,settings:{saveEvents:true,alarmSound:true,notifications:false,cameraEnabled:true,alarmEnabled:true,motionSensorEnabled:true,voiceAnnouncements:true}};
let cameraEngine=null;try{if(typeof window.VexoraCameraEngine==='function')cameraEngine=new window.VexoraCameraEngine();}catch(error){console.warn('VEXORA camera engine unavailable; camera-free demo remains available.',error)}
let activeAlarm=null, alarmAudioContext=null, alarmOscillator=null, alarmGain=null, alarmToneTimer=null;
let state;try{state={...initial,...JSON.parse(localStorage.getItem(KEY)||'{}')};state.settings={...initial.settings,...(state.settings||{})};}catch{state=structuredClone(initial)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Speicher voll – Daten konnten nicht gesichert werden.')}};
const stamp=()=>new Date().toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'});
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function log(title,detail,type='info'){if(state.settings.saveEvents){state.events.unshift({id:crypto.randomUUID(),title,detail,time:stamp(),type});state.events=state.events.slice(0,100);save()}render()}
function setView(id){$$('.view').forEach(v=>v.classList.toggle('active',v.id===id));$$('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===id));$('#pageTitle').textContent=({dashboard:'Guten Tag.',cameras:'Kameras',events:'Ereignisse',security:'Sicherheit & Zugriff',settings:'Einstellungen'})[id]||'Vexora Security'}
function cameraCard(c){return '<div class="camera-tile" style="grid-column:span 6"><div class="camera-screen"><span class="camtag">KAMERA</span><span class="camtag right">NICHT VERBUNDEN</span><div class="camplaceholder"><div class="camicon">▣</div><strong>'+escapeHTML(c.name)+'</strong><p>Lokale Schnittstelle noch nicht eingerichtet</p></div></div><div class="caminfo"><div><strong>'+escapeHTML(c.name)+'</strong><p>'+escapeHTML(c.model||'Modell nicht angegeben')+' · '+escapeHTML(c.location||'Standort offen')+'</p></div><button class="btn" data-camera="'+c.id+'">Verwalten</button></div></div>'}
function render(){const cams=state.cameras||[],events=state.events||[];$('#cameraCount').innerHTML=cams.length+' <span>Geräte</span>';$('#alarmCount').innerHTML=(activeAlarm&&!activeAlarm.demo?1:0)+' <span>offen</span>';$('#eventCount').textContent=events.filter(e=>e.time?.startsWith(new Date().toLocaleDateString('de-DE'))).length;
$('#dashboardCameras').innerHTML=cams.length?cams.slice(0,2).map(c=>cameraCard(c)).join(''):'<div class="empty" style="grid-column:1/-1"><div style="font-size:25px">▣</div><p>Noch keine Kamera eingerichtet.</p><button class="btn primary" data-action="add-camera">Erste Kamera hinzufügen</button></div>';
$('#cameraList').innerHTML=cams.length?cams.map(c=>cameraCard(c)).join(''):'<div class="empty full"><p>Noch keine Kameras vorhanden.</p><button class="btn primary" data-action="add-camera">Kamera hinzufügen</button></div>';
const eventHTML=events.length?events.map(e=>'<div class="event"><div class="eventicon">'+(e.type==='alarm'?'⚠':'⌁')+'</div><div><strong>'+escapeHTML(e.title)+'</strong><p>'+escapeHTML(e.detail)+'</p></div><span class="eventtime">'+escapeHTML(e.time)+'</span></div>').join(''):'<div class="empty">Noch keine Ereignisse gespeichert.</div>';
$('#recentEvents').innerHTML=events.slice(0,4).map(e=>'<div class="event"><div class="eventicon">⌁</div><div><strong>'+escapeHTML(e.title)+'</strong><p>'+escapeHTML(e.detail)+'</p></div></div>').join('')||'<div class="empty">Keine Meldungen</div>';$('#eventList').innerHTML=eventHTML;
$('#tokenState').innerHTML=state.tokenHash?'<div class="notice good">Ein einmaliger Einrichtungs-Code wurde auf diesem Browser angelegt. Der Klartext wird nicht gespeichert und kann nicht erneut angezeigt werden.</div><p class="muted small">Prüfwert vorhanden · '+(state.tokenCreated?'Erstellt':'')+'</p>':'<div class="notice">Noch kein Einrichtungs-Code vorhanden. Erstelle einen Code, um die spätere sichere Geräte-Kopplung vorzubereiten.</div>';
$('#saveEvents').checked=state.settings.saveEvents;$('#alarmSound').checked=state.settings.alarmSound;$('#notifyToggle').checked=state.settings.notifications;$('#cameraEnabled').checked=state.settings.cameraEnabled!==false;$('#alarmEnabled').checked=state.settings.alarmEnabled!==false;$('#motionSensorEnabled').checked=state.settings.motionSensorEnabled!==false;$('#voiceAnnouncements').checked=state.settings.voiceAnnouncements!==false;
}
function modal(title,body,actions){$('#modalContent').innerHTML='<h2>'+title+'</h2>'+body+'<div class="modalactions">'+actions+'</div>';$('#modal').classList.remove('hidden')}
function closeModal(){$('#modal').classList.add('hidden')}
function addCamera(){
 const body='<p>Wähle, wie du die Kamera hinzufügen möchtest. VEXORA speichert zunächst nur die Gerätedaten – eine echte Verbindung wird erst nach Prüfung des Kameraprotokolls aktiviert.</p><div class="featuregrid"><button class="featurebtn" data-setup-method="wifi"><strong>⌁ WLAN / IP-Adresse</strong><span>Im selben WLAN einrichten oder lokale IP eintragen</span></button><button class="featurebtn" data-setup-method="bluetooth"><strong>ᛒ Bluetooth</strong><span>Gerät suchen, falls der Browser es unterstützt</span></button><button class="featurebtn" data-setup-method="qr"><strong>▦ QR-Code scannen</strong><span>Code auf Verpackung oder Kamera lesen</span></button><button class="featurebtn" data-setup-method="serial"><strong>№ Seriennummer / Gerätecode</strong><span>Nummer von Verpackung oder Aufkleber eingeben</span></button></div><div class="notice">Wichtig: QR-Codes können geheime Einrichtungsschlüssel enthalten. VEXORA übernimmt daraus nur erkennbare Modell- und Seriennummern – keine Passwörter oder vollständigen Freigabelinks.</div>';
 modal('Kamera hinzufügen',body,'<button class="btn" id="cancelModal">Abbrechen</button>');
 $('#cancelModal').onclick=closeModal;
 $$('#modalContent [data-setup-method]').forEach(btn=>btn.onclick=()=>showCameraSetup(btn.dataset.setupMethod));
}
function showCameraSetup(method, detected={}){
 const labels={wifi:'WLAN / IP-Adresse',bluetooth:'Bluetooth',qr:'QR-Code',serial:'Seriennummer / Gerätecode'};
 let extra='';
 if(method==='wifi') extra='<div class="notice">Verbinde dein Handy zuerst über die WLAN-Einstellungen mit demselben Netzwerk wie die Kamera. Webseiten dürfen WLAN-Netze aus Sicherheitsgründen nicht selbst durchsuchen oder dein Handy-WLAN umstellen.</div><div class="field"><label>LOKALE IP-ADRESSE (falls bekannt)</label><input id="camHost" maxlength="45" placeholder="z. B. 192.168.1.50"></div>';
 if(method==='bluetooth') extra='<div class="notice">Bluetooth-Erkennung funktioniert nur in unterstützten Browsern und auf einer sicheren HTTPS-Seite. Das Finden eines Geräts bedeutet noch nicht, dass VEXORA sein Hersteller-Einrichtungsprotokoll kennt.</div><button class="btn primary" id="findBluetooth">Bluetooth-Gerät suchen</button><p class="small muted" id="bluetoothStatus">Noch kein Gerät ausgewählt.</p>';
 if(method==='qr') extra='<div class="notice">Erlaube den Kamerazugriff zum Scannen. Falls dein Browser keinen QR-Scanner bereitstellt, kannst du den Code alternativ mit einer anderen Kamera-App lesen und die Seriennummer unten eintragen. Bitte keine WLAN-Passwörter hier einfügen.</div><video id="qrVideo" playsinline muted style="display:none;width:100%;max-height:220px;border-radius:10px;background:#000"></video><button class="btn" id="startQr">QR-Code scannen</button><p class="small muted" id="qrStatus">Kamerascanner noch nicht gestartet.</p><div class="field"><label>SERIENNUMMER / GERÄTE-ID AUS DEM QR-CODE</label><input id="camSerial" maxlength="80" placeholder="Nur Geräte-ID, keine Passwörter"></div>';
 if(method==='serial') extra='<div class="field"><label>SERIENNUMMER / GERÄTE-ID</label><input id="camSerial" maxlength="80" placeholder="Nummer von Verpackung oder Kamera"></div><p class="small muted">Ein reiner Gerätecode kann ein Modell identifizieren, aber nicht automatisch beweisen, dass du Eigentümer bist. Dafür ist später eine Bestätigung direkt an der Kamera nötig.</p>';
 const name=detected.name||'',model=detected.model||'',serial=detected.serial||'';
 modal(labels[method]+' – Einrichtung','<p>Trage die Angaben ein. Felder, die du nicht kennst, kannst du leer lassen.</p><div class="field"><label>KAMERANAME</label><input id="camName" maxlength="40" placeholder="z. B. Hauseingang" value="'+escapeHTML(name)+'"></div><div class="field"><label>HERSTELLER / MODELL</label><input id="camModel" maxlength="80" placeholder="z. B. XIAOVV 2K Solar" value="'+escapeHTML(model)+'"></div><div class="field"><label>STANDORT</label><input id="camLocation" maxlength="60" placeholder="z. B. Haustür"></div>'+extra+'<div class="notice">Status nach dem Speichern: „Einrichtung offen“. Es wird noch kein Livebild geladen und keine Kamera als sicher verbunden markiert.</div>','<button class="btn" id="backSetup">Zurück</button><button class="btn primary" id="saveCam">Gerät speichern</button>');
 let selectedBluetoothName='';
 let qrStream=null, qrTimer=null;
 const stopQr=()=>{if(qrTimer)clearInterval(qrTimer);if(qrStream)qrStream.getTracks().forEach(t=>t.stop());qrTimer=null;qrStream=null;};
 $('#backSetup').onclick=()=>{stopQr();addCamera();};
 $('#saveCam').onclick=()=>{
  const camName=$('#camName').value.trim(), camModel=$('#camModel').value.trim(), camSerial=$('#camSerial')?.value.trim()||serial, camHost=$('#camHost')?.value.trim()||'';
  if(!camName){toast('Bitte einen Kameranamen eingeben.');return;}
  if(camSerial && !/^[A-Za-z0-9._:-]{4,80}$/.test(camSerial)){toast('Bitte nur die Seriennummer oder Geräte-ID eingeben – keine Passwörter.');return;}
  state.cameras.push({id:crypto.randomUUID(),name:camName,model:camModel,location:$('#camLocation').value.trim(),host:camHost,serial:camSerial,setupMethod:method,bluetoothName:selectedBluetoothName,status:'pending'});
  stopQr();save();closeModal();log('Kamera vorgemerkt',camName+' · '+labels[method]);toast('Kamera gespeichert. Verbindung und Gerätekompatibilität sind noch nicht bestätigt.');
 };
 if(method==='bluetooth'){
  $('#findBluetooth').onclick=async()=>{
   const status=$('#bluetoothStatus');
   if(!navigator.bluetooth?.requestDevice){status.textContent='Bluetooth-Gerätesuche wird von diesem Browser/Gerät nicht unterstützt.';return;}
   try{const device=await navigator.bluetooth.requestDevice({acceptAllDevices:true});selectedBluetoothName=device.name||'Bluetooth-Gerät';status.textContent='Gerät gefunden: '+selectedBluetoothName+'. Herstellerkopplung noch nicht eingerichtet.';if(!$('#camName').value)$('#camName').value=selectedBluetoothName;}
   catch(error){status.textContent=error.name==='NotFoundError'?'Kein Gerät ausgewählt.':'Bluetooth-Suche abgebrochen oder nicht verfügbar.';}
  };
 }
 if(method==='qr'){
  $('#startQr').onclick=async()=>{
   const status=$('#qrStatus'), video=$('#qrVideo');
   if(!('BarcodeDetector'in window)){status.textContent='QR-Scanner wird von diesem Browser nicht unterstützt. Nutze bitte die Seriennummer-Eingabe.';return;}
   try{
    const detector=new BarcodeDetector({formats:['qr_code']});
    qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    video.srcObject=qrStream;video.style.display='block';await video.play();status.textContent='Halte den QR-Code vor die Kamera …';
    qrTimer=setInterval(async()=>{
     try{
      const codes=await detector.detect(video);if(!codes.length)return;
      const raw=String(codes[0].rawValue||'');let found='';
      try{const u=new URL(raw);for(const key of ['serial','sn','deviceId','device_id','id']){const v=u.searchParams.get(key);if(v&&/^[A-Za-z0-9._:-]{4,80}$/.test(v)){found=v;break;}}}catch{}
      if(!found&&/^[A-Za-z0-9._:-]{4,80}$/.test(raw))found=raw;
      if(found){$('#camSerial').value=found;status.textContent='Gerätekennung erkannt. Der übrige QR-Inhalt wurde nicht übernommen.';}
      else status.textContent='QR-Code gelesen, aber keine sichere Seriennummer erkannt. Bitte Nummer manuell eintragen.';
      stopQr();
     }catch{}
    },450);
   }catch(error){status.textContent='Kamerazugriff nicht möglich: '+(error.name||'Fehler')+'. Du kannst die Nummer manuell eingeben.';}
  };
 }
}
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function randomToken(){const bytes=crypto.getRandomValues(new Uint8Array(32));return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function createToken(){if(state.tokenHash){toast('Es existiert bereits ein Code. Setze ihn zuerst zurück.');return}const token=randomToken();state.tokenHash=await hash(token);state.tokenCreated=stamp();save();modal('Dein einmaliger Sicherheitstoken','<p>Dieser Code wird nur jetzt angezeigt. Kopiere ihn und bewahre ihn sicher auf. VEXORA speichert nur den Prüfwert.</p><div class="token" id="newToken">'+token+'</div><div class="notice" style="margin-top:12px">Achtung: In dieser Version ist der Code noch nicht mit der Kamera gekoppelt. Er ist die Vorbereitung für die spätere Geräte-Authentifizierung.</div>','<button class="btn" id="copyToken">Code kopieren</button><button class="btn primary" id="ackToken">Sicher gespeichert</button>');$('#copyToken').onclick=async()=>{try{await navigator.clipboard.writeText(token);toast('Token kopiert.')}catch{toast('Kopieren nicht möglich – bitte manuell kopieren.')}};$('#ackToken').onclick=()=>{closeModal();log('Sicherheitstoken erstellt','Einmaliger Gerätecode lokal angelegt.');render()}}
async function resetToken(){if(!state.tokenHash){toast('Es gibt keinen aktiven Code.');return}modal('Sicherheitstoken zurücksetzen','<p>Zur Bestätigung benötigst du deinen aktuellen 64-stelligen Code. Ohne ihn kann diese Vorschau keine sichere Eigentümerprüfung durchführen.</p><div class="field"><label>AKTUELLER TOKEN</label><input id="confirmToken" autocomplete="off" spellcheck="false" placeholder="64 Zeichen"></div><div class="notice">Nach erfolgreicher Prüfung wird der alte Code ungültig. Ein neuer Code kann anschließend erstellt werden.</div>','<button class="btn" id="cancelReset">Abbrechen</button><button class="btn danger" id="confirmReset">Zurücksetzen</button>');$('#cancelReset').onclick=closeModal;$('#confirmReset').onclick=async()=>{const v=$('#confirmToken').value.trim();if(!/^[a-f0-9]{64}$/i.test(v)||await hash(v)!==state.tokenHash){toast('Code stimmt nicht.');return}state.tokenHash=null;state.tokenCreated=false;save();closeModal();log('Sicherheitstoken zurückgesetzt','Alter Code widerrufen.');toast('Alter Code ungültig. Du kannst einen neuen erstellen.');render()}}
function announceSetting(message){if(!state.settings.voiceAnnouncements||!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window))return;try{window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(message);utterance.lang='de-DE';utterance.rate=0.92;window.speechSynthesis.speak(utterance)}catch{}}
function stopAlarmTone(){if(alarmToneTimer){clearInterval(alarmToneTimer);alarmToneTimer=null}try{if(alarmOscillator){alarmOscillator.stop();alarmOscillator.disconnect()}}catch{}try{alarmGain?.disconnect()}catch{}alarmOscillator=null;alarmGain=null;if(alarmAudioContext){alarmAudioContext.close().catch(()=>{});alarmAudioContext=null}}
function startAlarmTone(){if(!state.settings.alarmSound||state.settings.alarmEnabled===false)return;if(alarmAudioContext&&alarmOscillator){if(alarmAudioContext.state==='suspended')alarmAudioContext.resume().catch(()=>{});return}try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;alarmAudioContext=new Ctx();alarmOscillator=alarmAudioContext.createOscillator();alarmGain=alarmAudioContext.createGain();alarmOscillator.type='sawtooth';alarmOscillator.frequency.value=720;alarmGain.gain.value=.0001;alarmOscillator.connect(alarmGain);alarmGain.connect(alarmAudioContext.destination);alarmOscillator.start();alarmAudioContext.resume?.().catch(()=>{});const sweep=()=>{if(!activeAlarm||!alarmAudioContext||!alarmGain||!alarmOscillator)return;const now=alarmAudioContext.currentTime;const f=alarmOscillator.frequency;f.cancelScheduledValues(now);f.setValueAtTime(720,now);f.linearRampToValueAtTime(1580,now+.38);f.linearRampToValueAtTime(720,now+.78);alarmGain.gain.setTargetAtTime(.055,now,.025)};sweep();alarmToneTimer=setInterval(sweep,780)}catch{stopAlarmTone()}}
function showAlarm(detail){if(state.settings.alarmEnabled===false)return;$('#alarmDetails').textContent=detail||'VEXORA hat einen Alarm erkannt.';$('#securityAlarm').classList.add('show');$('#ackAlarm').textContent='ALARM DEAKTIVIEREN';startAlarmTone();if(navigator.vibrate)navigator.vibrate([300,120,300]);}
function activateAlarm(detail,{demo=false}={}){if(state.settings.alarmEnabled===false){toast('Alarmanlage ist deaktiviert.');return}activeAlarm={detail:detail||'VEXORA Sicherheitsalarm',demo,startedAt:new Date().toISOString()};try{localStorage.setItem(ALARM_KEY,JSON.stringify(activeAlarm))}catch{}showAlarm((demo?'DEMO-ALARM · ':'')+activeAlarm.detail);if('Notification'in window&&Notification.permission==='granted'){try{new Notification(demo?'VEXORA · DEMO-ALARM':'VEXORA SECURITY',{body:activeAlarm.detail,tag:'vexora-active-alarm',requireInteraction:true})}catch{}}}
function deactivateAlarm(){if(!activeAlarm){hideAlarm();stopAlarmTone();return}const wasDemo=activeAlarm.demo;activeAlarm=null;try{localStorage.removeItem(ALARM_KEY)}catch{}hideAlarm();stopAlarmTone();if(navigator.vibrate)navigator.vibrate(0);log(wasDemo?'Demoalarm deaktiviert':'Alarm bestätigt','Alarm wurde manuell deaktiviert.','info');toast('Alarm deaktiviert.');}
function restoreAlarm(){try{const saved=JSON.parse(localStorage.getItem(ALARM_KEY)||'null');if(saved&&typeof saved.detail==='string'){activeAlarm=saved;showAlarm((saved.demo?'DEMO-ALARM · ':'')+saved.detail);$('#ackAlarm').textContent='ALARM DEAKTIVIEREN';}}catch{activeAlarm=null}}
async function notify(title,body){if(state.settings.notifications&&'Notification'in window&&Notification.permission==='granted')new Notification(title,{body})}
function hideAlarm(){$('#securityAlarm').classList.remove('show');}
$('#ackAlarm').addEventListener('click',deactivateAlarm);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&activeAlarm)startAlarmTone()});
document.addEventListener('pointerdown',()=>{if(activeAlarm&&alarmAudioContext?.state==='suspended')alarmAudioContext.resume().catch(()=>{})},{passive:true});
$('#testAlarmButton').addEventListener('click',testAlarmDemo);
$('#testAlarmDemoButton').addEventListener('click',testAlarmDemo);
cameraEngine?.addEventListener('motion',e=>{if(state.settings.cameraEnabled===false||state.settings.motionSensorEnabled===false)return;const d=e.detail||{};log('Bewegung erkannt',d.cameraName||'Kamera','alarm');if(state.settings.alarmEnabled!==false)activateAlarm((d.cameraName||'Kamera')+' · Bewegung erkannt');notify('VEXORA SECURITY','Bewegung erkannt: '+(d.cameraName||'Kamera'));sendDiscordSecurityEvent('motion',d.cameraName||'Kamera','Bewegung erkannt');});
async function testAlarmDemo(){if(state.settings.alarmEnabled===false){toast('Alarmanlage ist deaktiviert. Aktiviere sie zuerst in den Einstellungen.');return}log('DEMO-ALARM ausgelöst','Manueller Test – kein echter Rauch-, Bewegungs- oder Hardwarealarm.','demo');activateAlarm('Dies ist ein Testalarm. Es wurde kein echter Sensor ausgelöst.',{demo:true});notify('VEXORA · DEMO-ALARM','Testalarm aktiv. Öffne VEXORA und deaktiviere den Alarm über die rote Alarmansicht.');if('Notification'in window&&Notification.permission==='default'){try{const permission=await Notification.requestPermission();if(permission==='granted'){try{new Notification('VEXORA · DEMO-ALARM',{body:'Der Demoalarm ist aktiv. Zum Beenden VEXORA öffnen und Alarm deaktivieren.',tag:'vexora-active-alarm',requireInteraction:true})}catch{}}}catch{}}toast('Demoalarm aktiv – zum Beenden „Alarm deaktivieren“ drücken.')}

document.addEventListener('click',e=>{const nav=e.target.closest('[data-view]');if(nav){setView(nav.dataset.view);return}const link=e.target.closest('[data-view-link]');if(link){setView(link.dataset.viewLink);return}if(e.target.closest('[data-action="add-camera"]')){addCamera();return}const manage=e.target.closest('[data-camera]');if(manage){const c=state.cameras.find(x=>x.id===manage.dataset.camera);if(!c)return;modal('Kamera verwalten','<p><strong>'+escapeHTML(c.name)+'</strong></p><p class="muted">Status: Noch nicht verbunden · Engine wartet auf kompatiblen lokalen Kamera-Adapter.</p><div class="featuregrid"><button class="featurebtn" disabled><strong>▣ Livebild</strong><span>Lokaler Videostream nicht verfügbar</span></button><button class="featurebtn" disabled><strong>◖ Mikrofon / Hören</strong><span>Audio-Endpunkt nicht verfügbar</span></button><button class="featurebtn" disabled><strong>◉ Sprechanlage</strong><span>Audio-Sendeweg nicht verfügbar</span></button><button class="featurebtn" disabled><strong>⌁ Bewegungsmelder</strong><span>PIR-Steuerung nicht verfügbar</span></button><button class="featurebtn" disabled><strong>♫ Kamera-Piepton</strong><span>Signalton-Befehl nicht verfügbar</span></button><button class="featurebtn" disabled><strong>◌ Kameraprivatsphäre</strong><span>Hardware-Abdeckung nicht verfügbar</span></button></div><div class="notice">Diese Schalter bleiben gesperrt, bis das genaue Kameramodell und sein lokales Steuerprotokoll bestätigt sind. So zeigen wir keine Scheinfunktionen an.</div>','<button class="btn" id="closeManage">Schließen</button><button class="btn danger" id="deleteCam">Kamera entfernen</button>');$('#closeManage').onclick=closeModal;$('#deleteCam').onclick=()=>{state.cameras=state.cameras.filter(x=>x.id!==c.id);save();closeModal();log('Kamera entfernt',c.name);toast('Kamera aus lokaler Liste entfernt.')} }});
let currentDeviceIdentity=null;
async function loadDeviceIdentity(){
 const status=$('#deviceIdentityStatus'),copy=$('#copyDeviceIdentity'),create=$('#createDeviceIdentity');
 try{
  currentDeviceIdentity=await window.VexoraDeviceCrypto.getExistingIdentity();
  if(!currentDeviceIdentity){status.className='notice';status.textContent='Noch keine Geräteidentität auf diesem Browser angelegt.';copy.disabled=true;return;}
  status.className='notice good';
  status.innerHTML='Geräteidentität auf diesem Browser vorhanden.<br><strong>Fingerprint (SHA-256):</strong><br><code style="overflow-wrap:anywhere">'+currentDeviceIdentity.fingerprint+'</code><br><span class="small">Privater Schlüssel: lokal gespeichert · nicht exportierbar</span>';
  copy.disabled=false;create.textContent='Identität aktualisieren';
 }catch(error){
  status.className='notice';status.textContent='Geräteidentität konnte nicht geladen werden: '+String(error.message||error);
 }
}
async function refreshSecurityAccount(){
 const status=$('#supabaseAuthStatus'),signIn=$('#securitySignIn'),signUp=$('#securitySignUp'),signOut=$('#securitySignOut'),refresh=$('#securityRefreshDevices'),register=$('#securityRegisterDevice'),list=$('#securityDeviceList');
 try{
  const user=await window.VexoraSupabaseSecurity.getUser();
  const signedIn=!!user;
  signIn.disabled=signedIn;signUp.disabled=signedIn;signOut.disabled=!signedIn;refresh.disabled=!signedIn;
  register.disabled=!signedIn;
  if(!signedIn){status.className='notice';status.textContent='Nicht angemeldet. Melde dich an, um deine Geräte zu verwalten.';list.className='empty';list.textContent='Nach der Anmeldung kannst du dieses Gerät hinzufügen und weitere Geräte freigeben.';return;}
  status.className='notice good';status.textContent='Angemeldet als '+(user.email||'VEXORA-Konto')+'. Deine Geräteliste ist geschützt.';
  const devices=await window.VexoraSupabaseSecurity.listDevices();
  if(!devices.length){list.className='empty';list.textContent='Noch keine Geräte hinzugefügt. Tippe auf „Dieses Gerät hinzufügen“, um diesen Browser zu registrieren.';return;}
  list.className='device-list';
  list.innerHTML=devices.map(d=>{
   const stateLabel=d.status==='active'?'Freigegeben':d.status==='revoked'?'Widerrufen':'Wartet auf Freigabe';
   const actions=d.status==='pending'?'<button class="btn primary" data-approve-device="'+escapeHTML(d.id)+'">Freigeben</button>':'';
   const revoke=d.status!=='revoked'?'<button class="btn danger" data-revoke-device="'+escapeHTML(d.id)+'">Widerrufen</button>':'';
   return '<div class="setting device-row"><div style="min-width:0"><strong>'+escapeHTML(d.label)+'</strong><p>Fingerprint: '+escapeHTML(d.fingerprint)+'<br>Status: '+stateLabel+'</p></div><div class="row device-actions" style="flex:0 0 auto;gap:6px">'+actions+revoke+'</div></div>';
  }).join('');
 }catch(error){status.className='notice';status.textContent='Verbindung nicht möglich: '+String(error.message||error).slice(0,200);}
}
async function securityAuthAction(action){
 const email=$('#securityEmail').value.trim(),password=$('#securityPassword').value;
 if(!email||!password){toast('Bitte E-Mail-Adresse und Passwort eintragen.');return;}
 if(password.length<8){toast('Das Passwort muss mindestens 8 Zeichen haben.');return;}
 const button=action==='signup'?$('#securitySignUp'):$('#securitySignIn');
 let needsEmailConfirmation=false;
 button.disabled=true;
 try{
  if(action==='signup'){
   const result=await window.VexoraSupabaseSecurity.signUp(email,password);
   if(result.access_token){toast('Konto erstellt und angemeldet.');}
   else{needsEmailConfirmation=true;toast('E-Mail-Bestätigung erforderlich.');}
  }else{await window.VexoraSupabaseSecurity.signIn(email,password);toast('Anmeldung erfolgreich.');}
  $('#securityPassword').value='';
  await refreshSecurityAccount();
  if(needsEmailConfirmation){$('#supabaseAuthStatus').className='notice';$('#supabaseAuthStatus').textContent='Konto erstellt. Bitte bestätige zuerst deine E-Mail-Adresse über den Link in deinem Postfach. Danach kannst du dich anmelden.';}
 }catch(error){$('#supabaseAuthStatus').className='notice';$('#supabaseAuthStatus').textContent='Anmeldung fehlgeschlagen: '+String(error.message||error).slice(0,200);toast('Anmeldung fehlgeschlagen.');}
 finally{button.disabled=false;await refreshSecurityAccount();}
}
$('#securitySignIn').onclick=()=>securityAuthAction('signin');
$('#securitySignUp').onclick=()=>securityAuthAction('signup');
$('#securitySignOut').onclick=async()=>{try{await window.VexoraSupabaseSecurity.signOut();await refreshSecurityAccount();toast('Abgemeldet.');}catch(error){toast('Abmeldung nicht vollständig: '+String(error.message||error));}};
$('#securityRefreshDevices').onclick=refreshSecurityAccount;
$('#securityRegisterDevice').onclick=async()=>{
 const button=$('#securityRegisterDevice');button.disabled=true;
 try{
  currentDeviceIdentity=await window.VexoraDeviceCrypto.getIdentity();
  await window.VexoraSupabaseSecurity.registerDevice('VEXORA · '+(navigator.userAgentData?.platform||'Dieses Gerät'),await window.VexoraDeviceCrypto.exportIdentity());
  await loadDeviceIdentity();toast('Gerät hinzugefügt. Es wartet auf deine Freigabe.');
 }catch(error){toast('Gerät konnte nicht hinzugefügt werden: '+String(error.message||error).slice(0,160));}
 finally{await refreshSecurityAccount();}
};
$('#securityDeviceList').addEventListener('click',async e=>{
 const approve=e.target.closest('[data-approve-device]'),revoke=e.target.closest('[data-revoke-device]'),target=approve||revoke;if(!target)return;
 target.disabled=true;
 try{
  if(approve){const ok=await window.VexoraSupabaseSecurity.approveDevice(approve.dataset.approveDevice);toast(ok?'Gerät freigegeben.':'Gerät konnte nicht freigegeben werden.');}
  else{if(!confirm('Dieses Gerät wirklich widerrufen?'))return;const ok=await window.VexoraSupabaseSecurity.revokeDevice(revoke.dataset.revokeDevice);toast(ok?'Gerätezugriff widerrufen.':'Gerät konnte nicht widerrufen werden.');}
  await refreshSecurityAccount();
 }catch(error){toast('Geräteaktion fehlgeschlagen: '+String(error.message||error).slice(0,160));}
 finally{target.disabled=false;}
});
$('#createDeviceIdentity').onclick=async()=>{
 const button=$('#createDeviceIdentity');button.disabled=true;
 try{currentDeviceIdentity=await window.VexoraDeviceCrypto.getIdentity();await loadDeviceIdentity();await refreshSecurityAccount();toast('Lokale Geräteidentität bereit.');}
 catch(error){toast('Geräteidentität konnte nicht erstellt werden: '+String(error.message||error));}
 finally{button.disabled=false;}
};
$('#copyDeviceIdentity').onclick=async()=>{try{const pkg=await window.VexoraDeviceCrypto.exportIdentity();await navigator.clipboard.writeText(JSON.stringify(pkg));toast('Öffentliche Geräteidentität kopiert.');}catch{toast('Kopieren nicht möglich.');}};
loadDeviceIdentity().then(refreshSecurityAccount);
$('#createToken').onclick=createToken;$('#resetToken').onclick=resetToken;$('#clearEvents').onclick=()=>{state.events=[];save();render();toast('Protokoll geleert.')};$('#enableNotifications').onclick=async()=>{if(!('Notification'in window)){toast('Dieser Browser unterstützt keine Benachrichtigungen.');return}const p=await Notification.requestPermission();state.settings.notifications=p==='granted';save();render();toast(p==='granted'?'Benachrichtigungen aktiviert.':'Berechtigung nicht erteilt.')};
[['saveEvents','saveEvents'],['alarmSound','alarmSound'],['notifyToggle','notifications'],['cameraEnabled','cameraEnabled'],['alarmEnabled','alarmEnabled'],['motionSensorEnabled','motionSensorEnabled'],['voiceAnnouncements','voiceAnnouncements']].forEach(([id,key])=>$('#'+id).addEventListener('change',e=>{state.settings[key]=e.target.checked;save();if(key==='cameraEnabled')announceSetting(e.target.checked?'Kamera wird eingeschaltet.':'Kamera wird ausgeschaltet.');else if(key==='alarmSound'){announceSetting(e.target.checked?'Ton für Kamera wird aktiviert.':'Ton für Kamera wird deaktiviert.');if(e.target.checked&&activeAlarm)startAlarmTone();else stopAlarmTone();}else if(key==='alarmEnabled'){announceSetting(e.target.checked?'Alarmanlage aktiviert.':'Alarm deaktiviert.');if(!e.target.checked){deactivateAlarm();}else if(activeAlarm){showAlarm((activeAlarm.demo?'DEMO-ALARM · ':'')+activeAlarm.detail);}}else if(key==='motionSensorEnabled')announceSetting(e.target.checked?'Bewegungsmelder aktiviert.':'Bewegungsmelder deaktiviert.');else if(key==='voiceAnnouncements'&&e.target.checked)announceSetting('Sprachansagen aktiviert.')}));
$('#discordBridgeUrl').value=state.settings.discordBridgeUrl||'https://vexora-discord.dustinleon11.workers.dev/api/security/event';
function updateDiscordBridgeStatus(){const ready=!!(state.settings.discordBridgeUrl&&state.settings.discordBridgeSecret);$('#discordBridgeStatus').textContent=ready?'Einweg-Meldeverbindung lokal konfiguriert. Worker-Schlüssel und Empfänger müssen serverseitig passend gesetzt sein.':'Noch nicht eingerichtet. Der Einmalschlüssel muss zusätzlich als Worker-Secret in Cloudflare hinterlegt werden.';}
updateDiscordBridgeStatus();
$('#saveDiscordBridge').onclick=()=>{const raw=$('#discordBridgeUrl').value.trim();let u;try{u=new URL(raw)}catch{toast('Bitte eine gültige Worker-URL eintragen.');return}if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/api/security/event'){toast('Erlaubt ist nur HTTPS mit dem Pfad /api/security/event.');return}state.settings.discordBridgeUrl=u.toString();save();updateDiscordBridgeStatus();toast('Discord-Endpunkt lokal gespeichert.')};
$('#generateDiscordSecret').onclick=()=>{if(state.settings.discordBridgeSecret&&!confirm('Einen neuen Schlüssel erzeugen? Der bisherige Schlüssel funktioniert danach nicht mehr, sobald du den Worker ebenfalls umstellst.'))return;const secret=randomToken();state.settings.discordBridgeSecret=secret;save();modal('Discord-Einmalschlüssel','<p>Kopiere diesen 64-stelligen Schlüssel jetzt. Er wird in dieser Ansicht nur einmal angezeigt. Trage ihn als Cloudflare Worker-Secret <code>VEXORA_SECURITY_EVENT_SECRET</code> ein.</p><div class="token" id="discordSecretValue">'+secret+'</div><div class="notice">Der Bot kann mit diesem Schlüssel nur fest definierte Ereignismeldungen empfangen. Er erhält keinen Kamera-Zugriff.</div>','<button class="btn" id="copyDiscordSecret">Schlüssel kopieren</button><button class="btn primary" id="ackDiscordSecret">Fertig</button>');$('#copyDiscordSecret').onclick=async()=>{try{await navigator.clipboard.writeText(secret);toast('Schlüssel kopiert.')}catch{toast('Bitte den Schlüssel manuell kopieren.')}};$('#ackDiscordSecret').onclick=()=>{closeModal();updateDiscordBridgeStatus();}};
async function sendDiscordSecurityEvent(eventType,cameraName='VEXORA Security',detail=''){if(!state.settings.discordBridgeUrl||!state.settings.discordBridgeSecret)return false;try{const bridge=new window.VexoraDiscordEventBridge({url:state.settings.discordBridgeUrl,secret:state.settings.discordBridgeSecret});await bridge.send({eventType,cameraName,detail});return true}catch(error){console.warn('VEXORA Discord bridge:',error.message);return false}}
$('#testDiscordBridge').onclick=async()=>{if(!state.settings.discordBridgeUrl||!state.settings.discordBridgeSecret){toast('Bitte zuerst Worker-URL speichern und Einmalschlüssel erzeugen.');return}$('#testDiscordBridge').disabled=true;const ok=await sendDiscordSecurityEvent('test_alarm','VEXORA Security','Manueller Verbindungstest');$('#testDiscordBridge').disabled=false;toast(ok?'Testmeldung an VEXORA Bot gesendet.':'Test fehlgeschlagen. Worker-URL, Secret und Discord-Empfänger prüfen.')};
$('#runDiagnostics').onclick=async()=>{
 const output=$('#diagnosticsResults'),button=$('#runDiagnostics');
 button.disabled=true;output.className='notice';output.textContent='System wird geprüft …';
 const checks=[];
 const add=(name,ok,detail)=>checks.push({name,ok,detail});
 add('Sichere HTTPS-Verbindung',!!window.isSecureContext&&!!crypto?.subtle,window.isSecureContext?'Sicherer Browser-Kontext aktiv.':'Erforderlich für WebCrypto und geschützte Gerätefunktionen.');
 let storageOk=false;try{const k='vexora.security.diag';localStorage.setItem(k,'1');storageOk=localStorage.getItem(k)==='1';localStorage.removeItem(k)}catch{}
 add('Lokaler Speicher',storageOk,storageOk?'Einstellungen können lokal gespeichert werden.':'Browser-Speicher ist blockiert oder voll.');
 add('IndexedDB',!!window.indexedDB,window.indexedDB?'Lokale Schlüsselablage wird vom Browser unterstützt.':'Geräteidentität kann hier nicht sicher abgelegt werden.');
 add('Web Crypto',!!crypto?.subtle&&!!crypto?.getRandomValues,crypto?.subtle?'Kryptografische Browser-API verfügbar.':'Kryptografische Browser-API fehlt.');
 let sw=false;try{sw='serviceWorker'in navigator&&!!(await navigator.serviceWorker.getRegistration('./'))}catch{}
 add('Offline-App',sw,sw?'Service Worker ist registriert.':'Service Worker noch nicht registriert; Seite über HTTPS neu laden.');
 const adapters=cameraEngine?.adapters?.size||0;
 add('Kamera-Treiber',adapters>0,adapters?adapters+' geprüfte Adapter registriert.':'Kein bestätigter Kamera-Treiber registriert. Livebild, Audio und Hardwaresteuerung bleiben deshalb gesperrt.');
 add('Supabase-Modul',!!window.VexoraSupabaseSecurity?.configured,window.VexoraSupabaseSecurity?.configured?'Kontomodul ist eingebunden.':'Supabase-Modul wurde nicht geladen.');
 let account='Anmeldestatus nicht geprüft.';
 try{const user=await window.VexoraSupabaseSecurity?.getUser();account=user?'Angemeldet: '+(user.email||'Konto vorhanden'):'Nicht angemeldet.';add('Supabase-Sitzung',true,account)}catch(error){add('Supabase-Verbindung',false,String(error.message||error).slice(0,140))}
 add('Discord-Meldungen',!!(state.settings.discordBridgeUrl&&state.settings.discordBridgeSecret),state.settings.discordBridgeUrl&&state.settings.discordBridgeSecret?'Lokal konfiguriert. Für den echten Verbindungstest bitte „Test-DM senden“ verwenden.':'Worker-URL oder Einmalschlüssel fehlt.');
 const failed=checks.filter(x=>!x.ok).length;
 output.className='notice '+(failed?'':'good');
 output.innerHTML='<strong>'+ (failed?failed+' Punkt(e) benötigen Aufmerksamkeit.':'Alle geprüften Browser-Grundlagen sind bereit.')+'</strong><div style="margin-top:10px;display:grid;gap:8px">'+checks.map(x=>'<div><strong style="color:'+(x.ok?'var(--green)':'var(--amber)')+'">'+(x.ok?'✓ ':'! ')+escapeHTML(x.name)+'</strong><div class="small muted">'+escapeHTML(x.detail)+'</div></div>').join('')+'</div>';
 button.disabled=false;
};
$('#exportData').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='vexora-security-local-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Lokaler Export erstellt.')};
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
render();
restoreAlarm();
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
