/**
 * Vexora Input Manager
 * Keyboard and gamepad can be used interchangeably during play.
 * Touch UI can feed the same action names through setTouch().
 */
export class VexoraInputManager extends EventTarget {
  constructor({ target = window, deadzone = 0.18 } = {}) {
    super();
    this.target = target;
    this.deadzone = deadzone;
    this.keys = new Set();
    this.touch = new Map();
    this.lastDevice = "keyboard";
    this.gamepadIndex = null;
    this.previousButtons = [];
    this.boundDown = e => {
      this.keys.add(e.code);
      if (e.code.startsWith("Arrow") || e.code.startsWith("Key") || e.code === "Space") e.preventDefault();
      this.setDevice("keyboard");
    };
    this.boundUp = e => this.keys.delete(e.code);
    this.boundConnect = e => { this.gamepadIndex = e.gamepad.index; this.setDevice("controller"); };
    this.boundDisconnect = e => {
      if (this.gamepadIndex === e.gamepad.index) this.gamepadIndex = null;
    };
    target.addEventListener("keydown", this.boundDown);
    target.addEventListener("keyup", this.boundUp);
    target.addEventListener("gamepadconnected", this.boundConnect);
    target.addEventListener("gamepaddisconnected", this.boundDisconnect);
  }

  setDevice(device) {
    if (device === this.lastDevice) return;
    this.lastDevice = device;
    this.dispatchEvent(new CustomEvent("devicechange", { detail: { device } }));
  }

  setTouch(action, pressed) {
    if (pressed) {
      this.touch.set(action, true);
      this.setDevice("touch");
    } else {
      this.touch.delete(action);
    }
  }

  isDown(...codes) {
    return codes.some(code => this.keys.has(code));
  }

  axis(negative, positive, alternateNegative, alternatePositive) {
    const positiveDown = this.isDown(positive) || (alternatePositive && this.isDown(alternatePositive));
    const negativeDown = this.isDown(negative) || (alternateNegative && this.isDown(alternateNegative));
    return (positiveDown ? 1 : 0) - (negativeDown ? 1 : 0);
  }

  getState() {
    const state = {
      moveX: this.axis("KeyA", "KeyD", "ArrowLeft", "ArrowRight"),
      moveY: this.axis("KeyS", "KeyW", "ArrowDown", "ArrowUp"),
      lookX: 0, lookY: 0,
      jump: this.isDown("Space") || this.touch.has("jump"),
      interact: this.isDown("KeyE") || this.touch.has("interact"),
      sprint: this.isDown("ShiftLeft", "ShiftRight") || this.touch.has("sprint"),
      ability: this.isDown("KeyQ") || this.touch.has("ability"),
      pause: this.isDown("Escape")
    };

    const pads = navigator.getGamepads?.() ?? [];
    const pad = this.gamepadIndex !== null ? pads[this.gamepadIndex] : pads.find(Boolean);
    if (pad) {
      const dz = v => Math.abs(v) < this.deadzone ? 0 : v;
      const lx = dz(pad.axes[0] ?? 0), ly = dz(pad.axes[1] ?? 0);
      const rx = dz(pad.axes[2] ?? 0), ry = dz(pad.axes[3] ?? 0);
      if (Math.abs(lx) + Math.abs(ly) + Math.abs(rx) + Math.abs(ry) > 0.08) this.setDevice("controller");
      state.moveX = Math.abs(lx) > 0 ? lx : state.moveX;
      state.moveY = Math.abs(ly) > 0 ? -ly : state.moveY;
      state.lookX = rx; state.lookY = ry;
      state.jump ||= !!pad.buttons[0]?.pressed;
      state.interact ||= !!pad.buttons[2]?.pressed;
      state.sprint ||= !!pad.buttons[10]?.pressed;
      state.ability ||= !!pad.buttons[3]?.pressed;
      state.pause ||= !!pad.buttons[9]?.pressed;
    }
    for (const action of ["jump", "interact", "sprint", "ability", "pause"]) {
      if (this.touch.has(action)) state[action] = true;
    }
    return state;
  }

  getDevice() { return this.lastDevice; }

  dispose() {
    this.target.removeEventListener("keydown", this.boundDown);
    this.target.removeEventListener("keyup", this.boundUp);
    this.target.removeEventListener("gamepadconnected", this.boundConnect);
    this.target.removeEventListener("gamepaddisconnected", this.boundDisconnect);
    this.keys.clear(); this.touch.clear();
  }
}
