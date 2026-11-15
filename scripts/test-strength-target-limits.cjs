const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), ts=require('typescript');
function load(file, deps={}) {const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require:n=>deps[n]});return api;}
const directionLimits=load('lib/planning/goalDirectionLimits.ts');
const limits=load('lib/planning/strengthTargetLimits.ts');
const nutritionLimits=load('lib/planning/nutritionTargetLimits.ts');
const numbers=load('lib/planning/goalNumbers.ts',{'./strengthTargetLimits':limits,'./goalDirectionLimits':directionLimits,'./nutritionTargetLimits':nutritionLimits});
const base={targetWeeklySessions:'3',targetWeeklySets:'20'};
test('each raw record is accepted and over-record values are rejected',()=>{
 for(const [key,record] of Object.entries(limits.strengthTargetRecords)) {
  assert.equal(numbers.validateGoalTargets({...base,[key]:String(record.max)}),null);
  assert.match(numbers.validateGoalTargets({...base,[key]:String(record.max+0.1)}),/must be/);
  assert.match(numbers.validateGoalTargets({...base,[key]:'1500'}),/must be/);
 }
});
test('missing lift baseline produces progression guidance instead of an invented weight',()=>{
 assert.match(limits.dailyStrengthRecommendation('benchTarget'),/recorded/);
 assert.match(limits.dailyStrengthRecommendation('stepsGoal'),/7,000/);
 assert.match(limits.dailyStrengthRecommendation('pullupTarget'),/one more/);
});

test('session duration accepts 150 minutes and rejects longer sessions',()=>{
 assert.equal(numbers.validateGoalTargets({...base,sessionMinutes:'150'}),null);
 assert.match(numbers.validateGoalTargets({...base,sessionMinutes:'151'}),/between 5 and 150/);
});

test('direction targets have bounded per-goal planning ranges',()=>{
 for(const [key,max] of Object.entries({muscleGain:12,fatLoss:52,strengthGain:100,mobilityGain:45,conditioningGain:120})) {
  assert.equal(numbers.validateGoalTargets({...base,[key]:String(max)}),null);
  assert.match(numbers.validateGoalTargets({...base,[key]:String(max+1)}),/must be/);
 }
});

test('shorter goal windows reduce planning ranges and six-month date clamps month ends',()=>{
 const full=directionLimits.goalDirectionLimits('2026-01-01','2026-07-01');
 const short=directionLimits.goalDirectionLimits('2026-01-01','2026-02-01');
 assert.ok(short.muscleGain < full.muscleGain);
 assert.equal(directionLimits.sixMonthGoalEnd('2026-08-31'),'2027-02-28');
});

test('two-month fat-loss range allows ambitious goals beyond eight pounds',()=>{
 const range=directionLimits.goalDirectionLimits('2026-11-13','2027-01-13');
 assert.ok(range.fatLoss >= 16); assert.ok(range.fatLoss <= 18);
 assert.ok(range.muscleGain <= 4);
});
