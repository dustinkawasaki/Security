/* VEXORA Security – local conversational engine, development stage 3.
   Runs entirely in the browser: intent scoring, local context, and local conversation memory.
   No remote model, network request, or claim of neural-model training. */
(() => {
 'use strict';
 const DEV_NOTE='VEXORA läuft lokal. Diese Antwort stammt aus der eigenen Regel- und Kontext-Engine; ein generatives Sprachmodell ist noch nicht eingebaut.';
 const CHAT_STORE='vexora.ai.chat.v2';
 const MAX_HISTORY=20;
 const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function normalize(value){return String(value||'').toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[?!.,;:]/g,' ').replace(/\s+/g,' ').trim();}
 function tokens(value){return normalize(value).split(/\s+/).filter(x=>x.length>2);}
 function loadHistory(){
  try{const x=JSON.parse(localStorage.getItem(CHAT_STORE)||'[]');return Array.isArray(x)?x.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-MAX_HISTORY):[];}catch{return[];}
 }
 function saveHistory(history){try{localStorage.setItem(CHAT_STORE,JSON.stringify(history.slice(-MAX_HISTORY)));}catch{}}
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
  return 'VEXORA-Status: '+events.length+' gespeicherte Sicherheitsmeldung(en). Davon '+counts.high+' hohe Einstufung(en), '+counts.warning+' Warnung(en) und '+counts.info+' Information(en). Gateway: '+(s.gateway==='connected'?'verbunden':'noch nicht verbunden')+'. Netzwerküberwachung: '+(s.networkDetection==='active'?'aktiv':'noch nicht aktiv, Gateway erforderlich')+'.';
 }
 const INTENTS=[
  {id:'help',words:['hilfe','befehle','kommandos','was kannst du','funktionen','faehigkeiten'],weight:3},
  {id:'status',words:['status','systemstatus','uebersicht','sicherheitsstatus','systemzustand'],weight:3},
  {id:'gateway',words:['gateway','wlan','firewall','netzwerk','router','verbindung'],weight:2},
  {id:'camera',words:['kamera','kameras','livebild','videostream','rtsp','onvif'],weight:2},
  {id:'alarm',words:['alarm','sirene','alarmstatus'],weight:3},
  {id:'count',words:['wieviele','anzahl','zaehlen','meldungen','ereignisse','protokoll'],weight:2},
  {id:'latest',words:['zuletzt','letzte','neueste','passiert','geschah'],weight:2},
  {id:'warnings',words:['warnung','kritisch','gefahr','angriff','verdaechtig','auffaellig'],weight:2},
  {id:'summary',words:['zusammenfassung','bericht','zusammenfassen'],weight:2},
  {id:'identity',words:['wer bist du','was bist du','dein name'],weight:3},
  {id:'local',words:['lokal','cloud','cloudflare','server','internet'],weight:2}
 ];
 function classify(question){
  const q=normalize(question);let best={id:'unknown',score:0};
  for(const intent of INTENTS){
   let score=0;
   for(const phrase of intent.words){const p=normalize(phrase);if(q===p)score+=intent.weight+2;else if(q.includes(p))score+=intent.weight;else if(p.includes(' ')&&tokens(p).filter(t=>q.includes(t)).length>=2)score+=1;}
   if(score>best.score)best={id:intent.id,score};
  }
  return best.score>=2?best:{id:'unknown',score:0};
 }
 function helpAnswer(){
  return 'Das verstehe ich bereits:\n• „Zeige den Sicherheitsstatus“\n• „Gibt es Warnungen?“\n• „Was ist zuletzt passiert?“\n• „Wie viele Meldungen gibt es?“\n• „Was ist mit dem Gateway?“\n• „Was weißt du über Kameras?“\n• „Was kannst du schon?“\n• „Zeige mein Lernwissen“\n\nDu kannst auch Begriffe mit „Merke dir: Begriff = Erklärung“ hinzufügen. Noch kann ich keine Hardware steuern.';
 }
 function answerCore(question,events=getEvents(),history=[]){
  const q=normalize(question);if(!q)return 'Schreib bitte eine Frage oder einen Befehl.';
  const intent=classify(question);
  const recentUser=history.filter(m=>m.role==='user').slice(-2);
  if(/^(hallo|hi|hey|guten morgen|guten tag|guten abend|moin)$/.test(q))return 'Hallo! Ich bin VEXORA, deine lokale Security-KI. Ich kann Fragen zu den eingebauten Security-Funktionen beantworten. Was möchtest du wissen?';
  if(/^(danke|vielen dank|danke dir)$/.test(q))return 'Gern! Wenn du noch etwas zu VEXORA wissen möchtest, frag einfach.';
  if(/^(tschuss|tschüss|ciao|bis dann)$/.test(q))return 'Bis dann! Deine lokale VEXORA-Engine bleibt auf diesem Gerät verfügbar.';
  if(/^(wiederhole|nochmal|noch einmal)$/.test(q)&&history.length)return 'Meine letzte Antwort war: '+(history.filter(m=>m.role==='assistant').slice(-1)[0]?.content||'Noch keine Antwort vorhanden.');
  if(/^(was habe ich gefragt|was war meine letzte frage)$/.test(q))return recentUser.length?'Deine letzte Frage war: „'+recentUser[recentUser.length-1].content+'“.':'In diesem Chat hast du noch keine Frage gestellt.';
  if(/^(wer bist du|was bist du|wie heißt du|wie heisst du)$/.test(q)||intent.id==='identity')return 'Ich bin VEXORA AI – eine lokal laufende, selbst entwickelte Assistenz-Engine für VEXORA Security. Ich nutze derzeit Regeln, lokale Notizen und Gesprächskontext. Ich bin noch kein trainiertes großes Sprachmodell.';
  if(/^(was kannst du schon|was kannst du|deine funktionen|funktionen|faehigkeiten)$/.test(q)||intent.id==='help')return helpAnswer();
  if(/^(loesche|lösche|leere) (?:den )?(?:chat|gespraechsverlauf|gesprächsverlauf)$/.test(q))return '__CLEAR_LOCAL_CHAT__';
  switch(intent.id){
   case 'status':return statusAnswer(events);
   case 'gateway':{
    const s=getStatus();
    if(/aktivieren|einschalten|starten|anschalten/.test(q))return 'Ich kann das Gateway oder die Firewall noch nicht aktivieren. Dafür fehlt eine bestätigte lokale Gateway-Verbindung. Ich zeige dir aber den Status und kann bei der Einrichtung helfen.';
    return 'Gateway: '+(s.gateway==='connected'?'verbunden':'noch nicht verbunden')+'. Netzwerküberwachung: '+(s.networkDetection==='active'?'aktiv':'noch nicht aktiv; dafür wird das Gateway benötigt')+'.';
   }
   case 'camera':
    if(/einschalten|ausschalten|aktivieren|deaktivieren|bild|live|stream/.test(q))return 'Die direkte Kamerasteuerung und Livebild-Anbindung sind noch nicht verfügbar. Dafür müssen das genaue Kameramodell und ein unterstütztes lokales Protokoll bestätigt werden.';
    return 'Die Kamera-Anbindung ist noch nicht fertig gekoppelt. Ich kann aktuell keine Livebilder oder Kamerazustände abrufen. RTSP und ONVIF sind mögliche Protokolle, aber für deine Kamera noch nicht bestätigt.';
   case 'alarm':return 'Ich kann den Alarmstatus derzeit nicht von einer echten Kamera oder Sirene abfragen und keinen Hardware-Alarm auslösen. Dafür benötigen wir eine bestätigte und abgesicherte lokale Geräteverbindung.';
   case 'count':{
    const counts={high:0,warning:0,info:0};events.forEach(e=>counts[analyzeEvent(e).level]++);
    return 'Im lokalen Protokoll stehen '+events.length+' Meldung(en): '+counts.high+' hohe Einstufung(en), '+counts.warning+' Warnung(en) und '+counts.info+' Information(en).';
   }
   case 'latest':{
    if(!events.length)return 'Es gibt noch keine gespeicherten Sicherheitsmeldungen.';
    const e=events[0],a=analyzeEvent(e);return 'Die neueste Meldung lautet „'+(e.title||'Ereignis')+'“. Einordnung: '+a.category+'. '+a.explanation+' Empfehlung: '+a.action;
   }
   case 'warnings':{
    const found=events.map(e=>({e,a:analyzeEvent(e)})).filter(x=>x.a.level==='high'||x.a.level==='warning');
    if(!found.length)return 'In den gespeicherten Meldungen habe ich nach meinen aktuellen Regeln keine Warnung gefunden. Das ist keine Garantie, dass das Netzwerk frei von Angriffen ist.';
    return 'Ich habe '+found.length+' Meldung(en) mit Warnstufe gefunden. Die jüngste lautet „'+(found[0].e.title||'Ereignis')+'“. '+found[0].a.explanation+' Empfehlung: '+found[0].a.action;
   }
   case 'summary':return statusAnswer(events)+' '+(events.length?'Die Meldungen werden unten einzeln angezeigt.':'Bisher ist das lokale Protokoll leer.');
   case 'local':return 'Die aktuelle VEXORA-Chat-Engine verarbeitet deine Fragen lokal im Browser. Sie sendet den Chat nicht an Cloudflare oder einen KI-Server. Supabase wird nur für die bereits eingerichteten Konto- und optionalen privaten Notizfunktionen verwendet. Ein lokales großes Sprachmodell ist noch nicht eingebaut.';
  }
  const last=history.filter(m=>m.role==='user').slice(-2)[0]?.content||'';
  if(/\b(das|damit|dazu|deshalb|warum|wieso|dieses|diese|und dann|wie meinst du)\b/.test(q)&&last&&normalize(last)!==q){
   return 'Ich vermute, du beziehst dich auf deine vorherige Frage „'+last+'“. Meinst du, ich soll diesen Punkt genauer erklären? Ich frage lieber nach, statt den Zusammenhang zu erraten.';
  }
  const terms=window.VexoraAILearning?.getNotes?.()||[];
  const matched=terms.find(n=>q.includes(normalize(n.term))&&normalize(n.term).length>2);
  if(matched)return 'In deinen lokalen Lernnotizen steht: „'+matched.term+'“ = „'+matched.meaning+'“. Das ist deine gespeicherte Erklärung und wurde nicht automatisch unabhängig geprüft.';
  return 'Das kann ich noch nicht zuverlässig beantworten. Ich verstehe bisher vor allem VEXORA-Security-Fragen und einige allgemeine Gesprächsformen. Du kannst mir den Begriff ausdrücklich beibringen: „Merke dir: RTSP = ein Protokoll für Videostreams“. Oder formuliere die Frage etwas anders. Ich erfinde lieber keine Antwort.';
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
  let history=loadHistory();
  const addMessage=(role,text,persist=true)=>{
   const bubble=document.createElement('div');bubble.className='ai-message '+role;
   const name=document.createElement('div');name.className='ai-message-name';name.textContent=role==='user'?'DU':'VEXORA';
   const body=document.createElement('div');body.textContent=String(text);
   bubble.append(name,body);chat.appendChild(bubble);chat.scrollTop=chat.scrollHeight;
   if(persist){history.push({role,content:String(text)});history=history.slice(-MAX_HISTORY);saveHistory(history);}
  };
  history.forEach(m=>addMessage(m.role,m.content,false));
  const resize=()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,140)+'px';};
  const run=()=>{
   const question=input.value.trim();if(!question)return;
   if(/^\s*(?:loesche|lösche|leere) (?:den )?(?:chat|gespraechsverlauf|gesprächsverlauf)\s*$/i.test(question)){
    history=[];saveHistory(history);chat.replaceChildren();addMessage('assistant','Der lokale Chatverlauf auf diesem Gerät wurde gelöscht.');input.value='';resize();return;
   }
   addMessage('user',question);input.value='';resize();button.disabled=true;
   try{
    const reply=answer(question,getEvents(),history.slice(0,-1));
    addMessage('assistant',reply||'Ich konnte gerade keine Antwort erzeugen.');
   }catch(error){console.error('VEXORA AI request failed:',error);addMessage('assistant','Beim Verarbeiten ist ein Fehler aufgetreten. Bitte lade die Seite neu und versuche es erneut.');}
   finally{button.disabled=false;input.focus();}
  };
  button.addEventListener('click',run);
  input.addEventListener('input',resize);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run();}});
  document.querySelectorAll('[data-ai-command]').forEach(el=>el.addEventListener('click',()=>{input.value=el.dataset.aiCommand;run();}));
 }
 function answer(question,events=getEvents(),history=[]){
  if(window.VexoraAIIntegrator?.process)return window.VexoraAIIntegrator.process(question,events,(q,ev)=>answerCore(q,ev,history));
  return answerCore(question,events,history);
 }
 window.VexoraAIEngine=Object.freeze({analyzeEvent,answer,renderFeed,getStatus:statusAnswer,help:helpAnswer,classify,clearLocalChat:()=>{try{localStorage.removeItem(CHAT_STORE);return true}catch{return false}},getStatusDetails:()=>({mode:'local-rules-and-context',remoteModel:false,conversationStorage:'local-browser',maxHistory:MAX_HISTORY})});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();