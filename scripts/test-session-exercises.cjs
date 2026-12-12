const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const intervalsApi={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/training/exerciseIntervals.ts','utf8'),{compilerOptions:{module:1,target:9}}).outputText)(intervalsApi);
const setsApi={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/training/exerciseSets.ts','utf8'),{compilerOptions:{module:1,target:9}}).outputText)(setsApi);
const api={};new Function('require','exports',ts.transpileModule(fs.readFileSync('lib/programs/sessionExercises.ts','utf8'),{compilerOptions:{module:1,target:9}}).outputText)((name)=>name.endsWith('exerciseSets')?setsApi:intervalsApi,api);
const originals=[{name:'Squat',sets:3,reps:'5',restSeconds:180},{name:'Bench press',sets:3,reps:'5',restSeconds:180}];
const added={id:'custom-1',libraryId:'row',name:'Row',sets:2,reps:'8–12',restSeconds:90};

test('distance unit changes convert standards and goals without changing rest',()=>{
 const sequence=[{basis:'distance',durationSeconds:900,distance:1,distanceUnit:'mi',rpe:6,targetZone:3,restSeconds:0},{kind:'rest',durationSeconds:60,rpe:1,targetZone:1,restSeconds:0}];
 const meters=intervalsApi.convertIntervalUnits(sequence,'m');assert.equal(meters[0].distance,1609.344);assert.deepEqual(meters[1],sequence[1]);assert.equal(intervalsApi.validExerciseIntervals(meters),true);
 const km=intervalsApi.convertIntervalUnits(meters,'km');assert.equal(km[0].distance,1.609344);assert.equal(intervalsApi.convertIntervalUnits(km,'mi')[0].distance,1);
 const goal=intervalsApi.convertIntervalUnits([{...sequence[0],basis:'time'}],'m');assert.equal(goal[0].basis,'time');assert.equal(goal[0].durationSeconds,900);assert.equal(goal[0].distance,1609.344);
});

test('distance standards and secondary time goals survive measurement changes',()=>{
 const time=intervalsApi.explicitIntervalRests(intervalsApi.defaultExerciseIntervals({sets:3,reps:'15 min',restSeconds:30},6,3));
 const distance=intervalsApi.setIntervalBasis(time,'distance');assert.equal(intervalsApi.validExerciseIntervals(distance),true);
 assert.ok(distance.filter(item=>item.kind!=='rest').every(item=>item.distance===1&&item.timeGoalSeconds===900));assert.ok(distance.filter(item=>item.kind==='rest').every(item=>item.basis===undefined));
 const json=JSON.stringify({day1:{removed:[],added:[],details:{'original-0':{intervals:distance}}}});assert.equal(api.validSessionExercises(json),true);assert.deepEqual(api.parseSessionExercises(json).day1.details['original-0'].intervals,distance);
 assert.equal(intervalsApi.distanceIntervalPrescription(distance),'1 mi');assert.equal(intervalsApi.setIntervalBasis(distance,'time')[0].durationSeconds,900);
 assert.equal(intervalsApi.averageWorkRpe({intervals:[{...distance[0],rpe:4},distance[1],{...distance[2],rpe:8}]}),6);
 assert.equal(intervalsApi.validExerciseIntervals([{...distance[0],distance:0}]),false);
 assert.equal(intervalsApi.validExerciseIntervals([{...distance[0],timeGoalSeconds:-1}]),false);
});

test('standalone rests preserve recovery without counting as strength sets or cardio intervals',()=>{
 const legacy=setsApi.defaultExerciseSets({sets:2,reps:'8',restSeconds:60},5),blocks=setsApi.explicitSetRests(legacy);
 assert.equal(blocks.length,3);assert.equal(blocks[1].kind,'rest');assert.equal(blocks[0].restSeconds,0);assert.equal(blocks[1].reps,'60 sec');assert.deepEqual(setsApi.explicitSetRests(blocks),blocks);
 const json=JSON.stringify({day1:{removed:[],added:[],details:{'original-0':{setTargets:blocks}}}});assert.equal(api.validSessionExercises(json),true);assert.equal(api.sessionExerciseRows(originals,api.parseSessionExercises(json).day1)[0].exercise.sets,2);
 const intervals=intervalsApi.explicitIntervalRests(intervalsApi.defaultExerciseIntervals({sets:2,reps:'1 min',restSeconds:30},5,3));assert.equal(intervals.length,3);assert.equal(intervals[1].kind,'rest');assert.equal(intervals[1].durationSeconds,30);assert.deepEqual(intervalsApi.explicitIntervalRests(intervals),intervals);assert.equal(intervalsApi.validExerciseIntervals(intervals),true);
 assert.equal(setsApi.validExerciseSets([blocks[1]]),false);assert.equal(intervalsApi.validExerciseIntervals([intervals[1]]),false);
});

test('per-set targets retain distinct reps, RPE, rest and optional weight',()=>{
 const setTargets=[{reps:'10',rpe:6,restSeconds:60,weight:45},{reps:'8',rpe:7,restSeconds:90,weight:50}];
 const json=JSON.stringify({day1:{removed:[],added:[],details:{'original-0':{setTargets}}}});assert.equal(api.validSessionExercises(json),true);
 const exercise=api.sessionExerciseRows(originals,api.parseSessionExercises(json).day1)[0].exercise;assert.equal(exercise.sets,2);assert.deepEqual(exercise.setTargets,setTargets);assert.equal(originals[0].sets,3);
 for(const invalid of [[],Array(21).fill(setTargets[0]),[{...setTargets[0],reps:''}],[{...setTargets[0],weight:-1}],[{...setTargets[0],rpe:12}]])assert.equal(setsApi.validExerciseSets(invalid),false);
 assert.equal(setsApi.defaultExerciseSets({sets:1,reps:'12',restSeconds:30},4).length,1);
});

test('individual interval prescriptions persist and reject invalid columns',()=>{
 const intervals=[{durationSeconds:60,rpe:3,targetZone:2,restSeconds:10},{durationSeconds:120,rpe:7,targetZone:4,restSeconds:20,distance:.2}];
 const json=JSON.stringify({day1:{removed:[],added:[],details:{'original-0':{pace:'Intervals',intervals}}}});
 assert.equal(api.validSessionExercises(json),true);assert.deepEqual(api.sessionExerciseRows(originals,api.parseSessionExercises(json).day1)[0].exercise.intervals,intervals);
 for(const invalid of [[],Array(21).fill(intervals[0]),[{...intervals[0],rpe:11}],[{...intervals[0],durationSeconds:0}],[{...intervals[0],targetZone:6}]])assert.equal(intervalsApi.validExerciseIntervals(invalid),false);
 assert.deepEqual(intervalsApi.defaultExerciseIntervals({sets:2,reps:'2 min',restSeconds:30},5,3),Array(2).fill({durationSeconds:120,rpe:5,targetZone:3,restSeconds:30}));
});

test('editable prescriptions survive round trips for original and added exercises',()=>{
 const details={'original-0':{reps:'15 min',rpe:4,distance:1.5,distanceUnit:'mi',pace:'Continuous · steady',targetZone:2,modifier:'Incline walking'},'custom-1':{sets:4,reps:'10',rpe:7}};
 const json=JSON.stringify({day1:{removed:[],added:[added],details}});assert.equal(api.validSessionExercises(json),true);
 const edit=api.parseSessionExercises(json).day1,rows=api.sessionExerciseRows(originals,edit);
 assert.equal(rows[0].exercise.distance,1.5);assert.equal(rows[0].exercise.targetZone,2);assert.equal(rows[2].exercise.sets,4);
 assert.equal(originals[0].reps,'5');assert.equal(added.sets,2);
 assert.match(api.exerciseDetailSummary(rows[0].exercise),/Distance: 1.5 mi.*Target Zone 2.*Incline walking/);
 for(const invalid of [{rpe:11},{distance:-1},{targetZone:6},{pace:'made up'},{distanceUnit:'yards'},{name:'replace identity'},{reps:''}])assert.equal(api.validSessionExercises(JSON.stringify({day1:{removed:[],added:[],details:{'original-0':invalid}}})),false);
});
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
