const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/programs/matchesGoals.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:api});
test('matches muscle programs using goal or category',()=>{assert.equal(api.programMatchesGoals({title:'Foundation',category:'Hypertrophy'},['Build Muscle']),true);assert.equal(api.programMatchesGoals({title:'Easy recovery',category:'Recovery'},['Build Muscle']),false);});
test('matches either selected direction and supports custom browsing',()=>{assert.equal(api.programMatchesGoals({title:'Cardio base'},['Strength','Conditioning']),true);assert.equal(api.programMatchesGoals({title:'Any program'},[]),true);});

test('program duration allows two weeks either side of the goal',()=>{assert.equal(api.programMatchesTimeline(6,56),true);assert.equal(api.programMatchesTimeline(10,56),true);assert.equal(api.programMatchesTimeline(5,56),false);assert.equal(api.programMatchesTimeline(11,56),false);assert.equal(api.programMatchesTimeline(20,undefined),true);assert.equal(api.programMatchesTimeline(NaN,56),false);});

test('timeline distance ranks every duration without excluding distant programs',()=>{const weeks=[20,6,8,10,4];weeks.sort((a,b)=>api.programTimelineDistance(a,56)-api.programTimelineDistance(b,56));assert.equal(weeks[0],8);assert.equal(weeks.at(-1),20);assert.equal(weeks.length,5);});

test('explicit nutrition never leaks into muscle or fat-loss training',()=>{
 const program={title:'Nutrition for Muscle Gain',category:'nutrition',goal:'Build muscle while supporting strength and fat loss'};
 assert.equal(api.programMatchesGoals(program,['Build Muscle']),false);
 assert.equal(api.programMatchesGoals(program,['Lose Fat']),false);
 assert.equal(api.programMatchesGoals(program,['Nutrition']),true);
 assert.equal(api.programMatchesGoals(program,['Build Muscle','Nutrition']),true);
});
test('explicit categories override incidental keywords and legacy PR records stay separated',()=>{
 assert.equal(api.programMatchesGoals({title:'Strength maintenance',category:'Maintain'},['Strength']),false);
 assert.equal(api.programMatchesGoals({title:'5K Performance',category:'pr'},['Strength']),false);
 assert.equal(api.programMatchesGoals({title:'5K Performance',category:'pr'},['Performance']),true);
 assert.equal(api.programMatchesGoals({title:'Rep PR Builder',category:'pr'},['Strength']),true);
});
test('expanded catalog retains distinct structured previews and the added powerlifting programs',()=>{
 const programs=JSON.parse(fs.readFileSync('lib/programs/catalog.expansion.json','utf8'));
 assert.equal(programs.length,129);assert.equal(new Set(programs.map(p=>p.id)).size,programs.length);
 for(const category of new Set(programs.map(p=>p.category))){
  const matching=programs.filter(p=>p.category===category);
  assert.ok(matching.every(p=>api.programMatchesGoals(p,[category])),category);
  const expected=category==='Powerlifting'?9:10;
  assert.equal(matching.length,expected,category);
  assert.equal(new Set(matching.map(p=>p.title)).size,expected);
  assert.equal(new Set(matching.map(p=>JSON.stringify(p.activities.filter(a=>a.kind==='workout'||a.kind==='meal').map(a=>({title:a.title,prescription:a.prescription,exercises:a.exercises}))))).size,expected);
 }
 const generated=require('./expand-shared-programs.cjs')();
 assert.equal(JSON.stringify(programs),JSON.stringify(generated),'authoring is deterministic');
 for(const p of programs){assert.equal(p.status,'review');assert.ok(p.sources.length);assert.ok(p.activities.length);assert.equal(p.activities.reduce((sum,a)=>sum+a.points,0),p.totalLevels*100);}
});

test('special populations use explicit categories rather than general specialty suitability',()=>{
 assert.equal(api.programMatchesGoals({title:'Band-only program',category:'Specialty'},['General Specialty']),true);
 for(const category of ['Prenatal & Postnatal','Older Adults','Adaptive Training'])assert.equal(api.programMatchesGoals({title:'Generic balance practice',category:'Specialty'},[category]),false);
 assert.equal(api.programMatchesGoals({title:'Prenatal program',category:'Prenatal'},['Prenatal & Postnatal']),true);
 assert.equal(api.programMatchesGoals({title:'Postnatal program',category:'Postnatal'},['Prenatal & Postnatal']),true);
 assert.equal(api.programMatchesGoals({title:'Nutrition for older adults',category:'nutrition'},['Older Adults']),false);
});
