(()=>{'use strict';
const $=id=>document.getElementById(id);
const fields=[
 ['pulse','Puls','Schläge pro Minute','bpm'],
 ['spo2','Sauerstoffsättigung','Prozent','%'],
 ['sys','Blutdruck systolisch','mmHg','mmHg'],
 ['dia','Blutdruck diastolisch','mmHg','mmHg'],
 ['glucose','Blutzucker','mg/dL','mg/dL'],
 ['resp','Atemfrequenz','Atemzüge pro Minute','/min'],
 ['temp','Temperatur','Grad Celsius','°C']
];
let lastValues={}, previousValues={}, audio=null, alarmTimer=null, alarmActive=false;
function value(id){const raw=$(id)?.value?.trim();if(!raw)return null;const n=Number(raw);return Number.isFinite(n)?n:null}
function readings(){return fields.map(([id,label,unit,suffix])=>({id,label,unit,suffix,value:value(id)})).filter(x=>x.value!==null)}
function speak(message){if(!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang='de-DE';u.rate=.92;u.volume=1;speechSynthesis.speak(u)}catch(e){console.warn('Sprachausgabe nicht verfügbar',e)}}
function readingText(){const list=readings();if(!list.length)return 'Es sind noch keine Messwerte eingetragen.';return list.map(x=>{const prev=previousValues[x.id];let trend='';if(prev!==undefined&&prev!==x.value)trend=x.value>prev?', steigend':', fallend';return x.label+': '+x.value+' '+x.suffix+trend}).join('. ')+'.'}
function renderReadings(){const box=$('medicalReadingList');if(!box)return;const list=readings();box.innerHTML=list.length?list.map(x=>'<div class="medical-reading"><strong>'+x.label+'</strong><span>'+x.value+' '+x.suffix+'</span></div>').join(''):'<div class="empty">Noch keine manuellen Messwerte eingetragen.</div>'}
function update(){const next={};readings().forEach(x=>next[x.id]=x.value);previousValues=lastValues;lastValues=next;renderReadings();$('medicalReadStatus').textContent='Manuelle Demo-Eingabe aktualisiert · '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});$('medicalReadStatus').className='notice good'}
function startSound(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=audio||new AC();audio.resume();let on=true;const beep=()=>{if(!audio||!alarmActive)return;const osc=audio.createOscillator(),gain=audio.createGain();osc.type='square';osc.frequency.value=880;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.18,audio.currentTime+.02);gain.gain.setValueAtTime(.18,audio.currentTime+.18);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.22);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.23)};beep();alarmTimer=setInterval(()=>{if(alarmActive){beep();setTimeout(beep,280)}},1150)}catch(e){console.warn('Alarmton nicht verfügbar',e)}}
function emergency(){if(alarmActive)return;alarmActive=true;$('medicalAlarmOverlay').classList.add('show');$('medicalAlarmOverlay').setAttribute('aria-hidden','false');const message='VEXORA Medical. Kritischer medizinischer Alarm. Medizinischer Notfall wurde manuell ausgelöst. '+readingText()+' Bitte rufe bei einem echten Notfall sofort die 112.';$('medicalAlarmSpoken').textContent=message;startSound();speak(message)}
function stopAlarm(){alarmActive=false;if(alarmTimer)clearInterval(alarmTimer);alarmTimer=null;if(audio){try{audio.close()}catch{}audio=null}if('speechSynthesis'in window)speechSynthesis.cancel();$('medicalAlarmOverlay').classList.remove('show');$('medicalAlarmOverlay').setAttribute('aria-hidden','true')}
function init(){if(!$('medicalView'))return;renderReadings();$('medicalUpdate').addEventListener('click',update);$('medicalSpeak').addEventListener('click',()=>speak('VEXORA Medical. Aktuelle manuelle Messwerte. '+readingText()));$('medicalEmergency').addEventListener('click',emergency);$('medicalStopAlarm').addEventListener('click',stopAlarm);$('medicalAlarmOverlay').addEventListener('keydown',e=>{if(e.key==='Escape')e.preventDefault()});fields.forEach(([id])=>$(id).addEventListener('input',renderReadings));$('medicalDemoFill').addEventListener('click',()=>{const demo={pulse:82,spo2:98,sys:118,dia:76,glucose:95,resp:16,temp:36.8};Object.entries(demo).forEach(([id,v])=>$(id).value=v);update();$('medicalReadStatus').textContent='BEISPIELWERTE – KEINE ECHTE MESSUNG';$('medicalReadStatus').className='notice'});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();