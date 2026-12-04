// Five-minute autosave + explicit manual save helper for browser prototypes.
export class VexoraAutoSaveManager {
  constructor({saveStore,mode="story",getState,intervalMs=300000,onSaved=()=>{},onError=()=>{}}={}) {
    if(!saveStore||typeof getState!=="function")throw new Error("saveStore and getState are required");
    this.saveStore=saveStore;this.mode=mode;this.getState=getState;
    this.intervalMs=Math.max(60000,Number(intervalMs)||300000);
    this.onSaved=onSaved;this.onError=onError;this.timer=null;this.dirty=false;
  }
  markDirty(){this.dirty=true}
  saveNow(slot="main") {
    try {
      const record=this.saveStore.save(this.mode,this.getState(),slot);
      this.dirty=false;this.onSaved({record,slot,automatic:false});return record;
    } catch(error){this.onError(error);throw error}
  }
  start() {
    if(this.timer)return;
    this.timer=setInterval(()=>{
      try {
        const record=this.saveStore.save(this.mode,this.getState(),"main");
        this.dirty=false;this.onSaved({record,slot:"main",automatic:true});
      } catch(error){this.onError(error)}
    },this.intervalMs);
  }
  stop(){if(this.timer){clearInterval(this.timer);this.timer=null}}
  load(slot="main"){return this.saveStore.load(this.mode,slot)}
  createManualSlot(slotName){if(!String(slotName||"").trim())throw new Error("Bitte einen Speicherplatznamen angeben.");return this.saveNow(String(slotName).trim().slice(0,32))}
}
