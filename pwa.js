(()=>{'use strict';
let installPrompt=null;
const button=()=>document.getElementById('installPwa');
const status=()=>document.getElementById('pwaStatus');
function setStatus(message){const el=status();if(el)el.textContent=message;}
function showButton(show){const b=button();if(b)b.hidden=!show;}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();installPrompt=event;showButton(true);setStatus('Installation ist verfügbar.');
});
window.addEventListener('appinstalled',()=>{installPrompt=null;showButton(false);setStatus('VEXORA Security wurde installiert.');});
document.addEventListener('DOMContentLoaded',()=>{
 const b=button();if(!b)return;
 const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 if(standalone){showButton(false);setStatus('App-Modus aktiv.');}
 else {showButton(true);setStatus('Installation über Browser-Menü möglich.');}
 b.addEventListener('click',async()=>{
  if(installPrompt){
   installPrompt.prompt();
   const choice=await installPrompt.userChoice;
   if(choice?.outcome==='accepted'){setStatus('Installation gestartet.');showButton(false);}
   else setStatus('Installation wurde nicht abgeschlossen.');
   installPrompt=null;
   return;
  }
  const ua=navigator.userAgent||'';
  if(/Android/i.test(ua))setStatus('Chrome: Menü ⋮ öffnen und „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.');
  else if(/iPhone|iPad|iPod/i.test(ua))setStatus('Safari: Teilen antippen und „Zum Home-Bildschirm“ wählen.');
  else setStatus('Im Browser-Menü „Installieren“ oder „App installieren“ auswählen. Die Seite muss über HTTPS geöffnet sein.');
 });
});
})();