export const CAREERS = {
  taxi: { label: "Taxi", employer: "VEXORA TAXI GmbH", duties: ["Fahrgast abholen", "Fahrgast zum Ziel bringen"], vehicle: "taxi" },
  bus: { label: "Busfahrer", employer: "VEXORA Verkehrsbetriebe", duties: ["Haltestellen anfahren", "Fahrgäste befördern"], vehicle: "bus" },
  train: { label: "Bahnfahrer", employer: "VEXORA Bahn", duties: ["Fahrplan einhalten", "Fahrgäste befördern"], vehicle: "train" },
  pilot: { label: "Pilot", employer: "VEXORA Airways", duties: ["Flug vorbereiten", "Passagiere befördern"], vehicle: "aircraft" },
  police: { label: "Polizei", employer: "VEXORA Polizei", duties: ["Streife", "Einsätze bearbeiten"], vehicle: "police" },
  fire: { label: "Feuerwehr", employer: "VEXORA Feuerwehr", duties: ["Einsätze übernehmen", "Hilfe leisten"], vehicle: "fire" },
  ems: { label: "Rettungsdienst", employer: "VEXORA Rettungsdienst", duties: ["Patienten versorgen", "Transport begleiten"], vehicle: "ambulance" },
  dispatch: { label: "Leitstelle", employer: "VEXORA Leitstelle", duties: ["Notrufe annehmen", "Einsatzkräfte koordinieren"], vehicle: "none" }
};

export class VexoraCareerSystem {
  constructor({ onChange = () => {} } = {}) {
    this.applications = Object.fromEntries(Object.keys(CAREERS).map(id => [id, "not_applied"]));
    this.activeCareer = null;
    this.activeDuty = null;
    this.onChange = onChange;
  }
  apply(careerId, message = "") {
    if (!CAREERS[careerId]) throw new Error("Unbekannter Beruf.");
    this.applications[careerId] = "pending";
    this.onChange({ type: "application_submitted", careerId, message, employer: CAREERS[careerId].employer });
    return { accepted: false, status: "pending", employer: CAREERS[careerId].employer };
  }
  decide(careerId, accepted, reason = "") {
    if (!CAREERS[careerId] || this.applications[careerId] !== "pending") return false;
    this.applications[careerId] = accepted ? "accepted" : "rejected";
    if (accepted) this.activeCareer = careerId;
    this.onChange({ type: accepted ? "application_accepted" : "application_rejected", careerId, reason });
    return true;
  }
  startDuty(dutyIndex = 0) {
    if (!this.activeCareer || this.applications[this.activeCareer] !== "accepted") {
      return { ok: false, reason: "Für diesen Beruf brauchst du zuerst eine angenommene Bewerbung." };
    }
    const career = CAREERS[this.activeCareer];
    const duty = career.duties[dutyIndex];
    if (!duty) return { ok: false, reason: "Dieser Auftrag existiert nicht." };
    this.activeDuty = { careerId: this.activeCareer, duty, startedAt: Date.now() };
    this.onChange({ type: "duty_started", ...this.activeDuty });
    return { ok: true, duty: this.activeDuty };
  }
  finishDuty(result = {}) {
    if (!this.activeDuty) return { ok: false, reason: "Kein aktiver Dienst." };
    const completed = { ...this.activeDuty, result };
    this.activeDuty = null;
    this.onChange({ type: "duty_completed", ...completed });
    return { ok: true, completed };
  }
  getState() {
    return { applications: { ...this.applications }, activeCareer: this.activeCareer, activeDuty: this.activeDuty };
  }
}
