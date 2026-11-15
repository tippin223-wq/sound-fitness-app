const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const result = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("lib/planning/goalRealism.ts", "utf8"), {compilerOptions:{module: ts.ModuleKind.CommonJS}}).outputText, {exports: result});
const {goalRealism} = result;
test("10 lb in 90 days is moderate and shortening the timeline increases difficulty", () => {
  const baseline = {currentWeightLb:180,targetWeightLb:170,days:90};
  assert.equal(goalRealism(baseline).score,5);
  assert.equal(goalRealism({...baseline,days:14}).score,10);
  assert.ok(goalRealism({...baseline,days:180}).score < 5);
});
test("recomposition remains demanding even with no net scale change", () => {
  const baseline = {currentWeightLb:180,targetWeightLb:180,days:90};
  assert.equal(goalRealism(baseline).score,1);
  assert.ok(goalRealism({...baseline,muscleGainLb:5,fatLossLb:5}).score > 5);
});
test("unanswered or invalid timelines never receive a rating", () => {
  assert.equal(goalRealism({currentWeightLb:null,targetWeightLb:170,days:90}),null);
  assert.equal(goalRealism({currentWeightLb:180,targetWeightLb:170,days:0}),null);
  assert.equal(goalRealism({currentWeightLb:180,targetWeightLb:170,days:-1}),null);
});

test("three pounds over 61 days is easy and recomposition does not double-count difficulty",()=>{
 assert.equal(goalRealism({currentWeightLb:180,targetWeightLb:177,days:61,fatLossLb:3}).score,3);
 assert.equal(goalRealism({currentWeightLb:180,targetWeightLb:177,days:61,muscleGainLb:2,fatLossLb:5}).score,5);
});
