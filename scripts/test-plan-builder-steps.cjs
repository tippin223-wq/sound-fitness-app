const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/programs/planBuilderSteps.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
test('categories and structure precede program selection and review',()=>{assert.deepEqual(api.planBuilderSteps,['choose-plan','structure','preferences','select-program','review-plan','execution','rules']);assert.equal(api.restoredPlanBuilderStep('identity'),'structure');assert.equal(api.restoredPlanBuilderStep('select-program'),'select-program');});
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
