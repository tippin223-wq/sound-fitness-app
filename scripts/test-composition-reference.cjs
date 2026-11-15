const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const api = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/compositionReference.ts', 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, {exports:api});

test('averages scale muscle mass to current weight and retain independent default origins', () => {
  const male = api.compositionReference({currentWeight:'200',muscleMass:'',bodyFat:'',unit:'lb',gender:'male'});
  assert.equal(male.muscleMass,'76.8'); assert.equal(male.bodyFat,'28');
  assert.equal(male.muscleEstimated,true); assert.equal(male.fatEstimated,true);
  const female = api.compositionReference({currentWeight:'80',muscleMass:'',bodyFat:'22',unit:'kg',gender:'female'});
  assert.equal(female.muscleMass,'24.5'); assert.equal(female.bodyFat,'22');
  assert.equal(female.muscleEstimated,true); assert.equal(female.fatEstimated,false);
});
test('recorded values win and restoring blank values restores the average source', () => {
  const input={currentWeight:'200',muscleMass:'100',bodyFat:'18',unit:'lb',gender:'male'};
  const manual=api.compositionReference(input);
  assert.equal(manual.muscleMass,'100'); assert.equal(manual.muscleEstimated,false);
  const reset=api.compositionReference({...input,muscleMass:''});
  assert.equal(reset.muscleMass,'76.8'); assert.equal(reset.muscleEstimated,true);
  assert.equal(input.muscleMass,'100');
});
test('missing weight has a finite unit-aware average and references reject malformed metadata', () => {
  const ref=api.profileCompositionReference({gender:'female',appPersonalization:{preferredUnitSystem:'kg'}});
  assert.equal(ref.muscleMass,'21'); assert.equal(ref.unit,'kg'); assert.equal(api.validCompositionReference(ref),true);
  assert.equal(api.validCompositionReference({...ref,muscleEstimated:'yes'}),false);
  assert.equal(api.validCompositionReference({...ref,bodyFat:'NaN'}),false);
});
test('goal projections retain which starting values were defaults', () => {
  const reference=api.profileCompositionReference({currentWeight:'200',muscleMass:'',bodyFat:'20',gender:'male'});
  const rows=Object.fromEntries(api.compositionGoalRows(reference,5,10));
  assert.equal(rows['Starting muscle mass'],'76.8 lb (default)');
  assert.equal(rows['Projected muscle mass'],'~81.8 lb (started from default)');
  assert.equal(rows['Projected fat mass'],'~30 lb');
  assert.equal(rows['Projected body fat'],'~15.4%');
});
