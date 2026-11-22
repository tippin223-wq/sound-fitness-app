const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const priority={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync('lib/planning/goalPriorityDistribution.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText)(priority.exports,priority);const schedule={exports:{}};new Function('require','exports','module',ts.transpileModule(fs.readFileSync('lib/planning/objectiveScheduleTargets.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText)(id=>id.includes('goalPriorityDistribution')?priority.exports:{weeklyTimeIssue:()=>null},schedule.exports,schedule);const m={exports:{}};
new Function('require','exports','module',ts.transpileModule(fs.readFileSync('lib/planning/trainingPlanObjectives.ts','utf8'),{compilerOptions:{module:1,target:7}}).outputText)(id=>id.includes("objectiveScheduleTargets")?schedule.exports:id.includes("goalPriorityDistribution")?priority.exports:({goalProgramGuidance:()=>({sessions:3,minutes:45,concerns:false})}),m.exports,m);
const {trainingPlanObjectives}=m.exports;
test('objectives retain the linked goal, chosen schedule and priority areas',()=>{
 const rows=Object.fromEntries(trainingPlanObjectives({goalTitle:'Build my glutes',planDirections:['Build Muscle'],targetWeeklySessions:'4',sessionMinutes:'50',priorityAreas:['Glutes']},{experienceLevel:'Intermediate'}));
 assert.equal(rows['Linked goal'],'Build my glutes');assert.match(rows['Weekly commitment'],/4 sessions × 50 min/);assert.match(rows['Workout types'],/Upper \/ lower/);assert.match(rows['Training emphasis'],/Glutes/);assert.ok(rows['Muscle-building progression']);
});
test('mobility goals do not receive resistance volume and empty goals get no invented objectives',()=>{
 const rows=Object.fromEntries(trainingPlanObjectives({planDirections:['Mobility']},{}));assert.ok(rows['Movement practice']);assert.equal(rows['Starting volume'],undefined);assert.deepEqual(trainingPlanObjectives({},{}),[]);
});
