const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), ts=require('typescript');
const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/profileQuestionCompletion.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api});
const complete=(p,label)=>Object.values(api.profileQuestionRows(p)).flat().find(q=>q.label===label).complete;

test('composition is complete with height and weight while muscle and fat remain optional',()=>{
 assert.equal(complete({height:'68',currentWeight:'180',muscleMass:'',bodyFat:''},'Composition'),true);
 assert.equal(complete({height:'68',currentWeight:'180',muscleMass:'90',bodyFat:'20'},'Composition'),true);
 assert.equal(complete({height:'68',currentWeight:'',muscleMass:'90',bodyFat:'20'},'Composition'),false);
});
test('locations are answered by selected places, without requiring optional names for every place',()=>{
 assert.equal(complete({trainingLocations:['Gym','Home'],trainingLocationNames:{Home:'Garage'}},'Training Locations'),true);
 assert.equal(complete({trainingLocations:[],additionalTrainingLocations:[{id:'apt-1',type:'Apt Gym'}]},'Training Locations'),true);
 assert.equal(complete({trainingLocations:[]},'Training Locations'),false);
});
test('legacy data and empty optional questions do not falsely light indicators',()=>{
 assert.equal(complete({cardioPreferences:['Zone 2 plus short finishers']},'Preferred Cardio Methods'),false);
 assert.equal(complete({previousCoaching:['Self-Taught']},'Previous Experience with Coaching'),false);
 assert.equal(complete({trainingStyles:['Low Impact']},'Preferred Training Style'),false);
 assert.equal(complete({nutritionDirection:{dietPreferences:['High protein']}},'Dietary Restrictions'),false);
 assert.equal(complete({specialCircumstances:[]},'Special Circumstances'),false);
 assert.equal(complete({noSpecialCircumstances:true},'Special Circumstances'),true);
 assert.equal(complete({specialCircumstances:[{id:'senior-support'}]},'Special Circumstances'),false);
});
test('zero priorities and explicit negative answers count while unrated pain stays incomplete',()=>{
 assert.equal(complete({cardioPriority:0},'Cardio Priority'),true);
 assert.equal(complete({cardioPriority:''},'Cardio Priority'),false);
 assert.equal(complete({nutritionDirection:{fastingStatus:'No'}},'Fasting Periods'),true);
 assert.equal(complete({trainingRegressions:{areas:['Arms'],areaCareLevels:{}}},'Areas to go easy on'),false);
 assert.equal(complete({trainingRegressions:{areas:['Arms'],areaCareLevels:{Arms:4}}},'Areas to go easy on'),true);
 assert.equal(complete({trainingRegressions:{noAreasOfConcern:true}},'Areas to go easy on'),true);
});
test('hero completion uses exactly the visible question counts and excludes removed questions',()=>{
 const rows=api.profileQuestionRows({});
 assert.deepEqual(Object.values(rows).map(row=>row.length),[8,11,2,6]);
 const p={nutritionDirection:{dietPreferences:['Vegan'],fastingStatus:'No'}};
 assert.equal(api.currentProfileRowCompletion(p).nutrition,100);
 assert.equal(api.currentProfileRowCompletion(p).overview,0);
});
test('explicit contact and childcare answers complete questions without discarding partial details',()=>{
 const p={noChildcareObligations:true,preferNotToAnswerContact:true,noEmergencyContact:true,city:'Seattle'};
 for(const label of ['Children + Family','Location + Phone','Emergency Contact'])assert.equal(complete(p,label),true);
 assert.equal(p.city,'Seattle');
 for(const label of ['Children + Family','Location + Phone','Emergency Contact'])assert.equal(complete({},label),false);
 assert.equal(api.currentProfileRowCompletion(p).overview,38);
});

test('benchmarks occupy question six and complete only with a positive recorded value',()=>{
 assert.equal(api.profileQuestionRows({}).readiness[5].label,'Benchmarks');
 assert.equal(complete({benchmarks:[{current:'185 lb'}]},'Benchmarks'),true);
 assert.equal(complete({benchmarks:[{current:'0 lb'}]},'Benchmarks'),false);
});

test("no benchmarks recorded explicitly completes the question",()=>{assert.equal(complete({noBenchmarks:true},"Benchmarks"),true);});
