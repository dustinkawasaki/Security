/**
 * Vexora Tutorial Flow
 * Tutorial prompts are selected for the active input device.
 */
const STEPS = [
  { id: "move", title: "Bewegen", done: s => Math.abs(s.moveX) + Math.abs(s.moveY) > 0.2,
    hint: { keyboard: "WASD oder Pfeiltasten", controller: "Linken Stick bewegen", touch: "Linken Steuerkreis ziehen" } },
  { id: "look", title: "Umschauen", done: s => Math.abs(s.lookX) + Math.abs(s.lookY) > 0.2 || !!s.lookedAround,
    hint: { keyboard: "Maus bewegen", controller: "Rechten Stick bewegen", touch: "Rechte Bildschirmseite ziehen" } },
  { id: "jump", title: "Springen", done: s => s.jump,
    hint: { keyboard: "Leertaste", controller: "A-Taste", touch: "SPRUNG antippen" } },
  { id: "interact", title: "Interagieren", done: s => s.interact,
    hint: { keyboard: "E drücken", controller: "X-Taste", touch: "INTERAGIEREN antippen" } },
  { id: "ability", title: "Fähigkeit testen", done: s => s.ability,
    hint: { keyboard: "Q drücken", controller: "Y-Taste", touch: "FÄHIGKEIT antippen" } }
];

export class VexoraTutorial {
  constructor({ onStep = () => {}, onComplete = () => {} } = {}) {
    this.index = 0;
    this.completed = false;
    this.onStep = onStep;
    this.onComplete = onComplete;
    this.onStep(this.current());
  }
  current(device = "keyboard") {
    if (this.completed) return null;
    const step = STEPS[this.index];
    return { id: step.id, title: step.title, instruction: step.hint[device] ?? step.hint.keyboard,
      progress: this.index + 1, total: STEPS.length };
  }
  update(inputState, device = "keyboard") {
    if (this.completed) return;
    if (STEPS[this.index].done(inputState)) {
      this.index++;
      if (this.index >= STEPS.length) {
        this.completed = true;
        this.onComplete();
      } else {
        this.onStep(this.current(device));
      }
    }
  }
  skip() {
    this.completed = true;
    this.onComplete();
  }
}
