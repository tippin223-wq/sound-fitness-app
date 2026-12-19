const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/programs/planBuilderSteps.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
test('categories and structure precede program selection and review',()=>{assert.deepEqual(api.planBuilderSteps,['choose-plan','structure','preferences','select-program','review-plan','execution','rules','final-review']);assert.equal(api.restoredPlanBuilderStep('identity'),'structure');assert.equal(api.restoredPlanBuilderStep('select-program'),'select-program');});
test('categories and schedule can be completed before choosing any program',()=>{
 assert.equal(api.canNavigatePlanStep('structure','choose-plan',[],false,true),true);
 assert.equal(api.canNavigatePlanStep('preferences','structure',['choose-plan'],false,true),true);
 assert.equal(api.canNavigatePlanStep('select-program','preferences',['choose-plan','structure'],false,true),true);
 assert.equal(api.canNavigatePlanStep('select-program','structure',['choose-plan'],false,true),false);
 assert.equal(api.canNavigatePlanStep('review-plan','select-program',['choose-plan','structure','preferences'],false,false),false);
 assert.equal(api.canNavigatePlanStep('review-plan','select-program',['choose-plan','structure','preferences'],true,true),true);
});
test('a chosen program cannot bypass unfinished filters or required confirmations',()=>{
 assert.equal(api.canNavigatePlanStep('review-plan','choose-plan',[],true,true),false);
 assert.equal(api.canNavigatePlanStep('select-program','structure',['choose-plan'],false,false),false);
 const done=['choose-plan','structure','preferences','select-program'];assert.equal(api.canNavigatePlanStep('execution','review-plan',done,true,false),false);assert.equal(api.canNavigatePlanStep('execution','review-plan',done,true,true),true);assert.equal(api.canNavigatePlanStep('rules','review-plan',done,true,true),false);assert.equal(api.restoredPlanBuilderStep('focus'),'execution');
 assert.equal(api.canNavigatePlanStep('identity','structure',api.planBuilderSteps,true,true),false);
});
test('with no completed answers only the first question is reachable',()=>{for(const step of api.planBuilderSteps)assert.equal(api.canNavigatePlanStep(step,'choose-plan',[],false,false),step==='choose-plan');});
test('all programs finish with a review, with workout rules only for training programs',()=>{
 for(const type of ['Strength','Cardio','Recovery','Nutrition']){
  const steps=api.programBuilderSteps(type);
  assert.equal(steps.at(-1),'final-review');
  assert.equal(steps.includes('rules'),type!=='Nutrition');
  assert.equal(steps.length,type==='Nutrition'?7:8);
  const previous=steps.at(-2),completed=steps.slice(0,-2);
  assert.equal(api.canNavigatePlanStep('final-review',previous,completed,true,false,steps),false);
  assert.equal(api.canNavigatePlanStep('final-review',previous,completed,true,true,steps),true);
  assert.equal(api.canNavigatePlanStep('execution','final-review',steps.slice(0,-1),true,true,steps),true);
 }
 assert.equal(api.restoredPlanBuilderStep('final-review'),'final-review');
});
test('a single progression takes scheduling directly to review in both directions',()=>{
 const steps=api.programBuilderSteps('Recovery',['Maintain']);
 assert.deepEqual(steps.slice(-2),['execution','final-review']);
 assert.equal(steps.length,7);
 assert.equal(api.visiblePlanStep('rules',steps),'final-review');
 const completed=steps.slice(0,-2);
 assert.equal(api.canNavigatePlanStep('final-review','execution',completed,true,false,steps),false);
 assert.equal(api.canNavigatePlanStep('final-review','execution',completed,true,true,steps),true);
 assert.equal(api.canNavigatePlanStep('execution','final-review',steps.slice(0,-1),true,true,steps),true);
 assert.equal(api.canNavigatePlanStep('rules','final-review',steps,true,true,steps),false);
 const multiple=api.programBuilderSteps('Recovery',['Add Hold Time','Add Reps','Maintain']);
 assert.equal(api.visiblePlanStep('rules',multiple),'rules');
 assert.deepEqual(multiple.slice(-3),['execution','rules','final-review']);
});
