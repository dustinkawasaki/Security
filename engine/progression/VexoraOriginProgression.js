/**
 * Vexora Origin Progression
 * Story heroes are developed through research and story milestones,
 * rather than selecting a fully equipped hero at character creation.
 */
export const ORIGIN_STAGES = Object.freeze({
  technology: [
    { id: "curiosity", title: "Die erste Idee", requirement: "Complete the introductory investigation." },
    { id: "workshop", title: "Eine eigene Werkstatt", requirement: "Find a workspace and collect approved components." },
    { id: "prototype", title: "Erster Prototyp", requirement: "Complete the first safe suit prototype mission." },
    { id: "field_test", title: "Feldtest", requirement: "Test and improve the prototype in a supervised mission." },
    { id: "advanced", title: "Fortgeschrittene Technologie", requirement: "Unlock advanced research through story progress." }
  ],
  protector: [
    { id: "incident", title: "Der Wendepunkt", requirement: "Complete the rescue story introduction." },
    { id: "training", title: "Ausbildung", requirement: "Complete training missions." },
    { id: "first_rescue", title: "Der erste Einsatz", requirement: "Help civilians during a story mission." }
  ],
  enhancement: [
    { id: "discovery", title: "Ungewöhnliche Entdeckung", requirement: "Investigate the story event." },
    { id: "adaptation", title: "Anpassung", requirement: "Complete the adaptation storyline." },
    { id: "control", title: "Kontrolle", requirement: "Learn to control the new ability." }
  ],
  open: [
    { id: "first_step", title: "Dein eigener Weg", requirement: "Choose your first major life goal." }
  ]
});

export class VexoraOriginProgression {
  getStages(character) {
    return ORIGIN_STAGES[character?.origin?.path] ?? [];
  }

  advance(character, completedMissionId) {
    const stages = this.getStages(character);
    const current = stages[character.origin.stage];
    if (!current || current.id !== completedMissionId) return false;
    character.origin.stage += 1;
    character.origin.completed = character.origin.stage >= stages.length;
    return true;
  }
}
