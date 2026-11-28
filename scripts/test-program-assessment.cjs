const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');const cache={};function load(name){if(name.endsWith('.json'))return JSON.parse(fs.readFileSync(`lib/programs/${name}`,'utf8'));if(cache[name])return cache[name];const mod={exports:{}};cache[name]=mod.exports;new Function('require','exports','module',ts.transpileModule(fs.readFileSync(`lib/programs/${name}.ts`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020}}).outputText)(id=>load(require('node:path').posix.normalize(require('node:path').posix.join(require('node:path').posix.dirname(name),id))),mod.exports,mod);return mod.exports;}
const {programAssessment}=load('programAssessment');
test('all program profiles have five bounded, explained dimensions',()=>{for(const program of [...require('../lib/programs/catalog.v1.json'),...require('../lib/programs/catalog.expansion.json'),...require('../lib/programs/catalog.endurance.json')]){const stats=programAssessment(program);assert.equal(stats.length,5);assert.ok(stats.every(s=>Number.isFinite(s.score)&&s.score>=0&&s.score<=10&&s.basis));assert.equal(new Set(stats.map(s=>s.key)).size,5);}});
test('missing session time is clearly unspecified instead of a manufactured rating',()=>{const stats=programAssessment({title:'Test',category:'Strength',sessionsPerWeek:3,weeks:8,activities:[]});assert.equal(stats.find(s=>s.key==='session').value,'Not specified');assert.equal(stats.find(s=>s.key==='session').score,0);assert.equal(stats.find(s=>s.key==='volume').value,'Not specified');});

test('body radar follows actual planned movements rather than overall difficulty',()=>{
 const {programBodyEmphasis}=load('programAssessment');
 const body=programBodyEmphasis({activities:[{kind:'workout',exercises:[{name:'Squat',sets:3},{name:'Glute bridge',sets:3},{name:'Bench press',sets:2}]}]});
 assert.equal(body.find(s=>s.key==='legs').score,10);assert.ok(body.find(s=>s.key==='chest').score>0);assert.ok(body.find(s=>s.key==='core').score>0);
 const unknown=programBodyEmphasis({activities:[{kind:'workout',exercises:[{name:'Unknown movement',sets:3}]}]});assert.ok(unknown.every(s=>s.value==='Not mapped'&&s.score===0));
});

test('standing compounds include core and distinguish upper/lower back stabilization',()=>{
 const {programBodyEmphasis}=load('programAssessment');
 const assess=name=>programBodyEmphasis({activities:[{kind:'workout',exercises:[{name,sets:3}]}]});
 const get=(name,key)=>assess(name).find(s=>s.key===key).sets;
 assert.equal(assess('Deadlift').length,8);
 assert.ok(get('Deadlift','lowerBack')>0);assert.ok(get('Deadlift','core')>0);
 assert.ok(get('Standing overhead press','core')>get('Seated shoulder press','core'));
 assert.ok(get('Bent over row','core')>get('Chest supported row','core'));
 assert.ok(get('Bent over row','upperBack')>0);assert.ok(get('Bent over row','lowerBack')>0);
 assert.ok(get('Chest supported row','lowerBack')<get('Bent over row','lowerBack'));
 const squat=assess('Back squat');assert.ok(Math.abs(squat.reduce((sum,s)=>sum+s.sets,0)-3)<1e-9);
});

test('exercise summary counts sessions and actual sets across weeks and session edits',()=>{
 const {programExerciseSummary}=load('programAssessment');
 const program={activities:[{id:'w1',kind:'workout',week:1,exercises:[{name:'Squat',sets:2}]},{id:'w2',kind:'workout',week:2,exercises:[{name:'Squat',sets:3}]}]};
 assert.deepEqual(programExerciseSummary(program).filter(row=>row.section==='main'),[{name:'Squat',section:'main',appearances:2,sets:5}]);
 const edited=programExerciseSummary(program,{w2:{removed:[0],added:[{id:'a',libraryId:'row',name:'Row',sets:4}]}});
 assert.deepEqual(edited.filter(row=>row.section==='main'),[{name:'Squat',section:'main',appearances:1,sets:2},{name:'Row',section:'main',appearances:1,sets:4}]);
});

test('summary includes preparation edits and separates identical names by section',()=>{
 const {programExerciseSummary}=load('programAssessment');
 const program={activities:[{id:'w1',kind:'workout',week:1,exercises:[{name:'Bodyweight squat',sets:3}]}]};
 const baseline=programExerciseSummary(program);assert.ok(baseline.some(row=>row.section==='warmup'));assert.ok(baseline.some(row=>row.section==='cooldown'));
 assert.equal(baseline.filter(row=>row.name.toLowerCase()==='bodyweight squat').length,2);
 const edited=programExerciseSummary(program,{'w1:warmup':{removed:[0],added:[{id:'a',libraryId:'custom',name:'Arm circles',sets:2}]},'w1:cooldown':{removed:[0,1],added:[]}});
 assert.ok(edited.some(row=>row.section==='warmup'&&row.name==='Arm circles'&&row.sets===2));assert.ok(!edited.some(row=>row.section==='cooldown'));
});

test('intensity timeline follows phase targets and preserves recovery dips',()=>{
 const {programIntensityTimeline}=load('programAssessment');
 const points=programIntensityTimeline({title:'Test',weeks:6,trainingPhases:[{startWeek:1,endWeek:2,rpe:6,name:'Foundation'},{startWeek:3,endWeek:4,rpe:8,name:'Build'},{startWeek:5,endWeek:6,rpe:5,name:'Recovery'}]});
 assert.deepEqual(points.map(point=>point.rpe),[6,6,8,8,5,5]);assert.equal(points[4].phase,'Recovery');assert.ok(points.every(point=>point.authored));
 const legacy=programIntensityTimeline({title:'Test',weeks:4,intensity:4});assert.deepEqual(legacy.map(point=>point.rpe),[4,4,4,4]);assert.ok(legacy.every(point=>!point.authored));
});

test('daily workload includes preparation and groups same-day sessions with set-weighted RPE',()=>{
 const {programWorkload}=load('programAssessment');
 const p={title:'Test',category:'Strength',weeks:2,trainingPhases:[{startWeek:1,endWeek:1,rpe:6},{startWeek:2,endWeek:2,rpe:8}],activities:[{id:'a',kind:'workout',week:1,day:1,exercises:[{name:'Squat',sets:2,reps:'10',restSeconds:60}]},{id:'b',kind:'workout',week:2,day:1,exercises:[{name:'Squat',sets:4,reps:'10',restSeconds:60}]}]};
 const result=programWorkload(p);assert.equal(result.sets,3);assert.equal(result.averageRpe,7.3);assert.ok(result.minutes>10);
 const twice={...p,activities:[p.activities[0],{...p.activities[0],id:'c'}]};
 const single=programWorkload({...p,activities:[p.activities[0]]});const combined=programWorkload(twice);
 assert.equal(combined.sets,4);assert.ok(Math.abs(combined.minutes-single.minutes*2)<=1);
});

test('program emphasis uses exercise profiles and recalculates removals and replacements',()=>{
 const {programBodyEmphasis}=load('programAssessment');
 const program=require('../lib/programs/catalog.expansion.json').find(p=>p.title==='Glute Building Foundations');
 const body=programBodyEmphasis(program);const lower=body.find(s=>s.key==='lowerBack');assert.ok(lower.sets>0);assert.ok(Number(lower.value.replace(/[^0-9]/g,''))>=10);
 const p={activities:[{id:'a',kind:'workout',exercises:[{name:'Hip thrust',sets:4}]}]};
 const replacement=programBodyEmphasis(p,{}, {'Hip thrust':{variationName:'Barbell Bench Press',libraryId:'barbell-bench-press',variationId:'bench'}});
 assert.ok(replacement.find(s=>s.key==='chest').sets>0);assert.equal(replacement.find(s=>s.key==='legs').sets,0);
 assert.ok(programBodyEmphasis(p,{a:{removed:[0],added:[]}}).every(s=>s.sets===0));
 console.log('Glute Building Foundations allocation:',body.map(s=>`${s.label}: ${s.value}`).join(', '));
});
