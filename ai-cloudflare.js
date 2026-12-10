/* VEXORA AI Cloud Client – sends only explicitly submitted text and selected event metadata. */
(()=>{'use strict';
 const ENDPOINT='https://vexora-ai-engine.dustinleon11.workers.dev/v1/chat';
 const CONSENT_KEY='vexora.ai.cloud.consent.v1';
 const CONSENT_VERSION='2026-12-10-v1';
 function consent(){
  try{
   if(localStorage.getItem(CONSENT_KEY)===CONSENT_VERSION)return true;
   const ok=window.confirm('VEXORA KI kann deine ausdrücklich gesendete Nachricht, bis zu 8 Chat-Nachrichten aus diesem Tab, ausgewählte Security-Ereignisse und deine privaten KI-Notizen an Cloudflare übertragen, damit das KI-Modell antworten kann. Kamera-Videos, Passwörter und private Schlüssel werden von dieser Schnittstelle nicht übertragen. Möchtest du das erlauben?');
   if(ok)localStorage.setItem(CONSENT_KEY,CONSENT_VERSION);
   return ok;
  }catch{return false;}
 }
 async function ask(question,history=[]){
  if(!consent())return null;
  const auth=window.VexoraSupabaseSecurity;
  const token=auth?.getAccessToken?.();
  if(!token)throw new Error('Bitte melde dich zuerst mit deinem VEXORA-Konto an, um die Cloud-KI zu verwenden.');
  let memories=[];
  try{memories=await auth.listAIMemory()}catch{}
  const wantsSecurityContext=/status|sicherheits|alarm|kamera|gateway|warnung|ereignis|meldung|netzwerk|angriff/i.test(question);
  const events=wantsSecurityContext?(window.VexoraSecurityCenter?.getEvents?.()||[]):[];
  const response=await fetch(ENDPOINT,{
   method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+token},
   body:JSON.stringify({question,history:history.slice(-8),memories:memories.slice(0,20),events:events.slice(0,12)}),
   cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)
  });
  let data={};try{data=await response.json()}catch{}
  if(!response.ok)throw new Error(data.error||'Cloud-KI-Anfrage fehlgeschlagen (HTTP '+response.status+').');
  if(typeof data.answer!=='string'||!data.answer.trim())throw new Error('Die Cloud-KI hat keine gültige Antwort geliefert.');
  return data.answer;
 }
 window.VexoraAICloud=Object.freeze({ask,isConfigured:()=>true,clearConsent:()=>localStorage.removeItem(CONSENT_KEY),endpoint:ENDPOINT});
})();