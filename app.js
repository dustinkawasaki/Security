(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='vexora.security.v1';
const ALARM_KEY='vexora.security.demoAlarm.v1';
const initial={cameras:[],events:[],tokenHash:null,tokenCreated:false,settings:{saveEvents:true,alarmSound:true,notifications:false,cameraEnabled:true,alarmEnabled:true,motionSensorEnabled:true,voiceAnnouncements:true,armedMode:'disarmed',alarmMode:'silent',motionAction:'notify'}};
let cameraEngine=null;try{if(typeof window.VexoraCameraEngine==='function')cameraEngine=new window.VexoraCameraEngine();}catch(error){console.warn('VEXORA camera engine unavailable; camera-free demo remains available.',error)}
let activeAlarm=null, alarmAudioContext=null, alarmOscillator=null, alarmGain=null, alarmToneTimer=null;
let state;try{state={...initial,...JSON.parse(localStorage.getItem(KEY)||'{}')};state.settings={...initial.settings,...(state.settings||{})};delete state.settings.discordBridgeSecret;delete state.settings.discordBridgeUrl;localStorage.setItem(KEY,JSON.stringify(state));}catch{state=structuredClone(initial)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Speicher voll – Daten konnten nicht gesichert werden.')}};
const stamp=()=>new Date().toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'});
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function log(title,detail,type='info'){if(state.settings.saveEvents){state.events.unshift({id:crypto.randomUUID(),title,detail,time:stamp(),type});state.events=state.events.slice(0,100);save()}render()}
function setView(id){$$('.view').forEach(v=>v.classList.toggle('active',v.id===id));$$('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===id));$('#pageTitle').textContent=({dashboard:'Guten Tag.',cameras:'Kameras',events:'Ereignisse',security:'Sicherheit & Zugriff',medical:'VEXORA Medical',settings:'Einstellungen'})[id]||'Vexora Security'}
function cameraCard(c){return '<div class="camera-tile" style="grid-column:span 6"><div class="camera-screen camera-stage" data-camera-stage="'+escapeHTML(c.id)+'"><span class="camtag">KAMERA</span><span class="camtag right">NICHT VERBUNDEN</span><div class="camplaceholder"><div class="camicon">▣</div><strong>'+escapeHTML(c.name)+'</strong><p>Noch kein Livebild verbunden – Einrichtung erforderlich</p></div><div class="camera-overlay-controls"><button class="camera-control" type="button" data-cam-action="fullscreen" data-cam-id="'+escapeHTML(c.id)+'" title="Vollbild">⛶</button><button class="camera-control" type="button" data-cam-action="listen" data-cam-id="'+escapeHTML(c.id)+'" title="Audio – noch nicht verbunden" disabled>🔊</button><button class="camera-control" type="button" data-cam-action="talk" data-cam-id="'+escapeHTML(c.id)+'" title="Mikrofon – noch nicht verbunden" disabled>🎙</button><button class="camera-control" type="button" data-cam-action="snapshot" data-cam-id="'+escapeHTML(c.id)+'" title="Schnappschuss – noch nicht verbunden" disabled>📷</button></div></div><div class="caminfo"><div><strong>'+escapeHTML(c.name)+'</strong><p>'+escapeHTML(c.model||'Modell nicht angegeben')+' · '+escapeHTML(c.location||'Standort offen')+'</p></div><button class="btn" data-camera="'+escapeHTML(c.id)+'">Verwalten</button></div></div>'}
function render(){const cams=state.cameras||[],events=state.events||[];$('#cameraCount').innerHTML=cams.length+' <span>Geräte</span>';$('#alarmCount').innerHTML=(activeAlarm&&!activeAlarm.demo?1:0)+' <span>offen</span>';$('#eventCount').textContent=events.filter(e=>e.time?.startsWith(new Date().toLocaleDateString('de-DE'))).length;
$('#dashboardCameras').innerHTML=cams.length?cams.slice(0,2).map(c=>cameraCard(c)).join(''):'<div class="empty" style="grid-column:1/-1"><div style="font-size:25px">▣</div><p>Noch keine Kamera eingerichtet.</p><button class="btn primary" data-action="add-camera">Erste Kamera hinzufügen</button></div>';
$('#cameraList').innerHTML=cams.length?cams.map(c=>cameraCard(c)).join(''):'<div class="empty full"><p>Noch keine Kameras vorhanden.</p><button class="btn primary" data-action="add-camera">Kamera hinzufügen</button></div>';
const eventHTML=events.length?events.map(e=>'<div class="event"><div class="eventicon">'+(e.type==='alarm'?'⚠':'⌁')+'</div><div><strong>'+escapeHTML(e.title)+'</strong><p>'+escapeHTML(e.detail)+'</p></div><span class="eventtime">'+escapeHTML(e.time)+'</span></div>').join(''):'<div class="empty">Noch keine Ereignisse gespeichert.</div>';
$('#recentEvents').innerHTML=events.slice(0,4).map(e=>'<div class="event"><div class="eventicon">⌁</div><div><strong>'+escapeHTML(e.title)+'</strong><p>'+escapeHTML(e.detail)+'</p></div></div>').join('')||'<div class="empty">Keine Meldungen</div>';$('#eventList').innerHTML=eventHTML;
$('#tokenState').innerHTML=state.tokenHash?'<div class="notice good">Ein einmaliger Einrichtungs-Code wurde auf diesem Browser angelegt. Der Klartext wird nicht gespeichert und kann nicht erneut angezeigt werden.</div><p class="muted small">Prüfwert vorhanden · '+(state.tokenCreated?'Erstellt':'')+'</p>':'<div class="notice">Noch kein Einrichtungs-Code vorhanden. Erstelle einen Code, um die spätere sichere Geräte-Kopplung vorzubereiten.</div>';
$('#saveEvents').checked=state.settings.saveEvents;$('#alarmSound').checked=state.settings.alarmSound;$('#notifyToggle').checked=state.settings.notifications;$('#cameraEnabled').checked=state.settings.cameraEnabled!==false;$('#alarmEnabled').checked=state.settings.alarmEnabled!==false;$('#motionSensorEnabled').checked=state.settings.motionSensorEnabled!==false;$('#voiceAnnouncements').checked=state.settings.voiceAnnouncements!==false;$('#armedMode').value=state.settings.armedMode||'disarmed';$('#alarmMode').value=state.settings.alarmMode||'silent';$('#motionAction').value=state.settings.motionAction||'notify';
}
function modal(title,body,actions){$('#modalContent').innerHTML='<h2>'+title+'</h2>'+body+'<div class="modalactions">'+actions+'</div>';$('#modal').classList.remove('hidden')}
function closeModal(){$('#modal').classList.add('hidden')}
function addCamera(){
 const body='<p>Wähle zuerst den Kameratyp. Danach zeigt VEXORA den einfachsten passenden Einrichtungsweg.</p><div class="field"><label>HERSTELLER / MODELL</label><select id="cameraModelChoice"><option value="XIAOVV / V380 Pro – genaue Variante prüfen">XIAOVV / V380 Pro</option><option value="Andere V380-Kamera">Andere V380-Kamera</option><option value="ONVIF / RTSP-Netzwerkkamera">ONVIF / RTSP-Netzwerkkamera</option><option value="Anderes Kameramodell">Anderes Kameramodell</option></select></div><div class="notice">Einfachster Weg für V380: Kamera zuerst wie bisher in V380 Pro eingerichtet lassen. VEXORA kann sie dann ohne QR-Code, Seriennummer oder IP-Adresse als Gerät vormerken. Das allein schaltet aber noch keinen Live-Stream frei.</div><div class="featuregrid"><button class="featurebtn" data-setup-method="v380"><strong>▣ Mit Hersteller-App eingerichtet</strong><span>Einfacher Weg für V380 / XIAOVV – keine IP nötig</span></button><button class="featurebtn" data-setup-method="wifi"><strong>⌁ Andere lokale Kamera</strong><span>Manuelle Netzwerkverbindung, falls unterstützt</span></button></div>';
 modal('Kamera hinzufügen',body,'<button class="btn" id="cancelModal">Abbrechen</button>');
 $('#cancelModal').onclick=closeModal;
 // Setup buttons are handled by the delegated click listener below.
}
function showCameraSetup(method, detected={}){
 const labels={wifi:'WLAN / IP-Adresse',bluetooth:'Gerät in der Nähe suchen',qr:'QR-Code',serial:'Seriennummer / Gerätecode',v380:'V380 Pro bereits verbunden'};
 let extra='';
 if(method==='v380') extra='<div class="notice good"><strong>V380 Pro ist bereits eingerichtet?</strong><br>Perfekt. Du musst keinen QR-Code und keine Seriennummer eingeben. Lass die V380-Pro-App auf deinem Handy installiert und die Kamera dort verbunden.</div><div class="notice">Öffne V380 Pro kurz und prüfe, ob deine Kamera online ist. Kehre danach hierher zurück und speichere sie. VEXORA speichert hier nur den Kameradatensatz. Die Hersteller-App wird dadurch nicht in VEXORA eingebettet und es werden noch keine Livebilder oder Steuerbefehle übertragen. Dafür braucht es einen kompatiblen lokalen Vermittler und ein vom genauen Modell unterstütztes Protokoll.</div><a class="btn" href="https://v380.net/" target="_blank" rel="noopener noreferrer">V380 Hersteller-Website</a>';
 if(method==='wifi') extra='<div class="notice">Verbinde dein Handy zuerst über die WLAN-Einstellungen mit demselben Netzwerk wie die Kamera. Webseiten dürfen WLAN-Netze aus Sicherheitsgründen nicht selbst durchsuchen oder dein Handy-WLAN umstellen.</div><div class="field"><label>LOKALE IP-ADRESSE (falls bekannt)</label><input id="camHost" maxlength="45" placeholder="z. B. 192.168.1.50"></div>';
 if(method==='bluetooth') extra='<div class="notice">Diese Suche öffnet die Bluetooth-Geräteauswahl deines Handys (nur in unterstützten Browsern über HTTPS). Sie findet Bluetooth-Geräte, nicht WLAN-Kameras. Viele V380-Kameras nutzen WLAN und erscheinen hier deshalb möglicherweise nicht. Auch ein gefundenes Gerät ist noch nicht automatisch mit VEXORA steuerbar.</div><button class="btn primary" id="findBluetooth">Bluetooth-Geräte in der Nähe suchen</button><p class="small muted" id="bluetoothStatus">Noch keine Suche gestartet.</p>';
 if(method==='qr') extra='<div class="notice">Erlaube den Kamerazugriff zum Scannen. Falls dein Browser keinen QR-Scanner bereitstellt, kannst du den Code alternativ mit einer anderen Kamera-App lesen und die Seriennummer unten eintragen. Bitte keine WLAN-Passwörter hier einfügen.</div><video id="qrVideo" playsinline muted style="display:none;width:100%;max-height:220px;border-radius:10px;background:#000"></video><button class="btn" id="startQr">QR-Code scannen</button><p class="small muted" id="qrStatus">Kamerascanner noch nicht gestartet.</p><div class="field"><label>SERIENNUMMER / GERÄTE-ID AUS DEM QR-CODE</label><input id="camSerial" maxlength="80" placeholder="Nur Geräte-ID, keine Passwörter"></div>';
 if(method==='serial') extra='<div class="field"><label>SERIENNUMMER / GERÄTE-ID</label><input id="camSerial" maxlength="80" placeholder="Nummer von Verpackung oder Kamera"></div><p class="small muted">Ein reiner Gerätecode kann ein Modell identifizieren, aber nicht automatisch beweisen, dass du Eigentümer bist. Dafür ist später eine Bestätigung direkt an der Kamera nötig.</p>';
 const name=detected.name||'',model=detected.model||'',serial=detected.serial||'';
 modal(labels[method]+' – Einrichtung','<p>Trage die Angaben ein. Felder, die du nicht kennst, kannst du leer lassen.</p><div class="field"><label>KAMERANAME</label><input id="camName" maxlength="40" placeholder="z. B. Hauseingang" value="'+escapeHTML(name)+'"></div><div class="field"><label>HERSTELLER / MODELL</label><input id="camModel" maxlength="80" placeholder="z. B. XIAOVV 2K Solar" value="'+escapeHTML(model)+'"></div><div class="field"><label>STANDORT</label><input id="camLocation" maxlength="60" placeholder="z. B. Haustür"></div>'+extra+'<div class="notice">Status nach dem Speichern: „Einrichtung offen“. Es wird noch kein Livebild geladen und keine Kamera als sicher verbunden markiert.</div>','<button class="btn" id="backSetup">Zurück</button><button class="btn primary" id="saveCam">Kamera speichern</button>');
 let selectedBluetoothName='';
 let qrStream=null, qrTimer=null;
 const stopQr=()=>{if(qrTimer)clearInterval(qrTimer);if(qrStream)qrStream.getTracks().forEach(t=>t.stop());qrTimer=null;qrStream=null;};
 $('#backSetup').onclick=()=>{stopQr();addCamera();};
 $('#saveCam').onclick=()=>{
  const camName=$('#camName').value.trim(), camModel=$('#camModel').value.trim(), camSerial=$('#camSerial')?.value.trim()||serial, camHost=$('#camHost')?.value.trim()||'';
  if(!camName){toast('Bitte einen Kameranamen eingeben.');return;}
  if(camSerial && !/^[A-Za-z0-9._:-]{4,80}$/.test(camSerial)){toast('Bitte nur die Seriennummer oder Geräte-ID eingeben – keine Passwörter.');return;}
  state.cameras.push({id:crypto.randomUUID(),name:camName,model:camModel,location:$('#camLocation').value.trim(),host:camHost,serial:camSerial,setupMethod:method,connectionMode:method==='v380'?'manufacturer-app':'pending',bluetoothName:selectedBluetoothName,status:'pending'});
  stopQr();save();closeModal();log('Kamera vorgemerkt',camName+' · '+labels[method]);toast(method==='v380'?'Kameradatensatz gespeichert. Livebild und Steuerung sind noch nicht verbunden.':'Kamera gespeichert. Verbindung und Gerätekompatibilität sind noch nicht bestätigt.');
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
async function resetToken(){
 if(!state.tokenHash||!state.tokenCreated){
  state.tokenHash=null;state.tokenCreated=false;save();render();
  modal('Noch kein Token eingerichtet','<p>Auf diesem Gerät ist kein bestätigter Einrichtungs-Token vorhanden. Du musst keinen 64-stelligen PIN eingeben. Starte jetzt einfach die erste Einrichtung.</p><div class="notice good">Es wird kein alter Token benötigt, weil noch keiner als erstellt markiert ist.</div>','<button class="btn" id="cancelReset">Abbrechen</button><button class="btn primary" id="startFirstToken">Einrichtungs-Code erstellen</button>');
  $('#cancelReset').onclick=closeModal;$('#startFirstToken').onclick=()=>{closeModal();createToken()};return;
 }
 let owner;
 try{owner=await window.VexoraSupabaseSecurity.getUser();}catch(error){toast('Kontoprüfung nicht möglich: '+String(error.message||error));return;}
 if(!owner){toast('Bitte melde dich zuerst mit deinem VEXORA-Konto an.');return;}
 modal('Token sicher wiederherstellen','<p>Du hast bereits einen Token erstellt, aber ihn nicht mehr? Bestätige dein VEXORA-Konto erneut. Der alte Token wird erst danach ungültig.</p><div class="field"><label>KONTO-E-MAIL</label><input id="recoveryEmail" type="email" autocomplete="username" value="'+escapeHTML(owner.email||'')+'"></div><div class="field"><label>KONTO-PASSWORT</label><input id="recoveryPassword" type="password" autocomplete="current-password" placeholder="Passwort erneut eingeben"></div><div class="notice">Die Anmeldung wird nur zur Prüfung verwendet. Das Passwort wird nicht in VEXORA gespeichert.</div>','<button class="btn" id="cancelReset">Abbrechen</button><button class="btn danger" id="confirmReset">Eigentümer bestätigen & zurücksetzen</button>');
 $('#cancelReset').onclick=closeModal;
 $('#confirmReset').onclick=async()=>{
  const email=$('#recoveryEmail').value.trim(),password=$('#recoveryPassword').value;
  if(!email||!password){toast('Bitte E-Mail und Passwort eingeben.');return;}
  const confirmButton=$('#confirmReset');confirmButton.disabled=true;
  try{
   const verified=await window.VexoraSupabaseSecurity.verifyCredentials(email,password);
   if(verified.id!==owner.id)throw new Error('Das Konto stimmt nicht mit dem aktuell angemeldeten Eigentümerkonto überein.');
   state.tokenHash=null;state.tokenCreated=false;save();closeModal();
   log('Sicherheitstoken wiederhergestellt','Eigentümer wurde erneut über das angemeldete VEXORA-Konto bestätigt; alter Token-Prüfwert gelöscht.','security');
   toast('Alter Token ungültig. Erstelle jetzt einen neuen Einrichtungs-Code.');
   createToken();
  }catch(error){toast('Wiederherstellung abgebrochen: '+String(error.message||error).slice(0,180));confirmButton.disabled=false;}
 };
}
function announceSetting(message){if(!state.settings.voiceAnnouncements||!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window))return;try{window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(message);utterance.lang='de-DE';utterance.rate=0.92;const germanVoice=window.speechSynthesis.getVoices().find(v=>/^de(-|_)/i.test(v.lang));if(germanVoice)utterance.voice=germanVoice;window.speechSynthesis.speak(utterance)}catch{}}
function stopAlarmTone(){if(alarmToneTimer){clearInterval(alarmToneTimer);alarmToneTimer=null}try{if(alarmOscillator){alarmOscillator.stop();alarmOscillator.disconnect()}}catch{}try{alarmGain?.disconnect()}catch{}alarmOscillator=null;alarmGain=null;if(alarmAudioContext){alarmAudioContext.close().catch(()=>{});alarmAudioContext=null}}
function startAlarmTone(){if(!state.settings.alarmSound||state.settings.alarmEnabled===false||state.settings.alarmMode!=='audible')return;if(alarmAudioContext&&alarmOscillator){if(alarmAudioContext.state==='suspended')alarmAudioContext.resume().catch(()=>{});return}try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;alarmAudioContext=new Ctx();alarmOscillator=alarmAudioContext.createOscillator();alarmGain=alarmAudioContext.createGain();alarmOscillator.type='sawtooth';alarmOscillator.frequency.value=720;alarmGain.gain.value=.0001;alarmOscillator.connect(alarmGain);alarmGain.connect(alarmAudioContext.destination);alarmOscillator.start();alarmAudioContext.resume?.().catch(()=>{});const sweep=()=>{if(!activeAlarm||!alarmAudioContext||!alarmGain||!alarmOscillator)return;const now=alarmAudioContext.currentTime;const f=alarmOscillator.frequency;f.cancelScheduledValues(now);f.setValueAtTime(720,now);f.linearRampToValueAtTime(1580,now+.38);f.linearRampToValueAtTime(720,now+.78);alarmGain.gain.setTargetAtTime(.055,now,.025)};sweep();alarmToneTimer=setInterval(sweep,780)}catch{stopAlarmTone()}}
function showAlarm(detail){if(state.settings.alarmEnabled===false)return;$('#alarmDetails').textContent=detail||'VEXORA hat einen Alarm erkannt.';$('#securityAlarm').classList.add('show');$('#ackAlarm').textContent='ALARM DEAKTIVIEREN';startAlarmTone();if(state.settings.alarmMode==='audible')announceSetting('Achtung. VEXORA Sicherheitsalarm. '+(detail||'Ein Ereignis wurde erkannt.'));if(navigator.vibrate)navigator.vibrate([300,120,300]);}
function activateAlarm(detail,{demo=false}={}){if(state.settings.alarmEnabled===false){toast('Alarmanlage ist deaktiviert.');return}activeAlarm={detail:detail||'VEXORA Sicherheitsalarm',demo,startedAt:new Date().toISOString()};try{localStorage.setItem(ALARM_KEY,JSON.stringify(activeAlarm))}catch{}showAlarm((demo?'DEMO-ALARM · ':'')+activeAlarm.detail);if('Notification'in window&&Notification.permission==='granted'){try{new Notification(demo?'VEXORA · DEMO-ALARM':'VEXORA SECURITY',{body:activeAlarm.detail,tag:'vexora-active-alarm',requireInteraction:true})}catch{}}}
function deactivateAlarm(){if(!activeAlarm){hideAlarm();stopAlarmTone();return}const wasDemo=activeAlarm.demo;activeAlarm=null;try{localStorage.removeItem(ALARM_KEY)}catch{}hideAlarm();stopAlarmTone();if(navigator.vibrate)navigator.vibrate(0);log(wasDemo?'Demoalarm deaktiviert':'Alarm bestätigt','Alarm wurde manuell deaktiviert.','info');toast('Alarm deaktiviert.');}
function restoreAlarm(){try{const saved=JSON.parse(localStorage.getItem(ALARM_KEY)||'null');if(saved&&typeof saved.detail==='string'){activeAlarm=saved;showAlarm((saved.demo?'DEMO-ALARM · ':'')+saved.detail);$('#ackAlarm').textContent='ALARM DEAKTIVIEREN';}}catch{activeAlarm=null}}
async function notify(title,body){if(state.settings.notifications&&'Notification'in window&&Notification.permission==='granted')new Notification(title,{body})}
function hideAlarm(){$('#securityAlarm').classList.remove('show');}
$('#ackAlarm').addEventListener('click',deactivateAlarm);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&activeAlarm)startAlarmTone()});
document.addEventListener('pointerdown',()=>{if(activeAlarm&&alarmAudioContext?.state==='suspended')alarmAudioContext.resume().catch(()=>{})},{passive:true});
$('#manualAlarmButton').addEventListener('click',()=>{if(!window.confirm('Manuellen VEXORA-Alarm jetzt auslösen? Es wird kein Notruf abgesetzt.'))return;log('Manueller Alarm ausgelöst','Manuell über die VEXORA-Alarmzentrale gestartet.','alarm');activateAlarm('Manueller Sicherheitsalarm. Bitte Lage prüfen.');});
$('#armedMode').addEventListener('change',e=>{state.settings.armedMode=e.target.value;save();const labels={disarmed:'Überwachung deaktiviert.',home:'Modus Zuhause aktiviert.',away:'Modus Abwesend aktiviert.',night:'Nachtmodus aktiviert.'};announceSetting(labels[e.target.value]||'Überwachungsmodus geändert.');log('Überwachungsmodus geändert',labels[e.target.value]||e.target.value);});
$('#alarmMode').addEventListener('change',e=>{state.settings.alarmMode=e.target.value;save();if(e.target.value==='silent')stopAlarmTone();else if(activeAlarm)startAlarmTone();announceSetting(e.target.value==='silent'?'Stiller Alarmmodus aktiviert.':'Akustischer Alarmmodus aktiviert.');});
$('#motionAction').addEventListener('change',e=>{state.settings.motionAction=e.target.value;save();announceSetting(e.target.value==='alarm'?'Bewegung löst einen Alarm aus.':'Bewegung erzeugt nur eine Benachrichtigung.');});
cameraEngine?.addEventListener('motion',e=>{if(state.settings.cameraEnabled===false||state.settings.motionSensorEnabled===false||state.settings.armedMode==='disarmed')return;const d=e.detail||{},name=d.cameraName||'Kamera';log('Bewegung erkannt',name,'alarm');if(state.settings.motionAction==='alarm'&&state.settings.alarmEnabled!==false){activateAlarm(name+' · Bewegung erkannt');}else{notify('VEXORA SECURITY','Bewegung erkannt: '+name);if(state.settings.alarmMode==='audible')announceSetting('Bewegung erkannt. '+name+'.');}});
document.addEventListener('click',e=>{const nav=e.target.closest('[data-view]');if(nav){setView(nav.dataset.view);return}const link=e.target.closest('[data-view-link]');if(link){setView(link.dataset.viewLink);return}if(e.target.closest('[data-action="add-camera"]')){addCamera();return}const camAction=e.target.closest('[data-cam-action]');if(camAction){const id=camAction.dataset.camId;const action=camAction.dataset.camAction;const stage=document.querySelector('[data-camera-stage="'+CSS.escape(id)+'"]');if(action==='fullscreen'&&stage){if(document.fullscreenElement===stage){document.exitFullscreen?.()}else{stage.requestFullscreen?.().catch(()=>toast('Vollbild wird von diesem Browser nicht unterstützt.'))}return}return}const manage=e.target.closest('[data-camera]');if(manage){const c=state.cameras.find(x=>x.id===manage.dataset.camera);if(!c)return;modal('Kamera verwalten','<p><strong>'+escapeHTML(c.name)+'</strong></p><p class="muted">V380 Pro erkannt · Kamera ist in der Hersteller-App eingerichtet. Direkte VEXORA-Hardwaresteuerung: noch nicht verbunden.</p><div class="featuregrid"><button class="featurebtn" disabled><strong>▣ Livebild</strong><span>Lokaler Videostream noch nicht verbunden</span></button><button class="featurebtn" disabled><strong>◖ Mikrofon / Hören</strong><span>Audio-Endpunkt noch nicht verbunden</span></button><button class="featurebtn" disabled><strong>◉ Sprechanlage</strong><span>Audio-Sendeweg noch nicht verbunden</span></button><button class="featurebtn" disabled><strong>⌁ PIR-Bewegungsmelder</strong><span>Hardware-Schalter wartet auf geprüften Kameratreiber</span></button><button class="featurebtn" disabled><strong>♫ Kamera-Alarmton</strong><span>Hardware-Schalter wartet auf geprüften Kameratreiber</span></button><button class="featurebtn" disabled><strong>◌ Kameraprivatsphäre</strong><span>Hardware-Steuerung noch nicht verbunden</span></button></div><div class="notice" style="margin-bottom:10px"><strong>Schnellalarm der Kamera – 30 Sekunden</strong><br>In der V380-Pro-App: Kamera öffnen → Livebild → auf „Alarm“ tippen. Laut V380 wird dadurch der Kamera-Alarmton für 30 Sekunden ausgelöst. Währenddessen erneut auf „Alarm“ tippen, um ihn zu stoppen. <strong>Das ist kein Polizei-Notruf.</strong><br><a class="btn" href="https://v380.app/how-to-use-the-one-key-alarm-function/" target="_blank" rel="noopener noreferrer">V380-Anleitung zum Schnellalarm</a><p class="small" style="margin-top:8px">VEXORA kann diesen Befehl noch nicht an die Kamera senden. Du musst den Schnellalarm derzeit direkt in V380 Pro auslösen.</p></div><div class="notice"><strong>Bewegungsmelder in V380 Pro einschalten</strong><br>1. Öffne in V380 Pro deine Kamera.<br>2. Tippe auf das Zahnrad bei der Kamera.<br>3. Öffne „Alarm settings“ / „Alarm“ und aktiviere „Alarm on“.<br>4. Falls vorhanden: „PIR sensitivity“ öffnen und eine Empfindlichkeit wählen. Diese Option erscheint nur bei unterstützten PIR-Modellen.</div><div class="notice" style="margin-top:10px"><strong>Kamera-Piepton ausschalten</strong><br>Öffne „Settings“ → „Alarm settings“, aktiviere zuerst „Alarm on“ und schalte anschließend „Alarm sound“ aus. Das deaktiviert den Kamera-Alarmton, nicht die Sprachansage oder den Ton deines Handys.</div><div class="row" style="margin-top:12px"><a class="btn" href="https://v380.net/docs/alarm-setting/function-setting/turn-on-off-alarm" target="_blank" rel="noopener noreferrer">V380: Bewegungsalarm-Hilfe</a><a class="btn" href="https://v380.net/docs/alarm-setting/function-setting/turn-on-off-alarm-sound" target="_blank" rel="noopener noreferrer">V380: Alarmton-Hilfe</a><a class="btn" href="https://v380.net/docs/alarm-setting/function-setting/pir-sensitivity" target="_blank" rel="noopener noreferrer">V380: PIR-Empfindlichkeit</a></div><div class="notice" style="margin-top:10px">Die Links zeigen die Herstelleranleitung. Die Schalter oben sind absichtlich noch gesperrt: VEXORA hat bisher keinen bestätigten lokalen Befehl für diese Kamera. Ich werde keinen Schalter einbauen, der nur so tut, als würde er die Kamera ändern.</div>','<button class="btn" id="closeManage">Schließen</button><button class="btn danger" id="deleteCam">Kamera entfernen</button>');$('#closeManage').onclick=closeModal;$('#deleteCam').onclick=()=>{state.cameras=state.cameras.filter(x=>x.id!==c.id);save();closeModal();log('Kamera entfernt',c.name);toast('Kamera aus lokaler Liste entfernt.')} }});
let currentDeviceIdentity=null;
async function loadDeviceIdentity(){
 const status=$('#deviceIdentityStatus'),copy=$('#copyDeviceIdentity'),create=$('#createDeviceIdentity');
 try{
  currentDeviceIdentity=await window.VexoraDeviceCrypto.getExistingIdentity();
  if(!currentDeviceIdentity){status.className='notice';status.textContent='Noch keine Geräteidentität auf diesem Browser angelegt.';copy.disabled=true;return;}
  status.className='notice good';
  status.textContent='Geräteidentität vorhanden. Sensible Schlüssel- und Kennungsdaten werden nicht angezeigt.';
  copy.disabled=false;create.textContent='Identität aktualisieren';
 }catch(error){
  status.className='notice';status.textContent='Geräteidentität konnte nicht geladen werden. Bitte später erneut versuchen.';
 }
}
async function runDeviceKeyAudit(){
 const output=$('#deviceKeyAudit'),reset=$('#resetDeviceKeys');
 if(!output||!reset)return;
 reset.disabled=true;output.className='notice';output.textContent='Schlüssel und Gerätefreigabe werden geprüft …';
 const results=[];
 let identity=null, fingerprint='';
 try{
  identity=await window.VexoraDeviceCrypto.getExistingIdentity();
  if(!identity){results.push(['Geräteschutz',false,'Geräteidentität ist noch nicht eingerichtet.']);}
  else{
   if(!identity.privateKey||identity.privateKey.extractable!==false||identity.privateKey.type!=='private')throw new Error('Privater Schlüssel ist nicht wie erwartet geschützt.');
   const probe=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
   const proof=await crypto.subtle.deriveBits({name:'ECDH',public:probe.publicKey},identity.privateKey,256);
   if(proof.byteLength!==32)throw new Error('Privater Schlüssel konnte nicht erfolgreich verwendet werden.');
   const raw=Uint8Array.from(atob(identity.publicKey),c=>c.charCodeAt(0));
   const digest=await crypto.subtle.digest('SHA-256',raw);
   fingerprint=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   if(fingerprint!==identity.fingerprint)throw new Error('Fingerprint passt nicht zum gespeicherten öffentlichen Schlüssel.');
   results.push(['Geräteschutz',true,'Geräteidentität wurde erfolgreich geprüft.']);
  }
 }catch(error){results.push(['Geräteschutz',false,'Die interne Geräteprüfung konnte nicht abgeschlossen werden.']);}
 let user=null,devices=[];
 try{user=await window.VexoraSupabaseSecurity.getUser();if(user)devices=await window.VexoraSupabaseSecurity.listDevices();}
 catch(error){results.push(['Kontoprüfung',false,'Die geschützte Kontoprüfung ist derzeit nicht verfügbar.']);}
 let currentRecord=null;
 if(user&&fingerprint){
  currentRecord=devices.find(d=>String(d.fingerprint||'').replace(/[^a-f0-9]/gi,'').toLowerCase()===fingerprint);
  results.push(['Gerätefreigabe',!!currentRecord&&currentRecord.status==='active',!currentRecord?'Gerät ist noch nicht freigegeben.':currentRecord.status==='active'?'Gerät ist freigegeben.':'Gerät wartet auf Freigabe oder wurde widerrufen.']);
 }else if(!user){results.push(['Gerätefreigabe',false,'Bitte anmelden, um die Gerätefreigabe zu prüfen.']);}
 const otherTrusted=user&&currentRecord?devices.some(d=>d.id!==currentRecord.id&&d.status==='active'):false;
 if(user&&currentRecord&&currentRecord.status==='active'&&otherTrusted){reset.disabled=false;reset.dataset.recordId=currentRecord.id;reset.dataset.fingerprint=fingerprint;}
 else{delete reset.dataset.recordId;delete reset.dataset.fingerprint;}
 const cameraReady=false,gatewayReady=false;
 results.push(['Kamera-Anbindung',cameraReady,'Noch nicht verfügbar.']);
 results.push(['Zusätzlicher Schutz',gatewayReady,'Noch nicht eingerichtet.']);
 const passed=results.filter(x=>x[1]).length;
 output.className='notice '+(passed===results.length?'good':'');
 output.innerHTML='<strong>'+passed+' von '+results.length+' Prüfungen erfüllt</strong><div style="display:grid;gap:8px;margin-top:10px">'+results.map(x=>'<div><strong style="color:'+(x[1]?'var(--green)':'var(--amber)')+'">'+(x[1]?'✓ ':'! ')+escapeHTML(x[0])+'</strong><div class="small muted">'+escapeHTML(x[2])+'</div></div>').join('')+'</div>';
}
async function resetDeviceIdentitySafely(){
 const button=$('#resetDeviceKeys');
 const recordId=button.dataset.recordId;
 if(!recordId){toast('Reset gesperrt: Keine bestätigte Gerätefreigabe oder kein zweites vertrauenswürdiges Gerät.');return;}
 if(!confirm('Geräteschlüssel wirklich zurücksetzen? Der bisherige Schlüssel wird zuerst im Supabase-Geräteverzeichnis widerrufen. Danach muss dieses Gerät mit einem neuen Schlüssel erneut hinzugefügt und von einem anderen freigegebenen Gerät bestätigt werden.'))return;
 button.disabled=true;
 try{
  const devices=await window.VexoraSupabaseSecurity.listDevices();
  if(!devices.some(d=>d.id!==recordId&&d.status==='active'))throw new Error('Kein zweites aktives Vertrauensgerät vorhanden. Reset aus Sicherheitsgründen abgebrochen.');
  const revoked=await window.VexoraSupabaseSecurity.revokeDevice(recordId);
  if(revoked===false)throw new Error('Server hat den Widerruf nicht bestätigt.');
  await window.VexoraDeviceCrypto.deleteIdentity();
  const remaining=await window.VexoraDeviceCrypto.getExistingIdentity();
  if(remaining)throw new Error('Lokaler Schlüssel konnte nicht vollständig entfernt werden.');
  currentDeviceIdentity=null;
  await loadDeviceIdentity();
  await refreshSecurityAccount();
  await runDeviceKeyAudit();
  log('Geräteschlüssel widerrufen','Die bisherige Geräteidentität wurde serverseitig widerrufen und lokal entfernt. Eine neue Kopplung ist erforderlich.','security');
  toast('Alter Schlüssel widerrufen. Dieses Gerät muss neu hinzugefügt werden.');
 }catch(error){toast('Schlüssel-Reset abgebrochen: '+String(error.message||error).slice(0,180));await runDeviceKeyAudit();}
}
$('#verifyDeviceKeys').onclick=runDeviceKeyAudit;
$('#resetDeviceKeys').onclick=resetDeviceIdentitySafely;
async function refreshSecurityAccount(){
 const status=$('#supabaseAuthStatus'),signIn=$('#securitySignIn'),signUp=$('#securitySignUp'),signOut=$('#securitySignOut'),refresh=$('#securityRefreshDevices'),register=$('#securityRegisterDevice'),list=$('#securityDeviceList');
 try{
  const user=await window.VexoraSupabaseSecurity.getUser();
  const signedIn=!!user;
  signIn.disabled=signedIn;signUp.disabled=signedIn;signOut.disabled=!signedIn;refresh.disabled=!signedIn;
  register.disabled=!signedIn;
  if(!signedIn){status.className='notice';status.textContent='Nicht angemeldet. Melde dich an, um deine Geräte zu verwalten.';list.className='empty';list.textContent='Nach der Anmeldung kannst du dieses Gerät hinzufügen und weitere Geräte freigeben.';return;}
  status.className='notice good';status.textContent='Angemeldet. Deine Geräteliste ist geschützt.';
  const devices=await window.VexoraSupabaseSecurity.listDevices();
  if(!devices.length){list.className='empty';list.textContent='Noch keine Geräte hinzugefügt. Tippe auf „Dieses Gerät hinzufügen“, um diesen Browser zu registrieren.';return;}
  list.className='device-list';
  list.innerHTML=devices.map(d=>{
   const stateLabel=d.status==='active'?'Freigegeben':d.status==='revoked'?'Widerrufen':'Wartet auf Freigabe';
   const actions=d.status==='pending'?'<button class="btn primary" data-approve-device="'+escapeHTML(d.id)+'">Freigeben</button>':'';
   const revoke=d.status!=='revoked'?'<button class="btn danger" data-revoke-device="'+escapeHTML(d.id)+'">Widerrufen</button>':'';
   return '<div class="setting device-row"><div style="min-width:0"><strong>Registriertes Gerät</strong><p>Status: '+stateLabel+'</p></div><div class="row device-actions" style="flex:0 0 auto;gap:6px">'+actions+revoke+'</div></div>';
  }).join('');
 }catch(error){status.className='notice';status.textContent='Kontoverbindung derzeit nicht verfügbar. Bitte später erneut versuchen.';}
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
loadDeviceIdentity().then(async()=>{await refreshSecurityAccount();await runDeviceKeyAudit();});
$('#createToken').onclick=createToken;$('#resetToken').onclick=resetToken;$('#clearEvents').onclick=()=>{state.events=[];save();render();toast('Protokoll geleert.')};$('#enableNotifications').onclick=async()=>{if(!('Notification'in window)){toast('Dieser Browser unterstützt keine Benachrichtigungen.');return}const p=await Notification.requestPermission();state.settings.notifications=p==='granted';save();render();toast(p==='granted'?'Benachrichtigungen aktiviert.':'Berechtigung nicht erteilt.')};
[['saveEvents','saveEvents'],['alarmSound','alarmSound'],['notifyToggle','notifications'],['cameraEnabled','cameraEnabled'],['alarmEnabled','alarmEnabled'],['motionSensorEnabled','motionSensorEnabled'],['voiceAnnouncements','voiceAnnouncements']].forEach(([id,key])=>$('#'+id).addEventListener('change',e=>{state.settings[key]=e.target.checked;save();if(key==='cameraEnabled')announceSetting(e.target.checked?'Kamera wird eingeschaltet.':'Kamera wird ausgeschaltet.');else if(key==='alarmSound'){announceSetting(e.target.checked?'Warnton auf diesem Gerät aktiviert.':'Warnton auf diesem Gerät deaktiviert.');if(e.target.checked&&activeAlarm)startAlarmTone();else stopAlarmTone();}else if(key==='alarmEnabled'){announceSetting(e.target.checked?'Alarmanlage aktiviert.':'Alarm deaktiviert.');if(!e.target.checked){deactivateAlarm();}else if(activeAlarm){showAlarm((activeAlarm.demo?'DEMO-ALARM · ':'')+activeAlarm.detail);}}else if(key==='motionSensorEnabled')announceSetting(e.target.checked?'Bewegungsmelder aktiviert.':'Bewegungsmelder deaktiviert.');else if(key==='voiceAnnouncements'&&e.target.checked)announceSetting('Sprachansagen aktiviert.')}));
// VEXORA Security is intentionally isolated: no Discord/Bot network bridge exists.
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
 try{const user=await window.VexoraSupabaseSecurity?.getUser();account=user?'Angemeldet.':'Nicht angemeldet.';add('Kontositzung',true,account)}catch(error){add('Kontoverbindung',false,'Die geschützte Kontoprüfung ist derzeit nicht verfügbar.')}
 add('Discord-Meldungen',false,'Aus Sicherheitsgründen deaktiviert, bis der Worker Supabase-JWTs serverseitig prüft.');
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

document.addEventListener('click',e=>{const button=e.target.closest('#modalContent [data-setup-method]');if(!button)return;e.preventDefault();e.stopImmediatePropagation();const choice=$('#cameraModelChoice');if(!choice){toast('Kameramodell-Auswahl fehlt. Bitte Dialog neu öffnen.');return;}try{showCameraSetup(button.dataset.setupMethod,{model:choice.value});}catch(error){console.error('VEXORA camera setup failed:',error);toast('Einrichtung konnte nicht geöffnet werden. Bitte Seite neu laden.');}},true);
})();
