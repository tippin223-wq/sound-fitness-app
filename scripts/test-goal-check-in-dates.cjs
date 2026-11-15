const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/planning/goalCheckInDates.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api});
const dates=(...args)=>Array.from(api.goalCheckInDates(...args));
test('weekly and fortnightly dates include the target exactly once',()=>{
 assert.deepEqual(dates('2026-11-13','2026-12-11','weekly'),['2026-11-20','2026-11-27','2026-12-04','2026-12-11']);
 assert.deepEqual(dates('2026-11-13','2026-12-25','fortnightly'),['2026-11-27','2026-12-11','2026-12-25']);
});
test('monthly check-ins clamp month ends without drifting and cross years',()=>{
 assert.deepEqual(dates('2026-01-31','2026-05-01','monthly'),['2026-02-28','2026-03-31','2026-04-30','2026-05-01']);
 assert.deepEqual(dates('2026-11-13','2027-02-13','monthly'),['2026-12-13','2027-01-13','2027-02-13']);
});
test('invalid timelines and unsupported frequencies produce no scheduled dates',()=>{
 for(const args of [['','2026-12-01','weekly'],['2026-13-01','2026-12-01','weekly'],['2026-12-01','2026-11-01','weekly'],['2026-11-13','2026-12-14','daily']])assert.deepEqual(dates(...args),[]);
});

test("short goals still get a final check-in",()=>{assert.deepEqual(dates("2026-11-13","2026-11-14","weekly"),["2026-11-14"]);});

test("same-day goals have one final check-in",()=>{assert.deepEqual(dates("2026-11-13","2026-11-13","weekly"),["2026-11-13"]);});
