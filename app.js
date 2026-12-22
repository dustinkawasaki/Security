(() => {
"use strict";
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const names = {overview:"Sicherheitsübersicht",connections:"Verbindungen",bluetoothlab:"VEXORA Bluetooth Lab",cyberalarm:"VEXORA Cyber-Alarm",simulator:"Test-Simulator",checks:"Sicherheitschecks",report:"Prüfbericht"};
const checks = [
["Autorisierung erforderlich","Eine Schutzänderung ohne bestätigte Freigabe wird abgelehnt."],
["Unbekannte Zustände sicher behandeln","Nicht erkannte Szenarien dürfen keinen Freigabezustand erzeugen."],
["Testdaten lokal halten","Die Sandbox sendet keine Nutzungsdaten an einen Server."],
["Keine echte Gerätesteuerung","Die Web-App darf keine iOS-Beschränkungen verändern."],
["Ereignisse nachvollziehbar protokollieren","Jeder ausgeführte Test erhält einen lokalen Protokolleintrag."],
["Szenario sauber zurücksetzen","Ein Reset setzt die Demo auf den neutralen Zustand zurück."]
];
const scenarioText = {
normal:["Alles im grünen Bereich","Dein simuliertes Gerät ist innerhalb des Testlimits."],
limit:["Tageslimit erreicht","Die Demo zeigt eine Sperre bis zur nächsten Freigabe."],
downtime:["Auszeit aktiv","In diesem Zeitraum sind ausgewählte Apps pausiert."],
approval:["Freigabe erforderlich","Für diese Demo-App wird eine autorisierte Freigabe benötigt."],
restricted:["Änderung abgelehnt","Eine nicht autorisierte Änderung wurde sicher zurückgewiesen."]
};
let logs = [];
function setText(selector,value){const el=$(selector);if(el)el.textContent=value;}
function log(title,status,detail){
 const item={time:new Date().toISOString(),title,status,detail};logs.unshift(item);
 const list=$("#logList");if(list)list.innerHTML=logs.map(x=>'<div class="log"><div><strong>'+escapeHtml(x.title)+'</strong><br><small>'+escapeHtml(x.detail)+'</small></div><span class="check-result">'+escapeHtml(x.status)+'</span></div>').join("");
 setText("#logCount",logs.length+" EINTRÄGE");
 setText("#statRun",new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
 setText("#reportStatus",status+" · "+title);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function go(id){
 if(!names[id])return;
 $$(".view").forEach(v=>v.classList.toggle("active",v.id===id));
 $$(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===id));
 setText("#pageTitle",names[id]);
}
function updateRange(){const range=$("#usageRange");if(range)setText("#rangeValue",range.value+" Min.");}
function refreshNetwork(){
 const online=navigator.onLine;
 const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 setText("#netState",online?"ONLINE":"OFFLINE");
 const ns=$("#netState");if(ns)ns.className="connection-state "+(online?"good":"bad");
 setText("#netDetail",(online?"Internetverbindung ist verfügbar.":"Der Browser meldet keine Internetverbindung.")+(c?.effectiveType?" · Verbindungstyp: "+c.effectiveType:""));
 setText("#mobileState",c?.type==="cellular"?"Mobilfunk erkannt":"Nicht eindeutig ermittelbar");
 setText("#mobileDetail",c?.type==="cellular"?"Der Browser meldet eine Mobilfunkverbindung.":"Internet ist "+(online?"verfügbar":"nicht verfügbar")+". Ob WLAN oder mobile Daten aktiv sind, kann dieser Browser nicht zuverlässig melden.");
}
function connectionLog(message){setText("#connectionLog",new Date().toLocaleTimeString("de-DE")+" · "+message);}
window.addEventListener("vexora:alarm-log",e=>{const d=e.detail||{};log(d.title||"Cyber-Alarm",d.status||"INFO",d.detail||"");});
function init(){
 const list=$("#checkList");
 if(list)list.innerHTML=checks.map((c,i)=>'<div class="check-row"><div><strong>'+String(i+1).padStart(2,"0")+' · '+c[0]+'</strong><p>'+c[1]+'</p></div><span class="check-result">BEREIT</span></div>').join("");
 setText("#statTotal",String(checks.length).padStart(2,"0"));
 setText("#demoClock",new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
 updateRange();refreshNetwork();
 $(".nav[data-view]").forEach(item=>item.addEventListener("click",event=>{event.preventDefault();go(item.dataset.view);}));
 document.addEventListener("click",async(event)=>{
  const nav=event.target.closest("[data-view]");if(nav){event.preventDefault();go(nav.dataset.view);return;}
  const goto=event.target.closest("[data-goto]");if(goto){event.preventDefault();go(goto.dataset.goto);return;}
  const button=event.target.closest("button");if(!button)return;
  if(button.id==="runScenario"){
   const key=$("#scenario")?.value||"normal",mins=Number($("#usageRange")?.value||80),copy=scenarioText[key]||scenarioText.normal;
   setText("#phoneState",copy[0]);setText("#phoneCopy",copy[1]);setText("#usageText",Math.floor(mins/60)+" Std. "+mins%60+" Min.");
   const bar=$("#usageBar");if(bar)bar.style.width=Math.min(100,mins/180*100)+"%";
   const status=key==="restricted"?"BLOCKIERT":"BESTANDEN",detail=copy[1]+" Nutzungszeit: "+mins+" Minuten.";
   setText("#scenarioResult",status+" — "+detail);log("Szenario: "+($("#scenario option:checked")?.textContent||key),status,detail);return;
  }
  if(button.id==="resetScenario"){
   if($("#scenario"))$("#scenario").value="normal";if($("#usageRange"))$("#usageRange").value=80;updateRange();
   setText("#phoneState",scenarioText.normal[0]);setText("#phoneCopy",scenarioText.normal[1]);setText("#usageText","1 Std. 20 Min.");
   const bar=$("#usageBar");if(bar)bar.style.width="44%";
   setText("#scenarioResult","Simulator wurde auf den Ausgangszustand zurückgesetzt.");log("Simulator zurückgesetzt","BESTANDEN","Demo-Zustand auf Standard gesetzt.");return;
  }
  if(button.id==="exportReport"){
   const data={product:"VEXORA iOS Security Lab",version:"1.1",environment:"local-simulation-only",exportedAt:new Date().toISOString(),notice:"Diese Ergebnisse betreffen ausschließlich die lokale Simulation und sind kein iOS-Sicherheitsnachweis.",results:logs};
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
   const a=document.createElement("a");a.href=url;a.download="vexora-ios-security-report.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
  }
  if(button.id==="refreshNetwork"||button.id==="refreshMobile"){refreshNetwork();connectionLog("Netzwerkstatus aktualisiert.");return;}
  if(button.id==="connectBluetooth"){
   if(!navigator.bluetooth){setText("#btState","NICHT UNTERSTÜTZT");setText("#btDetail","Dieser Browser bietet Web Bluetooth nicht an. Verwende einen kompatiblen Chromium-Browser auf einem unterstützten Gerät.");connectionLog("Bluetooth: Browserfunktion nicht verfügbar.");return;}
   button.disabled=true;button.textContent="Suche läuft …";
   try{const device=await navigator.bluetooth.requestDevice({acceptAllDevices:true});setText("#btState","AUSGEWÄHLT");setText("#btDetail","Ausgewähltes Gerät: "+(device.name||"Unbenanntes Gerät")+". Ein Datenaustausch benötigt einen passenden GATT-Dienst.");connectionLog("Bluetooth-Gerät ausgewählt: "+(device.name||"Unbenannt"));}
   catch(e){const msg=e.name==="NotFoundError"?"Kein Gerät ausgewählt.":e.name==="NotAllowedError"?"Auswahl wurde abgebrochen oder nicht erlaubt.":e.message;setText("#btState","NICHT VERBUNDEN");setText("#btDetail",msg);connectionLog("Bluetooth: "+msg);}
   finally{button.disabled=false;button.textContent="Bluetooth-Gerät auswählen";}return;
  }
  if(button.id==="connectUsb"){
   if(!navigator.usb){setText("#usbState","NICHT UNTERSTÜTZT");setText("#usbDetail","Dieser Browser stellt WebUSB nicht bereit. Auf iPhones/iPads ist WebUSB im Browser nicht verfügbar.");connectionLog("USB: Browserfunktion nicht verfügbar.");return;}
   button.disabled=true;button.textContent="Suche läuft …";
   try{const device=await navigator.usb.requestDevice({filters:[]});setText("#usbState","AUSGEWÄHLT");setText("#usbDetail","Ausgewähltes USB-Gerät: "+(device.productName||"Unbenanntes Gerät")+". Datenzugriff benötigt ein unterstütztes Geräteprotokoll.");connectionLog("USB-Gerät ausgewählt: "+(device.productName||"Unbenannt"));}
   catch(e){const msg=e.name==="NotFoundError"?"Kein Gerät ausgewählt.":e.name==="SecurityError"?"USB-Zugriff durch Browser oder Gerät blockiert.":e.message;setText("#usbState","NICHT VERBUNDEN");setText("#usbDetail",msg);connectionLog("USB: "+msg);}
   finally{button.disabled=false;button.textContent="USB-Gerät auswählen";}return;
  }
 });
 $("#usageRange")?.addEventListener("input",updateRange);
 window.addEventListener("online",refreshNetwork);window.addEventListener("offline",refreshNetwork);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();