const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/training/sessionPreparation.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
const exercise=name=>({name,sets:3,reps:'8',restSeconds:90});

test('custom programs never generate preparation, even after main exercises are added',()=>{
 for(const exercises of [[],[exercise('Squat')],[exercise('Running')]])assert.deepEqual(api.sessionPreparation(exercises,'custom-user-plan'),{warmup:[],cooldown:[]});
 assert.ok(api.sessionPreparation([exercise('Squat')],'catalog-plan').warmup.length>=2);
});
test('each workout gets distinct relevant bodyweight warmups and mobility',()=>{
 for(const names of [['Squat'],['Bench press'],['Deadlift'],['Pull-up'],['Overhead press'],['Plank'],['Running'],[]]){
  const result=api.sessionPreparation(names.map(exercise));
  for(const phase of [result.warmup,result.cooldown]){assert.ok(phase.length>=2);assert.equal(new Set(phase.map(e=>e.id)).size,phase.length);assert.ok(phase.every(e=>e.instructions.length>=2));}
 }
 const lower=api.sessionPreparation([exercise('Squat')]);const upper=api.sessionPreparation([exercise('Bench press')]);
 assert.ok(lower.warmup.some(e=>e.name==='Bodyweight squat'));assert.ok(upper.warmup.some(e=>e.name==='Wall push-up'));
 assert.notDeepEqual(lower.cooldown,upper.cooldown);
});
test('starter movement identities and instructions are complete and unique',()=>{
 const entries=[...api.bodyweightWarmupLibrary,...api.mobilityLibrary];assert.equal(entries.length,24);assert.equal(new Set(entries.map(e=>e.id)).size,24);
 assert.ok(entries.every(e=>e.areas.length&&e.reps&&e.instructions.length>=2));
});
