/* VEXORA Security Center
 * Privacy-first status UI. Internal protection implementation is not exposed in the app.
 * Real network protection still requires a separately deployed, authenticated gateway.
 */
(()=>{'use strict';
const STORE='vexora.security.center.v1';
const read=()=>{try{const x=JSON.parse(localStorage.getItem(STORE)||'{}');return {events:Array.isArray(x.events)?x.events:[],revoked:Array.isArray(x.revoked)?x.revoked:[]}}catch{return {events:[],revoked:[]}}};
let state=read();
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(state))}catch{}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=()=>new Date().toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'});
function render(){
 const security=document.querySelector('#security .grid');
 if(security&&!document.getElementById('vexoraSecurityCenterCard')){
  const card=document.createElement('section');card.className='card full';card.id='vexoraSecurityCenterCard';
  card.innerHTML='<div class="sectionhead"><div><div class="eyebrow">VEXORA SECURITY</div><h2>Sicherheitsübersicht</h2><p class="muted small">Der technische Aufbau der Schutzfunktionen wird aus Sicherheits- und Datenschutzgründen nicht in der App angezeigt.</p></div><span class="badge muted">ÜBERSICHT</span></div><div class="notice"><strong>Schutzstatus: vorbereitet</strong><br>Die App zeigt nur notwendige Statusmeldungen. Detaillierte technische Informationen, interne Kennungen und sicherheitsrelevante Konfigurationen werden nicht offengelegt.</div><div class="row" style="margin:10px 0"><button class="btn" type="button" id="enableSecurityNotifications">Inhaber-Benachrichtigungen aktivieren</button></div><div class="sectionhead" style="margin-top:18px"><div><h3>Sicherheitsmeldungen</h3><p class="muted small">Es werden nur allgemeine Hinweise und Zeitpunkte angezeigt.</p></div></div><div id="securityIncidentList"></div>';
  security.prepend(card);
 }
 const list=document.getElementById('securityIncidentList');
 if(list)list.innerHTML=state.events.length?state.events.slice(0,12).map(e=>'<div class="security-alert"><strong>⚠ '+esc(e.title||'Sicherheitsereignis')+'</strong><p>Ein Sicherheitsereignis wurde registriert.<br>'+esc(e.time||'')+'</p></div>').join(''):'<div class="empty">Noch keine Sicherheitsereignisse.</div>';
 if(window.VexoraAIEngine?.renderFeed)window.VexoraAIEngine.renderFeed(state.events.map(e=>({title:e.title||'Sicherheitsereignis',detail:'Ein Sicherheitsereignis wurde registriert.',time:e.time||''})));
}
function notifyOwner(title,body){
 try{if('Notification'in window&&Notification.permission==='granted')new Notification(title,{body,tag:'vexora-security-incident'})}catch{}
 window.dispatchEvent(new CustomEvent('vexora:owner-alert',{detail:{title,body}}));
}
function report(){
 const item={id:crypto.randomUUID(),title:'Sicherheitsereignis erkannt',detail:'Ein Sicherheitsereignis wurde registriert.',time:stamp()};
 state.events.unshift(item);state.events=state.events.slice(0,50);save();render();
 notifyOwner('VEXORA SECURITY','Ein Sicherheitsereignis wurde registriert. Öffne VEXORA für den allgemeinen Status.');
 return item.id;
}
window.VexoraSecurityCenter=Object.freeze({
 reportAuthenticationFailure:report,
 getEvents:()=>state.events.map(e=>({id:e.id,title:e.title||'Sicherheitsereignis',detail:'Ein Sicherheitsereignis wurde registriert.',time:e.time||''})),
 getStatus:()=>({aiEngine:window.VexoraAIEngine?'local-rules':'development',networkDetection:'not-configured',gateway:'not-connected',events:state.events.length,revokedCameraIds:[]}),
 reportGatewayEvent:report
});
document.addEventListener('click',async event=>{
 const notifyButton=event.target.closest('#enableSecurityNotifications');
 if(!notifyButton)return;
 if(!('Notification'in window)){notifyButton.textContent='Benachrichtigungen nicht unterstützt';return;}
 try{const permission=await Notification.requestPermission();notifyButton.textContent=permission==='granted'?'Benachrichtigungen aktiviert':'Benachrichtigungen nicht freigegeben';}
 catch{notifyButton.textContent='Benachrichtigungen nicht verfügbar';}
});
document.addEventListener('click',event=>{
 const nav=event.target.closest('[data-view="ai"]');
 if(nav){const title=document.getElementById('pageTitle');if(title)title.textContent='KI-Sicherheitsassistent';render();}
 const otherNav=event.target.closest('[data-view]');
 if(otherNav&&otherNav.dataset.view!=='ai')render();
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();