const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const load=(file,require=()=>{})=>{const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require});return api;};
const catalog=load('lib/planning/exerciseTargetCatalog.ts');const api=load('lib/planning/strengthBenchmarkGoals.ts',()=>catalog);
const now=new Date('2026-11-13T12:00:00');
test('recent manual benchmarks convert units and exclude expired records',()=>{
 const b=api.strengthBenchmarkValues({}, {benchmarks:[{id:'bench-press',current:'100 kg',reps:'5',dateTested:'2026-11-13'},{id:'squat',current:'250 lb',dateTested:'2026-07-01'}]},now);
 assert.ok(b['bench-press'].value>220);assert.equal(b['bench-press'].reps,5);assert.equal(b.squat,undefined);
});
test('completed lift benchmarks take precedence over manual context',()=>{
 const b=api.strengthBenchmarkValues({'bench-press':[{weight:225,reps:4}]},{benchmarks:[{id:'bench-press',current:'200 lb',dateTested:'2026-11-10'}]},now);
 assert.equal(b['bench-press'].value,225);assert.equal(b['bench-press'].reps,4);
});
test('save floors preserve inactive targets and higher goals',()=>{
 const b={'bench-press':{value:185,reps:5},squat:{value:225,reps:10},'overhead-press':{value:95,reps:6}};
 const g=api.applyStrengthBenchmarkFloors({benchTarget:'100',squatTarget:'0',deadliftTarget:'300',additionalTargets:[{id:'overhead-press',value:'50'}]},b);
 assert.equal(g.benchTarget,'185');assert.equal(g.squatTarget,'0');assert.equal(g.deadliftTarget,'300');assert.equal(g.additionalTargets[0].value,'95');
});
