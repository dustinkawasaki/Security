(() => {
"use strict";
const $ = s => document.querySelector(s);
let audio = null, stopTimer = null;
const safeText = (s,v) => { const el=$(s); if(el) el.textContent=v; };
function stop(message, record=true) {
 if(stopTimer){clearTimeout(stopTimer);stopTimer=null;}
 const start=$("#startCyberAlarm"), end=$("#stopCyberAlarm");
 if(start) start.disabled=false;
 if(end) end.disabled=true;
 if(audio){audio.close().catch(()=>{});audio=null;}
 if(message && $("#alarmErrors")?.children.length){
  safeText("#alarmDescription",message+" Die Warnungen bleiben als Demo-Protokoll sichtbar.");
  if(record) window.dispatchEvent(new CustomEvent("vexora:alarm-log",{detail:{title:"Cyber-Alarm beendet",status:"GESTOPPT",detail:message}}));
 }
}
function start() {
 const start=$("#startCyberAlarm"), end=$("#stopCyberAlarm"), list=$("#alarmErrors");
 if(!start||!end||!list)return;
 stop("Vorheriger Alarm beendet.",false);
 const warnings=[
 ["DEMO-001 · Ungewöhnliche Aktivität","Simuliertes Ereignis – keine echte Bedrohung erkannt."],
 ["DEMO-002 · Sicherheitsprüfung fehlgeschlagen","Beispielwarnung für die Alarmoberfläche."],
 ["DEMO-003 · Schutzstatus prüfen","Dies ist ausschließlich eine Simulation."]
 ];
 list.innerHTML=warnings.map(w=>'<div class="alarm-error"><strong>'+w[0]+'</strong><small>'+w[1]+'</small></div>').join("");
 safeText("#alarmHeadline","Simulierter Alarm aktiv");
 safeText("#alarmDescription","VEXORA führt einen kurzen, lokalen Alarmton vor. Dies ist kein Virenfund.");
 start.disabled=true;end.disabled=false;
 try {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio){
   audio=new Audio();const now=audio.currentTime;
   [0,.55,1.1].forEach(offset=>{
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type="sine";osc.frequency.value=880;
    gain.gain.setValueAtTime(.0001,now+offset);
    gain.gain.exponentialRampToValueAtTime(.12,now+offset+.03);
    gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.22);
    osc.connect(gain);gain.connect(audio.destination);
    osc.start(now+offset);osc.stop(now+offset+.24);
   });
  }
 } catch(e) { safeText("#alarmDescription","Warnungen angezeigt. Der Browser hat die Audiowiedergabe nicht erlaubt."); }
 window.dispatchEvent(new CustomEvent("vexora:alarm-log",{detail:{title:"VEXORA Cyber-Alarm",status:"SIMULATION",detail:"Drei Demo-Warnungen angezeigt; kurzer Alarmton angefordert."}}));
 stopTimer=setTimeout(()=>stop("Alarm automatisch nach kurzer Vorführung beendet."),2200);
}
document.addEventListener("click",e=>{
 if(e.target.closest("#startCyberAlarm"))start();
 if(e.target.closest("#stopCyberAlarm"))stop("Alarm manuell beendet.");
});
window.addEventListener("beforeunload",()=>stop(null,false));
})();