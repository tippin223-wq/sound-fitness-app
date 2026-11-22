const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const dates={localDate:d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`},m={exports:{}};
new Function('require','exports','module',ts.transpileModule(fs.readFileSync('lib/planning/goalTimelineDates.ts','utf8'),{compilerOptions:{module:1}}).outputText)(()=>dates,m.exports,m);
const {timelineMonthDays,timelineDateAfter,timelineMonthAfter}=m.exports;
test('calendar fills complete weeks with adjacent dates across year boundaries',()=>{const days=timelineMonthDays(new Date(2027,0,1));assert.equal(days.length%7,0);assert.equal(dates.localDate(days[0]),'2026-12-27');assert.equal(days.at(-1).getDay(),6);assert.equal(days.filter(d=>d.getMonth()===0).length,31);});
test('two-week and program dates cross months; month checkpoints clamp to valid days',()=>{assert.equal(timelineDateAfter('2026-11-20',14),'2026-12-04');assert.equal(timelineDateAfter('2026-12-20',6*7),'2027-01-31');assert.equal(timelineMonthAfter('2028-01-31',1),'2028-02-29');assert.equal(timelineMonthAfter('2027-01-31',1),'2027-02-28');});
