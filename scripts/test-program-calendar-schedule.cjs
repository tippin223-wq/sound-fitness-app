const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(file){const api={};new Function('exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9}}).outputText)(api);return api;}
const {withProgramCalendarSchedule,allPlanDays}=load('lib/programs/programCalendarSchedule.ts'),{planSessionTotals,planSessionLedger}=load('lib/programs/planSessionTotals.ts');
function plan(){return {id:'plan-a',weekStartDate:'2026-11-23',status:'active',settings:{programDurationWeeks:8},days:Array.from({length:7},(_,index)=>({id:`day-${index}`,date:`2026-11-${23+index}`,dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][index],kind:index<5?'training':'rest',assignments:index<5?[{id:`assignment-${index}`,templateId:`workout-${index}`,templateTitle:`Workout ${index}`,time:'09:00',notes:'Saved routine'}]:[]}))};}
test('all weeks become independently dated assignments and repeated materialization is idempotent',()=>{
 const original=plan(),before=JSON.stringify(original),scheduled=withProgramCalendarSchedule(original,8),days=allPlanDays(scheduled),assignments=days.flatMap(day=>day.assignments);
 assert.equal(days.length,56);assert.equal(assignments.length,40);assert.equal(new Set(days.map(day=>day.id)).size,56);assert.equal(new Set(assignments.map(assignment=>assignment.id)).size,40);assert.equal(JSON.stringify(original),before);
 assert.equal(days[7].date,'2026-11-30');assert.equal(withProgramCalendarSchedule(scheduled,8),scheduled);assert.deepEqual(scheduled.days,original.days);
 const totals=planSessionTotals(scheduled,undefined,id=>id==='assignment-0:program-week-2','2026-11-23');assert.equal(totals.total,40);assert.equal(totals.remaining,39);assert.equal(totals.weekly,5);assert.equal(planSessionLedger(scheduled,8).every(row=>row.assignmentId),true);
});
test('existing individual calendar edits and removals survive later schedule checks',()=>{
 const scheduled=withProgramCalendarSchedule(plan(),8);scheduled.programDays[0].assignments[0].time='14:30';scheduled.programDays[1].assignments=[];
 const again=withProgramCalendarSchedule(scheduled,8);assert.equal(again.programDays[0].assignments[0].time,'14:30');assert.deepEqual(again.programDays[1].assignments,[]);
});
test('saving a revised routine updates untouched future dates while preserving edits and completed sessions',()=>{
 const original=withProgramCalendarSchedule(plan(),8),modified={...original,days:original.days.map(day=>({...day,assignments:day.assignments.map(assignment=>({...assignment,templateTitle:'Updated workout'}))}))};
 original.programDays[0].assignments[0].time='14:30';
 const updated=withProgramCalendarSchedule(modified,8,{refreshFrom:original,isCompleted:id=>id==='assignment-2:program-week-2'});
 assert.equal(updated.programDays[0].assignments[0].time,'14:30');assert.equal(updated.programDays[1].assignments[0].templateTitle,'Updated workout');assert.equal(updated.programDays[2].assignments[0].templateTitle,'Workout 2');
});

test('second-week completions and missed bookings use their own saved dates',()=>{
 const scheduled=withProgramCalendarSchedule(plan(),8);
 const totals=planSessionTotals(scheduled,undefined,id=>id==='assignment-0:program-week-2','2026-12-01');
 assert.equal(totals.completed,1);
 assert.equal(totals.missed,5);
 assert.equal(totals.remaining,34);
});
