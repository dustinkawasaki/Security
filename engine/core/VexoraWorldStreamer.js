/**
 * Vexora World Streamer — first engine foundation.
 *
 * The streamer manages city cells around a world position. It does not create
 * art assets or implement a complete engine; the game supplies the callbacks.
 *
 * Usage:
 * const world = new VexoraWorldStreamer({
 *   cellSize: 160,
 *   highRadius: 1,
 *   mediumRadius: 2,
 *   loadCell: async (key, tier) => buildCityCell(key, tier),
 *   unloadCell: (key, content) => disposeCityCell(content)
 * });
 * await world.update(player.position);
 */
export class VexoraWorldStreamer {
  constructor({
    cellSize = 160,
    highRadius = 1,
    mediumRadius = 2,
    loadCell,
    unloadCell,
    maxConcurrentLoads = 2
  } = {}) {
    if (typeof loadCell !== "function") {
      throw new TypeError("VexoraWorldStreamer requires a loadCell callback.");
    }
    this.cellSize = cellSize;
    this.highRadius = highRadius;
    this.mediumRadius = Math.max(highRadius, mediumRadius);
    this.loadCell = loadCell;
    this.unloadCell = unloadCell ?? (() => {});
    this.maxConcurrentLoads = Math.max(1, maxConcurrentLoads);
    this.cells = new Map();
    this.pending = new Map();
    this.queue = [];
    this.disposed = false;
  }

  cellAt(position) {
    const x = Math.floor(position.x / this.cellSize);
    const z = Math.floor(position.z / this.cellSize);
    return { x, z };
  }

  key(x, z) {
    return `${x}:${z}`;
  }

  tierFor(distance) {
    if (distance <= this.highRadius) return "high";
    if (distance <= this.mediumRadius) return "medium";
    return null;
  }

  async update(position) {
    if (this.disposed) return;
    const center = this.cellAt(position);
    const wanted = new Map();

    for (let z = -this.mediumRadius; z <= this.mediumRadius; z++) {
      for (let x = -this.mediumRadius; x <= this.mediumRadius; x++) {
        const distance = Math.max(Math.abs(x), Math.abs(z));
        const tier = this.tierFor(distance);
        if (!tier) continue;
        const cx = center.x + x;
        const cz = center.z + z;
        wanted.set(this.key(cx, cz), { x: cx, z: cz, tier, distance });
      }
    }

    // Queue nearest cells first. Existing cells are upgraded/downgraded in place
    // through an optional setDetail callback supplied by the cell content.
    for (const [key, request] of wanted) {
      const current = this.cells.get(key);
      if (current) {
        if (current.tier !== request.tier) {
          current.tier = request.tier;
          current.content?.setDetail?.(request.tier);
        }
      } else if (!this.pending.has(key)) {
        this.queue.push({ key, ...request });
      }
    }

    // Dispose cells outside the desired streaming radius.
    for (const [key, cell] of this.cells) {
      if (!wanted.has(key)) {
        this.unloadCell(key, cell.content);
        this.cells.delete(key);
      }
    }

    // Remove queued work that is no longer relevant.
    this.queue = this.queue.filter(item => wanted.has(item.key));
    this.pump();
  }

  pump() {
    while (!this.disposed &&
      this.pending.size < this.maxConcurrentLoads &&
      this.queue.length > 0) {
      this.queue.sort((a, b) => a.distance - b.distance);
      const item = this.queue.shift();
      if (this.pending.has(item.key) || this.cells.has(item.key)) continue;

      const task = Promise.resolve()
        .then(() => this.loadCell(item.key, item.tier, item.x, item.z))
        .then(content => {
          if (this.disposed) {
            this.unloadCell(item.key, content);
            return;
          }
          this.cells.set(item.key, { ...item, content });
        })
        .catch(error => {
          console.error(`[Vexora] Could not load world cell ${item.key}`, error);
        })
        .finally(() => {
          this.pending.delete(item.key);
          this.pump();
        });

      this.pending.set(item.key, task);
    }
  }

  getLoadedCellCount() {
    return this.cells.size;
  }

  dispose() {
    this.disposed = true;
    this.queue.length = 0;
    for (const [key, cell] of this.cells) {
      this.unloadCell(key, cell.content);
    }
    this.cells.clear();
  }
}
