const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');const m={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync('lib/planning/goalWeeklyTime.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText)(m.exports,m);const {weeklyTimeRecommendation:recommend,weeklyTimeIssue:issue,applyWeeklyTimePlan:apply}=m.exports;
test('strength foundation uses half of time up to 120 minutes and preserves the full total',()=>{for(const total of [15,60,135,240,360,600]){const plan=recommend(total,['Conditioning','Build Muscle']);assert.equal(Number(plan.goals['Build Muscle']),Math.min(120,Math.round(total/10)*5));assert.equal(Number(plan.goals.Conditioning)+Number(plan.goals['Build Muscle']),total);assert.equal(issue(plan,['Conditioning','Build Muscle']),null);}});
test('goals without strength reserve a separate foundation and prioritize the first direction',()=>{const plan=recommend(120,['Mobility','Conditioning']);assert.equal(plan.strengthMinutes,'60');assert.equal(plan.goals.Mobility,'35');assert.equal(plan.goals.Conditioning,'25');assert.equal(issue(plan,['Mobility','Conditioning']),null);});
test('manual splits remain authoritative and incomplete or over-budget values cannot be finalized',()=>{const plan={totalMinutes:'120',strengthMinutes:'0',goals:{Conditioning:'80','Build Muscle':'40'}};assert.equal(issue(plan,['Conditioning','Build Muscle']),null);assert.deepEqual(apply({weeklyTimePlan:plan,targetWeeklySessions:'2',sessionMinutes:'60'},plan).weeklyTimePlan,plan);assert.ok(issue({...plan,goals:{Conditioning:'90','Build Muscle':'40'}},['Conditioning','Build Muscle']));assert.ok(issue({...plan,goals:{Conditioning:'120','Build Muscle':'0'}},['Conditioning','Build Muscle']));assert.ok(issue({...plan,totalMinutes:'NaN'},['Conditioning','Build Muscle']));});
test('budget changes adapt session time without silently assigning the proposed split',()=>{const plan={totalMinutes:'60',strengthMinutes:'0',goals:{Conditioning:'0','Build Muscle':'0'}};const next=apply({targetWeeklySessions:'3',sessionMinutes:'45'},plan);assert.equal(next.targetWeeklySessions,'3');assert.equal(next.sessionMinutes,'20');assert.deepEqual(next.weeklyTimePlan.goals,plan.goals);});
test('single-goal and dual strength splits sum to total without counting foundation twice',()=>{for(const directions of [['Strength'],['Conditioning'],['Build Muscle','Strength']]){const plan=recommend(135,directions);assert.equal(issue(plan,directions),null);assert.equal(Number(plan.strengthMinutes)+Object.values(plan.goals).reduce((sum,n)=>sum+Number(n),0),135);}});
test('session schedule cannot exceed the declared total budget',()=>{assert.equal(m.exports.weeklyScheduleBudgetIssue({weeklyTimePlan:{totalMinutes:'120'},targetWeeklySessions:'3',sessionMinutes:'45'}),'Your session schedule uses 135 min/week, above your 120-minute fitness budget.');assert.equal(m.exports.weeklyScheduleBudgetIssue({weeklyTimePlan:{totalMinutes:'120'},targetWeeklySessions:'3',sessionMinutes:'40'}),null);});

test('explicit strength direction gets half the budget even alongside another strength-related goal',()=>{
 for(const directions of [['Strength','Build Muscle'],['Build Muscle','Strength']]){
  const plan=recommend(135,directions);assert.equal(plan.goals.Strength,'70');assert.equal(plan.goals['Build Muscle'],'65');assert.equal(issue(plan,directions),null);
 }
});
test('adjusting either goal transfers minutes from the other without changing the weekly total',()=>{
 const dirs=['Strength','Conditioning'];let plan=recommend(135,dirs);
 plan=m.exports.adjustWeeklyTimeSplit(plan,dirs,'Strength',80);assert.deepEqual(plan.goals,{Strength:'80',Conditioning:'55'});
 plan=m.exports.adjustWeeklyTimeSplit(plan,dirs,'Conditioning',90);assert.deepEqual(plan.goals,{Conditioning:'90',Strength:'45'});assert.equal(plan.totalMinutes,'135');assert.equal(issue(plan,dirs),null);
 for(const value of [-10,0,1,67,134,135,9999]){const next=m.exports.adjustWeeklyTimeSplit(plan,dirs,'Strength',value);assert.equal(Number(next.goals.Strength)+Number(next.goals.Conditioning),135);assert.ok(Number(next.goals.Strength)>=1);assert.ok(Number(next.goals.Conditioning)>=1);assert.equal(issue(next,dirs),null);}
});
test('changed budgets retain proportions and incomplete splits receive a complete starting recommendation',()=>{
 const dirs=['Strength','Conditioning'];
 const plan=m.exports.normalizeWeeklyTimeSplit({totalMinutes:'180',strengthMinutes:'0',goals:{Strength:'45',Conditioning:'90'}},dirs);
 assert.deepEqual(plan.goals,{Strength:'60',Conditioning:'120'});assert.equal(issue(plan,dirs),null);
 const fresh=m.exports.normalizeWeeklyTimeSplit({totalMinutes:'135',strengthMinutes:'0',goals:{}},dirs);assert.deepEqual(fresh,recommend(135,dirs));
});
test('separate strength foundation stays within the same budget when either it or the goal split changes',()=>{
 const dirs=['Mobility','Conditioning'];let plan=recommend(135,dirs);
 plan=m.exports.adjustWeeklyTimeSplit(plan,dirs,'Mobility',40);assert.equal(Number(plan.goals.Mobility)+Number(plan.goals.Conditioning)+Number(plan.strengthMinutes),135);assert.equal(issue(plan,dirs),null);
 plan=m.exports.adjustWeeklyTimeSplit(plan,dirs,'foundation',90);assert.equal(plan.strengthMinutes,'90');assert.equal(Number(plan.goals.Mobility)+Number(plan.goals.Conditioning),45);assert.equal(issue(plan,dirs),null);
 const single=m.exports.adjustWeeklyTimeSplit(recommend(135,['Strength']),['Strength'],'Strength',50);assert.equal(single.goals.Strength,'135');assert.equal(issue(single,['Strength']),null);
});

test('five-minute transfers and recommendations retain the entire session budget',()=>{
 for(const dirs of [['Strength','Conditioning'],['Conditioning','Strength'],['Build Muscle','Lose Fat'],['Mobility','Conditioning']])for(const total of [15,30,135,180,300,1050]){
  let plan=recommend(total,dirs);assert.equal(issue(plan,dirs),null);for(const n of [...Object.values(plan.goals),plan.strengthMinutes])assert.equal(Number(n)%5,0);
  plan=m.exports.adjustWeeklyTimeSplit(plan,dirs,dirs[0],Number(plan.goals[dirs[0]])+5);assert.equal(issue(plan,dirs),null);for(const n of Object.values(plan.goals))assert.equal(Number(n)%5,0);
 }
});
