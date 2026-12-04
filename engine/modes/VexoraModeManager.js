/**
 * Vexora Mode Manager
 * Story and Multiplayer are deliberately separate game modes.
 * This module handles mode selection; it does not pretend to provide online servers.
 */
export const VEXORA_MODES = Object.freeze({
  story: { id: "story", label: "Story-Modus", saveNamespace: "vexora:story" },
  multiplayer: { id: "multiplayer", label: "Multiplayer", saveNamespace: "vexora:multiplayer" }
});

export class VexoraModeManager extends EventTarget {
  constructor() {
    super();
    this.mode = null;
  }

  select(mode) {
    if (!Object.hasOwn(VEXORA_MODES, mode)) {
      throw new Error(`Unknown Vexora mode: ${mode}`);
    }
    this.mode = mode;
    this.dispatchEvent(new CustomEvent("modechange", {
      detail: { ...VEXORA_MODES[mode] }
    }));
    return VEXORA_MODES[mode];
  }

  getCurrentMode() {
    return this.mode ? VEXORA_MODES[this.mode] : null;
  }

  requireMode() {
    const current = this.getCurrentMode();
    if (!current) throw new Error("Select Story or Multiplayer before loading a save.");
    return current;
  }
}
