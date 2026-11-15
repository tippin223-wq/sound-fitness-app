const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const load=(file,require=()=>({}))=>{const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require});return api;};
const limits=load('lib/planning/nutritionTargetLimits.ts');
const api=load('lib/planning/goalNumbers.ts',id=>id==='./nutritionTargetLimits'?limits:id==='./goalDirectionLimits'?{goalDirectionLimits:()=>({muscleGain:12,fatLoss:52,strengthGain:100,mobilityGain:45,conditioningGain:120})}:{strengthTargetRecords:{benchTarget:{max:782.6},squatTarget:{max:1081.3},deadliftTarget:{max:1085.7}}});
test('nutrition ceilings are accepted and excess values rejected on save',()=>{
 for(const [field,max] of Object.entries(limits.nutritionTargetLimits)) {
  assert.equal(api.validateGoalTargets({targetWeeklySessions:'3',targetWeeklySets:'12',[field]:String(max)}),null);
  assert.ok(api.validateGoalTargets({targetWeeklySessions:'3',targetWeeklySets:'12',[field]:String(max+1)}));
 }
});
