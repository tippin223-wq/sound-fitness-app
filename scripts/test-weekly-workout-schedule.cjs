const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const api={};cache.set(file,api);new Function('require','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9,esModuleInterop:true}}).outputText)(name=>name.endsWith('.json')?require(path.resolve(path.dirname(file),name)):name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),api);return api;}
const api=load('lib/planning/weeklyWorkoutSchedule.ts'),{createCustomProgram}=load('lib/programs/customProgram.ts'),{materializeProgramSchedule}=load('lib/programs/materializeProgramSchedule.ts');
// Custom plans start with A. Add each additional workout as the editor does.
function customWeek(count){
 const {addWorkoutSlot}=load('lib/programs/workoutSlots.ts');
 let program=createCustomProgram('custom-test','Full Body',1,'Strength','Build Strength');
 for(let i=1;i<count;i++)program=addWorkoutSlot(program,'extra-'+i);
 return program;
}
const slot=(day,workoutId,time='08:00')=>({day,workoutId,time,location:'home',durationMinutes:45});
test('one booking per workout, with moves and edits by booking ID',()=>{
 const first=api.assignWeeklyWorkout([],slot('Monday','A'));
 assert.deepEqual(api.assignWeeklyWorkout(first,slot('Friday','A','11:00')),first);
 const rows=api.assignWeeklyWorkout(first,slot('Tuesday','B'));
 assert.deepEqual(api.assignWeeklyWorkout(rows,{...rows[1],workoutId:'A'}),rows);
 const edited=api.assignWeeklyWorkout(rows,{...rows[0],day:'Friday',time:'12:00'});
 assert.deepEqual(edited,[rows[1],{...rows[0],day:'Friday',time:'12:00'}]);
 assert.deepEqual(api.parseWeeklyWorkoutSchedule(JSON.stringify(edited)),edited);assert.deepEqual(api.parseWeeklyWorkoutSchedule('bad'),[]);assert.equal(api.parseWeeklyWorkoutSchedule(JSON.stringify([slot('Monday','A','25:00')])).length,0);});

test('availability honors selected locations and converts AM/PM correctly',()=>{const profile={trainingLocations:['home'],trainingLocationAvailability:{home:['Monday 5:00 AM','Monday 6:00 PM','Monday 12:00 PM','Tuesday 5:00 AM'],old:['Monday 8:00 AM']}};assert.deepEqual(api.trainingAvailability(profile,'Monday'),[5,12,18]);assert.deepEqual(api.trainingAvailability(profile,'Monday','home'),[5,12,18]);assert.deepEqual(api.trainingAvailability(profile,'Friday'),[]);});
test('scheduler requires every workout once and valid end-of-day times',()=>{const program=customWeek(2);const rows=[slot('Monday',program.activities[0].id),slot('Thursday',program.activities[1].id)];assert.equal(api.weeklyWorkoutScheduleReady(rows,program),true);assert.equal(api.weeklyWorkoutScheduleReady(rows.slice(0,1),program),false);assert.equal(api.weeklyWorkoutScheduleReady([{...rows[0],time:'23:45'},rows[1]],program),false);});
test('scheduled snapshots include warm-up, edited main workout, cooldown and target prescriptions',()=>{const program=structuredClone(require('../lib/programs/catalog.v1.json').find(p=>p.title==='Strength Foundations'));program.activities[0].exercises=[{name:'Back squat',sets:3,reps:'5',restSeconds:150}];const schedule=[slot('Monday',program.activities[0].id)];const library=[];const resolve=name=>{const id=name.toLowerCase().replace(/[^a-z]/g,'');if(!library.some(e=>e.id===id))library.push({id,name,body:'legs',pattern:'squat',goal:'Strength',equipment:'Bodyweight'});return {libraryId:id};};
 // Populate records before materialization, using the same deterministic lookup for each movement.
 const preparation=load('lib/training/sessionPreparation.ts').sessionPreparation(program.activities[0].exercises);for(const e of [...preparation.warmup,...program.activities[0].exercises,...preparation.cooldown])resolve(e.name);
 const output=materializeProgramSchedule(program,schedule,{}, {},library,resolve,()=> 'unique','2026-11-27T12:00:00Z',['Technique first.'])[0];assert.equal(output.time,'08:00');assert.ok(output.template.id.startsWith('program-workout-'));const exercises=output.template.exercises;assert.ok(exercises.some(e=>e.workoutTargets.notes.startsWith('Warm-up')));assert.ok(exercises.some(e=>e.workoutTargets.notes.startsWith('Cool-down')));const main=exercises.find(e=>e.name==='Back squat');assert.equal(main.workoutTargets.sets,'3');assert.equal(main.workoutTargets.reps,'5');assert.equal(main.workoutTargets.restSeconds,'150');assert.ok(main.workoutTargets.notes.includes('Technique first.'));});

test('real program movements and starter preparation materialize into launchable snapshots',()=>{const library=load('lib/training/exerciseLibrary.ts').exerciseLibrary,core=load('lib/training/coreMovementPatternCards.ts'),references=load('lib/programs/exerciseReferences.ts');const records=[...library,...core.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.map(core.coreMovementPatternCardToExercise)];const programs=require('../lib/programs/catalog.splits.json');for(const program of programs){const workouts=program.activities.filter(a=>a.week===1&&a.kind==='workout');const schedule=workouts.map((a,index)=>slot(api.trainingWeekDays[index],a.id));let identity=0;const result=materializeProgramSchedule(program,schedule,{}, {},records,references.resolveProgramExercise,()=>String(++identity),'2026-11-27T12:00:00Z');assert.equal(result.length,workouts.length);assert.ok(result.every(row=>row.template.exercises.length>0&&row.template.exercises.every(exercise=>exercise.id&&exercise.name&&exercise.workoutTargets.sets)));}});

test('24-hour availability combines adjacent hours without bridging unavailable gaps',()=>{const clocks=load('lib/planning/sessionClockSegments.ts');assert.deepEqual(clocks.continuousAvailabilitySegments([5,6,7,18,19,7]),[{start:300,minutes:180},{start:1080,minutes:120}]);assert.deepEqual(clocks.continuousAvailabilitySegments(Array.from({length:24},(_,i)=>i)),[{start:0,minutes:1440}]);});

test('location legend preserves saved colors and includes every selected location',()=>{const profile={trainingLocations:['Home','Gym'],trainingLocationNames:{Home:'Home studio',Gym:'Local gym'},trainingLocationAppearance:{Home:{color:'rose'},Gym:{color:'blue'}},trainingLocationAvailability:{Home:['Monday 5:00 AM'],Gym:['Monday 6:00 AM'],old:['Monday 8:00 AM']}};const legend=api.trainingLocationLegend(profile);assert.deepEqual(legend.map(item=>[item.id,item.name,item.color]),[['Home','Home studio','#fda4af'],['Gym','Local gym','#93c5fd']]);assert.deepEqual(api.trainingAvailability(profile,'Monday','Home'),[5]);assert.deepEqual(api.trainingAvailability(profile,'Monday','Gym'),[6]);assert.deepEqual(api.trainingAvailability(profile,'Monday'),[5,6]);});

test('all workout letters may share one weekday and survive persistence',()=>{const program=customWeek(4);let rows=[];for(const [index,a] of program.activities.entries())rows=api.assignWeeklyWorkout(rows,slot('Monday',a.id,`${String(5+index*3).padStart(2,'0')}:00`));assert.equal(rows.length,4);assert.deepEqual(api.parseWeeklyWorkoutSchedule(JSON.stringify(rows)),rows);assert.equal(api.weeklyWorkoutScheduleReady(rows,program),true);});
test('warnings distinguish overlap, short rest, exact two-hour rest and different dates',()=>{const {scheduleWarnings}=load('lib/planning/scheduleWarnings.ts');const a={id:'a',date:'2026-11-30',time:'08:00',durationMinutes:60,title:'Workout A',workout:true};const b={...a,id:'b',title:'Workout B',time:'08:30'};assert.match(scheduleWarnings(a,[b])[0],/Overlaps Workout B/);assert.match(scheduleWarnings(a,[{...b,time:'10:00'}])[0],/Only 60 min/);assert.deepEqual(scheduleWarnings(a,[{...b,time:'11:00'}]),[]);assert.deepEqual(scheduleWarnings(a,[{...b,date:'2026-12-01'}]),[]);assert.deepEqual(scheduleWarnings(a,[a]),[]);assert.match(scheduleWarnings(a,[{...b,durationMinutes:undefined}])[0],/duration estimated/);});

test('legacy duplicates are editable but block completion until resolved',()=>{const program=createCustomProgram('custom-repeat','Full Body',1,'Strength','Build Strength');const a=slot('Monday',program.activities[0].id),b=slot('Thursday',program.activities[0].id);const parsed=api.parseWeeklyWorkoutSchedule(JSON.stringify([a,b]));assert.equal(parsed.length,2);assert.ok(parsed.every(s=>s.id));assert.equal(api.weeklyWorkoutScheduleReady(parsed,program),false);assert.throws(()=>materializeProgramSchedule(program,parsed),/once per week/);assert.equal(api.weeklyWorkoutScheduleReady(parsed.slice(1),program),true);});

test('new day defaults to the first unbooked routine, including gaps and repeat bookings',()=>{const routines=['A','B','C','D'].map(id=>({id}));assert.equal(api.nextWorkoutToSchedule(routines,[]).id,'A');assert.equal(api.nextWorkoutToSchedule(routines,[slot('Monday','A'),slot('Tuesday','A')]).id,'B');assert.equal(api.nextWorkoutToSchedule(routines,[slot('Monday','A'),slot('Tuesday','C')]).id,'B');assert.equal(api.nextWorkoutToSchedule(routines,routines.map(r=>slot('Monday',r.id))),undefined);assert.equal(api.nextWorkoutToSchedule([],[]),undefined);});

test('commercial gyms never reuse a home icon, while home locations keep their house',()=>{const legend=api.trainingLocationLegend({trainingLocations:['Home'],additionalTrainingLocations:[{id:'la-fitness',type:'Commercial Gym',name:'LA Fitness'}],trainingLocationAppearance:{Home:{icon:'home'},'la-fitness':{icon:'home'}}});assert.equal(legend.find(l=>l.id==='la-fitness').icon,'building');assert.equal(legend.find(l=>l.id==='Home').icon,'home');});

test('Saved locations keep their order and Anywhere stays available last',()=>{
 assert.deepEqual(api.scheduleLocations({}).map(item=>item.name),['Anywhere']);
 const options=api.scheduleLocations({trainingLocations:['Home','Gym'],additionalTrainingLocations:[{id:'Studio'}]});
 assert.deepEqual(options.map(item=>item.id),['Home','Gym','Studio','']);
 const program=customWeek(1);
 const booking={...slot('Monday',program.activities.find(a=>a.kind==='workout').id),location:options.at(-1).id};
 const saved=api.parseWeeklyWorkoutSchedule(JSON.stringify(api.assignWeeklyWorkout([],booking)));
 assert.equal(saved[0].location,'');
 assert.ok(api.weeklyWorkoutScheduleReady(saved,program));
});

test('weekly bar metrics count repeat sessions, omit preparation and rests, and require complete loads',()=>{
 const {weeklyPlanMetrics,estimatedCardioKcal}=load('lib/planning/weeklyPlanMetrics.ts');
 const plan={settings:{weeklyWorkoutSchedule:JSON.stringify([slot('Monday','A'),slot('Tuesday','A')])},days:[{assignments:[{templateId:'a'},{templateId:'a'}]}]};
 const set={reps:'8',weight:50,rpe:6,restSeconds:60};
 const exercises=[{workoutTargets:{schemaVersion:1,sets:'2',notes:'Warm-up. Start easy'}},{workoutTargets:{schemaVersion:1,setTargets:[set,{...set,kind:'rest'},set]}}];
 const metrics=()=>weeklyPlanMetrics([plan],[{id:'a',exercises}]);
 assert.deepEqual(metrics(),{sets:4,volumeLb:1600,minutes:90});
 delete set.weight;
 assert.deepEqual(metrics(),{sets:4,volumeLb:null,minutes:90});
 assert.equal(estimatedCardioKcal(90,70),551);
 assert.equal(estimatedCardioKcal(90,0),null);
 assert.equal(estimatedCardioKcal(null,70),null);
});
test('a three-workout week requires exactly A, B and C from this program',()=>{
 const program=customWeek(3);
 const [a,b,c]=program.activities.map((activity,index)=>slot(['Monday','Wednesday','Friday'][index],activity.id));
 const ready=rows=>api.weeklyWorkoutScheduleReady(rows,program);
 assert.equal(ready([a,b,c]),true);
 assert.equal(ready([a,a,c]),false);
 assert.equal(ready([a,b,c,{...a,day:'Saturday'}]),false);
 assert.equal(ready([a,b,slot('Friday','other')]),false);
 assert.equal(api.nextWorkoutToSchedule(program.activities,[a,c]).id,b.workoutId);
});

test('suggest the earliest selected location with enough uninterrupted time on the chosen day',()=>{
 const profile={trainingLocations:['Home','Gym'],trainingLocationAvailability:{
  Home:['Friday 5:00 PM','Friday 4:00 PM','Monday 12:00 PM'],
  Gym:['Friday 7:00 AM','Monday 12:00 PM','Wednesday 12:00 AM'],
  old:['Friday 5:00 AM']
 }};
 const locations=api.scheduleLocations(profile);
 const suggest=(day,duration=45,bookings=[])=>api.recommendTrainingSlot(profile,day,duration,bookings,locations);
 assert.deepEqual(suggest('Friday'),{location:'Gym',time:'07:00'});
 assert.deepEqual(suggest('Friday',90),{location:'Home',time:'16:00'});
 assert.deepEqual(suggest('Friday',45,[slot('Friday','A','07:15')]),{location:'Home',time:'16:00'});
 assert.deepEqual(suggest('Monday'),{location:'Home',time:'12:00'});
 assert.deepEqual(suggest('Wednesday'),{location:'Gym',time:'00:00'});
 assert.equal(suggest('Sunday'),undefined);
 assert.equal(api.recommendTrainingSlot(profile,'Friday',45,[],[{id:''}]),undefined);
 assert.equal(api.withinTrainingHours([7,8],'07:30',90),true);
 assert.equal(api.withinTrainingHours([7,9],'07:30',45),false);
});
