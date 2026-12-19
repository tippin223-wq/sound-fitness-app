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

test('every browsable workout has review photos and saves the required exercises per section',()=>{
 const {completeCatalogSessions}=load('lib/programs/sessionMinimums.ts');
 const {exercisePhoto}=load('lib/training/exercisePhotos.ts');
 const {bodyweightWarmupLibrary,mobilityLibrary}=load('lib/training/sessionPreparation.ts');
 const {workoutMinimumIssue,workoutSections}=load('lib/programs/workoutSections.ts');
 const {programCategory,isBrowsableProgram}=load('lib/programs/programTaxonomy.ts');
 const {withCardioProgramming}=load('lib/programs/cardioProgramming.ts');
 const {phasedProgramPreview}=load('lib/programs/trainingPhases.ts');
 const {materializeProgramSchedule}=load('lib/programs/materializeProgramSchedule.ts');
 const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts');
 const core=load('lib/training/coreMovementPatternCards.ts');
 const library=[...exerciseLibrary,...core.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.map(core.coreMovementPatternCardToExercise)];
 const sources=['v1','expansion','endurance','athletic','splits'].flatMap(n=>require('../lib/programs/catalog.'+n+'.json'))
  .concat(load('lib/programs/flexibilityPrograms.ts').flexibilityPrograms,load('lib/programs/recoveryModalities.ts').recoveryModalities);
 const refs=new Map();
 const resolve=name=>{if(!refs.has(name))refs.set(name,resolveProgramExercise(name));return refs.get(name);};
 for(const source of sources.filter(isBrowsableProgram)){
  const raw=withCardioProgramming(phasedProgramPreview(source));
  const p=completeCatalogSessions(raw);
  assert.equal(completeCatalogSessions(p),p);
  const domain=programCategory(p).domain;
  if(domain==='Nutrition'){assert.equal(raw,p);continue;}
  assert.equal(workoutMinimumIssue(p,{}),'',p.title);
  for(const activity of p.activities.filter(a=>a.kind==='workout')){
   const {warmup,main,cooldown}=workoutSections(p,activity,{});
   for(const [rows,starters] of [[warmup,bodyweightWarmupLibrary],[main,[]],[cooldown,mobilityLibrary]]){
    for(const {exercise} of rows){
     const starter=starters.find(item=>item.name===exercise.name);
     const image=exercisePhoto(starter?.id)||resolve(exercise.name)?.image;
     assert.ok(image&&fs.existsSync(path.join('public',image)),p.title+' missing preview for '+exercise.name);
    }
   }
   const [saved]=materializeProgramSchedule(p,[{workoutId:activity.id,day:'Monday',time:'09:00'}],{},{},library,resolve,()=>p.id,'2026-11-27T12:00:00Z');
   const rows=saved.template.exercises;
   const count=label=>rows.filter(e=>e.workoutTargets.notes.startsWith(label)).length;
   if(domain==='Recovery'){
    assert.equal(count('Main workout'),rows.length);
    assert.ok(rows.length>=5,p.title);
    if(p.category==='Cold Therapy')assert.equal(rows.filter(e=>e.id==='recovery-cold-pack').length,1);
   }else for(const section of ['Warm-up','Main workout','Cool-down'])assert.ok(count(section)>=2,p.title+' '+section);
  }
 }
});

test('review reports an incomplete edited section and ignores recovery preparation edits',()=>{
 const {workoutMinimumIssue,workoutSections}=load('lib/programs/workoutSections.ts');
 const {completeCatalogSessions}=load('lib/programs/sessionMinimums.ts');
 const p=completeCatalogSessions(load('lib/programs/recoveryModalities.ts').recoveryModalities[0]);
 const a=p.activities[0];
 assert.match(workoutMinimumIssue(p,{[a.id]:{removed:[1],added:[]}}),/5 exercises in the recovery/);
 assert.equal(workoutSections(p,a,{[a.id+':warmup']:{added:[{name:'Squat'}],removed:[]}}).warmup.length,0);
 const q={...p,id:'strength',category:'Build Strength',activities:[a]};
 for(const phase of ['warmup','cooldown'])assert.match(workoutMinimumIssue(q,{[a.id+':'+phase]:{removed:[0,1,2],added:[]}}),/2 exercises/);
});

test('compression and tension profiles cover the catalog, movement variations and supported setups',()=>{
 const {exerciseAnatomy,loadConflicts,painAreas}=load('lib/training/exerciseAnatomy.ts');
 const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts');
 const {bodyweightWarmupLibrary}=load('lib/training/sessionPreparation.ts');
 const core=load('lib/training/coreMovementPatternCards.ts');
 const movements=core.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.flatMap(def=>[def,...core.getCoreMovementPatternSemanticVariations(def.id)]);
 for(const item of [...exerciseLibrary,...bodyweightWarmupLibrary,...movements]){
  const profile=exerciseAnatomy(item.name);
  assert.ok(Object.keys(profile).length,item.name);
  for(const area of Object.values(profile))assert.ok(area.compression&&area.tension);
 }
 const stretch=exerciseAnatomy('Cross-body shoulder stretch');
 assert.equal(stretch.Knee.compression,'Direct');
 assert.equal(stretch.Shoulder.tension,'Direct');
 assert.equal(exerciseAnatomy('Seated cross-body shoulder stretch').Knee,undefined);
 assert.equal(exerciseAnatomy('Compression sleeve knee extensions').Shoulder,undefined);
 assert.equal(exerciseAnatomy('Supported leg elevation').Calf.compression,'Direct');
 assert.deepEqual(exerciseAnatomy('Unknown custom exercise'),{});
 const pain=painAreas({bodyStatus:{painLevel:4,painArea:'right knee, low back'},injuries:[{region:'Shoulders',painLevel:2},{region:'Feet',painLevel:0}]});
 assert.deepEqual(pain,['Shoulder','Lower back','Knee']);
 assert.deepEqual(loadConflicts(stretch,pain),pain);
 assert.deepEqual(painAreas({bodyStatus:{painLevel:0,painArea:'knee'}}),[]);
});

test('protected recovery rejects standing, unknown, disguised and repeated cold steps at review and save',()=>{
 const {recoveryModalities}=load('lib/programs/recoveryModalities.ts');
 const {workoutMinimumIssue,programLoadWarnings}=load('lib/programs/workoutSections.ts');
 const {materializeProgramSchedule}=load('lib/programs/materializeProgramSchedule.ts');
 const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts');
 const {supportedForCare}=load('lib/programs/recoveryProtection.ts');
 const protectedPlans=recoveryModalities.filter(p=>p.recoveryAreas);
 assert.equal(protectedPlans.length,5);
 for(const p of protectedPlans)for(const activity of p.activities){
  assert.equal(activity.exercises.length,5);
  for(const e of activity.exercises)assert.ok(supportedForCare(p.recoveryAreas,e.name,resolveProgramExercise(e.name).libraryId),e.name);
 }
 const p=protectedPlans.find(p=>p.id==='recovery-modality-ice-elevation'),a=p.activities[0];
 assert.deepEqual(p.recoveryAreas,['Knee']);
 const save=(edits,choices={})=>materializeProgramSchedule(p,[{workoutId:a.id,day:'Monday',time:'09:00'}],edits,choices,exerciseLibrary,resolveProgramExercise,()=>p.id,'2026-11-27T12:00:00Z');
 const stretch='Cross-body shoulder stretch';
 const bad={libraryId:'mobility-shoulder',variationName:stretch,variationId:'bad'};
 for(const [name,libraryId] of [[stretch,'mobility-shoulder'],['Unknown','unknown'],['Relaxed breathing','walking'],['Towel-wrapped ice pack','recovery-cold-pack']]){
  const edits={[a.id]:{removed:[],added:[{...a.exercises[1],name,libraryId,id:'extra'}]}};
  assert.ok(workoutMinimumIssue(p,edits));
  assert.throws(()=>save(edits));
 }
 assert.throws(()=>save({},{[a.exercises[0].name]:bad}));
 const swap={[a.id]:{removed:[],added:[],details:{'original-0':{exerciseChoice:bad}}}};
 assert.match(programLoadWarnings(p,swap,{},['Knee'])[0],/Cross-body shoulder/);
 assert.throws(()=>save(swap));
 assert.equal(save({})[0].template.exercises.length,5);
});
