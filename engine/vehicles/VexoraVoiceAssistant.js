// VEXORA named, speech-capable in-game assistant prototype.
// Browser speech APIs are optional and require browser permission/support.
export class VexoraVoiceAssistant {
  constructor({name="AURA",voiceURI=null,language="de-DE",onCommand=()=>{}}={}) {
    this.name=String(name||"AURA").trim().slice(0,24)||"AURA";
    this.voiceURI=voiceURI;this.language=language;this.onCommand=onCommand;
    this.recognition=null;this.synthesis=globalThis.speechSynthesis||null;
    this.listening=false;
  }
  setIdentity({name=this.name,voiceURI=this.voiceURI,language=this.language}={}) {
    this.name=String(name||"AURA").trim().slice(0,24)||"AURA";
    this.voiceURI=voiceURI;this.language=language;return this.getIdentity();
  }
  getIdentity(){return {name:this.name,voiceURI:this.voiceURI,language:this.language,voiceAvailable:!!this.synthesis,speechRecognitionAvailable:!!(globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition)}}
  speak(message) {
    if(!this.synthesis||!globalThis.SpeechSynthesisUtterance)return false;
    this.synthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(String(message));
    utterance.lang=this.language;
    const voice=this.synthesis.getVoices().find(v=>v.voiceURI===this.voiceURI);
    if(voice)utterance.voice=voice;
    this.synthesis.speak(utterance);return true;
  }
  startListening() {
    const Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
    if(!Recognition)return {ok:false,reason:"speech_recognition_unsupported"};
    if(this.recognition)this.stopListening();
    const rec=new Recognition();rec.lang=this.language;rec.continuous=false;rec.interimResults=false;
    rec.onresult=e=>{
      const transcript=e.results?.[0]?.[0]?.transcript||"";
      const intent=this.parseCommand(transcript);
      this.onCommand(intent,transcript);
    };
    rec.onend=()=>{this.listening=false};rec.onerror=()=>{this.listening=false};
    this.recognition=rec;this.listening=true;rec.start();return {ok:true};
  }
  stopListening(){if(this.recognition){this.recognition.stop();this.recognition=null}this.listening=false}
  parseCommand(text) {
    const phrase=String(text||"").trim(),normal=phrase.toLocaleLowerCase(this.language);
    const prefix=("hey "+this.name).toLocaleLowerCase(this.language);
    const command=normal.startsWith(prefix)?normal.slice(prefix.length).replace(/^[, ]+/,"").trim():normal.replace(/^hey\\s+/,"").trim();
    if(/fahr mich nach hause|bring mich nach hause|nach hause fahren/.test(command))
      return {type:"navigate_home",style:"normal",requiresConfirmation:false,spokenName:this.name};
    if(/beeil dich|schneller|ich habe es eilig/.test(command))
      return {type:"navigate_home",style:"urgent",risk:"increased",spokenName:this.name};
    if(/ignoriere.*verkehrsregeln|ras(e|en)|vollgas/.test(command))
      return {type:"navigate_home",style:"reckless_gameplay",risk:"high",spokenName:this.name};
    if(/tank|kraftstoff/.test(command))return {type:"vehicle_fuel_status",spokenName:this.name};
    if(/motortemperatur|motor.*heiß/.test(command))return {type:"engine_temperature",spokenName:this.name};
    return {type:"unknown",text:command,spokenName:this.name};
  }
}
