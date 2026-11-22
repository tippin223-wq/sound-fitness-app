const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const m={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync('lib/planning/goalPriorityDistribution.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText)(m.exports,m);
const {normalizePriorityDistribution:normalize,adjustPriorityDistribution:adjust,validPriorityDistribution:valid,priorityDistributionSummary:summary,activePriorityAreas:active}=m.exports;
test('adding and removing areas reserves whole-body coverage and preserves remaining shares',()=>{
 let plan=normalize(['Thighs']);assert.deepEqual(plan,{wholeBody:80,areas:{Thighs:20}});
 plan=normalize(['Thighs','Glutes'],plan);assert.deepEqual(plan,{wholeBody:60,areas:{Thighs:20,Glutes:20}});
 plan=normalize(['Glutes'],plan);assert.deepEqual(plan,{wholeBody:80,areas:{Glutes:20}});assert.equal(valid(plan,['Glutes']),true);
 assert.deepEqual(normalize([],plan),{wholeBody:100,areas:{}});
});
test('every slider transfers percentage points while keeping an exact 100 percent total',()=>{
 const areas=['Thighs','Glutes','Back'];let plan=normalize(areas);
 for(const key of ['wholeBody',...areas])for(let value=0;value<=100;value+=5){plan=adjust(areas,plan,key,value);assert.equal(valid(plan,areas),true);assert.equal(plan.wholeBody+Object.values(plan.areas).reduce((sum,value)=>sum+value,0),100);assert.equal(key==='wholeBody'?plan.wholeBody:plan.areas[key],value);}
});
test('focused-only and whole-body-only endpoints are explicit and zero-share areas do not bias program priorities',()=>{
 let plan=adjust(['Thighs'],normalize(['Thighs']),'wholeBody',0);assert.deepEqual(plan,{wholeBody:0,areas:{Thighs:100}});
 assert.match(summary({priorityAreas:['Thighs'],priorityDistribution:plan}),/Whole body 0%.*Thighs 100%/);
 plan=adjust(['Thighs'],plan,'wholeBody',100);assert.deepEqual(plan,{wholeBody:100,areas:{Thighs:0}});assert.deepEqual(active({priorityAreas:['Thighs'],priorityDistribution:plan}),[]);
});
test('invalid or mismatched percentages are rejected, including missing and stale selections',()=>{
 for(const value of [{wholeBody:80,areas:{Thighs:25}},{wholeBody:-5,areas:{Thighs:105}},{wholeBody:83,areas:{Thighs:17}},{wholeBody:100,areas:{}},{wholeBody:80,areas:{Back:20}},{wholeBody:NaN,areas:{Thighs:20}}])assert.equal(valid(value,['Thighs']),false);
 const areas=['Neck','Shoulders','Back','Glutes','Chest','Arms','Forearms','Core','Thighs','Calves / shins'];assert.equal(valid(normalize(areas),areas),true);
});

test('the same area weights produce goal-specific guidance without changing their time budgets',()=>{
 const goal={priorityAreas:['Glutes','Thighs'],priorityDistribution:{wholeBody:50,areas:{Glutes:25,Thighs:25}}};const before=structuredClone(goal);
 const mobility=m.exports.priorityGoalRecommendation('Mobility',goal),conditioning=m.exports.priorityGoalRecommendation('Conditioning',goal),strength=m.exports.priorityGoalRecommendation('Strength',goal);
 for(const text of [mobility,conditioning,strength])assert.match(text,/Whole body 50%.*Glutes 25%.*Thighs 25%/);
 assert.match(mobility,/mobility-practice time/);assert.match(conditioning,/conditioning activity choices/);assert.match(conditioning,/not exact percentages of muscle involvement/);assert.match(strength,/supporting sets/);assert.notEqual(mobility,conditioning);assert.deepEqual(goal,before);
 for(const direction of ['Build Muscle','Lose Fat','Maintain','General Health','Mobility','Conditioning','Recovery','Performance','Strength'])assert.ok(m.exports.priorityGoalRecommendation(direction,goal).length>30);
 assert.match(m.exports.priorityGoalRecommendation('Lose Fat',goal),/do not predict where body fat/);
});
