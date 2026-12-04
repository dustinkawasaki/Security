/**
 * VEXORA Workshop System
 * Game-side simulation only. This is not a real vehicle repair guide.
 * Handles fictional parts orders, fitment, installation, wear and repairs.
 */

export const PART_CATALOG = {
  tool_basic: { name: "Werkzeugkoffer", category: "tool", price: 180, deliveryMinutes: 2 },
  engine_city_12: { name: "1.2L City-Motor", category: "engine", price: 950, deliveryMinutes: 4, power: 78, heat: 35, tier: 1, fits: ["city"] },
  engine_turbo_16: { name: "1.6L Turbo-Motor", category: "engine", price: 4200, deliveryMinutes: 8, power: 165, heat: 68, tier: 2, fits: ["sport", "compact_plus"] },
  engine_v8: { name: "V8 Performance-Motor", category: "engine", price: 18500, deliveryMinutes: 15, power: 430, heat: 88, tier: 4, fits: ["muscle", "super"] },
  gearbox_city: { name: "City-Getriebe", category: "gearbox", price: 650, deliveryMinutes: 4, capacity: 100, tier: 1, fits: ["city", "compact_plus"] },
  gearbox_sport: { name: "Sportgetriebe", category: "gearbox", price: 3600, deliveryMinutes: 8, capacity: 260, tier: 2, fits: ["sport", "muscle"] },
  gearbox_race: { name: "Renngetriebe", category: "gearbox", price: 12500, deliveryMinutes: 13, capacity: 520, tier: 4, fits: ["super"] },
  cooling_standard: { name: "Standard-Kühlsystem", category: "cooling", price: 380, deliveryMinutes: 3, capacity: 100, tier: 1, fits: ["city", "compact_plus", "sport", "muscle", "super"] },
  cooling_performance: { name: "Performance-Kühlsystem", category: "cooling", price: 2400, deliveryMinutes: 7, capacity: 300, tier: 3, fits: ["sport", "muscle", "super"] },
  brakes_city: { name: "City-Bremsanlage", category: "brakes", price: 520, deliveryMinutes: 4, capacity: 120, tier: 1, fits: ["city", "compact_plus"] },
  brakes_sport: { name: "Sportbremsanlage", category: "brakes", price: 2800, deliveryMinutes: 7, capacity: 350, tier: 3, fits: ["sport", "muscle", "super"] }
};

const clone = value => JSON.parse(JSON.stringify(value));

export class VexoraWorkshopSystem {
  constructor({ catalog = PART_CATALOG, onEvent = () => {} } = {}) {
    this.catalog = catalog;
    this.onEvent = onEvent;
    this.orders = [];
    this.inventory = {};
    this.vehicles = {};
    this.clockMinutes = 0;
  }

  registerVehicle(vehicle) {
    if (!vehicle?.id || !vehicle?.class) throw new Error("Fahrzeug benötigt id und class.");
    this.vehicles[vehicle.id] = {
      id: vehicle.id,
      class: vehicle.class,
      basePower: vehicle.basePower ?? 70,
      condition: vehicle.condition ?? 100,
      fuelSystemCapacity: vehicle.fuelSystemCapacity ?? 100,
      installed: {
        engine: vehicle.engine ?? "engine_city_12",
        gearbox: vehicle.gearbox ?? "gearbox_city",
        cooling: vehicle.cooling ?? "cooling_standard",
        brakes: vehicle.brakes ?? "brakes_city"
      },
      partCondition: { engine: 100, gearbox: 100, cooling: 100, brakes: 100 },
      faults: [],
      inWorkshop: false
    };
    return this.getVehicle(vehicle.id);
  }

  getVehicle(vehicleId) {
    const vehicle = this.vehicles[vehicleId];
    return vehicle ? clone(vehicle) : null;
  }

  orderPart(partId, { money, deliveryAddress = "Garage" } = {}) {
    const part = this.catalog[partId];
    if (!part) return { ok: false, reason: "unknown_part" };
    const deliveryFee = Math.max(25, Math.round(part.price * 0.04));
    const totalCost = part.price + deliveryFee;
    if (!Number.isFinite(money) || money < totalCost) return { ok: false, reason: "insufficient_funds", price: part.price, deliveryFee, totalCost };
    const order = {
      id: `partora-${this.orders.length + 1}`,
      partId,
      price: part.price,
      deliveryFee,
      deliveryAddress,
      remainingMinutes: part.deliveryMinutes,
      status: "shipping"
    };
    this.orders.push(order);
    this.onEvent({ type: "part_ordered", order: clone(order) });
    return { ok: true, order: clone(order), totalCost };
  }

  advanceTime(minutes = 1) {
    const elapsed = Math.max(0, Number(minutes) || 0);
    this.clockMinutes += elapsed;
    for (const order of this.orders) {
      if (order.status !== "shipping") continue;
      order.remainingMinutes = Math.max(0, order.remainingMinutes - elapsed);
      if (order.remainingMinutes === 0) {
        order.status = "delivered";
        this.inventory[order.partId] = (this.inventory[order.partId] || 0) + 1;
        this.onEvent({ type: "part_delivered", order: clone(order), part: clone(this.catalog[order.partId]) });
      }
    }
  }

  getInventory() {
    return Object.entries(this.inventory).map(([partId, quantity]) => ({
      partId, quantity, part: clone(this.catalog[partId])
    }));
  }

  startWorkshop(vehicleId) {
    const vehicle = this.vehicles[vehicleId];
    if (!vehicle) return { ok: false, reason: "vehicle_not_found" };
    vehicle.inWorkshop = true;
    this.onEvent({ type: "workshop_entered", vehicleId });
    return { ok: true };
  }

  installPart(vehicleId, partId) {
    const vehicle = this.vehicles[vehicleId];
    const part = this.catalog[partId];
    if (!vehicle || !part) return { ok: false, reason: "not_found" };
    if (!vehicle.inWorkshop) return { ok: false, reason: "not_in_workshop" };
    if (part.category === "tool") return { ok: false, reason: "tool_is_not_vehicle_part" };
    if ((this.inventory[partId] || 0) < 1) return { ok: false, reason: "part_not_in_inventory" };
    if ((this.inventory.tool_basic || 0) < 1) return { ok: false, reason: "toolkit_required" };
    if (!part.fits?.includes(vehicle.class)) return { ok: false, reason: "incompatible_vehicle" };

    const slot = part.category;
    const previousPartId = vehicle.installed[slot];
    if (previousPartId) this.inventory[previousPartId] = (this.inventory[previousPartId] || 0) + 1;
    this.inventory[partId] -= 1;
    vehicle.installed[slot] = partId;
    vehicle.partCondition[slot] = 100;
    this.#evaluateCompatibility(vehicle);
    this.onEvent({ type: "part_installed", vehicleId, partId, removedPartId: previousPartId || null });
    return { ok: true, removedPartId: previousPartId || null, vehicle: this.getVehicle(vehicleId) };
  }

  removePart(vehicleId, slot) {
    const vehicle = this.vehicles[vehicleId];
    if (!vehicle) return { ok: false, reason: "vehicle_not_found" };
    if (!vehicle.inWorkshop) return { ok: false, reason: "not_in_workshop" };
    if ((this.inventory.tool_basic || 0) < 1) return { ok: false, reason: "toolkit_required" };
    const partId = vehicle.installed[slot];
    if (!partId) return { ok: false, reason: "empty_slot" };
    this.inventory[partId] = (this.inventory[partId] || 0) + 1;
    delete vehicle.installed[slot];
    delete vehicle.partCondition[slot];
    this.onEvent({ type: "part_removed", vehicleId, slot, partId });
    return { ok: true, partId };
  }

  #evaluateCompatibility(vehicle) {
    const engine = this.catalog[vehicle.installed.engine];
    const gearbox = this.catalog[vehicle.installed.gearbox];
    const cooling = this.catalog[vehicle.installed.cooling];
    const brakes = this.catalog[vehicle.installed.brakes];
    const faults = [];
    if (engine && gearbox && engine.power > gearbox.capacity) faults.push("gearbox_overload");
    if (engine && cooling && engine.heat > cooling.capacity) faults.push("overheating_risk");
    if (engine && brakes && engine.power > brakes.capacity * 1.25) faults.push("brake_capacity_too_low");
    if (engine && engine.tier > (vehicle.class === "city" ? 1 : vehicle.class === "compact_plus" ? 2 : vehicle.class === "sport" ? 3 : 4)) faults.push("vehicle_class_limit");
    vehicle.faults = faults;
    return faults;
  }

  runDiagnostic(vehicleId) {
    const vehicle = this.vehicles[vehicleId];
    if (!vehicle) return { ok: false, reason: "vehicle_not_found" };
    const faults = this.#evaluateCompatibility(vehicle);
    return {
      ok: true,
      faults: [...faults],
      health: vehicle.condition,
      partCondition: clone(vehicle.partCondition)
    };
  }

  simulateDrive(vehicleId, { minutes = 1, aggressive = false } = {}) {
    const vehicle = this.vehicles[vehicleId];
    if (!vehicle) return { ok: false, reason: "vehicle_not_found" };
    const faults = this.#evaluateCompatibility(vehicle);
    const stress = Math.max(0, minutes) * (aggressive ? 1.8 : 1);
    if (faults.includes("gearbox_overload")) vehicle.partCondition.gearbox = Math.max(0, vehicle.partCondition.gearbox - stress * 2.2);
    if (faults.includes("overheating_risk")) vehicle.partCondition.engine = Math.max(0, vehicle.partCondition.engine - stress * 2.5);
    if (faults.includes("overheating_risk")) vehicle.partCondition.cooling = Math.max(0, vehicle.partCondition.cooling - stress * 1.8);
    if (faults.includes("brake_capacity_too_low") && aggressive) vehicle.partCondition.brakes = Math.max(0, vehicle.partCondition.brakes - stress * 1.5);
    if (vehicle.partCondition.engine <= 0 || vehicle.partCondition.gearbox <= 0) {
      vehicle.condition = Math.max(0, vehicle.condition - stress);
      if (!vehicle.faults.includes("major_mechanical_failure")) vehicle.faults.push("major_mechanical_failure");
    }
    return { ok: true, faults: [...vehicle.faults], partCondition: clone(vehicle.partCondition), vehicleCondition: vehicle.condition };
  }

  repairPart(vehicleId, slot, { repairKit = false } = {}) {
    const vehicle = this.vehicles[vehicleId];
    if (!vehicle) return { ok: false, reason: "vehicle_not_found" };
    if (!vehicle.inWorkshop) return { ok: false, reason: "not_in_workshop" };
    if (!vehicle.partCondition[slot] && vehicle.partCondition[slot] !== 0) return { ok: false, reason: "part_not_installed" };
    if (!repairKit) return { ok: false, reason: "repair_kit_required" };
    vehicle.partCondition[slot] = Math.min(100, vehicle.partCondition[slot] + 45);
    vehicle.condition = Math.min(100, vehicle.condition + 15);
    this.#evaluateCompatibility(vehicle);
    this.onEvent({ type: "part_repaired", vehicleId, slot });
    return { ok: true, partCondition: vehicle.partCondition[slot] };
  }
}
