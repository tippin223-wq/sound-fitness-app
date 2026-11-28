const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/training/exerciseWorkloadModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
const snapshot=require('../lib/training/exerciseWorkloadRatings.json');
test('all 341 rated exercises have valid distributions and demand ratings',()=>{
 assert.equal(snapshot.exercises.length,341);assert.equal(new Set(snapshot.exercises.map(p=>p.exerciseId)).size,341);
 for(const p of snapshot.exercises){assert.equal(p.contributions.reduce((sum,c)=>sum+c.percent,0),100,p.name);assert.ok(p.contributions.every(c=>c.percent>0&&c.percent<=100));assert.ok(p.demands.core>=0&&p.demands.core<=10);assert.ok(p.demands.lowerBack>=0&&p.demands.lowerBack<=10);assert.equal(p.modelVersion,1);}
});
test('glute exercises have individual stabilizer profiles, rather than a shared glute allocation',()=>{
 const rate=name=>api.rateExerciseWorkload({id:name,name});const percent=(p,m)=>p.contributions.find(c=>c.muscle===m)?.percent||0;
 assert.ok(percent(rate('Romanian Deadlift'),'lower-back')>percent(rate('Hip thrust'),'lower-back'));
 assert.ok(percent(rate('Hip thrust'),'lower-back')>0);assert.ok(percent(rate('Cable hip abduction'),'lower-back')>0);
 assert.ok(percent(rate('Split squat'),'abs')>0);
 const supported=rate('Seated leg extension');assert.deepEqual(supported.contributions,[{muscle:'quadriceps',percent:100,role:'primary'}]);
 assert.ok(percent(rate('Seated shoulder press'),'abs')<percent(rate('Standing shoulder press'),'abs'));
 assert.equal(api.rateExerciseWorkload({id:'custom',name:'Unknown movement'}).confidence,'unmapped');
});
