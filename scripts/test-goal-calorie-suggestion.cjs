const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("lib/planning/goalCalorieSuggestion.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:exportsObject});
const suggest=exportsObject.goalCalorieSuggestion;
const baseline={weightLb:180,goalWeightLb:170,heightCm:180,age:30,gender:"Male",days:90,directions:["Lose Fat"]};
test("suggestions respond to weight and goal pacing without uncapped deficits",()=>{
 const normal=suggest(baseline);
 const urgent=suggest({...baseline,goalWeightLb:100,days:10});
 assert.ok(normal.calories>0);
 assert.ok(urgent.capped);
 assert.ok(urgent.adjustment>=-500);
 assert.ok(suggest({...baseline,days:180}).calories>=normal.calories);
 assert.ok(suggest({...baseline,weightLb:210}).maintenance>normal.maintenance);
});
test("unknown profiles and minors have no calculated suggestion; general health does not invent weight loss",()=>{
 assert.equal(suggest({...baseline,age:16}),null);
 assert.equal(suggest({...baseline,heightCm:null}),null);
 assert.equal(suggest({...baseline,gender:""}),null);
 const health=suggest({...baseline,directions:["General Health"]});
 assert.ok(Math.abs(health.calories-health.maintenance)<=50);
});
