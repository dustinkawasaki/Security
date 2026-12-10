/* VEXORA Security – local analysis engine, stage 1.
   Transparent deterministic rules; not a trained or generative AI model.
   All analysis stays in this browser. No event text is transmitted. */
(() => {
 'use strict';
 const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function analyzeEvent(event) {
  const text = (String(event?.title||'')+' '+String(event?.detail||'')).toLowerCase();
  let category='Allgemeines Ereignis', level='info', explanation='Keine bekannte Sicherheitsregel hat dieses Ereignis genauer zugeordnet.', action='Ereignis im Protokoll prüfen.';
  if(/auth|anmeld|login|fingerprint|token|schlüssel|key|zugriff/.test(text)){category='Authentifizierung';level='warning';explanation='Das Ereignis betrifft Identität, Anmeldung oder Schlüsselprüfung.';action='Gerätefreigabe und Kontoaktivität kontrollieren.';}
  if(/fehlgeschlag|abgelehnt|ungültig|unbekannt|verdächtig|replay|wiederhol/.test(text)){category='Möglicher Zugriffsversuch';level='high';explanation='Das Ereignis enthält Hinweise auf eine fehlgeschlagene oder unerwartete Zugriffsprüfung.';action='Quelle prüfen; unbekannte Geräte nicht freigeben.';}
  if(/gateway|firewall|netzwerk|kamera/.test(text)){category='Gateway / Kamera';if(level==='info')level='warning';explanation='Das Ereignis betrifft die lokale Netzwerkintegration oder ein Kameragerät.';action='Gateway-Verbindung und Geräteprotokoll prüfen.';}
  return {category,level,explanation,action,source:'Lokale VEXORA-Regeln'};
 }
 function answer(question, events=[]) {
  const q=String(question||'').trim().toLowerCase();
  if(!q)return 'Bitte gib eine Frage ein.';
  if(!events.length)return 'Es liegen noch keine Sicherheitsereignisse vor. Die Engine kann deshalb noch keine Ereignisse zusammenfassen.';
  const analyzed=events.map(e=>({event:e,analysis:analyzeEvent(e)}));
  if(/zuletzt|letzte|neueste|passiert|ereignis|meldung/.test(q)){
   const latest=analyzed[0];
   return 'Neueste Meldung: '+(latest.event.title||'Ereignis')+'. Einordnung: '+latest.analysis.category+'. '+latest.analysis.explanation+' Empfehlung: '+latest.analysis.action;
  }
  if(/kritisch|hoch|gefährlich|alarm|verdächtig|angriff/.test(q)){
   const high=analyzed.filter(x=>x.analysis.level==='high'||x.analysis.level==='warning');
   if(!high.length)return 'In den gespeicherten Meldungen wurde nach den derzeit eingebauten Regeln kein Ereignis mit Warnstufe gefunden. Das ist keine Garantie, dass kein Angriff stattfindet.';
   return high.length+' Meldung(en) benötigen eine Prüfung. Neueste: '+high[0].event.title+'. '+high[0].analysis.explanation+' Empfehlung: '+high[0].analysis.action;
  }
  if(/zusammenfass|übersicht|status/.test(q)){
   const counts={high:0,warning:0,info:0};analyzed.forEach(x=>counts[x.analysis.level]++);
   return 'Lokale Übersicht: '+events.length+' Ereignis(se), davon '+counts.high+' hohe Einstufung(en), '+counts.warning+' Warnung(en) und '+counts.info+' Information(en). Die Einstufung basiert auf festen Regeln, nicht auf einem trainierten Modell.';
  }
  return 'Ich kann aktuell Ereignisse zusammenfassen und Hinweise zu Anmeldung, Schlüsseln, Gateway und Kamera geben. Probiere: „Was ist zuletzt passiert?“ oder „Gibt es Warnungen?“';
 }
 function renderFeed(events=[]) {
  const feed=document.getElementById('aiSecurityFeed');if(!feed)return;
  if(!events.length){feed.className='empty';feed.textContent='Noch keine Sicherheitsmeldungen.';return;}
  feed.className='';
  feed.innerHTML=events.slice(0,10).map(e=>{const a=analyzeEvent(e);return '<div class="event"><div class="eventicon">'+(a.level==='high'?'⚠':'⌁')+'</div><div><strong>'+esc(e.title)+' · '+esc(a.category)+'</strong><p>'+esc(a.explanation)+'<br><span class="muted small">Empfehlung: '+esc(a.action)+'</span></p></div><span class="eventtime">'+esc(e.time||'')+'</span></div>';}).join('');
 }
 function init(){
  const button=document.getElementById('aiAsk'),input=document.getElementById('aiQuestion'),output=document.getElementById('aiAnswer');
  if(button&&input&&output)button.addEventListener('click',()=>{const events=Array.isArray(window.VexoraSecurityCenter?.getEvents?.())?window.VexoraSecurityCenter.getEvents():[];output.textContent=answer(input.value,events);});
 }
 window.VexoraAIEngine=Object.freeze({analyzeEvent,answer,renderFeed});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
