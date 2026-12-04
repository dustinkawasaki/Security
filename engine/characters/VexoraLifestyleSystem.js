// Character capability adapts gradually to routine; no body-size or appearance simulation.
export class VexoraLifestyleSystem {
  constructor({stamina=65,strengthSkill=35,enduranceSkill=35,recovery=70}={}) {
    this.state={stamina,strengthSkill,enduranceSkill,recovery,lastActivity:"rest"};
  }
  recordActivity(type,minutes=20) {
    const m=Math.max(0,Math.min(180,Number(minutes)||0));
    const s=this.state;
    if(type==="strength") s.strengthSkill=Math.min(100,s.strengthSkill+m*.035);
    if(type==="cardio") s.enduranceSkill=Math.min(100,s.enduranceSkill+m*.04);
    if(type==="sport") {s.enduranceSkill=Math.min(100,s.enduranceSkill+m*.025);s.strengthSkill=Math.min(100,s.strengthSkill+m*.012)}
    s.stamina=Math.max(0,s.stamina-m*.18);s.recovery=Math.max(0,s.recovery-m*.12);s.lastActivity=type;
    return this.snapshot();
  }
  rest(hours=8) {
    const h=Math.max(0,Math.min(24,Number(hours)||0));
    this.state.stamina=Math.min(100,this.state.stamina+h*3.2);
    this.state.recovery=Math.min(100,this.state.recovery+h*3.8);
    return this.snapshot();
  }
  simulateRoutine(days,{activeMinutesPerDay=0,restHoursPerDay=8}={}) {
    const d=Math.max(0,Math.min(365,Number(days)||0)),s=this.state;
    for(let i=0;i<d;i++){
      const activity=Math.max(0,Math.min(180,activeMinutesPerDay));
      if(activity>0){s.enduranceSkill=Math.min(100,s.enduranceSkill+activity*.0009);s.strengthSkill=Math.min(100,s.strengthSkill+activity*.0005)}
      else {s.enduranceSkill=Math.max(0,s.enduranceSkill-.025);s.strengthSkill=Math.max(0,s.strengthSkill-.012)}
      s.stamina=Math.min(100,Math.max(20,s.stamina+restHoursPerDay*.22-activity*.035));
      s.recovery=Math.min(100,Math.max(15,s.recovery+restHoursPerDay*.35-activity*.04));
    }
    return this.snapshot();
  }
  snapshot(){return {...this.state,capabilities:{carryCapacity:Math.round(40+this.state.strengthSkill*.35),sprintDuration:Math.round(5+this.state.enduranceSkill*.45),recoveryRate:Math.round(this.state.recovery)}}}
}
