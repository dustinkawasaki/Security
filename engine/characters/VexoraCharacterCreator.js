/**
 * Vexora Character Creator
 * Original character backgrounds and story-origin hooks.
 * No pre-built famous superhero identities are copied.
 */
export const VEXORA_BACKGROUNDS = Object.freeze([
  {
    id: "inventor",
    name: "Erfinder",
    description: "Du beginnst mit technischem Wissen und kannst Ausrüstung selbst erforschen.",
    startingSkills: ["basic_engineering", "workshop_access"],
    originPath: "technology"
  },
  {
    id: "responder",
    name: "Rettungskraft",
    description: "Du kennst Teamarbeit, Erste Hilfe und den Umgang mit Notlagen.",
    startingSkills: ["first_aid", "emergency_training"],
    originPath: "protector"
  },
  {
    id: "athlete",
    name: "Athlet",
    description: "Du bringst Ausdauer, Beweglichkeit und Disziplin mit.",
    startingSkills: ["stamina", "agility"],
    originPath: "enhancement"
  },
  {
    id: "ordinary",
    name: "Zivilperson",
    description: "Du startest ohne besondere Vorteile und bestimmst deinen Weg selbst.",
    startingSkills: [],
    originPath: "open"
  }
]);

export class VexoraCharacterCreator {
  create({ name, backgroundId, appearance = {} }) {
    const background = VEXORA_BACKGROUNDS.find(item => item.id === backgroundId);
    if (!background) throw new Error("Choose a valid character background.");
    const cleanName = String(name ?? "").trim().slice(0, 24);
    if (!cleanName) throw new Error("Enter a character name.");

    return {
      id: globalThis.crypto?.randomUUID?.() ?? `character-${Date.now()}`,
      name: cleanName,
      background: background.id,
      appearance: structuredClone(appearance),
      level: 1,
      money: 500,
      inventory: [],
      ownedVehicles: [],
      ownedProperties: [],
      research: { unlocked: [], activeProject: null },
      origin: { path: background.originPath, stage: 0, completed: false },
      skills: [...background.startingSkills],
      createdAt: new Date().toISOString()
    };
  }
}
