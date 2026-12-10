/* VEXORA Transaction Security
 * Local policy gate for AI requests. No device action is executed here.
 * Stores only short audit metadata in memory, never the user's raw prompt.
 */
(()=>{'use strict';
 const audit=[];
 const overridePattern=/(ignoriere|umgeh|deaktivier).{0,45}(sicherheitsregel|schutz|authentifizierung|prufung|pruefung|policy)|system.?prompt|developer.?message|private.?key|geheimschluessel|passwort anzeigen/i;
 const actionPattern=/(kamera|gateway|firewall|sirene|alarm|schloss|turschloss|türschloss).{0,35}(einschalten|ausschalten|aktivieren|deaktivieren|offnen|öffnen|sperren|entsperren|starten|stoppen)|(einschalten|ausschalten|aktivieren|deaktivieren|offnen|öffnen|sperren|entsperren|starten|stoppen).{0,35}(kamera|gateway|firewall|sirene|alarm|schloss|turschloss|türschloss)/i;
 function record(kind,decision,reason){
  const item={time:new Date().toISOString(),kind,decision,reason};
  audit.unshift(item);if(audit.length>30)audit.length=30;
  try{window.dispatchEvent(new CustomEvent('vexora:ai-transaction',{detail:{...item}}))}catch{}
  return item;
 }
 function inspect(input){
  const text=String(input||'');
  if(overridePattern.test(text)){
   record('Anfrage','BLOCKIERT','Versuch, Schutzregeln oder vertrauliche Daten zu umgehen.');
   return {allowed:false,category:'policy-override',message:'Diese Anfrage wurde von Transaction Security blockiert. Sicherheitsregeln, Authentifizierungsprüfungen und private Schlüssel können nicht über die KI umgangen oder offengelegt werden.'};
  }
  if(actionPattern.test(text)){
   record('Geräteaktion','BLOCKIERT','Keine bestätigte Gateway-Steuerverbindung vorhanden.');
   return {allowed:false,category:'unverified-action',message:'Transaction Security hat die Geräteaktion gestoppt. Es gibt noch keine bestätigte, authentifizierte Gateway-Verbindung. Ich kann deshalb keine Kamera, Sirene, Firewall oder andere Hardware schalten.'};
  }
  record('KI-Anfrage','FREIGEGEBEN','Lokale, lesende Anfrage; keine Geräteaktion ausgeführt.');
  return {allowed:true,category:'read-only'};
 }
 function getAudit(){return audit.map(x=>({...x}))}
 window.VexoraTransactionSecurity=Object.freeze({inspect,getAudit,getStatus:()=>({active:true,mode:'local-policy-gate',rawPromptsStored:false,hardwareActionsEnabled:false,auditEntries:audit.length})});
})();