const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, deps = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText, {exports, require: name => deps[name] || {}});
  return exports;
}
const care = load('lib/trainingAreaCare.ts');
const goals = load('lib/planning/goals.ts');
const recommendation = load('lib/planning/recommendation.ts');
const {goalRecommendations} = load('lib/planning/goalRecommendations.ts', {'./goals': goals, './recommendation': recommendation, '../trainingAreaCare': care});
test('unanswered goals request a direction and date without inventing profile facts or numeric targets', () => {
  const items = goalRecommendations({}, {});
  assert.equal(items[0].question, 0);
  assert.equal(items[1].question, 1);
  assert.match(items[2].detail, /Add your training experience/);
  assert.equal(items.some(item => /\d+ (sessions|calories|grams)/.test(item.detail)), false);
});
test('recommendations preserve body precautions and fasting context without changing saved goals', () => {
  const profile = {experienceLevel: 'Returning', trainingRegressions: {areas: ['Neck'], areaCareLevels: {Neck: 8}}, nutritionDirection: {fastingStatus: 'Sometimes'}};
  const input = {goalTitle: 'Train consistently', goalDeadline: '2027-01-10', planDirections: ['Strength']};
  const before = JSON.stringify({profile, input});
  const items = goalRecommendations(profile, input);
  assert.ok(items.some(item => item.profile && /Neck: 8\/10/.test(item.detail)));
  assert.ok(items.some(item => item.question === 5 && /fasting/.test(item.detail)));
  assert.equal(JSON.stringify({profile, input}), before);
});
