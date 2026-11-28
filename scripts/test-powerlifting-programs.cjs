const test=require('node:test'),assert=require('node:assert/strict');
const generated=require('./powerlifting-programs.cjs')();
const catalog=require('../lib/programs/catalog.expansion.json');
test('new definitions are reproducible, unique and preserve authored catalogue records',()=>{
 assert.equal(generated.length,9);
 for(const program of generated)assert.deepEqual(catalog.find(p=>p.id===program.id),program);
 assert.equal(new Set(generated.map(p=>p.title)).size,9);
 const sessionPatterns=generated.map(p=>JSON.stringify(p.activities.filter(a=>a.kind==='workout').slice(0,p.sessionsPerWeek).map(a=>a.exercises)));
 assert.equal(new Set(sessionPatterns).size,9);
});
test('every powerlifting week has its authored sessions, three-lift coverage and submaximal progression',()=>{
 for(const program of generated){
  const identities=new Set();
  for(let week=1;week<=program.weeks;week++){
   const workouts=program.activities.filter(a=>a.week===week&&a.kind==='workout');
   assert.equal(workouts.length,program.sessionsPerWeek,program.title);
   assert.equal(new Set(workouts.map(a=>a.day)).size,program.sessionsPerWeek);
   const names=workouts.flatMap(a=>a.exercises.map(e=>e.name));
   for(const lift of [/squat/i,/bench press/i,/deadlift/i])assert.ok(names.some(name=>lift.test(name)),program.title);
   for(const workout of workouts){assert.ok(!identities.has(workout.id));identities.add(workout.id);for(const e of workout.exercises){assert.ok(e.sets>=1&&e.sets<=3);assert.ok(e.restSeconds>=90);}}
  }
  const first=program.activities.find(a=>a.week===1&&a.kind==='workout').exercises;
  const last=program.activities.find(a=>a.week===program.weeks&&a.kind==='workout').exercises;
  assert.notDeepEqual(first,last,program.title);
  assert.equal(program.activities.reduce((sum,a)=>sum+a.points,0),program.totalLevels*100);
  assert.equal(program.rewards.length,program.totalLevels);
  assert.equal(program.status,'review');
  assert.ok(program.sources.length>=2);
 }
});
