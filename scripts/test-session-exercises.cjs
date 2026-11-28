const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/programs/sessionExercises.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
const originals=[{name:'Squat',sets:3,reps:'5',restSeconds:180},{name:'Bench press',sets:3,reps:'5',restSeconds:180}];
const added={id:'custom-1',libraryId:'row',name:'Row',sets:2,reps:'8–12',restSeconds:90};
test('session additions/removals retain origin and do not change other days or the catalogue',()=>{
 const before=JSON.stringify(originals),edits=api.parseSessionExercises(JSON.stringify({day1:{removed:[0],added:[added]}}));
 const changed=api.sessionExerciseRows(originals,edits.day1);
 assert.deepEqual(changed.map(row=>row.exercise.name),['Bench press','Row']);assert.equal(changed[0].originalIndex,1);assert.equal(changed[1].addedId,'custom-1');
 assert.deepEqual(api.sessionExerciseRows(originals,edits.day2).map(row=>row.exercise.name),['Squat','Bench press']);assert.equal(JSON.stringify(originals),before);
 assert.deepEqual(api.sessionExerciseRows(originals,{...edits.day1,removed:[]}).map(row=>row.exercise.name),['Squat','Bench press','Row']);
});
test('edits survive JSON round trips and malformed imports are rejected',()=>{
 const json=JSON.stringify({day1:{removed:[0],added:[added]}});assert.equal(api.validSessionExercises(json),true);assert.equal(api.validSessionExercises(JSON.stringify(api.parseSessionExercises(json))),true);
 for(const value of ['oops','[]',JSON.stringify({day1:{removed:[-1],added:[]}}),JSON.stringify({day1:{removed:[],added:[{...added,sets:999}]}}),JSON.stringify({day1:{removed:[],added:[added,added]}})])assert.equal(api.validSessionExercises(value),false,value);
 assert.equal(api.validSessionExercises(''),true);assert.equal(api.validSessionExercises(undefined),true);
});

test('session order survives save and import without changing exercise identity',()=>{
 const json=JSON.stringify({day1:{removed:[],added:[added],order:['custom-1','original-1','original-0']}});
 assert.equal(api.validSessionExercises(json),true);
 const edit=api.parseSessionExercises(json).day1;
 assert.deepEqual(api.sessionExerciseRows(originals,edit).map(row=>row.exercise.name),['Row','Bench press','Squat']);
 assert.deepEqual(api.sessionExerciseRows(originals,{...edit,removed:[1]}).map(row=>row.exercise.name),['Row','Squat']);
 assert.equal(api.validSessionExercises(JSON.stringify({day1:{removed:[],added:[],order:['original-0','original-0']}})),false);
});

test('warm-up, working, and cool-down changes are independently persisted',()=>{
 const data={day1:{removed:[],added:[]},'day1:warmup':{removed:[0],added:[added],order:['custom-1','original-1']},'day1:cooldown':{removed:[1],added:[]}};
 const json=JSON.stringify(data);assert.equal(api.validSessionExercises(json),true);
 const restored=api.parseSessionExercises(json);
 assert.deepEqual(api.sessionExerciseRows(originals,restored['day1:warmup']).map(row=>row.exercise.name),['Row','Bench press']);
 assert.deepEqual(api.sessionExerciseRows(originals,restored['day1:cooldown']).map(row=>row.exercise.name),['Squat']);
 assert.equal(api.sessionExerciseRows(originals,restored.day1).length,2);
});
