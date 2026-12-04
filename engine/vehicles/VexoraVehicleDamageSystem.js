/**
 * VEXORA Vehicle Damage & Recovery Simulation
 * Abstract game physics; not a real-world crash or towing simulator.
 */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const copy = v => JSON.parse(JSON.stringify(v));

export class VexoraVehicleDamageSystem {
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.vehicles = new Map();
  }

  register(vehicle) {
    if (!vehicle?.id) throw new Error("Vehicle id required");
    const state = {
      id: vehicle.id,
      massKg: vehicle.massKg ?? 1350,
      maxSpeedKmh: vehicle.maxSpeedKmh ?? 180,
      body: { front: 0, rear: 0, left: 0, right: 0, roof: 0 },
      components: {
        engine: 100, cooling: 100, suspensionFL: 100, suspensionFR: 100,
        suspensionRL: 100, suspensionRR: 100, steering: 100, brakes: 100
      },
      tires: {
        FL: { condition: 100, pressure: 100, flat: false, burst: false },
        FR: { condition: 100, pressure: 100, flat: false, burst: false },
        RL: { condition: 100, pressure: 100, flat: false, burst: false },
        RR: { condition: 100, pressure: 100, flat: false, burst: false }
      },
      driveable: true,
      lastImpact: null
    };
    this.vehicles.set(vehicle.id, state);
    return this.get(vehicle.id);
  }

  get(id) {
    const v = this.vehicles.get(id);
    return v ? copy(v) : null;
  }

  impact(id, { speedKmh = 0, angle = "front", surface = "rigid", wheel = null } = {}) {
    const v = this.vehicles.get(id);
    if (!v) return { ok: false, reason: "vehicle_not_found" };
    const speed = clamp(Number(speedKmh) || 0, 0, 350);
    const surfaceFactor = surface === "soft" ? 0.35 : surface === "barrier" ? 1.15 : 1;
    const energy = (0.5 * v.massKg * Math.pow(speed / 3.6, 2)) / 1000 * surfaceFactor;
    const severity = clamp(energy / 115, 0, 100);
    const zone = ["front", "rear", "left", "right", "roof"].includes(angle) ? angle : "front";
    v.body[zone] = clamp(v.body[zone] + severity * 0.82, 0, 100);

    const componentLoss = severity * 0.32;
    if (zone === "front") {
      v.components.cooling = clamp(v.components.cooling - componentLoss * 1.2, 0, 100);
      v.components.engine = clamp(v.components.engine - componentLoss * 0.35, 0, 100);
      v.components.suspensionFL = clamp(v.components.suspensionFL - componentLoss * 0.65, 0, 100);
      v.components.suspensionFR = clamp(v.components.suspensionFR - componentLoss * 0.65, 0, 100);
      v.components.steering = clamp(v.components.steering - componentLoss * 0.25, 0, 100);
    } else if (zone === "rear") {
      v.components.suspensionRL = clamp(v.components.suspensionRL - componentLoss * 0.7, 0, 100);
      v.components.suspensionRR = clamp(v.components.suspensionRR - componentLoss * 0.7, 0, 100);
    } else {
      const side = zone === "left" ? "L" : "R";
      v.components[`suspensionF${side}`] = clamp(v.components[`suspensionF${side}`] - componentLoss * 0.7, 0, 100);
      v.components[`suspensionR${side}`] = clamp(v.components[`suspensionR${side}`] - componentLoss * 0.7, 0, 100);
      v.components.steering = clamp(v.components.steering - componentLoss * 0.3, 0, 100);
    }

    if (wheel && v.tires[wheel]) {
      v.tires[wheel].condition = clamp(v.tires[wheel].condition - severity * 0.55, 0, 100);
      if (severity > 18) v.tires[wheel].pressure = clamp(v.tires[wheel].pressure - severity * 0.6, 0, 100);
      if (v.tires[wheel].pressure <= 12) v.tires[wheel].flat = true;
      if (severity > 72 && v.tires[wheel].condition < 35) v.tires[wheel].burst = true;
    }

    v.lastImpact = { speedKmh: speed, angle: zone, severity, energyKJ: energy };
    v.driveable = v.components.steering > 12 && v.components.engine > 8 &&
      !Object.values(v.tires).every(t => t.flat || t.burst);
    const event = { type: "vehicle_impact", vehicleId: id, severity, zone, state: this.get(id) };
    this.onEvent(event);
    return { ok: true, severity, damage: this.get(id) };
  }

  damageTire(id, wheel, amount, kind = "puncture") {
    const v = this.vehicles.get(id);
    if (!v || !v.tires[wheel]) return { ok: false, reason: "invalid_vehicle_or_wheel" };
    const tire = v.tires[wheel];
    tire.condition = clamp(tire.condition - amount, 0, 100);
    tire.pressure = clamp(tire.pressure - amount * (kind === "burst" ? 2 : 0.8), 0, 100);
    if (kind === "burst" || tire.pressure <= 8) tire.burst = true;
    else if (tire.pressure <= 25) tire.flat = true;
    this.onEvent({ type: "tire_damaged", vehicleId: id, wheel, tire: copy(tire) });
    return { ok: true, tire: copy(tire) };
  }

  repair(id, area, amount = 25) {
    const v = this.vehicles.get(id);
    if (!v) return { ok: false, reason: "vehicle_not_found" };
    if (v.body[area] !== undefined) v.body[area] = clamp(v.body[area] - amount, 0, 100);
    else if (v.components[area] !== undefined) v.components[area] = clamp(v.components[area] + amount, 0, 100);
    else return { ok: false, reason: "unknown_repair_area" };
    v.driveable = v.components.steering > 12 && v.components.engine > 8;
    this.onEvent({ type: "vehicle_repaired", vehicleId: id, area });
    return { ok: true, vehicle: this.get(id) };
  }

  repairTire(id, wheel, { replacement = false } = {}) {
    const v = this.vehicles.get(id);
    if (!v || !v.tires[wheel]) return { ok: false, reason: "invalid_vehicle_or_wheel" };
    const tire = v.tires[wheel];
    if (tire.burst && !replacement) return { ok: false, reason: "replacement_required" };
    tire.condition = replacement ? 100 : clamp(tire.condition + 35, 0, 100);
    tire.pressure = 100;
    tire.flat = false;
    tire.burst = false;
    return { ok: true, tire: copy(tire) };
  }
}

export class VexoraRecoverySystem {
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.rigs = new Map();
    this.jobs = new Map();
  }

  registerRig(rig) {
    if (!rig?.id || !["trailer", "truck"].includes(rig.type)) throw new Error("Rig id and supported type required");
    this.rigs.set(rig.id, {
      id: rig.id, type: rig.type, capacity: rig.capacity ?? 1,
      deployed: false, ramps: false, bedLowered: false,
      attachedVehicle: null, secured: false, position: rig.position ?? { x: 0, y: 0, z: 0 }
    });
  }

  getRig(id) {
    const rig = this.rigs.get(id);
    return rig ? copy(rig) : null;
  }

  deploy(id) {
    const rig = this.rigs.get(id);
    if (!rig) return { ok: false, reason: "rig_not_found" };
    rig.deployed = true;
    rig.ramps = true;
    rig.bedLowered = rig.type === "truck";
    this.onEvent({ type: "recovery_rig_deployed", rigId: id });
    return { ok: true, rig: this.getRig(id) };
  }

  loadVehicle(rigId, vehicleId, { method = "winch" } = {}) {
    const rig = this.rigs.get(rigId);
    if (!rig) return { ok: false, reason: "rig_not_found" };
    if (!rig.deployed || !rig.ramps) return { ok: false, reason: "ramps_not_deployed" };
    if (rig.attachedVehicle) return { ok: false, reason: "rig_occupied" };
    if (!["winch", "push", "drive"].includes(method)) return { ok: false, reason: "invalid_loading_method" };
    rig.attachedVehicle = vehicleId;
    rig.secured = false;
    this.onEvent({ type: "vehicle_loaded", rigId, vehicleId, method });
    return { ok: true, rig: this.getRig(rigId) };
  }

  secureLoad(rigId) {
    const rig = this.rigs.get(rigId);
    if (!rig?.attachedVehicle) return { ok: false, reason: "no_vehicle_loaded" };
    rig.secured = true;
    this.onEvent({ type: "vehicle_secured", rigId, vehicleId: rig.attachedVehicle });
    return { ok: true };
  }

  unloadVehicle(rigId) {
    const rig = this.rigs.get(rigId);
    if (!rig?.attachedVehicle) return { ok: false, reason: "no_vehicle_loaded" };
    if (rig.secured) return { ok: false, reason: "release_vehicle_first" };
    const vehicleId = rig.attachedVehicle;
    rig.attachedVehicle = null;
    rig.deployed = false;
    rig.ramps = false;
    rig.bedLowered = false;
    this.onEvent({ type: "vehicle_unloaded", rigId, vehicleId });
    return { ok: true, vehicleId };
  }

  releaseVehicle(rigId) {
    const rig = this.rigs.get(rigId);
    if (!rig) return { ok: false, reason: "rig_not_found" };
    rig.secured = false;
    return { ok: true };
  }

  pushVehicle(vehicleId, { force = 1, duration = 1 } = {}) {
    const distance = Math.max(0, force) * Math.max(0, duration) * 0.35;
    this.onEvent({ type: "vehicle_pushed", vehicleId, distance });
    return { ok: true, distance };
  }
}
