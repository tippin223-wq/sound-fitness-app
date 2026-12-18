const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(name){
 const api={};
 const source=fs.readFileSync('lib/nutrition/'+name+'.ts','utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});
 new Function('exports','require',compiled.outputText)(api,path=>path.endsWith('.json')?require('../lib/nutrition/'+path.slice(2)):load(path.slice(2)));
 return api;
}
const {planMealTotals,mealLogCounts}=load('planMealTotals');
const start='2026-12-28';
const day={week:1,day:1,kind:'meal',prescription:'Breakfast: Eggs. Lunch: Salad. Dinner: Rice. Optional snack to meet your target: Berries.'};
test('counts scheduled portions and extra snacks across weeks, excluding hydration',()=>{
 const menu=[day,{...day,kind:'hydration'},{...day,week:2,extraMeals:[{type:'Snack',dish:'Yogurt'}]}];
 assert.deepEqual(planMealTotals(menu,start,[],start),{min:4,max:5,weekly:"4–5",total:9,completed:0,missed:0,remaining:9});
 const logs=[{date:start,kind:'Lunch'},{date:start,kind:'Lunch'},{date:start,kind:'Other'},{date:'2027-01-04',kind:'Snack'},{date:'2027-01-04',kind:'Snack'},{date:'2027-01-05',kind:'Breakfast'}];
 assert.equal(planMealTotals(menu,start,logs,start).remaining,6);
});
test('a partial menu has only the meals actually listed',()=>{
 const menu=[{...day,prescription:'Dinner: Soup.'}];
 assert.equal(planMealTotals(menu,start,[{date:start,kind:'Dinner'}],start).remaining,0);
});

test('overlapping menus share a single log without double credit',()=>{
 const logs=mealLogCounts([{date:start,kind:'Dinner'}]);
 assert.equal(planMealTotals([day],start,logs,start).remaining,3);
 assert.equal(planMealTotals([day],start,logs,start).remaining,4);
});

test('daily average includes empty days and follows the current program week',()=>{
 const {weeklyNutrition}=load('planMealTotals');
 const menu=[day,{...day,kind:'hydration'},{...day,week:2,prescription:'Breakfast: Eggs.'}];
 assert.equal(weeklyNutrition([{activities:menu,start,weeks:2}],'2027-01-03').dailyMeals,4/7);
 assert.equal(weeklyNutrition([{activities:menu,start,weeks:2}],'2027-01-04').dailyMeals,1/7);
});

test('only unlogged meals before today are missed',()=>{
 const menu=[day,{...day,day:2},{...day,day:3}];
 const totals=planMealTotals(menu,start,[{date:start,kind:'Lunch'},{date:'2026-12-29',kind:'Dinner'}],'2026-12-29');
 assert.deepEqual(totals,{min:12,max:12,weekly:'12',total:12,completed:2,missed:3,remaining:7});
});

test('weekly calories combine active weeks and honor saved portions and extra meals',()=>{
 const {weeklyNutrition}=load('planMealTotals');
 const food=load('mealNutrition').mealFoods[0];
 const dish=load('mealDishes').mealDishes[0];
 const breakfast={...day,prescription:'Breakfast: '+dish.title+'.'};
 const menu={activities:[breakfast,{...breakfast,week:2,extraMeals:[{id:'extra',dish:'Custom'}],mealIngredients:{Breakfast:[{foodId:food.id,grams:50}],extra:[{foodId:food.id,grams:75}]}}],weeks:2,start};
 const original=load('mealNutrition').mealNutrition(dish.ingredientItems).calories;
 const totals=weeklyNutrition([menu,{...menu,start:'2027-01-04'}],'2027-01-04');
 assert.equal(totals.dailyMeals,3/7);
 assert.equal(totals.calories,food.per100g.calories*1.25+original);
 assert.deepEqual(weeklyNutrition([{activities:[day],start,weeks:1}],start),{dailyMeals:4/7,calories:null});
 assert.deepEqual(weeklyNutrition([menu,null],start),{dailyMeals:null,calories:null});
});
