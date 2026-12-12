const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/planning/nextScheduledWorkout.ts','utf8'),{compilerOptions:{module:1,target:9}}).outputText)(api);
const now=new Date('2026-11-28T12:00:00');
const event=(id,date,time,status='Planned',type='Strength')=>({id,date,time,status,type,title:`Workout ${id}`});
test('next workout uses the earliest future saved date and time without mutating the calendar',()=>{
 const events=[event('tomorrow','2026-11-29','08:00'),event('later','2026-11-28','17:00'),event('next','2026-11-28','13:00'),event('earlier','2026-11-28','09:00')],before=JSON.stringify(events);
 assert.equal(api.nextScheduledWorkout(events,now).id,'next');assert.equal(JSON.stringify(events),before);
});
test('completed, cancelled, drafts and non-workout events cannot become the next workout',()=>{
 const events=[event('done','2026-11-28','13:00','Completed'),event('cancel','2026-11-28','13:00','Cancelled'),event('draft','2026-11-28','13:00','Draft'),event('meal','2026-11-28','13:00','Planned','Nutrition'),event('checkin','2026-11-28','13:00','Planned','Check-In'),event('next','2026-11-29','08:00')];assert.equal(api.nextScheduledWorkout(events,now).id,'next');
});
test('missing schedules and invalid dates stay empty instead of inventing a workout',()=>{
 assert.equal(api.nextScheduledWorkout([],now),null);assert.equal(api.nextScheduledWorkout([event('bad','2026-11-31','10:00'),event('badtime','2026-12-01','25:00')],now),null);
 assert.equal(api.nextScheduledWorkout([event('no-time','2026-11-28','')],now).time,'');
});
