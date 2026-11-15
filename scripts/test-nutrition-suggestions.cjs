const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const load=(file,require=()=>({}))=>{const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require});return api;};
const limits=load('lib/planning/nutritionTargetLimits.ts'),api=load('lib/planning/nutritionSuggestions.ts',()=>limits);
test('calorie reset keeps the original suggestion while macros use chosen intake',()=>{
 const original=api.nutritionSuggestions(220,2900,'2900'),edited=api.nutritionSuggestions(220,2900,'2500');
 assert.equal(edited.targetCalories,'2900');assert.equal(edited.targetProtein,original.targetProtein);
 assert.ok(Number(edited.targetFat)<Number(original.targetFat));assert.ok(Number(edited.targetCarbs)<Number(original.targetCarbs));assert.ok(Number(edited.targetFiber)<Number(original.targetFiber));assert.equal(edited.waterGoal,'64');
});
test('suggestions obey every loader limit and missing context stays unknown',()=>{
 const values=api.nutritionSuggestions(500,9000,'9000');
 for(const [key,max] of Object.entries(limits.nutritionTargetLimits))assert.ok(Number(values[key])<=max);
 assert.equal(Object.keys(api.nutritionSuggestions(null,2900)).length,0);
});

test('untouched stored values start on suggestions; manual edits alone enable reset',()=>{
 const suggestion=api.nutritionSuggestions(220,2900,'2900');
 const defaults=api.nutritionSuggestionDefaults({targetCalories:'2000',targetProtein:'100'},suggestion);
 assert.equal(defaults.targetCalories,'2900');assert.equal(defaults.targetProtein,suggestion.targetProtein);
 const edited=api.nutritionTargetChoice({...defaults},'targetCalories','3000',suggestion);
 assert.ok(edited.nutritionCustomTargets.includes('targetCalories'));
 assert.equal(api.nutritionSuggestionDefaults(edited,suggestion).targetCalories,undefined);
 const reset=api.nutritionTargetChoice(edited,'targetCalories','2900',suggestion);
 assert.equal(reset.nutritionCustomTargets.length,0);
});
