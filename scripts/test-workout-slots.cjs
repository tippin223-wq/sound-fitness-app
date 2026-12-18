const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const pathModule=require('node:path'),cache=new Map();
function load(file){file=pathModule.resolve(file);if(cache.has(file))return cache.get(file);const api={};cache.set(file,api);new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(api,name=>{const target=pathModule.resolve(pathModule.dirname(file),name);return name.endsWith('.json')?require(target):load(target+'.ts');});return api;}
const slots=load('lib/programs/workoutSlots.ts'),{createCustomProgram:createBlankProgram}=load('lib/programs/customProgram.ts');
// Explicit multi-session fixtures, independent of the blank builder's one-workout default.
function createCustomProgram(id,split,count,goal,category){const p=createBlankProgram(id,split,count,goal,category),activity=p.activities[0];return {...p,sessionsPerWeek:count,activities:Array.from({length:count},(_,index)=>({...activity,id:`${id}-session-${index+1}`,day:Math.floor(index*7/count)+1}))};}

test('custom location changes persist through workout and week edits without changing catalog recommendations',()=>{
 const original=createBlankProgram('custom-location','Full Body',3,'Strength','Build Muscle');
 const located={...original,preferredLocation:'outdoors'};
 const modified=slots.addProgramWeek(slots.addWorkoutSlot(located,'second'),1,'next-week');
 const changes=slots.parseWorkoutChanges(JSON.stringify(slots.workoutChangesBetween(original,modified)));
 const restored=slots.applyWorkoutChanges(original,changes);
 assert.deepEqual(JSON.parse(JSON.stringify(restored)),JSON.parse(JSON.stringify(modified)));assert.equal(restored.weeks,2);assert.equal(restored.sessionsPerWeek,2);assert.equal(restored.activities.length,4);assert.equal(restored.preferredLocation,'outdoors');
 const catalog={...original,id:'published-program'};assert.equal(slots.applyWorkoutChanges(catalog,{removed:[],added:[],location:'outdoors'}).preferredLocation,undefined);
 assert.equal(slots.parseWorkoutChanges(JSON.stringify({location:'unknown',removed:[],added:[]})).location,undefined);
});
test('workout slots add blank recurring sessions without altering original program',()=>{const one=createCustomProgram('custom-test','Full Body',3,'Strength','Build Strength');const source={...one,weeks:2,activities:[...one.activities,...one.activities.map(a=>({...a,id:a.id+'w2',week:2}))]};const before=JSON.stringify(source);const next=slots.addWorkoutSlot(source,'test');assert.equal(next.sessionsPerWeek,4);assert.equal(next.activities.length,8);assert.ok(next.activities.filter(a=>a.id.startsWith('user-workout')).every(a=>a.exercises.length===0));assert.equal(JSON.stringify(source),before);const edits=slots.workoutChangesBetween(source,next);assert.deepEqual(slots.applyWorkoutChanges(source,slots.parseWorkoutChanges(JSON.stringify(edits))),next);});
test('remove applies to corresponding letters across weeks and preserves at least one',()=>{const p=createCustomProgram('custom-test','Push / Pull / Legs',3,'Strength','Build Strength');const next=slots.removeWorkoutSlot(p,p.activities[1].id);assert.equal(next.sessionsPerWeek,2);assert.ok(!next.activities.some(a=>a.id===p.activities[1].id));const last=slots.removeWorkoutSlot(next,next.activities[0].id);assert.equal(slots.removeWorkoutSlot(last,last.activities[0].id).activities.length,1);});
test('seven workout weekly limit and delta persistence preserve catalog identity',()=>{const p=createCustomProgram('custom-test','Full Body',7,'Strength','Build Strength');assert.equal(slots.canAddWorkoutSlot(p),false);assert.equal(slots.addWorkoutSlot(p,'ignored'),p);const reduced=slots.removeWorkoutSlot(p,p.activities[2].id);const applied=slots.applyWorkoutChanges(p,slots.workoutChangesBetween(p,reduced));assert.deepEqual(applied,reduced);assert.equal(applied.id,p.id);assert.deepEqual(slots.parseWorkoutChanges('invalid'),{removed:[],added:[]});});
const weekProgram=()=>{const p=createCustomProgram('custom-week-test','Full Body',2,'Strength','Build Strength');return {...p,weeks:2,activities:[...p.activities,...p.activities.map(a=>({...a,id:a.id+'-w2',week:2}))],trainingPhases:[{name:'Foundation',startWeek:1,endWeek:2,rpe:6,focus:'Technique'}]};};
test('adding a week copies the chosen sessions with unique IDs and persists the layout',()=>{const p=weekProgram(),before=JSON.stringify(p),next=slots.addProgramWeek(p,2,'new');assert.equal(next.weeks,3);assert.equal(next.activities.filter(a=>a.week===3).length,2);assert.equal(new Set(next.activities.map(a=>a.id)).size,next.activities.length);assert.equal(JSON.stringify(p),before);assert.deepEqual(slots.applyWorkoutChanges(p,slots.parseWorkoutChanges(JSON.stringify(slots.workoutChangesBetween(p,next)))),next);});
test('deleting a week closes the gap and retains remaining session identity',()=>{const p=weekProgram(),next=slots.removeProgramWeek(p,1);assert.equal(next.weeks,1);assert.ok(next.activities.every(a=>a.week===1&&a.id.endsWith('-w2')));assert.equal(slots.removeProgramWeek(next,1),next);assert.deepEqual(slots.applyWorkoutChanges(p,slots.parseWorkoutChanges(JSON.stringify(slots.workoutChangesBetween(p,next)))),next);assert.equal(next.trainingPhases[0].endWeek,1);});

test('Anywhere is the custom default and can override a catalog suggestion on a personal plan',()=>{
 const {programLocation}=load('lib/programs/programLocation.ts');
 const original=createBlankProgram('custom-location','Full Body',3,'Strength','Build Muscle');
 assert.equal(programLocation(original).label,'Anywhere');
 const catalog={...original,id:'published-plan',title:'Swimming intervals'};
 const changes=slots.workoutChangesBetween(catalog,{...catalog,preferredLocation:'flexible'});
 const personal=slots.applyWorkoutChanges(catalog,slots.parseWorkoutChanges(JSON.stringify(changes)));
 assert.equal(programLocation(personal).label,'Anywhere');
 assert.equal(programLocation(catalog).kind,'pool');
 assert.equal(programLocation({...personal,preferredLocation:undefined}).kind,'pool');
});

test('a repeated sequence suggests the matching week and keeps later workouts intact',()=>{
 const base=createBlankProgram('custom-cycle','Full Body',1,'Strength','Build Muscle');
 const workouts=Array.from({length:8},(_,i)=>({...base.activities[0],id:'original-'+i,week:i+1,exercises:[{name:'Workout '+(i%4),sets:3,reps:'8',restSeconds:60}]}));
 const plan={...base,weeks:8,activities:workouts};
 assert.equal(slots.suggestedCycleLength(plan,4),4);
 assert.equal(slots.suggestedCycleLength(plan,8),4);
 const shorter={...plan,activities:workouts.map((a,i)=>({...a,exercises:workouts[i%3].exercises}))};
 assert.equal(slots.suggestedCycleLength(shorter,6),3);
 const next=slots.addProgramWeek(plan,1,'cycle',4);
 assert.deepEqual(next.activities[4].exercises,workouts[0].exercises);
 assert.notEqual(next.activities[4].exercises,workouts[0].exercises);
 assert.equal(next.activities[5].id,workouts[4].id);
 assert.equal(next.activities[5].week,6);
});
test('building a week starts with only the selected empty training day and saves it',()=>{
 const base=createCustomProgram('custom-blank','Full Body',3,'Strength','Build Muscle');
 const next=slots.addProgramWeek(base,null,'blank',1,5);
 const saved=slots.applyWorkoutChanges(base,slots.parseWorkoutChanges(JSON.stringify(slots.workoutChangesBetween(base,next))));
 const added=saved.activities.filter(a=>a.week===2);
 assert.equal(added.length,1);
 assert.equal(added[0].day,5);
 assert.deepEqual(added[0].exercises,[]);
 assert.equal(slots.addProgramWeek(base,null,'invalid',1,8),base);
});
