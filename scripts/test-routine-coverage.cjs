const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(path,dependencies={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports,require:key=>dependencies[key],Date,Map,Number});return exports;}
const dates=load('lib/planning/dates.ts'),schedule=load('lib/planning/locationTrainingSchedule.ts');
const {routineTrainingCoverage,routineNutritionCoverage}=load('lib/planning/routineCoverage.ts',{'../programs/programCalendarSchedule':load('lib/programs/programCalendarSchedule.ts'),'./dates':dates,'./locationTrainingSchedule':schedule});
const check=(goals,plans,today='2026-11-16')=>routineTrainingCoverage(goals,plans,today);
const goal={activeGoalId:'g',goalStartDate:'2026-11-16',goalDeadline:'2026-11-22',targetWeeklySessions:'1',sessionMinutes:'45'};
const plan={status:'active',settings:{programType:'Strength',linkedGoalId:'g',locationSchedule:JSON.stringify([{day:'Monday',time:'05:00',location:'home',durationMinutes:45}])},days:[{date:'2026-11-16',dayOfWeek:'Monday',assignments:[{templateId:'t',templateExerciseCount:5,time:'05:00',setsPerExercise:3}]}]};
test('only matching scheduled routine earns coverage',()=>{assert.equal(check(goal,[plan]).checked,true);for(const status of ['draft','paused','archived'])assert.equal(check(goal,[{...plan,status}]).checked,false);assert.equal(check(goal,[{...plan,settings:{...plan.settings,linkedGoalId:'other'}}]).checked,false);});
test('draft slots, unknown plan type and missing duration cannot claim coverage',()=>{assert.equal(check(goal,[{...plan,settings:{...plan.settings,programType:undefined}}]).checked,false);assert.equal(check(goal,[{...plan,settings:{...plan.settings,programType:'Nutrition'}}]).checked,false);assert.equal(check(goal,[{...plan,days:[]}]).checked,false);assert.equal(check(goal,[{...plan,settings:{...plan.settings,locationSchedule:JSON.stringify([{day:'Monday',time:'05:00',location:'home'}])}}]).checked,false);});
test('checks only the visible weekly minimums and follows the current week',()=>{
 assert.equal(check({...goal,targetWeeklySessions:'2'},[plan]).checked,false);
 assert.equal(check({...goal,sessionMinutes:'60'},[plan]).checked,false);
 assert.equal(check({...goal,targetWeeklySets:'20',goalDeadline:'2026-11-29'},[plan]).checked,true);
 assert.equal(check(goal,[plan],'2026-11-22').checked,true);
 assert.equal(check(goal,[plan],'2026-11-23').checked,false);
 const second={...plan,programDays:[{...plan.days[0],date:'2026-11-23'}]};
 assert.equal(check(goal,[second],'2026-11-24').checked,true);
});
test('combines distinct bookings across active plans with at least the required duration',()=>{
 const second={...plan,settings:{...plan.settings,programType:'Cardio',weeklyWorkoutSchedule:JSON.stringify([{day:'Monday',time:'16:00',location:'',durationMinutes:60}])},days:[{...plan.days[0],assignments:[{...plan.days[0].assignments[0],time:'16:00'}]}]};
 assert.equal(check({...goal,targetWeeklySessions:'2'},[plan,second]).checked,true);
 assert.equal(check({...goal,targetWeeklySessions:'2',sessionMinutes:'50'},[plan,second]).checked,false);
});
test('scheduled daily calories follow dated portions and ignore paused, expired and duplicate plans',()=>{
 const menu={id:'a',status:'active',weekStartDate:'2026-11-16',settings:{linkedGoalId:'g',programType:'Nutrition',programDurationWeeks:2}};
 const nutrition=(plans,today='2026-11-16')=>routineNutritionCoverage({...goal,targetCalories:'2000'},plans,today,(p,day)=>p.id==='b'?500:day===2?2000:day===3?null:1500).checked;
 assert.equal(nutrition([menu]),false);
 assert.equal(nutrition([menu,menu]),false);
 assert.equal(nutrition([menu,{...menu,id:'b'}]),true);
 assert.equal(nutrition([menu],'2026-11-17'),true);
 assert.equal(nutrition([menu],'2026-11-18'),false);
 for(const other of [{status:'paused'},{settings:{...menu.settings,linkedGoalId:'other'}},{weekStartDate:'2026-11-23'},{weekStartDate:'2026-11-02'}])
   assert.equal(nutrition([menu,{...menu,id:'b',...other}]),false);
});
test('duplicate slots and unrelated or missing goals do not count',()=>{assert.equal(check(goal,[plan,plan]).checked,true);assert.equal(check({...goal,targetWeeklySessions:'2'},[plan,plan]).checked,false);assert.equal(check({...goal,activeGoalId:''},[plan]).checked,false);});

