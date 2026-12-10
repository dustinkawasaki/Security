/* VEXORA AI Integrator
 * Every user request passes through Transaction Security before the local AI engine.
 * This module routes read-only requests and blocks unsupported state-changing actions.
 */
(()=>{'use strict';
 function process(question,events,engine){
  const gate=window.VexoraTransactionSecurity;
  if(!gate||typeof gate.inspect!=='function')return 'KI-Integrator: Sicherheitsprüfung nicht verfügbar. Anfrage vorsichtshalber nicht ausgeführt.\n\nHinweis: VEXORA KI befindet sich noch in Entwicklung.';
  const verdict=gate.inspect(question);
  if(!verdict.allowed)return verdict.message+'\n\nTransaction Security: BLOCKIERT.\n\nHinweis: VEXORA KI befindet sich noch in Entwicklung.';
  const response=String(window.VexoraAILearning?.process?window.VexoraAILearning.process(question,()=>engine(question,events)):engine(question,events));
  return response+'\n\nKI-Integrator: Anfrage geprüft · Transaction Security: FREIGEGEBEN (nur lesend).';
 }
 window.VexoraAIIntegrator=Object.freeze({process,getStatus:()=>({connected:!!window.VexoraTransactionSecurity?.getStatus?.().active,route:'User → Transaction Security → AI Engine → Antwort',hardwareControl:false})});
})();