const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,deps={}){const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,require:n=>deps[n]});return api;}
const directionLimits=load('lib/planning/goalDirectionLimits.ts');
const limits=load('lib/planning/strengthTargetLimits.ts');
const api=load('lib/planning/dailyTargetRecommendations.ts',{'./strengthTargetLimits':limits,'./goalDirectionLimits':directionLimits});
test('defaults leave strength optional at zero without adding daily steps',()=>{
 const r=api.withDailyTargetDefaults({},{});assert.equal(r.stepsGoal,undefined);assert.equal(r.benchTarget,'0');assert.equal(r.pullupTarget,'0');
});
test('uses actual benchmark context, converts kg, and rejects ambiguous values',()=>{
 const r=api.recommendedDailyTargets({benchmarks:[{id:'bench-press',current:'200 lb'},{id:'squat',current:'100 kg'},{id:'deadlift',current:'200 x 5'},{id:'pull-ups',current:'5'}]});
 assert.equal(r.benchTarget,'205');assert.equal(r.squatTarget,'225');assert.equal(r.deadliftTarget,'0');assert.equal(r.pullupTarget,'6');
});
test('preserves existing optional targets without introducing daily steps',()=>{
 const r=api.withDailyTargetDefaults({stepsGoal:'0',benchTarget:'0',squatTarget:'300'},{});
 assert.equal(r.stepsGoal,'0');assert.equal(r.benchTarget,'0');assert.equal(r.squatTarget,'300');
 assert.equal(api.withDailyTargetDefaults({stepsGoal:'84178'},{}).stepsGoal,'84178');
});

test('muscle defaults to two while a deliberate zero stays empty',()=>{
 assert.equal(api.withDailyTargetDefaults({planDirections:['Build Muscle']},{}).muscleGain,'2');
 assert.equal(api.withDailyTargetDefaults({planDirections:['Build Muscle'],muscleGain:'0'},{}).muscleGain,'0');
});

test('strength defaults stay at zero even when prior benchmarks provide a suggestion',()=>{
 const defaults=api.withDailyTargetDefaults({}, {benchmarks:[{id:'bench-press',current:'200 lb'}]});
 assert.equal(defaults.benchTarget,'0');assert.equal(defaults.squatTarget,'0');assert.equal(defaults.deadliftTarget,'0');assert.equal(defaults.pullupTarget,'0');
});

test('legacy max-filled targets reset once while explicitly set targets survive reload',()=>{
 const legacy=api.withDailyTargetDefaults({benchTarget:'782.6',squatTarget:'1081.3',deadliftTarget:'1085.7'},{});
 assert.equal(legacy.benchTarget,'0');assert.equal(legacy.squatTarget,'0');assert.equal(legacy.deadliftTarget,'0');
 assert.equal(api.withDailyTargetDefaults({...legacy,benchTarget:'185'},{}).benchTarget,'185');
});
