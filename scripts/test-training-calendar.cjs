const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const api={};cache.set(file,api);new Function('require','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9,esModuleInterop:true}}).outputText)(name=>name.endsWith('.json')?require(path.resolve(path.dirname(file),name)):name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),api);return api;}
const {calendarPeriod,trainingEvents}=load('lib/planning/trainingCalendar.ts');
test('local calendar periods cover week boundaries and leap years',()=>{
 assert.deepEqual(calendarPeriod('2026-01-01',false),['2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03']);
 assert.equal(calendarPeriod('2024-02-21',true).at(-1),'2024-02-29');
});
test('multiple plans and meals coexist, including custom times, saved exceptions and recurring slots',()=>{
 const day={date:'2026-12-14',assignments:[{id:'a',templateTitle:'Legs',time:'11:00'}]};
 const base={status:'active',id:'a',weekStartDate:day.date,days:[day]};
 const changed={...base,id:'b',programDays:[{...day,date:'2026-12-23'}]};
 const nutrition={...base,id:'c',settings:{programType:'Nutrition'}};
 const menu=[{week:1,day:1,kind:'meal',mealTimes:{Breakfast:'07:30'},prescription:'Breakfast: Oats. Lunch: Rice.'}];
 const result=trainingEvents([{plan:base,weeks:2},{plan:changed,weeks:2},{plan:nutrition,menu,weeks:1},{plan:{...base,status:'archived'},weeks:5}]);
 assert.deepEqual(result.map(x=>[x.planId,x.date,x.time]),[
  ['c','2026-12-14','07:30'],['a','2026-12-14','11:00'],['b','2026-12-14','11:00'],['c','2026-12-14','12:00'],['a','2026-12-21','11:00'],['b','2026-12-23','11:00']
 ]);
});

test('weekly hero counts every booking and divides scheduled meals by seven calendar days',()=>{
 const {weeklyBookings}=load('lib/planning/trainingCalendar.ts');
 const events=[
  ...Array.from({length:17},()=>({date:'2026-12-13',type:'Nutrition'})),
  ...['Strength','Strength','Strength','Cardio','Cardio','Recovery'].map(type=>({type,date:'2026-12-19'})),
  {type:'Cardio',date:'2026-12-12'},{type:'Nutrition',date:'2026-12-20'}
 ];
 const {counts,mealsPerDay}=weeklyBookings(events,'2026-12-13');
 assert.equal(counts.get('Strength'),3);
 assert.equal(counts.get('Cardio'),2);
 assert.equal(counts.get('Recovery'),1);
 assert.equal(mealsPerDay,17/7);
 assert.equal(weeklyBookings([], '2026-12-13').mealsPerDay,0);
});
