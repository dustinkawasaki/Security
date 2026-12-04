export class VexoraVehicleAudio {
  constructor() { this.context = null; this.nodes = new Map(); this.enabled = true; }
  async start(vehicleId, { type = "car" } = {}) {
    if (!this.enabled) return false;
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) return false;
    this.context ||= new AudioContextClass();
    if (this.context.state === "suspended") await this.context.resume();
    if (this.nodes.has(vehicleId)) return true;
    const osc = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    const low = this.context.createOscillator();
    const lowGain = this.context.createGain();
    osc.type = type === "motorcycle" ? "sawtooth" : "triangle";
    low.type = "sawtooth";
    filter.type = "lowpass";
    filter.frequency.value = type === "motorcycle" ? 850 : 430;
    gain.gain.value = 0.0001;
    lowGain.gain.value = 0.0001;
    osc.connect(filter).connect(gain).connect(this.context.destination);
    low.connect(lowGain).connect(this.context.destination);
    osc.start(); low.start();
    this.nodes.set(vehicleId, { osc, filter, gain, low, lowGain });
    return true;
  }
  update(vehicleId, { rpm = 800, throttle = 0, speed = 0 } = {}) {
    const n = this.nodes.get(vehicleId); if (!n || !this.context) return;
    const now = this.context.currentTime;
    const base = Math.max(35, Math.min(280, rpm / 18));
    n.osc.frequency.setTargetAtTime(base, now, .08);
    n.low.frequency.setTargetAtTime(Math.max(28, base * .48), now, .1);
    const volume = Math.min(.09, .012 + Math.max(0, throttle) * .045 + Math.abs(speed) / 3000);
    n.gain.gain.setTargetAtTime(volume, now, .12);
    n.lowGain.gain.setTargetAtTime(volume * .32, now, .12);
    n.filter.frequency.setTargetAtTime(350 + rpm * .24, now, .12);
  }
  stop(vehicleId) {
    const n = this.nodes.get(vehicleId); if (!n || !this.context) return;
    const now = this.context.currentTime;
    n.gain.gain.setTargetAtTime(0.0001, now, .08);
    n.lowGain.gain.setTargetAtTime(0.0001, now, .08);
    setTimeout(() => { try { n.osc.stop(); n.low.stop(); } catch {} }, 450);
    this.nodes.delete(vehicleId);
  }
  setEnabled(value) { this.enabled = !!value; if (!this.enabled) for (const id of this.nodes.keys()) this.stop(id); }
}
