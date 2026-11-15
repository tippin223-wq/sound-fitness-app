const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/planning/derivedGoalWeight.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api});
test('derived weight combines selected muscle and fat amounts',()=>{
 assert.equal(api.derivedGoalWeight(236.5,['Build Muscle','Lose Fat'],'2','10'),228.5);
 assert.equal(api.derivedGoalWeight(236.5,['Build Muscle'],'2','10'),238.5);
 assert.equal(api.derivedGoalWeight(236.5,['Lose Fat'],'2','10'),226.5);
 assert.equal(api.derivedGoalWeight(236.5,['General Health'],'2','10'),236.5);
});
test('unknown or impossible weights are not presented as targets',()=>{
 assert.equal(api.derivedGoalWeight(null,['Lose Fat'],0,5),null);
 assert.equal(api.derivedGoalWeight(100,['Lose Fat'],0,150),null);
});
