/* VEXORA Security Center
 * Local UI and rule-based event intake only.
 * Actual network intrusion detection, gateway enforcement and hardware key rotation
 * require the future authenticated VEXORA gateway and a verified camera protocol.
 */
(()=>{'use strict';
const STORE='vexora.security.center.v1';
const read=()=>{try{const x=JSON.parse(localStorage.getItem(STORE)||'{}');return {events:Array.isArray(x.events)?x.events:[],revoked:Array.isArray(x.revoked)?x.revoked:[]}}catch{return {events:[],revoked:[]}}};
let state=read();
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(state))}catch{}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=()=>new Date().toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'});
const layers=[
['Netzwerk-Firewall','Unbekannte Netzwerkverbindungen blockieren'],
['Netzwerksegmentierung','Kamera und Verwaltungsgeräte voneinander trennen'],
['Geräteidentität','Registrierte Geräte eindeutig zuordnen'],
['Gegenseitige Authentifizierung','Beide Endpunkte weisen ihre Identität nach'],
['Transportverschlüsselung','TLS 1.3 bzw. abgesicherter Medientransport'],
['Replay-Schutz','Alte oder wiederholte Anfragen zurückweisen'],
['Schlüsselverwaltung','Private Schlüssel geschützt halten und rotieren'],
['Anfragebegrenzung','Verdächtige Wiederholungen begrenzen'],
['Angriffserkennung','Fehlgeschlagene Prüfungen und Muster melden'],
['Reaktion & Protokoll','Verbindung sperren, Ereignis sichern, Inhaber warnen']
];
function render(){
 const security=document.querySelector('#security .grid');
 if(security&&!document.getElementById('vexoraSecurityCenterCard')){
  const card=document.createElement('section');card.className='card full';card.id='vexoraSecurityCenterCard';
  card.innerHTML='<div class="sectionhead"><div><div class="eyebrow">TRIPLE-KEY · GATEWAY-ARCHITEKTUR</div><h2>VEXORA Security Center</h2><p class="muted small">Handy, Kamera und separates Sicherheitsgateway erhalten jeweils eigene Geräteidentitäten.</p></div><span class="badge muted">VORBEREITET</span></div><div class="notice">Die zehn Schutzbereiche sind als Architektur vorbereitet. In dieser Browser-Version ist noch keine echte Firewall oder Netzwerküberwachung aktiv. Dafür wird das lokale Gateway benötigt.</div><div class="row" style="margin:10px 0"><button class="btn" type="button" id="enableSecurityNotifications">Inhaber-Benachrichtigungen aktivieren</button></div><div class="security-layer-list">'+layers.map((x,i)=>'<div class="security-layer"><strong>'+String(i+1).padStart(2,'0')+' · '+esc(x[0])+'</strong><span>'+esc(x[1])+'</span></div>').join('')+'</div><div class="sectionhead" style="margin-top:18px"><div><h3>Erkannte Sicherheitsereignisse</h3><p class="muted small">Lokale Regel-Engine ordnet Ereignisse ein; kein trainiertes Sprachmodell.</p></div></div><div id="securityIncidentList"></div>';
  security.prepend(card);
 }
 const list=document.getElementById('securityIncidentList');
 if(list)list.innerHTML=state.events.length?state.events.slice(0,12).map(e=>'<div class="security-alert"><strong>⚠ '+esc(e.title)+'</strong><p>'+esc(e.detail)+'<br>'+esc(e.time)+'</p>'+(e.cameraId&&!state.revoked.includes(e.cameraId)?'<button class="btn danger" data-revoke-camera="'+esc(e.cameraId)+'">VEXORA-Sperrvermerk setzen</button>':'')+(e.cameraId&&state.revoked.includes(e.cameraId)?'<span class="small">VEXORA-Sperrvermerk aktiv · Hardware-Widerruf ausstehend</span>':'')+'</div>').join(''):'<div class="empty">Noch keine Sicherheitsereignisse.</div>';
 const feed=document.getElementById('aiSecurityFeed');
 if(window.VexoraAIEngine?.renderFeed)window.VexoraAIEngine.renderFeed(state.events);
 else if(feed)feed.innerHTML=state.events.length?state.events.slice(0,10).map(e=>'<div class="event"><div class="eventicon">⚠</div><div><strong>'+esc(e.title)+'</strong><p>'+esc(e.detail)+'</p></div><span class="eventtime">'+esc(e.time)+'</span></div>').join(''):'<div class="empty">Noch keine Sicherheitsmeldungen.</div>';
}
function notifyOwner(title,body){
 try{if('Notification'in window&&Notification.permission==='granted')new Notification(title,{body,tag:'vexora-security-incident'})}catch{}
 window.dispatchEvent(new CustomEvent('vexora:owner-alert',{detail:{title,body}}));
}
function report(event){
 const e=event&&typeof event==='object'?event:{};
 const title='Verdächtiger Verbindungsversuch erkannt';
 const detail=[e.message||'Eine Geräteauthentifizierung ist fehlgeschlagen.',e.deviceLabel?'Gerät: '+e.deviceLabel:'',e.cameraLabel?'Kamera: '+e.cameraLabel:'','Quelle: '+(e.source||'Sicherheitsüberwachung')].filter(Boolean).join(' · ');
 const item={id:crypto.randomUUID(),title,detail,time:stamp(),cameraId:typeof e.cameraId==='string'?e.cameraId:null,deviceId:typeof e.deviceId==='string'?e.deviceId:null};
 state.events.unshift(item);state.events=state.events.slice(0,50);save();render();
 notifyOwner('VEXORA SECURITY · Angriff erkannt',detail+' Öffne VEXORA, um den Kamerazugriff zu prüfen.');
 return item.id;
}
window.VexoraSecurityCenter=Object.freeze({
 reportAuthenticationFailure:report,
 getEvents:()=>state.events.map(e=>({...e})),
 getStatus:()=>({aiEngine:window.VexoraAIEngine?'local-rules-stage-1':'development',networkDetection:'gateway-required',gateway:'not-connected',events:state.events.length,revokedCameraIds:[...state.revoked]}),
 reportGatewayEvent:report
});
document.addEventListener('click',async event=>{
 const notifyButton=event.target.closest('#enableSecurityNotifications');
 if(notifyButton){
  if(!('Notification'in window)){notifyButton.textContent='Browser-Benachrichtigungen nicht unterstützt';return;}
  try{const permission=await Notification.requestPermission();notifyButton.textContent=permission==='granted'?'Benachrichtigungen aktiviert':'Benachrichtigungen nicht freigegeben';}
  catch{notifyButton.textContent='Benachrichtigungen nicht verfügbar';}
  return;
 }
 const button=event.target.closest('[data-revoke-camera]');if(!button)return;
 const cameraId=button.dataset.revokeCamera;
 if(!cameraId)return;
 if(!window.confirm('Kamera in VEXORA sperren? Die lokale App merkt sich die Sperre und fordert eine neue Kopplung. Der tatsächliche Kameraschlüssel kann erst durch das Gateway widerrufen werden.'))return;
 if(!state.revoked.includes(cameraId))state.revoked.push(cameraId);
 save();render();
 const title='Kamera-Zugriff lokal gesperrt';
 const detail='Die bisherige Kamera-Identität wurde in VEXORA auf die Sperrliste gesetzt. Ein Hardware-Schlüsselwechsel ist noch nicht möglich, solange das Gateway nicht verbunden ist.';
 state.events.unshift({id:crypto.randomUUID(),title,detail,time:stamp(),cameraId});state.events=state.events.slice(0,50);save();render();
 try{if(typeof window.log==='function')window.log(title,detail,'security')}catch{}
});
document.addEventListener('click',event=>{
 const nav=event.target.closest('[data-view="ai"]');
 if(nav){const title=document.getElementById('pageTitle');if(title)title.textContent='KI-Sicherheitsassistent';render();}
 const otherNav=event.target.closest('[data-view]');
 if(otherNav&&otherNav.dataset.view!=='ai')render();
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();
