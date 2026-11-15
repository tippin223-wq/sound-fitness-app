const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const vm = require('node:vm');
process.env.TZ = 'America/Los_Angeles';
const api = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/dailyWeightHistory.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, {exports:api, Date});
test('rapid saves update one daily weight and preserve other metrics and prior days', () => {
  const prior = {savedAt:'2026-11-12T12:00:00-08:00',weight:'180',waist:'34'};
  let history = [prior];
  for(let i=0;i<20;i++) history=api.upsertDailyWeight(history,{savedAt:`2026-11-13T12:00:${String(i).padStart(2,'0')}-08:00`,weight:String(181+i),waist:'35'});
  assert.equal(history.length,2); assert.equal(history[1].weight,'200'); assert.equal(history[1].waist,'35'); assert.equal(history[0],prior);
});
test('legacy same-day duplicates retain non-weight data but only one weight', () => {
  const history=[{savedAt:'2026-11-13',weight:'180',waist:'34'},{savedAt:'2026-11-13T14:00:00-08:00',weight:'181',bodyFat:'20'}];
  const result=api.upsertDailyWeight(history,{savedAt:'2026-11-13T15:00:00-08:00',weight:'182'});
  assert.equal(result.filter(row=>row.weight).length,1); assert.equal(result[0].waist,'34'); assert.equal(result[1].bodyFat,'20'); assert.equal(history[0].weight,'180');
});
test('uses local days rather than UTC dates, and new days get a new entry', () => {
  let result=api.upsertDailyWeight([{savedAt:'2026-11-13T07:00:00Z',weight:'180'}],{savedAt:'2026-11-13T07:30:00Z',weight:'181'});
  assert.equal(result.length,1);
  result=api.upsertDailyWeight(result,{savedAt:'2026-11-13T08:30:00Z',weight:'182'});
  assert.equal(result.length,2);
});
