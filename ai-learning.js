/* VEXORA AI Learning Layer
 * Explicit user-approved glossary learning. Learned statements are labeled as user-provided,
 * not independently verified facts. Conversation context stays in memory only.
 */
(()=>{'use strict';
 const STORE='vexora.ai.learning.v1';
 const clean=s=>String(s||'').trim().replace(/\s+/g,' ');
 const norm=s=>clean(s).toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const load=()=>{try{const x=JSON.parse(localStorage.getItem(STORE)||'[]');return Array.isArray(x)?x.filter(v=>v&&typeof v.term==='string'&&typeof v.meaning==='string').slice(0,100):[]}catch{return[]}};
 let notes=load(),lastTopic='';
 function save(){try{localStorage.setItem(STORE,JSON.stringify(notes))}catch{}}
 function render(){
  const el=document.getElementById('aiLearnedTerms');if(!el)return;
  el.textContent=notes.length?notes.map(n=>n.term+' — '+n.meaning+' (von dir notiert; nicht unabhängig geprüft)').join('\n'):'Noch keine eigenen Lernbegriffe gespeichert.';
 }
 function learn(text){
  const m=text.match(/^(?:merke dir|lern(?:e)?|speichere(?: dir)?|korrektur)\s*:?\s*(.{2,100}?)\s*(?:=| bedeutet | heißt | heisst )\s*(.{2,240})$/i);
  if(!m)return null;
  const term=clean(m[1]).replace(/[.!?]+$/,'');
  const meaning=clean(m[2]).replace(/[.!?]+$/,'');
  if(!term||!meaning)return 'Ich konnte Begriff und Erklärung nicht sicher trennen. Schreib zum Beispiel: „Merke dir: RTSP = ein Protokoll für Videostreams“.';
  const key=norm(term);
  const old=notes.findIndex(n=>norm(n.term)===key);
  const item={term,meaning,updatedAt:new Date().toISOString()};
  if(old>=0)notes[old]=item;else notes.unshift(item);
  notes=notes.slice(0,100);save();render();
  // Explicit learning is also saved as a private draft in Supabase when signed in.
  // Drafts are not promoted to shared/verified knowledge automatically.
  try { window.VexoraSupabaseSecurity?.saveAIMemory?.(term+' = '+meaning,'note').catch(()=>{}); } catch {}
  return 'Ich habe mir notiert: „'+term+'“ bedeutet für unseren Chat: „'+meaning+'“. Wichtig: Das ist eine von dir gelieferte Erklärung und noch nicht unabhängig auf Richtigkeit geprüft. Wenn du möchtest, können wir sie gemeinsam überprüfen.';
 }
 function lookup(text){
  const m=text.match(/^(?:was bedeutet|was heißt|was heisst|erklaere|erkläre)\s+(.+?)\??$/i);
  if(!m)return null;
  const term=norm(m[1].replace(/[?!.,]+$/,''));
  const found=notes.find(n=>norm(n.term)===term);
  if(!found)return null;
  return 'Du hast mir dazu notiert: „'+found.term+'“ bedeutet „'+found.meaning+'“. Das stammt aus deinem Lernwissen und ist nicht automatisch eine geprüfte Tatsache.';
 }
 function process(question,engine){
  const text=clean(question);
  const n=norm(text);
  if(/^(?:zeige|liste) (?:mein )?(?:lernwissen|gelerntes|lernbegriffe)$/.test(n)){
   render();return notes.length?'Dein gespeichertes Lernwissen:\n'+notes.map(x=>'• '+x.term+': '+x.meaning+' (ungeprüfte Nutzernotiz)').join('\n'):'Du hast noch keine Lernbegriffe gespeichert.';
  }
  if(/^(?:loesche|lösche|losche) (?:mein )?(?:lernwissen|alle lernbegriffe)$/.test(n)){
   notes=[];save();render();
   try { const api=window.VexoraSupabaseSecurity; api?.listAIMemory?.().then(rows=>Promise.all(rows.map(row=>api.deleteAIMemory(row.id)))).catch(()=>{}); } catch {}
   return 'Dein lokales Lernwissen wurde gelöscht. Gespeicherte private Supabase-Notizen werden ebenfalls zum Löschen vorgemerkt, sofern du angemeldet bist.';
  }
  const learned=learn(text);if(learned)return learned;
  const found=lookup(text);if(found)return found;
  if(/\b(das|damit|dazu|deshalb|warum|wieso|dieses|diese)\b/.test(n)&&lastTopic){
   return 'Meinst du mit „'+text+'“ das vorherige Thema „'+lastTopic+'“? Ich möchte nicht raten und dir etwas Falsches erzählen. Schreib kurz, worauf du dich beziehst.';
  }
  const response=engine(text);
  const topic=text.length>90?text.slice(0,87)+'…':text;
  if(topic)lastTopic=topic;
  return response;
 }
 window.VexoraAILearning=Object.freeze({process,render,getNotes:()=>notes.map(x=>({...x})),getStatus:()=>({savedTerms:notes.length,storage:'local-browser',independentlyVerified:false,conversationContext:'memory-only'})});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();