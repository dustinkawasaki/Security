/**
 * Vexora Save Store
 * Strictly separates Story and Multiplayer save namespaces.
 *
 * Prototype note: browser storage is local to this device/browser. Real online
 * multiplayer saves must later move to an authenticated server with validation.
 */
import { VEXORA_MODES } from "../modes/VexoraModeManager.js";

export class VexoraSaveStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
  }

  key(mode, slot = "main") {
    const config = VEXORA_MODES[mode];
    if (!config) throw new Error("Invalid save mode.");
    return `${config.saveNamespace}:${slot}`;
  }

  load(mode, slot = "main") {
    const raw = this.storage?.getItem(this.key(mode, slot));
    if (!raw) return null;
    try {
      const save = JSON.parse(raw);
      if (save.mode !== mode) return null;
      return save;
    } catch {
      return null;
    }
  }

  save(mode, data, slot = "main") {
    const record = {
      version: 1,
      mode,
      updatedAt: new Date().toISOString(),
      data: structuredClone(data)
    };
    this.storage?.setItem(this.key(mode, slot), JSON.stringify(record));
    return record;
  }

  delete(mode, slot = "main") {
    this.storage?.removeItem(this.key(mode, slot));
  }

  list(mode) {
    const prefix = this.key(mode, "");
    const slots = [];
    if (!this.storage) return slots;
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key?.startsWith(prefix)) slots.push(key.slice(prefix.length));
    }
    return slots;
  }
}
