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

test('two-month choices require at least four complete calendar months',()=>{
 for(const [start,end,eligible] of [['2026-11-19','2027-03-18',false],['2026-11-19','2027-03-19',true],['2026-11-19','2027-05-19',true],['2027-01-31','2027-05-30',false],['2027-01-31','2027-05-31',true],['2027-10-31','2028-02-29',true],['','2027-05-19',false]]){
  assert.equal(api.allowsTwoMonthCheckIns(start,end),eligible);
  assert.equal(Array.from(api.goalCheckInOptions(start,end)).some(option=>option.value==='twoMonths'),eligible);
 }
 assert.deepEqual(Array.from(api.goalCheckInOptions('2026-11-19','2026-12-03')).map(option=>option.value),['weekly','fortnightly']);
});
test('two-month reviews follow the start day across month ends and include the final check-in once',()=>{
 assert.deepEqual(dates('2026-11-19','2027-05-19','twoMonths'),['2027-01-19','2027-03-19','2027-05-19']);
 assert.deepEqual(dates('2027-10-31','2028-04-30','twoMonths'),['2027-12-31','2028-02-29','2028-04-30']);
 assert.deepEqual(dates('2026-11-19','2027-03-18','twoMonths'),[]);
});
