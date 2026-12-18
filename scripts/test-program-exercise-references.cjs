const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');const root=process.cwd(),cache=new Map();function load(file){file=path.resolve(root,file);if(cache.has(file))return cache.get(file);const m={exports:{}};cache.set(file,m.exports);new Function('require','exports','module',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:7}}).outputText)(name=>name.startsWith('@/')?load(name.slice(2)+'.ts'):name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),m.exports,m);return m.exports;}const {resolveProgramExercise}=load('lib/programs/exerciseReferences.ts'),{parseProgramExerciseChoices}=load('lib/programs/exerciseChoices.ts');
test('all glute foundation movements reference actual library records and existing variations',()=>{const program=require('../lib/programs/catalog.expansion.json').find(p=>p.title==='Glute Building Foundations');for(const name of new Set(program.activities.flatMap(a=>(a.exercises||[]).map(e=>e.name)))){const match=resolveProgramExercise(name);assert.ok(match,name);assert.ok(match.libraryId);assert.ok(match.image);assert.ok(match.variations.length>0,name);assert.ok(match.variations.every(v=>v.id&&v.libraryId&&v.name));}});
test('cardio references cannot resolve to resistance rows and unknown planning cues stay unmatched',()=>{assert.equal(resolveProgramExercise('Easy rowing technique').libraryId,'indoor-rowing');assert.equal(resolveProgramExercise('Steady stationary cycling').libraryId,'stationary-cycling');assert.equal(resolveProgramExercise('Brief recovery check-in'),null);assert.equal(resolveProgramExercise('Unrecognized exercise XYZ'),null);});
test('stored choices are bounded and malformed imports do not crash exercise views',()=>{assert.deepEqual(parseProgramExerciseChoices('null'),{});assert.deepEqual(parseProgramExerciseChoices('{"x":{"libraryId":4}}'),{});const value={x:{libraryId:'hip-thrust',variationId:'variation',variationName:'Hip Thrust'}};assert.deepEqual(parseProgramExerciseChoices(JSON.stringify(value)),value);});

test('new powerlifting exercises resolve to library movements and media',()=>{const programs=require('./powerlifting-programs.cjs')();const names=new Set(programs.flatMap(p=>p.activities.flatMap(a=>(a.exercises||[]).map(e=>e.name))));for(const name of names){const reference=resolveProgramExercise(name);assert.ok(reference,name);assert.ok(reference.libraryId&&reference.image,name);}});

test('flexibility routines have complete weekly schedules and use library stretches',()=>{
 const {flexibilityPrograms}=load('lib/programs/flexibilityPrograms.ts');
 const {matchesProgramCategory,isBrowsableProgram}=load('lib/programs/programTaxonomy.ts');
 assert.equal(new Set(flexibilityPrograms.map(p=>p.id)).size,3);
 for(const p of flexibilityPrograms){
  assert.ok(isBrowsableProgram(p)&&matchesProgramCategory(p,'Recovery',['Flexibility']));
  assert.equal(matchesProgramCategory(p,'Recovery',['Mobility']),false);
  assert.equal(new Set(p.activities.map(a=>a.id)).size,p.weeks*p.sessionsPerWeek);
  for(let week=1;week<=p.weeks;week++){
   const sessions=p.activities.filter(a=>a.week===week);
   assert.equal(new Set(sessions.map(a=>a.day)).size,p.sessionsPerWeek);
   for(const session of sessions){
    assert.ok(session.exercises.length>=3);
    for(const exercise of session.exercises)assert.match(resolveProgramExercise(exercise.name).libraryId,/^mobility-/);
   }
  }
 }
});

test('recovery modalities save only their own steps, with separate compression use cases',()=>{
 const {recoveryModalities,legacyRecoveryModalities}=load('lib/programs/recoveryModalities.ts');
 const {matchesProgramCategory,isBrowsableProgram}=load('lib/programs/programTaxonomy.ts');
 const {materializeProgramSchedule}=load('lib/programs/materializeProgramSchedule.ts');
 const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts');
 const {estimateSessionMinutes}=load('lib/programs/sessionDuration.ts');
 assert.equal(recoveryModalities.filter(p=>p.category==="Cold Therapy").length,3);
 assert.equal(recoveryModalities.filter(p=>p.category==="Compression").length,2);
 assert.equal(legacyRecoveryModalities.find(p=>p.id==="recovery-modality-cold-pack").title,"Ice Pack Safety Check");
 assert.equal(new Set(recoveryModalities.map(p=>p.id)).size,recoveryModalities.length);
 for(const p of recoveryModalities){
  assert.ok(isBrowsableProgram(p)&&matchesProgramCategory(p,'Recovery',[p.category]));
  const activity=p.activities[0];
  const [saved]=materializeProgramSchedule(p,[{workoutId:activity.id,day:'Monday',time:'09:00'}],{},{},exerciseLibrary,resolveProgramExercise,()=>p.id,'2026-11-27T12:00:00Z');
  assert.deepEqual(saved.template.exercises.map(e=>e.name),activity.exercises.map(e=>e.name));
  assert.equal(p.activities.length,p.weeks*p.sessionsPerWeek);
  assert.doesNotMatch(JSON.stringify(p),/check|review routine|care review/i);
  assert.ok(saved.template.exercises.every(e=>e.id&&e.workoutTargets.sets==="1"&&/\d+ (min|sec|slow reps)/.test(e.workoutTargets.reps)),p.title);
  assert.ok(estimateSessionMinutes(activity,{},p.id)>=3,p.title);
  if(p.category==="Cold Therapy"){
   const cold=saved.template.exercises.filter(e=>e.id==="recovery-cold-pack");
   assert.equal(cold.length,1);
   assert.match(cold[0].workoutTargets.reps,/^5 min on one/);
  }
  if(p.category==="Compression")assert.ok(saved.template.exercises.some(e=>e.id==="recovery-sleeve"));
 }
});

const {exercisePhoto, exerciseFrames, preferredDemoVariation}=load('lib/training/exercisePhotos.ts');
test('all library exercises, movement patterns and warmups have local media',()=>{
 const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts');
 const {bodyweightWarmupLibrary}=load('lib/training/sessionPreparation.ts');
 const core=load('lib/training/coreMovementPatternCards.ts');
 const patterns=core.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.map(core.coreMovementPatternCardToExercise);
 function verify(image,id){
  assert.ok(image,id);
  for(const file of exerciseFrames(image)) assert.ok(fs.existsSync(path.join(root,'public',file)),file);
 }
 for(const group of [exerciseLibrary,patterns,bodyweightWarmupLibrary]){
  assert.equal(new Set(group.map(item=>exercisePhoto(item.id))).size,group.length);
  for(const item of group)verify(exercisePhoto(item.id),item.id);
 }
 for(const pattern of patterns){
  for(const variant of core.getCoreMovementPatternSemanticVariations(pattern.id)){
   verify(exercisePhoto(variant.id)||pattern.image,variant.id);
  }
 }
});
test('demo selection honors explicit picks and ignores modifier order',()=>{
 const options=resolveProgramExercise('Squat').variations;
 const modifiers=['apparatus:dumbbell','angle-position:goblet','limb-usage:standard-stance'];
 for(const ids of [modifiers,[...modifiers].reverse()]){
  assert.equal(preferredDemoVariation(options,ids).name,'Goblet Squat');
  assert.equal(preferredDemoVariation(options,ids,'core-squat-air-squat').name,'Air Squat');
 }
 assert.equal(preferredDemoVariation(options,['apparatus:barbell','angle-position:goblet']),undefined);
 assert.equal(preferredDemoVariation(options,[]),undefined);
});

test('calendar photos follow the edited main workout and selected variation',()=>{
 const {calendarWorkout}=load('lib/programs/calendarWorkout.ts');
 const activity={id:'session',kind:'workout',title:'Legs',exercises:[{name:'Squat'},{name:'Walking'}]};
 const data={cover:'/cover.jpg',references:{Squat:resolveProgramExercise('Squat'),Walking:resolveProgramExercise('Walking')},
  sessionExercises:{'session:warmup':{added:[{name:'Walking'}],removed:[]}},exerciseChoices:{}};
 assert.equal(calendarWorkout([activity],data).name,'Squat');
 data.sessionExercises.session={removed:[],added:[],order:['original-1','original-0']};
 assert.equal(calendarWorkout([activity],data).src,exercisePhoto('walking'));
 data.sessionExercises.session.removed=[1];
 data.exerciseChoices.Squat={variationId:'core-squat-goblet-squat',libraryId:'core-squat',variationName:'Goblet Squat'};
 assert.equal(calendarWorkout([activity],data).src,exercisePhoto('core-squat-goblet-squat'));
 data.sessionExercises.session.removed=[0,1];
 assert.equal(calendarWorkout([activity],data).src,data.cover);
 assert.equal(calendarWorkout([{kind:'recovery'}],data),undefined);
 assert.equal(calendarWorkout([],data),undefined);
});
