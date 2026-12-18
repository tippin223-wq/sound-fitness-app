const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const mod={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync('lib/programs/programTaxonomy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(mod.exports,mod);const {domainCategories,programCategory,matchesProgramCategory,recommendedProgramCategories,matchesProgramDetails,programFilterMetadata}=mod.exports;
const programs=[...require('../lib/programs/catalog.v1.json'),...require('../lib/programs/catalog.expansion.json'),...require('../lib/programs/catalog.endurance.json'),...require('../lib/programs/catalog.splits.json'),...require('../lib/programs/catalog.athletic.json')];

test('powerlifting includes three-lift foundations without relabeling every strength program',()=>{
 const foundation=programs.find(p=>p.title==='Three-Lift Submaximal Progress');
 assert.ok(foundation);
 assert.deepEqual(programCategory(foundation),{domain:'Strength',label:'Powerlifting'});
 assert.deepEqual(programCategory({title:'Bench Press Strength',category:'Strength'}),{domain:'Strength',label:'Build Strength'});
 assert.equal(matchesProgramCategory(foundation,'Strength',['Powerlifting']),true);
 for(const label of domainCategories.Strength){const summary=mod.exports.categoryTrainingSummaries[label];assert.ok(summary?.reps&&summary.exercises,label);}
});
test('all 180 programs have exactly one valid domain/category and remain accessible',()=>{assert.equal(programs.length,180);for(const p of programs){const result=programCategory(p);if(result.domain==='Nutrition'&&result.label==='Hydration')assert.ok(matchesProgramCategory(p,'Nutrition',['Hydration']));
 else if(mod.exports.isBrowsableProgram(p))assert.ok(domainCategories[result.domain].includes(result.label),p.title);else assert.equal(result.domain,"Recovery");assert.equal(Object.keys(domainCategories).filter(d=>matchesProgramCategory(p,d,[])).length,1,p.title);}});
test('strength, cardio, recovery and nutrition stay separated by actual purpose',()=>{for(const [title,domain,label] of [['Cycling Off-Bike Strength','Strength','Build Strength'],['Swimming Dryland Foundation','Strength','General Fitness'],['Stationary Bike Aerobic Base','Cardio','Cycling'],['Running Endurance','Cardio','Running'],['Supported Balance & Strength','Recovery','Balance & Stability'],['Nutrition for Muscle Gain','Nutrition','Muscle Gain'],['Hydration Habit Foundations','Nutrition','Hydration']]){const p=programs.find(x=>x.title===title);assert.ok(p);assert.deepEqual(programCategory(p),{domain,label},title);}});
test('recommendations map saved goals to new labels without creating categories',()=>{assert.deepEqual(recommendedProgramCategories('Strength',['Strength']),['Build Strength']);assert.ok(recommendedProgramCategories('Nutrition',['Build Muscle']).includes('Muscle Gain'));for(const d of Object.keys(domainCategories))assert.ok(recommendedProgramCategories(d,['Lose Fat','Build Muscle','Conditioning']).every(c=>domainCategories[d].includes(c)));});
test('specialized needs require explicit evidence and unknown filter metadata stays unknown',()=>{assert.equal(matchesProgramDetails({title:'Strength Foundations'},{specialized:'prenatal'}),false);assert.equal(matchesProgramDetails({title:'Prenatal Strength'},{specialized:'prenatal'}),true);assert.equal(matchesProgramDetails({title:'Strength Foundations'},{sessionLength:'medium'}),false);assert.equal(programFilterMetadata({title:'Glute Building Foundations'}).experience,'Beginner');assert.deepEqual(programFilterMetadata({title:'Glute Building Foundations'}).bodyFocus,['Glutes']);});
test('only nutrition menus are shared across portion settings, with hydration separate',()=>{
 const matched=new Set();
 for(const p of programs){
  const {domain,label}=programCategory(p);
  const labels=domainCategories[domain].filter(choice=>matchesProgramCategory(p,domain,[choice]));
  if(domain==='Nutrition'){
   assert.deepEqual(labels,label==='Hydration'?[]:domainCategories.Nutrition,p.title);
   if(label==='Hydration')assert.ok(matchesProgramCategory(p,domain,['Hydration']));
  }else assert.deepEqual(labels,mod.exports.isBrowsableProgram(p)?[label]:[],p.title);
  matched.add(p.id);
 }
 assert.equal(matched.size,180);
});


test('muscular endurance has at least ten distinct programs with different focuses',()=>{const endurance=programs.filter(p=>matchesProgramCategory(p,'Strength',['Muscular Endurance']));assert.ok(endurance.length>=10);assert.equal(new Set(endurance.map(p=>p.id)).size,endurance.length);assert.equal(new Set(endurance.map(p=>p.title)).size,endurance.length);});

test('training split follows actual sessions and stays separate from emphasis',()=>{const {programSplitMetadata}=mod.exports,day=names=>({kind:'workout',exercises:names.map(name=>({name}))});assert.equal(programSplitMetadata({title:'Glute Focus',category:'Build Muscle',activities:[day(['Hip thrust','Squat']),day(['Dumbbell bench press','Band row'])]}).split,'Upper / Lower');assert.equal(programSplitMetadata({title:'Upper / Lower Hypertrophy',category:'Build Muscle',activities:[day(['Leg press','Chest press']),day(['Squat','Band row'])]}).split,'Full body');const glute=programSplitMetadata(programs.find(p=>p.title==='Glute Building Foundations'));assert.equal(glute.split,'Lower body');assert.deepEqual(glute.emphasis,['Glutes']);assert.equal(programSplitMetadata({title:'Unknown',category:'Strength'}).split,'Not specified');});

test('powerlifting has ten unique programs with varied schedules and durations',()=>{const group=programs.filter(p=>matchesProgramCategory(p,'Strength',['Powerlifting']));assert.ok(group.length>=10);assert.equal(new Set(group.map(p=>p.id)).size,group.length);assert.ok(new Set(group.map(p=>p.weeks)).size>=4);assert.ok(new Set(group.map(p=>p.sessionsPerWeek)).size>=3);});

test('sports and athletic preparation are available in Cardio without moving dedicated strength support',()=>{for(const title of ['Recreational Tennis Base','Basketball Movement Foundation','Golf Movement Foundation','Recreational Volleyball Base','Pickleball Movement Base','Football Field Fitness Base','Racquet-Sport Endurance','Controlled Power Introduction']){const p=programs.find(p=>p.title===title);assert.ok(p);assert.equal(programCategory(p).domain,'Cardio',title);assert.ok(mod.exports.isAthleticProgram(p),title);assert.equal(matchesProgramCategory(p,'Strength',[]),false);}for(const title of ['Hiking Strength Preparation','Cycling Off-Bike Strength','Swimming Dryland Foundation'])assert.equal(programCategory(programs.find(p=>p.title===title)).domain,'Strength',title);});

test('individual sports filter independently and combine without including every athletic program',()=>{const {athleticSportCategories,programAthleticSport}=mod.exports;for(const sport of athleticSportCategories){const selected=programs.filter(p=>matchesProgramCategory(p,'Cardio',[sport]));assert.ok(selected.length>0,sport);assert.ok(selected.every(p=>programAthleticSport(p)===sport),sport);}const selected=programs.filter(p=>matchesProgramCategory(p,'Cardio',['Tennis','Basketball']));assert.equal(selected.length,2);assert.ok(selected.every(p=>/Tennis|Basketball/.test(p.title)));assert.ok(programs.filter(p=>matchesProgramCategory(p,'Cardio',['Athletic Training'])).length>=8);});

test('running, sprinting and track are separate; new athletic goals have authored previews',()=>{for(const label of ['Running','Sprinting','Track','Jump Higher','Explosive Power']){const matching=programs.filter(p=>matchesProgramCategory(p,'Cardio',[label]));assert.ok(matching.length>0,label);assert.ok(matching.every(p=>programCategory(p).label===label),label);}assert.equal(programCategory(programs.find(p=>p.title==='Acceleration Technique Basics')).label,'Sprinting');const authored=require('../lib/programs/catalog.athletic.json');assert.deepEqual(authored,require('./expand-athletic-programs.cjs')());for(const p of authored){assert.equal(p.activities.length,p.weeks*2);assert.equal(p.status,'review');assert.equal(p.rewards.length,p.totalLevels);assert.ok(p.trainingPhases.length>=2);assert.equal(new Set(p.activities.map(a=>a.id)).size,p.activities.length);assert.ok(p.activities.every(a=>a.exercises.length>=2));}});

test('cardio category groups progress from everyday training to sport-specific goals with no duplicates',()=>{const groups=mod.exports.cardioCategoryGroups;assert.equal(groups[0].title,'Cardio & Endurance');assert.equal(groups.at(-1).title,'Sport-Specific Training');const labels=groups.flatMap(group=>group.labels);assert.equal(labels.length,new Set(labels).size);assert.deepEqual([...labels].sort(),[...domainCategories.Cardio].sort());assert.ok(groups[1].labels.includes('Jump Higher'));assert.ok(groups[0].labels.includes('Running'));assert.ok(groups[2].labels.includes('Track'));});

test('the nutrition question starts at sustainable eating and respects previous choices',()=>{
 const {initialNutritionDirection}=mod.exports;
 assert.equal(initialNutritionDirection(),'Sustainable Eating');
 assert.equal(initialNutritionDirection([]),'Sustainable Eating');
 assert.equal(initialNutritionDirection(['Hydration']),'Sustainable Eating');
 for(const goal of domainCategories.Nutrition)assert.equal(initialNutritionDirection([goal]),goal);
 assert.equal(initialNutritionDirection(['Hydration','Gentle Gain']),'Gentle Gain');
});

test('Recovery keeps unrelated routines out of the six categories',()=>{
 assert.deepEqual(domainCategories.Recovery,['Mobility','Flexibility','Foam Rolling','Cold Therapy','Leg Elevation','Compression']);
 const visible=programs.filter(mod.exports.isBrowsableProgram);
 assert.ok(visible.some(p=>p.title==='Hip Mobility Foundations'));
 assert.ok(visible.some(p=>p.title==='Between-Session Mobility'));
 for(const title of ['Supported Balance & Strength','Breathing & Gentle Movement','Training Deload Week','Easy Walk Recovery Rhythm']){
  const p=programs.find(item=>item.title===title);
  assert.ok(p);
  assert.equal(mod.exports.isBrowsableProgram(p),false,title);
 }
 for(const goal of ['Mobility','Flexibility','Recovery','General Health']){
  const choices=recommendedProgramCategories('Recovery',[goal]);
  assert.ok(choices.length&&choices.every(label=>domainCategories.Recovery.includes(label)));
 }
});
