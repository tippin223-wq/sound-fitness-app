const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
const catalog={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/planning/exerciseTargetCatalog.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:catalog});
const composition={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/compositionReference.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:composition});
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/planning/goalBank.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, {exports: exportsObject,require:id=>id.includes('compositionReference')?composition:catalog});
const {mergeGoalBank, completeBankGoal, validGoalBank} = exportsObject;

test('completed goals retain default reference values and their origin notes', () => {
 const reference=composition.profileCompositionReference({currentWeight:'200',gender:'male'});
 const bank=mergeGoalBank([], {goalTitle:'Recomposition',planDirections:['Build Muscle','Lose Fat'],muscleGain:'5',fatLoss:'10',bodyCompositionReference:reference}, '2026-11-13');
 const completed=completeBankGoal(bank,bank[0].id,'2027-01-13');
 assert.equal(completed[0].snapshot.bodyCompositionReference.muscleEstimated,true);
 assert.equal(completed[0].snapshot.bodyCompositionReference.fatEstimated,true);
 assert.ok(completed[0].target.includes('~81.8 lb (started from default)'));
 assert.ok(completed[0].target.includes('Starting body fat: 28% (default)'));
 const activated=exportsObject.activateBankGoal({bodyCompositionReference:reference,goalBank:[{id:'legacy',snapshot:{planDirections:['Strength']},title:'Legacy'}]},'legacy');
 assert.equal(activated.bodyCompositionReference,undefined);
});
test('all targets form one goal, with legacy entries preserved and no goal created for an unfinished preface', () => {
  assert.equal(mergeGoalBank([], {goalTitle: 'My next goal'}, '2026-11-10').length, 0);
  const legacy = {id: 'old', key: 'targetProtein', title: 'Protein', target: '150', unit: 'g', createdAt: '2026-11-01', updatedAt: '2026-11-01'};
  const bank = mergeGoalBank([legacy], {planDirections: ['Strength'], goalTitle: 'Get stronger', targetProtein: '150', targetWeeklySessions: '3'}, '2026-11-10');
  assert.equal(bank.length, 1);
  assert.equal(bank[0].title, 'Get stronger');
  assert.equal(bank[0].snapshot.targetWeeklySessions, '3');
  assert.equal(bank[0].legacyEntries[0].id, 'old');
});
test('autosave updates an active goal instead of creating entries for keystrokes', () => {
  const bank = mergeGoalBank([], {planDirections: ['Strength'], targetProtein: '1'}, '2026-11-10T10:00:00Z');
  const updated = mergeGoalBank(bank, {planDirections: ['Strength'], targetProtein: '150'}, '2026-11-10T10:01:00Z');
  assert.equal(updated.length, 1);
  assert.equal(updated[0].id, bank[0].id);
  assert.equal(updated[0].snapshot.targetProtein, '150');
  assert.equal(bank[0].snapshot.targetProtein, '1');
});
test('completed goals retain their target and completion date without duplicate recreation', () => {
  const bank = mergeGoalBank([], {planDirections: ['Strength'], targetProtein: '150'}, '2026-11-10T10:00:00Z');
  const completed = completeBankGoal(bank, bank[0].id, '2026-11-11T10:00:00Z');
  assert.equal(mergeGoalBank(completed, {planDirections: ['Strength'], targetProtein: '150'}, '2026-11-12T10:00:00Z').length, 1);
  const changed = mergeGoalBank(completed, {planDirections: ['Strength'], targetProtein: '160'}, '2026-11-12T10:00:00Z');
  assert.equal(changed.length, 2);
  assert.equal(changed[0].snapshot.targetProtein, '150');
  assert.equal(changed[0].completedAt, '2026-11-11T10:00:00Z');
  assert.equal(changed[1].completedAt, undefined);
  assert.equal(validGoalBank(changed), true);
  assert.equal(validGoalBank([{title: 'broken'}]), false);
});

test('activation restores exactly one saved goal and does not borrow another goal targets', () => {
 const first = {id:'one',key:'overall-goal',title:'Strength cycle',target:'',unit:'',createdAt:'2026-11-01',updatedAt:'2026-11-01',snapshot:{planDirections:['Strength'],targetWeeklySessions:'3',targetWeeklySets:'30',targetProtein:'150'}};
 const second = {...first,id:'two',title:'Conditioning cycle',snapshot:{planDirections:['Conditioning'],targetWeeklySessions:'2',targetWeeklySets:'20'}};
 const current={planDirections:['Strength'],activeGoalId:'one',goalBank:[first,second],targetProtein:'150',benchTarget:'250'};
 const selected=exportsObject.activateBankGoal(current,'two');
 assert.equal(selected.activeGoalId,'two');assert.equal(selected.goalTitle,'Conditioning cycle');
 assert.equal(selected.targetWeeklySessions,'2');assert.equal(selected.benchTarget,'');assert.equal(selected.targetProtein,'');
 const updated=mergeGoalBank(selected.goalBank,{...selected,targetWeeklySets:'25'},'2026-11-13');
 assert.equal(updated[0].title,'Strength cycle');assert.equal(updated[0].snapshot.targetWeeklySets,'30');
 assert.equal(updated[1].snapshot.targetWeeklySets,'25');
 assert.equal(current.activeGoalId,'one');
});
test('completed goals cannot become the active goal',()=>{
 assert.throws(()=>exportsObject.activateBankGoal({goalBank:[{id:'done',completedAt:'2026-11-01',snapshot:{}}]},'done'));
});

test('goal bank snapshots preserve the chosen start date',()=>{
 const bank=mergeGoalBank([],{goalStartDate:'2026-11-15',goalDeadline:'2027-02-15',planDirections:['Strength']},'2026-11-13');
 assert.equal(bank[0].snapshot.goalStartDate,'2026-11-15');
 assert.equal(exportsObject.activateBankGoal({goalBank:bank},bank[0].id).goalStartDate,'2026-11-15');
});

test('goal priorities are kept in the bank and restored with activation',()=>{
 const bank=mergeGoalBank([],{planDirections:['Build Muscle'],priorityAreas:['Glutes','Chest'],wholeBodyPriority:false},'2026-11-13');
 assert.match(bank[0].target,/Priority areas: Glutes, Chest/);
 const restored=exportsObject.activateBankGoal({goalBank:bank},bank[0].id);
 assert.equal(restored.priorityAreas.join(','),'Glutes,Chest');assert.equal(restored.wholeBodyPriority,false);
});

test('live unsaved goal answers never appear in the published hero or bank',()=>{
 const bank=mergeGoalBank([],{planDirections:['Strength'],goalTitle:'Unsaved draft'},'2026-11-13');
 const view=exportsObject.publishedGoalsView({goalTitle:'Changed draft',goalBank:bank,activeGoalId:bank[0].id});
 assert.equal(view.goalTitle,undefined);assert.equal(view.goalBank.length,0);
 assert.equal(exportsObject.hasUnpublishedActiveGoal({goalBank:bank,activeGoalId:bank[0].id}),true);
});
test('explicitly saved goal remains separate from in-progress edits',()=>{
 const bank=mergeGoalBank([],{planDirections:['Strength'],goalTitle:'Saved name',goalSavedAt:'2026-11-13'},'2026-11-13');
 const view=exportsObject.publishedGoalsView({goalTitle:'Unsaved new name',goalBank:bank,activeGoalId:bank[0].id});
 assert.equal(view.goalTitle,'Saved name');assert.equal(view.goalBank.length,1);
 assert.equal(exportsObject.hasUnpublishedActiveGoal({goalBank:bank,activeGoalId:bank[0].id}),false);
});

test('added exercise targets retain their identity, unit and value in the saved goal',()=>{
 const bank=mergeGoalBank([],{planDirections:['Strength'],additionalTargets:[{id:'pull-ups',value:'8'},{id:'cycling-distance',value:'25'}]},'2026-11-13');
 assert.match(bank[0].target,/Pull-ups: 8 reps/);assert.match(bank[0].target,/Cycling: 25 km/);
 assert.equal(exportsObject.activateBankGoal({goalBank:bank},bank[0].id).additionalTargets[1].id,'cycling-distance');
});
test('exercise targets refuse duplicates, unknown exercises and out-of-range values',()=>{
 assert.equal(catalog.validExerciseTargets([{id:'pull-ups',value:'0'}]),true);
 assert.equal(catalog.validExerciseTargets([{id:'pull-ups',value:'51'}]),false);
 assert.equal(catalog.validExerciseTargets([{id:'unknown',value:'1'}]),false);
 assert.equal(catalog.validExerciseTargets([{id:'pull-ups',value:'1'},{id:'pull-ups',value:'2'}]),false);
});
test('weighted targets save goal-specific rep defaults and preserve custom reps',()=>{
 for(const direction of ['Strength','Build Muscle','Lose Fat','Mobility','Recovery']) {
  const expected=direction==='Strength'?'5':'10';
  const bank=mergeGoalBank([],{planDirections:[direction],benchTarget:'185',additionalTargets:[{id:'overhead-press',value:'95'}]},'2026-11-13');
  assert.match(bank[0].target,new RegExp('Bench press: 185 lb × '+expected+' reps'));
  assert.equal(bank[0].snapshot.additionalTargets[0].reps,expected);
 }
 const bank=mergeGoalBank([],{planDirections:['Strength'],benchTarget:'185',benchTargetReps:'6',additionalTargets:[{id:'overhead-press',value:'95',reps:'8'}]},'2026-11-13');
 const restored=exportsObject.activateBankGoal({goalBank:bank},bank[0].id);
 assert.equal(restored.benchTargetReps,'6');assert.equal(restored.additionalTargets[0].reps,'8');
 assert.equal(catalog.validExerciseTargets([{id:'overhead-press',value:'95',reps:'0'}]),false);
});

test('working goals stop at ten while completed history and updates remain available',()=>{let bank=[];for(let i=0;i<10;i++)bank=mergeGoalBank(bank,{activeGoalId:`new${i}`,goalTitle:`Goal ${i}`,planDirections:['Strength']},`2026-11-${String(i+1).padStart(2,'0')}`);assert.equal(bank.length,10);assert.throws(()=>mergeGoalBank(bank,{activeGoalId:'new11',goalTitle:'Eleventh',planDirections:['Strength']},'2026-12-01'),/ten goals/);assert.equal(mergeGoalBank(bank,{activeGoalId:bank[0].id,goalTitle:'Updated',planDirections:['Strength']},'2026-12-01').length,10);for(let i=0;i<25;i++){bank=completeBankGoal(bank,bank.find(item=>!item.completedAt).id,`2027-${i}`);bank=mergeGoalBank(bank,{activeGoalId:`extra${i}`,goalTitle:`Extra ${i}`,planDirections:['Strength']},`2027-new-${i}`);}assert.equal(bank.filter(item=>!item.completedAt).length,10);assert.equal(bank.filter(item=>item.completedAt).length,25);});
