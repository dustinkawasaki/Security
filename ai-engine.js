/* VEXORA Security – local command assistant, development stage 2.
   Deterministic German command matching. No generative model and no network calls. */
(() => {
 'use strict';
 const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const DEV_NOTE='Hinweis: VEXORA KI befindet sich noch in Entwicklung. Die Antwort basiert auf den aktuell eingebauten Funktionen.';
 function normalize(value){return String(value||'').toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[?!.,;:]/g,' ').replace(/\s+/g,' ').trim();}
 function analyzeEvent(event) {
  const text=(String(event?.title||'')+' '+String(event?.detail||'')).toLowerCase();
  let category='Allgemeines Ereignis',level='info',explanation='Keine bekannte Sicherheitsregel hat dieses Ereignis genauer zugeordnet.',action='Ereignis im Protokoll prüfen.';
  if(/auth|anmeld|login|fingerprint|token|schlussel|key|zugriff/.test(text)){category='Authentifizierung';level='warning';explanation='Das Ereignis betrifft Identität, Anmeldung oder Schlüsselprüfung.';action='Gerätefreigabe und Kontoaktivität kontrollieren.';}
  if(/fehlgeschlag|abgelehnt|ungultig|unbekannt|verdachtig|replay|wiederhol/.test(text)){category='Möglicher Zugriffsversuch';level='high';explanation='Das Ereignis enthält Hinweise auf eine fehlgeschlagene oder unerwartete Zugriffsprüfung.';action='Quelle prüfen; unbekannte Geräte nicht freigeben.';}
  if(/gateway|firewall|netzwerk|kamera/.test(text)){category='Gateway / Kamera';if(level==='info')level='warning';explanation='Das Ereignis betrifft die lokale Netzwerkintegration oder ein Kameragerät.';action='Gateway-Verbindung und Geräteprotokoll prüfen.';}
  return {category,level,explanation,action,source:'Lokale VEXORA-Regeln'};
 }
 function getEvents(){try{return window.VexoraSecurityCenter?.getEvents?.()||[]}catch{return[]}}
 function getStatus(){try{return window.VexoraSecurityCenter?.getStatus?.()||{gateway:'not-connected',networkDetection:'gateway-required'}}catch{return{gateway:'not-connected',networkDetection:'gateway-required'}}}
 function statusAnswer(events){
  const s=getStatus(),counts={high:0,warning:0,info:0};events.forEach(e=>counts[analyzeEvent(e).level]++);
  const gateway=s.gateway==='connected'?'verbunden':'noch nicht verbunden';
  return 'VEXORA-Status: '+events.length+' gespeicherte Sicherheitsmeldung(en). Davon '+counts.high+' hohe Einstufung(en), '+counts.warning+' Warnung(en) und '+counts.info+' Information(en). Gateway: '+gateway+'. Netzwerküberwachung: '+(s.networkDetection==='active'?'aktiv':'noch nicht aktiv, Gateway erforderlich')+'.';
 }
 function helpAnswer(){
  return 'Diese Befehle verstehe ich bereits:\n• „Hilfe“ oder „Was kannst du?“\n• „Zeige den Sicherheitsstatus“\n• „Zeige Sicherheitsmeldungen“\n• „Gibt es Warnungen?“\n• „Was ist zuletzt passiert?“\n• „Wie viele Meldungen gibt es?“\n• „Was ist mit dem Gateway?“\n• „Was kannst du schon?“\n\nIch kann derzeit noch keine echte Kamera oder Firewall schalten.';
 }
 function answerCore(question,events=getEvents()){
  const q=normalize(question);
  if(!q)return 'Schreib bitte einen Befehl oder eine Frage. '+DEV_NOTE;
  let reply='';
  if(/^(hallo|hi|hey|guten morgen|guten tag|guten abend)$/.test(q))reply='Hallo! Ich bin der VEXORA-Sicherheitsassistent. Du kannst „Hilfe“ schreiben, um meine Befehle zu sehen.';
  else if(/hilfe|was kannst du|welche befehle|befehle anzeigen|kommandos/.test(q))reply=helpAnswer();
  else if(/was kannst du schon|funktionen|deine funktionen|faehigkeiten/.test(q))reply='Ich kann bereits einfache deutsche Befehle erkennen, den lokalen Sicherheitsstatus zusammenfassen, gespeicherte Meldungen zählen, Warnungen einordnen und die letzte Meldung erklären. Ich kann noch keine Geräte oder Netzwerke direkt steuern.';
  else if(/status|systemstatus|system ubersicht|sicherheitsubersicht/.test(q))reply=statusAnswer(events);
  else if(/gateway|wlan|firewall|netzwerk/.test(q)){
   const s=getStatus();
   if(/aktivieren|einschalten|starten|anschalten/.test(q))reply='Das Gateway bzw. die Firewall kann ich aus diesem Browser noch nicht aktivieren. Der Gateway-Setup-Helfer ist vorbereitet, muss aber auf einem passend eingerichteten Linux-Gateway geprüft und vor Ort ausgeführt werden.';
   else reply='Gateway-Status: '+(s.gateway==='connected'?'verbunden':'noch nicht verbunden')+'. Die Netzwerküberwachung ist '+(s.networkDetection==='active'?'aktiv':'noch nicht aktiv; dafür wird das Gateway benötigt')+'.';
  }
  else if(/kamera|kameras/.test(q)){
   if(/einschalten|ausschalten|aktivieren|deaktivieren|bild|live|stream/.test(q))reply='Die direkte Kamerasteuerung und Livebild-Anbindung sind noch nicht verfügbar. Dafür muss zuerst das genaue Kameramodell und ein unterstütztes lokales Protokoll bestätigt werden.';
   else reply='Die Kamera-Anbindung ist noch nicht fertig gekoppelt. Ich kann aktuell noch keine Livebilder oder Kamerazustände abrufen.';
  }
  else if(/alarm|sirene/.test(q)){
   reply='Ich kann den Alarmstatus derzeit nicht von einer echten Kamera oder Sirene abfragen und keinen Hardware-Alarm auslösen. Die Alarmsteuerung benötigt noch eine bestätigte Geräteverbindung.';
  }
  else if(/wie viele|anzahl|zaehl|zähl|meldungen|ereignisse|protokoll/.test(q)){
   const counts={high:0,warning:0,info:0};events.forEach(e=>counts[analyzeEvent(e).level]++);
   reply='Im lokalen Protokoll stehen '+events.length+' Meldung(en): '+counts.high+' hohe Einstufung(en), '+counts.warning+' Warnung(en) und '+counts.info+' Information(en)+'.';
   reply=reply.replace(' Information(en)+.',' Information(en).');
  }
  else if(/zuletzt|letzte meldung|neueste meldung|was ist passiert|was geschah/.test(q)){
   if(!events.length)reply='Es gibt noch keine gespeicherten Sicherheitsmeldungen.';
   else{const e=events[0],a=analyzeEvent(e);reply='Die neueste Meldung lautet „'+(e.title||'Ereignis')+'“. Einordnung: '+a.category+'. '+a.explanation+' Empfehlung: '+a.action;}
  }
  else if(/warnung|kritisch|gefahr|angriff|verdachtig|auffallig/.test(q)){
   const found=events.map(e=>({e,a:analyzeEvent(e)})).filter(x=>x.a.level==='high'||x.a.level==='warning');
   if(!found.length)reply='In den gespeicherten Meldungen habe ich nach meinen aktuellen Regeln keine Warnung gefunden. Das ist keine Garantie, dass das Netzwerk frei von Angriffen ist.';
   else reply='Ich habe '+found.length+' Meldung(en) mit Warnstufe gefunden. Die jüngste lautet „'+(found[0].e.title||'Ereignis')+'“. '+found[0].a.explanation+' Empfehlung: '+found[0].a.action;
  }
  else if(/zusammenfass|bericht/.test(q))reply=statusAnswer(events)+' '+(events.length?'Die Meldungen werden unten einzeln angezeigt.':'Bisher ist das lokale Protokoll leer.');
  else reply='Das habe ich noch nicht verstanden. Versuch es zum Beispiel mit „Zeige den Sicherheitsstatus“, „Gibt es Warnungen?“ oder „Hilfe“. Du kannst mir auch ausdrücklich einen Begriff beibringen: „Merke dir: RTSP = Videostream-Protokoll“. Ich behandle das zunächst als deine Notiz, nicht automatisch als bestätigte Tatsache. Bei unbekannten Geräten oder Hardwarefragen wende dich bitte an den VEXORA-Support auf Discord; der Support-Link muss noch hinterlegt werden.';
  return reply+'\n\n'+DEV_NOTE;
 }
 function renderFeed(events=getEvents()){
  const feed=document.getElementById('aiSecurityFeed');if(!feed)return;
  if(!events.length){feed.className='empty';feed.textContent='Noch keine Sicherheitsmeldungen.';return;}
  feed.className='';
  feed.innerHTML=events.slice(0,10).map(e=>{const a=analyzeEvent(e);return '<div class="event"><div class="eventicon">'+(a.level==='high'?'⚠':'⌁')+'</div><div><strong>'+esc(e.title)+' · '+esc(a.category)+'</strong><p>'+esc(a.explanation)+'<br><span class="muted small">Empfehlung: '+esc(a.action)+'</span></p></div><span class="eventtime">'+esc(e.time||'')+'</span></div>';}).join('');
 }
 function init(){
  const button=document.getElementById('aiAsk'),input=document.getElementById('aiQuestion'),chat=document.getElementById('aiChat');
  if(!button||!input||!chat||button.dataset.bound==='true')return;
  button.dataset.bound='true';
  const addMessage=(role,text)=>{
   const bubble=document.createElement('div');bubble.className='ai-message '+role;
   const name=document.createElement('div');name.className='ai-message-name';name.textContent=role==='user'?'DU':'VEXORA';
   const body=document.createElement('div');body.textContent=String(text);
   bubble.append(name,body);chat.appendChild(bubble);chat.scrollTop=chat.scrollHeight;
  };
  const history=[];
  const resize=()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,140)+'px';};
  const run=async()=>{
   const question=input.value.trim();if(!question)return;
   addMessage('user',question);input.value='';resize();button.disabled=true;
   history.push({role:'user',content:question});
   try{
    let reply=null;
    const explicitLearning=/^(?:merke dir|lern(?:e)?|speichere(?: dir)?|korrektur|was bedeutet|was heißt|was heisst|zeige mein lernwissen|liste mein lernwissen|lösche mein lernwissen)/i.test(question.trim());
    const gate=window.VexoraTransactionSecurity;
    const verdict=gate?.inspect?.(question);
    if(explicitLearning || !verdict?.allowed){
     reply=answer(question);
    }else if(window.VexoraAICloud?.isConfigured?.()){
     try{reply=await window.VexoraAICloud.ask(question,history.slice(0,-1));}
     catch(error){reply=answer(question)+'\n\nCloud-KI gerade nicht erreichbar: '+String(error.message||error);}
    }else{
     reply=answer(question);
    }
    if(!reply)reply=answer(question);
    addMessage('assistant',reply||'Ich konnte gerade keine Antwort erzeugen. Bitte versuche es noch einmal.');
    history.push({role:'assistant',content:reply||''});
    if(history.length>16)history.splice(0,history.length-16);
   }catch(error){console.error('VEXORA AI request failed:',error);addMessage('assistant','Beim Verarbeiten ist ein Fehler aufgetreten. Bitte lade die Seite neu und versuche es erneut.');}
   finally{button.disabled=false;input.focus();}
  };
  button.addEventListener('click',run);
  document.getElementById('aiCloudConsentReset')?.addEventListener('click',()=>{
   try{window.VexoraAICloud?.clearConsent?.();addMessage('assistant','Die Zustimmung zur Cloud-KI wurde in diesem Browser widerrufen. Beim nächsten Cloud-Aufruf frage ich erneut.');}
   catch{addMessage('assistant','Die Zustimmung konnte gerade nicht zurückgesetzt werden.');}
  });
  input.addEventListener('input',resize);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run();}});
  document.querySelectorAll('[data-ai-command]').forEach(el=>el.addEventListener('click',()=>{input.value=el.dataset.aiCommand;run();}));
 } function answer(question,events=getEvents()){
  if(window.VexoraAIIntegrator?.process)return window.VexoraAIIntegrator.process(question,events,answerCore);
  return answerCore(question,events);
 }
 window.VexoraAIEngine=Object.freeze({analyzeEvent,answer,renderFeed,getStatus:statusAnswer,help:helpAnswer});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
