const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const cache={};function load(name){if(cache[name])return cache[name];const mod={exports:{}};cache[name]=mod.exports;new Function('require','exports','module',ts.transpileModule(fs.readFileSync(`lib/programs/${name}.ts`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(id=>load(id.replace('./','')),mod.exports,mod);return mod.exports;}
const {phasedProgramPreview,trainingPhases}=load('trainingPhases');
const catalog=[...require('../lib/programs/catalog.v1.json'),...require('../lib/programs/catalog.expansion.json'),...require('../lib/programs/catalog.endurance.json')];
test('training previews have contiguous two-week phases without mutating source versions',()=>{
 for(const source of catalog){const before=JSON.stringify(source),next=phasedProgramPreview(source),phases=trainingPhases(source);assert.equal(JSON.stringify(source),before);if(!phases.length){assert.equal(next,source);continue;}
 assert.equal(next.version,source.version+1);assert.equal(next.status,'review');assert.equal(phases[0].startWeek,1);assert.equal(phases.at(-1).endWeek,source.weeks);
 for(let week=1;week<=source.weeks;week++)assert.equal(phases.filter(p=>week>=p.startWeek&&week<=p.endWeek).length,1);
 assert.equal(next.activities.length,source.activities.length);assert.equal(next.totalLevels,source.totalLevels);assert.equal(phasedProgramPreview(next),next);
 assert.ok(next.activities.every(a=>a.id.includes(`:v${next.version}:`)));
 }
});
test('glute foundation prescription and RPE change by phase, with easier final block',()=>{
 const source=catalog.find(p=>p.title==='Glute Building Foundations'),program=phasedProgramPreview(source);
 const week=n=>program.activities.find(a=>a.kind==='workout'&&a.week===n);
 assert.deepEqual(week(1).exercises,week(2).exercises);assert.notEqual(week(1).exercises[0].sets,week(3).exercises[0].sets);
 assert.match(week(5).exercises[0].tempo,/2-second/);assert.ok(program.trainingPhases.at(-1).rpe<program.trainingPhases[2].rpe);
});
