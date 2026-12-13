const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();
function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const result={};cache.set(file,result);new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(result,name=>{const target=path.resolve(path.dirname(file),name);return name.endsWith('.json')?require(target):load(target+'.ts');});return result;}
const {dietaryNutritionPrograms:programs}=load('lib/programs/dietaryNutritionPrograms.ts');
const taxonomy=load('lib/programs/programTaxonomy.ts');
const {coreNutritionCatalog,eatingDirections}=load('lib/nutrition/nutritionProgramDirection.ts');
test('each restriction has eleven cuisine programs in every calorie direction',()=>{
 assert.equal(programs.length,33);assert.equal(new Set(programs.map(p=>p.id)).size,33);
 for(const restriction of ['Vegetarian','Vegan','Pescatarian','Gluten-free','Dairy-free','Nut-free','Halal','Kosher'])for(const direction of eatingDirections){
  const matches=coreNutritionCatalog(programs).filter(p=>p.supportedDietaryPreferences.includes(restriction)&&taxonomy.matchesProgramCategory(p,'Nutrition',[direction]));assert.equal(matches.length,11,`${restriction}/${direction}`);assert.equal(new Set(matches.map(p=>p.weeks)).size,3);assert.ok(matches.every(p=>taxonomy.matchesProgramDetails(p,{dietary:restriction})));
 }
});
test('programs have real rotating daily meals, hydration, and weekly reviews with stable budgets',()=>{
 const allIds=new Set();
 for(const program of programs){
  assert.equal(program.sessionsPerWeek,0);assert.equal(program.status,'review');assert.ok(program.sources.every(url=>url.startsWith('https://')));
  for(let week=1;week<=program.weeks;week++)for(let day=1;day<=7;day++){
   const activities=program.activities.filter(a=>a.week===week&&a.day===day),meal=activities.find(a=>a.kind==='meal');assert.ok(meal);for(const label of ['Breakfast:','Lunch:','Dinner:'])assert.ok(meal.prescription.includes(label));assert.equal(activities.filter(a=>a.kind==='hydration').length,1);assert.equal(activities.filter(a=>a.kind==='review').length,day===7?1:0);
  }
  assert.ok(new Set(program.activities.filter(a=>a.kind==='meal').map(a=>a.prescription)).size>=3);
  assert.equal(program.activities.reduce((n,a)=>n+a.points,0),program.totalLevels*100);assert.equal(program.rewards.length,program.totalLevels);
  for(const activity of program.activities){assert.ok(!allIds.has(activity.id));allIds.add(activity.id);assert.ok(activity.signal.action&&activity.signal.evidence);}
 }
});
test('restriction-specific ingredient checks are included and recipes are not represented as certification',()=>{
 for(const program of programs){assert.match(program.nutritionPolicy,/not a verified allergen-free kitchen or certified religious product/);if(program.supportedDietaryPreferences.includes('Nut-free'))assert.match(program.nutritionPolicy,/cross-contact/);if(program.supportedDietaryPreferences.includes('Halal'))assert.match(program.nutritionPolicy,/halal-certified meat/);if(program.supportedDietaryPreferences.includes('Kosher'))assert.match(program.nutritionPolicy,/Keep meat and dairy preparation separate/);if(program.supportedDietaryPreferences.includes('Vegan'))assert.match(program.nutritionPolicy,/vitamin B12/);}
});

test('cuisine titles have matching meals and preserve saved version-one previews',()=>{
 const {legacyDietaryNutritionPrograms:legacy}=load('lib/programs/dietaryNutritionPrograms.ts');
 assert.ok(legacy.every(p=>p.version===1&&p.title.includes(' — ')));
 assert.equal(new Set(programs.map(p=>p.title.toLowerCase())).size,programs.length,'every program needs a unique title');
 assert.ok(programs.every(p=>/^(Mediterranean|East Asian|Latin American|American|Mexican|Italian|French|North African|Indian|Middle Eastern|Caribbean) /.test(p.title)));
 assert.ok(programs.every(p=>p.version===7));
 for(const program of programs){const meal=program.activities.filter(a=>a.kind==='meal').map(a=>a.prescription).join(' ');assert.ok(meal.includes('Breakfast:')&&meal.includes('Dinner:'));}
});

test('restriction choices reuse the same cuisine programs rather than creating copies',()=>{
 for(const category of ['Fat Loss','Sustainable Eating','Muscle Gain']){
 const choices=programs.filter(p=>p.category===category);assert.equal(choices.length,11);
 assert.equal(new Set(choices.map(p=>p.title.split(category)[0].trim())).size,11);
 assert.ok(choices.every(p=>p.supportedDietaryPreferences.length===8));
 }
 const {legacyCuisineNutritionPrograms:legacy}=load('lib/programs/dietaryNutritionPrograms.ts');assert.equal(legacy.length,72);assert.ok(legacy.every(p=>p.version===2));
});

test('meal times and hydration edits survive plan change serialization without changing other days',()=>{
 const {workoutChangesBetween,parseWorkoutChanges,applyWorkoutChanges}=load('lib/programs/workoutSlots.ts');
 const original=programs[0],meal=original.activities.find(a=>a.kind==='meal'),water=original.activities.find(a=>a.kind==='hydration');
 const modified={...original,activities:original.activities.map(a=>a.id===meal.id?{...a,mealTimes:{Breakfast:'09:30'},extraMeals:[{id:'extra-snack',type:'Snack',time:'16:30',dish:'Fruit and yogurt'}],prescription:a.prescription.replace('Breakfast:','Breakfast: Edited')}:a.id===water.id?{...a,hydrationOunces:70}:a)};
 const restored=applyWorkoutChanges(original,parseWorkoutChanges(JSON.stringify(workoutChangesBetween(original,modified))));
 assert.equal(restored.activities.find(a=>a.id===meal.id).mealTimes.Breakfast,'09:30');
 assert.equal(restored.activities.find(a=>a.id===water.id).hydrationOunces,70);
 assert.deepEqual(restored.activities.find(a=>a.id===meal.id).extraMeals,[{id:'extra-snack',type:'Snack',time:'16:30',dish:'Fruit and yogurt'}]);
 assert.equal(restored.sessionsPerWeek,0);
 assert.deepEqual(restored.activities.filter(a=>a.day===2),original.activities.filter(a=>a.day===2));
});
