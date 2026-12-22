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
test('daily calorie totals use visible prescribed portions, including extras, and round only once',()=>{
 const {plannedDayCalories}=load('lib/planning/trainingCalendar.ts');
 const food=load('lib/nutrition/mealNutrition.ts').mealFoods[0];
 const portion=grams=>[{foodId:food.id,grams}];
 const plan={id:'n',status:'active',weekStartDate:'2026-01-07',settings:{programType:'Nutrition'}};
 const menu=[{week:1,day:1,kind:'meal',prescription:'Breakfast: Custom.',extraMeals:[{id:'extra',dish:'Extra',type:'Snack',time:'14:00'}],mealIngredients:{Breakfast:portion(51),extra:portion(74)}}];
 const events=trainingEvents([{plan,weeks:1,menu},{plan:{...plan,id:'second'},weeks:1,menu}]);
 const kcal=food.per100g.calories;
 assert.equal(plannedDayCalories(events),Math.round(kcal*2.5));
 assert.equal(plannedDayCalories(events.filter(e=>e.planId==='n')),Math.round(kcal*1.25));
 assert.equal(plannedDayCalories([...events,{type:'Nutrition',calories:null}]),null);
 assert.equal(plannedDayCalories([{type:'Strength'}]),undefined);
});
