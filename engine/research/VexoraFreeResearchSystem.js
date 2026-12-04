// VEXORA: free-form research and invention prototype.
// Game logic only: projects use approved in-game components; player text is never eval'd.
export class VexoraFreeResearchSystem {
  constructor({inventory={},knowledge=[]}={}) {
    this.inventory={...inventory};
    this.knowledge=new Set(knowledge);
    this.projects=new Map();
    this.blueprints=new Map();
    this.nextId=1;
    this.componentCatalog={
      microcontroller:{label:"Steuermodul",tags:["control","software"],cost:{electronics:2}},
      sensor_pack:{label:"Sensorpaket",tags:["sensor","diagnostics"],cost:{electronics:3}},
      display_hud:{label:"HUD-Display",tags:["display","vehicle"],cost:{electronics:3}},
      voice_module:{label:"Sprachmodul",tags:["voice","software"],cost:{electronics:4}},
      battery_cell:{label:"Energiezelle",tags:["power"],cost:{electronics:2,alloy:1}},
      cooling_unit:{label:"Kühleinheit",tags:["cooling","vehicle"],cost:{alloy:2}},
      actuator:{label:"Stellantrieb",tags:["mechanical","control"],cost:{alloy:2,electronics:1}},
      chassis_mount:{label:"Fahrzeughalterung",tags:["vehicle","mechanical"],cost:{alloy:3}}
    };
  }
  createProject({name,goal="custom",notes=""}) {
    if(!name?.trim()) throw new Error("Ein Projektname wird benötigt.");
    const id="vx-project-"+this.nextId++;
    this.projects.set(id,{id,name:name.trim(),goal,notes,components:[],programs:[],tests:[],status:"prototype",createdAt:Date.now()});
    return this.getProject(id);
  }
  addComponent(projectId,componentId) {
    const p=this.#project(projectId),c=this.componentCatalog[componentId];
    if(!c) throw new Error("Unbekanntes Bauteil.");
    for(const [item,amount] of Object.entries(c.cost)) if((this.inventory[item]||0)<amount) throw new Error("Nicht genügend Material: "+item);
    for(const [item,amount] of Object.entries(c.cost)) this.inventory[item]-=amount;
    p.components.push(componentId);
    return this.getProject(projectId);
  }
  writeProgram(projectId,{name,blocks=[]}) {
    const p=this.#project(projectId);
    if(!name?.trim()) throw new Error("Das Programm braucht einen Namen.");
    // Blocks are structured game instructions, never arbitrary JavaScript execution.
    const allowed=new Set(["read_sensor","show_hud","play_alert","calculate_range","vehicle_diagnostics","voice_response","set_lighting","set_navigation"]);
    const invalid=blocks.find(b=>!allowed.has(b.action));
    if(invalid) throw new Error("Dieser Spiel-Baustein ist nicht freigegeben: "+invalid.action);
    p.programs.push({name:name.trim(),blocks:blocks.map(b=>({...b}))});
    return this.getProject(projectId);
  }
  runExperiment(projectId,{question="Funktioniert der Prototyp?",conditions={}}={}) {
    const p=this.#project(projectId),tags=new Set(p.components.flatMap(id=>this.componentCatalog[id]?.tags||[]));
    const checks={
      hasController:tags.has("control"),
      hasPower:tags.has("power"),
      hasSoftware:tags.has("software"),
      hasVehicleMount:tags.has("vehicle")&&tags.has("mechanical"),
      hasDisplay:tags.has("display"),
      hasSensors:tags.has("sensor")
    };
    const score=Object.values(checks).filter(Boolean).length;
    const result={question,checks,score,success:score>=2,findings:[],nextIdeas:[]};
    if(!checks.hasController) result.findings.push("Es fehlt eine Steuereinheit.");
    if(!checks.hasPower) result.findings.push("Es wurde noch keine Energieversorgung eingebaut.");
    if(!checks.hasSoftware) result.findings.push("Die Steuerlogik ist noch nicht programmiert.");
    if(p.programs.length===0) result.findings.push("Es gibt noch kein eigenes Steuerprogramm.");
    if(checks.hasVehicleMount&&checks.hasDisplay&&checks.hasSensors) result.nextIdeas.push("Teste ein Fahrzeug-HUD mit Sensordaten.");
    if(checks.hasPower&&checks.hasController&&checks.hasSoftware) result.nextIdeas.push("Teste die Energieverwaltung und Fehlermeldungen.");
    p.tests.push(result);p.status=result.success?"tested":"prototype";
    return structuredClone(result);
  }
  saveBlueprint(projectId) {
    const p=this.#project(projectId);
    if(!p.tests.length||!p.tests.some(t=>t.success)) throw new Error("Erst einen erfolgreichen Prototyp-Test durchführen.");
    const blueprint={...this.getProject(projectId),savedAt:Date.now()};
    this.blueprints.set(p.id,blueprint);this.knowledge.add("blueprint:"+p.id);
    return structuredClone(blueprint);
  }
  getProject(id){const p=this.#project(id);return structuredClone(p)}
  listProjects(){return [...this.projects.keys()].map(id=>this.getProject(id))}
  #project(id){const p=this.projects.get(id);if(!p)throw new Error("Projekt nicht gefunden.");return p}
}
