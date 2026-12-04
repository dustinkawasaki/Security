/**
 * Vexora Graphics Quality
 * Applies scalable settings to a Three.js WebGLRenderer.
 * Presets are starting points; actual performance depends on device and scene.
 */
const PRESETS = {
  low:    { pixelRatio: 0.85, shadows: false, shadowMapSize: 512, viewDistance: 90, effects: "minimal" },
  medium: { pixelRatio: 1.0,  shadows: true,  shadowMapSize: 1024, viewDistance: 170, effects: "balanced" },
  high:   { pixelRatio: 1.35, shadows: true,  shadowMapSize: 2048, viewDistance: 280, effects: "full" },
  ultra:  { pixelRatio: 1.7,  shadows: true,  shadowMapSize: 4096, viewDistance: 420, effects: "cinematic" }
};

export class VexoraGraphicsQuality {
  constructor(renderer, { onApply = () => {} } = {}) {
    this.renderer = renderer;
    this.onApply = onApply;
    this.current = null;
  }
  apply(level = "auto") {
    const chosen = level === "auto" ? this.recommend() : (PRESETS[level] ? level : "medium");
    const settings = PRESETS[chosen];
    const maxRatio = Math.min(window.devicePixelRatio || 1, settings.pixelRatio);
    this.renderer.setPixelRatio(maxRatio);
    this.renderer.shadowMap.enabled = settings.shadows;
    if (this.renderer.shadowMap.mapSize) {
      this.renderer.shadowMap.mapSize.width = settings.shadowMapSize;
      this.renderer.shadowMap.mapSize.height = settings.shadowMapSize;
    }
    this.current = chosen;
    this.onApply({ level: chosen, ...settings, pixelRatio: maxRatio });
    return { level: chosen, ...settings, pixelRatio: maxRatio };
  }
  recommend() {
    const memory = navigator.deviceMemory ?? 4;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (mobile || memory <= 4 || cores <= 4) return "low";
    if (memory >= 16 && cores >= 8) return "high";
    return "medium";
  }
  static presets() { return Object.keys(PRESETS); }
}
