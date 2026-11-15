const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const api={};
// Exercise the ranking projection with validated-session and unit-conversion boundaries.
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/planning/recentBenchmarks.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require:id=>id==='./sessionReporting'?{sessionReportLogs:logs=>logs}:id==='./loadUnitEvidence'?{workoutLoadInPounds:e=>e.weightUnit==='lb'?Number(e.weight):e.weightUnit==='kg'?Number(e.weight)/.45359237:null}:null});
const log=(id,weight,reps,date='2026-11-10T12:00:00Z',weightUnit='lb')=>({id,entries:[{exerciseId:'deadlift',exerciseName:'Deadlift',weight,reps,sets:1,date,weightUnit}]});
const now=new Date('2026-11-13T12:00:00Z');
test('all results rank by weight then reps with one result per workout',()=>{
 const a=log('a',200,5);a.entries.push({...a.entries[0],weight:210});
 const r=api.recentBenchmarks([a,log('b',225,3),log('c',225,5),log('d',180,10)],now).deadlift;
 assert.deepEqual(Array.from(r,x=>x.sessionId),['c','b','a','d']);assert.equal(r[2].weight,210);
});
test('three calendar months excludes expired and future lifts and unknown units',()=>{
 const r=api.recentBenchmarks([log('old',500,1,'2026-08-12T12:00:00Z'),log('future',600,1,'2026-11-14T12:00:00Z'),log('unknown',700,1,undefined,'unknown'),log('current',200,10)],now).deadlift;
 assert.equal(r.length,1);assert.equal(r[0].sessionId,'current');
});
test('kilograms compare with pounds using explicit recorded units',()=>{
 const r=api.recentBenchmarks([log('kg',100,5,undefined,'kg'),log('lb',200,10)],now).deadlift;
 assert.equal(r[0].sessionId,'kg');assert.ok(r[0].weight>220);
});
test('benchmark corrections rerank benchmarks without changing workout history',()=>{
 const original={deadlift:[{weight:225,reps:5,sessionId:'a',date:'2026-11-10'},{weight:200,reps:10,sessionId:'b',date:'2026-11-11'}]};
 const updated=api.applyBenchmarkEdits(original,{'deadlift:a':{weight:185,reps:8}});
 assert.equal(updated.deadlift[0].sessionId,'b');assert.equal(updated.deadlift[1].weight,185);
 assert.equal(original.deadlift[0].weight,225);assert.equal(original.deadlift[0].reps,5);
});
test('manual benchmarks appear in history and can be corrected separately',()=>{
 const profile={benchmarks:[{id:'squat',current:'100 kg',reps:'10',dateTested:'2026-11-10'}]};
 const history=api.withProfileBenchmarks({},profile,now);
 assert.ok(history.squat[0].weight>220);
 const corrected=api.applyBenchmarkEdits(history,{'squat:manual:squat':{weight:200,reps:10}});
 assert.equal(corrected.squat[0].weight,200);assert.equal(profile.benchmarks[0].current,'100 kg');
});
