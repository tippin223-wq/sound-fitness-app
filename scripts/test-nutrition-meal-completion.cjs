const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();
function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const result={};cache.set(file,result);new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(result,name=>{const target=path.resolve(path.dirname(file),name);return name.endsWith('.json')?require(target):load(target+'.ts');});return result;}
const {withNutritionMealPlans}=load('lib/programs/nutritionMealPlans.ts'),{dietaryNutritionPrograms,legacyPlantCuisineNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts'),{programMeals}=load('lib/nutrition/programMeals.ts'),{findMealDish}=load('lib/nutrition/mealDishes.ts');
test('regular menus contain animal and plant proteins and preserve the earlier plant preview',()=>{
 for(const program of dietaryNutritionPrograms){assert.deepEqual(program.dietaryPreferences,['Omnivore']);const foods=new Set(program.activities.filter(a=>a.kind==='meal').flatMap(a=>programMeals(a).flatMap(m=>findMealDish(m.text).ingredientItems.map(i=>i.foodId))));for(const food of ['egg','chicken-breast','salmon','greek-yogurt'])assert.ok(foods.has(food),program.title+': '+food);}
 assert.ok(legacyPlantCuisineNutritionPrograms.every(p=>p.version===3));assert.ok(legacyPlantCuisineNutritionPrograms.every(p=>!p.activities.some(a=>/Chicken rice|Lemon salmon|Egg and black-bean|Greek yogurt with berries/.test(a.prescription))));
});
test('selected dietary adaptations remove conflicting animal proteins without altering original definitions',()=>{
 for(const restrictions of [['Vegan'],['Vegetarian'],['Pescatarian'],['Dairy-free'],['Halal'],['Kosher'],['Vegetarian','Dairy-free']]){
  const base=dietaryNutritionPrograms[0],before=JSON.stringify(base),adapted=withNutritionMealPlans(base,restrictions);
  const foods=new Set(adapted.activities.filter(a=>a.kind==='meal').flatMap(a=>programMeals(a).flatMap(m=>findMealDish(m.text).ingredientItems.map(i=>i.foodId))));
  if(restrictions.some(r=>['Vegan','Vegetarian','Pescatarian','Halal','Kosher'].includes(r)))assert.ok(!foods.has('chicken-breast'));
  if(restrictions.some(r=>['Vegan','Vegetarian','Halal','Kosher'].includes(r)))assert.ok(!foods.has('salmon'));
  if(restrictions.some(r=>['Vegan','Halal','Kosher'].includes(r)))assert.ok(!foods.has('egg'));
  if(restrictions.some(r=>['Vegan','Dairy-free','Halal','Kosher'].includes(r)))assert.ok(!foods.has('greek-yogurt'));
  assert.equal(JSON.stringify(base),before);
 }
});
test('incomplete editorial nutrition programs receive meals and hydration on every day',()=>{
 const base={...dietaryNutritionPrograms[0],id:'legacy-incomplete',weeks:2,activities:[{...dietaryNutritionPrograms[0].activities[0],id:'old-meal',prescription:'Breakfast: Old meal. Lunch: Old meal. Dinner: Old meal. Optional snack to meet your target: Old snack.',mealTimes:{Breakfast:'09:00'}}]};
 const completed=withNutritionMealPlans(base);assert.deepEqual(completed.activities.find(a=>a.id==='old-meal').mealTimes,{Breakfast:'09:00'});
 for(let week=1;week<=2;week++)for(let day=1;day<=7;day++){const rows=completed.activities.filter(a=>a.week===week&&a.day===day);assert.equal(rows.filter(a=>a.kind==='hydration').length,1);const meals=programMeals(rows.find(a=>a.kind==='meal'));assert.equal(meals.length,4);assert.ok(meals.every(m=>findMealDish(m.text)));}
 assert.equal(withNutritionMealPlans(completed),completed,'completion is idempotent');
});
test('custom nutrition plans have seven editable days and still round-trip through saved custom plans',()=>{
 const {createCustomProgram,parseCustomProgram}=load('lib/programs/customProgram.ts');const custom=createCustomProgram('custom-nutrition','Any',1,'Maintain','Nutrition');assert.equal(custom.activities.filter(a=>a.kind==='meal').length,7);assert.deepEqual(parseCustomProgram(JSON.stringify(custom)),custom);
 const strength=createCustomProgram('custom-strength','Full body',3,'Build Muscle','Strength');assert.equal(strength.activities.length,1);assert.deepEqual(strength.activities[0].exercises,[]);
});

test('all legacy catalog nutrition records resolve complete recipes for every program day',()=>{
 const {programCategory}=load('lib/programs/programTaxonomy.ts');
 const {legacyDietaryNutritionPrograms,legacyCuisineNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts');
 const catalogs=['catalog.v1.json','catalog.expansion.json','catalog.endurance.json','catalog.splits.json','catalog.athletic.json'].flatMap(file=>JSON.parse(fs.readFileSync('lib/programs/'+file)));
 const programs=[...catalogs,...legacyDietaryNutritionPrograms,...legacyCuisineNutritionPrograms].filter(p=>programCategory(p).domain==='Nutrition');assert.ok(programs.length>=148);
 for(const p of programs){const completed=withNutritionMealPlans(p);for(let week=1;week<=p.weeks;week++)for(let day=1;day<=7;day++){const meal=completed.activities.find(a=>a.kind==='meal'&&a.week===week&&a.day===day);assert.ok(meal,p.title);assert.ok(programMeals(meal).every(m=>findMealDish(m.text)),p.title);}}
});
test('compact diet labels normalize legacy lowercase labels and omit only implied labels',()=>{
 const {compactDietaryLabels}=load('lib/nutrition/dietaryLabels.ts');const index=['omnivore','vegetarian','vegan','pescatarian','Dairy-free','Gluten-free','Nut-free','Halal','Kosher'];const before=[...index];
 assert.deepEqual(compactDietaryLabels(index),['Omnivore','Vegan','Gluten-free','Nut-free','Halal','Kosher']);assert.deepEqual(index,before);
 assert.deepEqual(compactDietaryLabels(['vegetarian','pescatarian','Dairy-free']),['Vegetarian','Dairy-free']);assert.deepEqual(compactDietaryLabels(['omnivore','Mediterranean']),['Omnivore','Mediterranean']);
});

test('ingredient substitutions preserve the measured portion and honor dietary choices',()=>{
 const {ingredientSubstitutions,substituteIngredient}=load('lib/nutrition/ingredientSubstitutions.ts');
 const egg={id:'meal-egg',foodId:'egg',grams:100,label:'100 g hard-boiled egg'};
 assert.deepEqual(ingredientSubstitutions('egg',['Vegan']).map(f=>f.id),['tofu','edamame']);
 assert.ok(!ingredientSubstitutions('tofu',['Vegetarian']).some(f=>['chicken-breast','salmon'].includes(f.id)));
 assert.deepEqual(ingredientSubstitutions('greek-yogurt',['Dairy-free']).map(f=>f.id),['soy-yogurt']);
 const swapped=substituteIngredient(egg,'tofu');assert.equal(swapped.id,egg.id);assert.equal(swapped.grams,100);assert.equal(swapped.foodId,'tofu');assert.equal(egg.foodId,'egg');assert.equal(substituteIngredient(egg,'unknown'),egg);
 assert.deepEqual(ingredientSubstitutions('unknown'),[]);
});

test('meal routines reuse letters for matching meals, ignore dates and times, and distinguish changed portions',()=>{
 const {mealRoutineLabels}=load('lib/nutrition/mealRoutines.ts');const source=dietaryNutritionPrograms[0].activities.find(a=>a.kind==='meal');
 const make=(day,patch={})=>({...source,id:'meal-'+day,week:1,day,...patch});
 const program={...dietaryNutritionPrograms[0],weeks:1,activities:[make(1),make(2,{mealTimes:{Breakfast:'10:00'}}),make(3,{mealIngredients:{Breakfast:[{id:'custom',foodId:'tofu',grams:200,label:'Tofu'}]}}),make(4)]};
 assert.deepEqual(mealRoutineLabels(program),{1:'A',2:'A',3:'B',4:'A'});
 const distinct={...program,weeks:5,activities:Array.from({length:30},(_,i)=>make(i%7+1,{week:Math.floor(i/7)+1,prescription:`Breakfast: Unique meal ${i}. Lunch: Lunch. Dinner: Dinner.`}))};
 const labels=mealRoutineLabels(distinct);assert.equal(labels[26],'Z');assert.equal(labels[27],'AA');assert.equal(labels[30],'AD');
});

test('the routine browser groups repeated days once in first appearance order',()=>{
 const {mealRoutineGroups}=load('lib/nutrition/mealRoutines.ts');const source=dietaryNutritionPrograms[0].activities.find(a=>a.kind==='meal');
 const program={...dietaryNutritionPrograms[0],weeks:1,activities:[{...source,day:1},{...source,id:'second',day:2},{...source,id:'third',day:3,prescription:'Breakfast: New meal. Lunch: Lunch. Dinner: Dinner.'}]};
 assert.deepEqual(mealRoutineGroups(program),[{label:'A',days:[1,2]},{label:'B',days:[3]}]);
});

test('expanded menus keep every routine within four appearances for all supported durations and diets',()=>{
 const {mealRoutineGroups}=load('lib/nutrition/mealRoutines.ts');
 const {nutritionRoutineMeals,legacyFourRoutineNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts');
 for(let weeks=1;weeks<=52;weeks++)for(let cuisine=0;cuisine<3;cuisine++)for(const diet of [[],['Vegan'],['Vegetarian'],['Pescatarian'],['Dairy-free'],['Halal'],['Kosher']]){
  const counts=new Map();
  for(let day=1;day<=weeks*7;day++){const titles=nutritionRoutineMeals(day,weeks*7,cuisine,diet);assert.ok(titles.every(title=>findMealDish(title)));const key=JSON.stringify(titles);counts.set(key,(counts.get(key)||0)+1);}
  assert.ok([...counts.values()].every(count=>count<=4),`${weeks} weeks cuisine ${cuisine} ${diet}`);assert.ok(counts.size>=Math.ceil(weeks*7/4));
 }
 for(const base of dietaryNutritionPrograms)for(const diet of [[],['Vegan'],['Vegetarian'],['Pescatarian'],['Dairy-free']]){const groups=mealRoutineGroups(withNutritionMealPlans(base,diet));assert.ok(groups.every(group=>group.days.length<=4));}
 for(const previous of legacyFourRoutineNutritionPrograms){assert.equal(previous.version,5);assert.ok(mealRoutineGroups(previous).some(group=>group.days.length>4));assert.ok(mealRoutineGroups(withNutritionMealPlans(previous)).every(group=>group.days.length<=4));}
});

test('menu labels never combine omnivore with its alternative vegan adaptation',()=>{
 const {currentMenuDietLabels}=load('lib/nutrition/dietaryLabels.ts');assert.deepEqual(currentMenuDietLabels(['omnivore','vegetarian','vegan','pescatarian','Mediterranean']),['Omnivore']);assert.deepEqual(currentMenuDietLabels(['Omnivore'],['Vegan','Vegetarian','Dairy-free','Gluten-free']),['Vegan','Gluten-free']);
});

test('rebalancing extended programs preserves explicit member ingredient edits',()=>{
 const {mealRoutineGroups}=load('lib/nutrition/mealRoutines.ts');const base=dietaryNutritionPrograms[0];const extended={...base,weeks:16,activities:Array.from({length:16},(_,week)=>base.activities.filter(a=>a.week===1).map(a=>({...a,id:a.id+'-extended-'+week,week:week+1}))).flat()};assert.ok(mealRoutineGroups(extended).some(g=>g.days.length>4));const balanced=withNutritionMealPlans(extended,[],true);assert.ok(mealRoutineGroups(balanced).every(g=>g.days.length<=4));
 const first=extended.activities.find(a=>a.kind==='meal');const edited={...extended,activities:extended.activities.map(a=>a.id===first.id?{...a,mealIngredients:{Breakfast:[{id:'personal',foodId:'tofu',grams:75,label:'75 g tofu'}]}}:a)};assert.deepEqual(withNutritionMealPlans(edited,[],true).activities.find(a=>a.id===first.id).mealIngredients,edited.activities.find(a=>a.id===first.id).mealIngredients);
});

test('routine dish edits and additions update every matching occurrence only',()=>{
 const {mealRoutineGroups,replaceRoutineDish,addRoutineDish}=load('lib/nutrition/mealRoutines.ts');const base=dietaryNutritionPrograms[0],group=mealRoutineGroups(base)[0],other=mealRoutineGroups(base)[1];const next=replaceRoutineDish(base,group.days,0,'Greek yogurt with berries');
 for(const day of group.days){const activity=next.activities.find(a=>a.kind==='meal'&&(a.week-1)*7+a.day===day);assert.equal(findMealDish(programMeals(activity)[0].text).title,'Greek yogurt with berries');}
 for(const day of other.days)assert.deepEqual(next.activities.filter(a=>(a.week-1)*7+a.day===day),base.activities.filter(a=>(a.week-1)*7+a.day===day));
 const added=addRoutineDish(base,group.days,'Steamed edamame','Snack','16:30','test-added');for(const day of group.days){const activity=added.activities.find(a=>a.kind==='meal'&&(a.week-1)*7+a.day===day);assert.equal(activity.extraMeals.at(-1).dish,'Steamed edamame');assert.equal(activity.extraMeals.at(-1).time,'16:30');}assert.equal(new Set(added.activities.flatMap(a=>(a.extraMeals||[]).map(m=>m.id))).size,group.days.length);
});
test('new cuisine recipes offer real protein-focused meals and programs have unique covers',()=>{
 const dishes=require('../lib/nutrition/dishCatalog.json'),nutrition=load('lib/nutrition/mealNutrition.ts'),covers=require('../lib/programs/nutritionProgramCovers.json'),{programPhoto}=load('lib/programs/programPresentation.ts');
 const cuisines=['American','Mexican','Italian','French','North African','Indian','Middle Eastern','Caribbean'];for(const cuisine of cuisines){const recipes=dishes.filter(d=>d.cuisine===cuisine);assert.ok(recipes.length>=4);assert.ok(recipes.every(d=>nutrition.mealNutrition(d.ingredientItems).protein>=25));assert.equal(dietaryNutritionPrograms.filter(p=>p.title.startsWith(cuisine+' ')).length,3);}
 assert.equal(Object.keys(covers).length,40);assert.equal(new Set(Object.values(covers).map(v=>v.src)).size,40);assert.equal(new Set(Object.values(covers).map(v=>v.plant.src)).size,40);
 for(const [title,cover]of Object.entries(covers)){assert.deepEqual(programPhoto({title,category:'Nutrition',dietaryPreferences:['Vegan']}),cover.plant);assert.equal(programPhoto({title,category:'Nutrition',dietaryPreferences:['Omnivore']}).src,cover.src);}
 const {mealDishMatchesDiet}=load('lib/nutrition/mealDiet.ts');assert.ok(!mealDishMatchesDiet(findMealDish('Chicken rice and vegetable bowl'),['Vegan']));assert.ok(mealDishMatchesDiet(findMealDish('Ginger tofu rice bowl'),['Vegan']));
});

test('nutrition difficulty profiles measure real menus and scores respond to their inputs',()=>{
 const {buildNutritionDifficultyProfile}=load('lib/nutrition/nutritionDifficultyProfile.ts'),{nutritionDifficulty}=load('lib/nutrition/nutritionDifficulty.ts');const program=dietaryNutritionPrograms[0],profile=buildNutritionDifficultyProfile(program);
 assert.equal(profile.days,28);assert.equal(profile.routineCount,7);assert.ok(profile.maxDishRepeat>0);assert.ok(profile.activeMinutes>0);assert.ok(profile.saturatedFatPercent>0);
 const base={maintenance:2500,targetCalories:2500,targetCarbs:profile.carbPercent*2500/400,targetFat:profile.fatPercent*2500/900};
 const same=nutritionDifficulty(program.title,base,profile),below=nutritionDifficulty(program.title,{...base,targetCalories:2000},profile),above=nutritionDifficulty(program.title,{...base,targetCalories:3000},profile);
 const factor=(result,key)=>result.factors.find(f=>f.key===key);assert.equal(factor(same,'calories').score,1);assert.equal(factor(below,'calories').score,factor(above,'calories').score);assert.ok(factor(below,'calories').score>1);
 assert.equal(factor(same,'macros').score,1);assert.ok(factor(nutritionDifficulty(program.title,{...base,targetCarbs:25},profile),'macros').score>1);
 assert.ok(factor(nutritionDifficulty(program.title,{...base,saturatedFatLimitGrams:5},profile),'saturated').score>factor(same,'saturated').score);
 assert.ok(factor(nutritionDifficulty(program.title,base,{...profile,activeMinutes:90}),'prep').score>factor(same,'prep').score);
 assert.ok(factor(nutritionDifficulty(program.title,base,{...profile,flavorCount:1,maxDishRepeat:28}),'variety').score>factor(same,'variety').score);
 const missing=nutritionDifficulty(program.title,{},profile);assert.equal(factor(missing,'calories').score,null);assert.equal(factor(missing,'macros').score,null);assert.ok(missing.provisional);assert.ok(missing.score>=1&&missing.score<=10);
});


test('core nutrition programs consolidate directions and portion changes persist without changing recipes',()=>{
 const {coreNutritionCatalog,setNutritionDirection}=load('lib/nutrition/nutritionProgramDirection.ts');
 const {workoutChangesBetween,applyWorkoutChanges,parseWorkoutChanges}=load('lib/programs/workoutSlots.ts');
 const {mealNutrition,mealIngredientRows}=load('lib/nutrition/mealNutrition.ts');
 const core=coreNutritionCatalog(dietaryNutritionPrograms);assert.equal(core.length,11);assert.equal(new Set(core.map(p=>p.title)).size,11);
 const base=withNutritionMealPlans(core[0]),before=JSON.stringify(base);
 const calories=p=>p.activities.filter(a=>a.kind==='meal').reduce((sum,a)=>sum+programMeals(a).reduce((n,m)=>n+mealNutrition(mealIngredientRows(a,m.index,findMealDish(m.text))).calories,0),0);
 const loss=setNutritionDirection(base,'Fat Loss'),gain=setNutritionDirection(loss,'Muscle Gain'),reset=setNutritionDirection(gain,'Sustainable Eating');
 assert.ok(Math.abs(calories(loss)/calories(base)-.9)<.0001);assert.ok(Math.abs(calories(gain)/calories(base)-1.1)<.0001);assert.ok(Math.abs(calories(reset)/calories(base)-1)<.0001);
 assert.equal(JSON.stringify(base),before);assert.deepEqual(loss.activities.map(a=>a.prescription),base.activities.map(a=>a.prescription));
 const saved=applyWorkoutChanges(base,parseWorkoutChanges(JSON.stringify(workoutChangesBetween(base,gain))));assert.equal(saved.nutritionDirection,'Muscle Gain');assert.deepEqual(saved.activities,gain.activities);
 assert.deepEqual(coreNutritionCatalog(core),core,'catalog consolidation is idempotent');
});


test('protein variety includes beef, seafood, dairy, shakes and distinct cooked egg preparations',()=>{
 const {mealDishes,mealDishSearchText}=load('lib/nutrition/mealDishes.ts'),{mealDishMatchesDiet}=load('lib/nutrition/mealDiet.ts'),{mealNutrition}=load('lib/nutrition/mealNutrition.ts');
 const recipes=['beef-black-bean-chili','ginger-beef-rice-bowl','tuna-white-bean-potato-salad','tomato-cod-potato-plate','turkey-pinto-breakfast-hash','shrimp-cucumber-lime-cups','egg-spinach-potato-plate','cottage-cheese-berry-bowl','banana-yogurt-protein-shake','berry-yogurt-protein-shake','chocolate-banana-protein-shake','spinach-tomato-omelet','soft-scrambled-eggs','eggs-over-easy','crisp-potato-hash-browns'].map(id=>mealDishes.find(d=>d.id===id));
 assert.ok(recipes.every(Boolean));assert.equal(new Set(recipes.map(d=>d.image.src)).size,15);
 for(const dish of recipes){assert.ok(mealNutrition(dish.ingredientItems).calories>0);assert.ok(dish.instructions.length>=3);for(const row of dish.ingredientItems){if(['beef-ground','turkey-ground'].includes(row.foodId))assert.equal(mealDishMatchesDiet(dish,['Pescatarian']),false);if(['milk','cottage-cheese','greek-yogurt'].includes(row.foodId))assert.equal(mealDishMatchesDiet(dish,['Dairy-free']),false);if(['egg','egg-raw','beef-ground','turkey-ground','tuna','cod','shrimp','milk','cottage-cheese','greek-yogurt'].includes(row.foodId))assert.equal(mealDishMatchesDiet(dish,['Vegan']),false);}}
 const shakes=recipes.filter(d=>d.foodCategory==='Shake');assert.equal(shakes.length,3);for(const shake of shakes){assert.ok(shake.mealTypes.includes('Snack'));assert.ok(mealNutrition(shake.ingredientItems).protein>=25);}
 assert.ok(recipes.find(d=>d.id==='eggs-over-easy').instructions.some(step=>step.includes('pasteurized')));
 assert.ok(mealDishSearchText(recipes.find(d=>d.id==='spinach-tomato-omelet')).includes('eggs'));assert.ok(mealDishSearchText(recipes.find(d=>d.id==='tomato-cod-potato-plate')).includes('fish'));
});

test('all five portion levels scale from the core menu and survive saving',()=>{
 const {eatingDirections,setNutritionDirection,nutritionMenuCalories}=load('lib/nutrition/nutritionProgramDirection.ts');
 const {workoutChangesBetween,applyWorkoutChanges,parseWorkoutChanges}=load('lib/programs/workoutSlots.ts');
 const base=withNutritionMealPlans(dietaryNutritionPrograms[0]);
 const calories=nutritionMenuCalories(base);
 assert.ok(calories>0);
 assert.equal(eatingDirections.length,5);
 let plan=base;
 for(const [index,goal] of eatingDirections.entries()){
  const next=setNutritionDirection(plan,goal);
  plan=applyWorkoutChanges(base,parseWorkoutChanges(JSON.stringify(workoutChangesBetween(base,next))));
  assert.equal(plan.nutritionDirection,goal);
  assert.ok(Math.abs(nutritionMenuCalories(plan)/calories-(.9+index*.05))<.0001,goal);
 }
});

test('nutrition category choices match the plan dial and keep their selected portions',()=>{
 const {domainCategories,nutritionDirection,categoryDescriptions}=load('lib/programs/programTaxonomy.ts');
 const {eatingDirections}=load('lib/nutrition/portionLevels.ts');
 assert.deepEqual(domainCategories.Nutrition,eatingDirections);
 for(const label of eatingDirections){
  assert.equal(nutritionDirection(label),label);
  assert.ok(categoryDescriptions[label]);
 }
 assert.equal(nutritionDirection('Weight Maintenance'),'Sustainable Eating');
});

test('protein plans use measured main meals, rotate dishes and respect restrictions',()=>{
 const {highProteinPrograms}=load('lib/programs/highProteinPrograms.ts');
 const {mealNutrition}=load('lib/nutrition/mealNutrition.ts');
 const {mealDishMatchesDiet}=load('lib/nutrition/mealDiet.ts');
 assert.deepEqual(highProteinPrograms.map(p=>p.weeks),[4,6,8]);
 for(const source of highProteinPrograms)for(const diet of [[],['Vegan'],['Vegetarian','Dairy-free'],['Gluten-free','Nut-free'],['Pescatarian'],['Halal'],['Kosher']]){
  const plan=withNutritionMealPlans(source,diet);
  const days=plan.activities.filter(a=>a.kind==='meal');
  assert.equal(days.length,plan.weeks*7);
  const routines=new Map();
  for(const activity of days){
   const slots=programMeals(activity);
   assert.equal(slots.length,4);
   assert.equal(new Set(slots.map(s=>s.text)).size,4);
   for(const slot of slots){
    const recipe=findMealDish(slot.text);
    assert.ok(mealDishMatchesDiet(recipe,plan.dietaryPreferences),recipe.title);
    assert.ok(mealNutrition(recipe.ingredientItems).protein>=(slot.index===3?15:25),recipe.title);
   }
   routines.set(activity.prescription,(routines.get(activity.prescription)||0)+1);
  }
  assert.ok(Math.max(...routines.values())<=4,plan.title+' '+diet);
 }
});
test('day and week protein include portion changes and handle incomplete data independently',()=>{
 const {highProteinPrograms}=load('lib/programs/highProteinPrograms.ts');
 const {nutritionMenuTotals,setNutritionDirection}=load('lib/nutrition/nutritionProgramDirection.ts');
 const {mealNutrition}=load('lib/nutrition/mealNutrition.ts');
 const plan=structuredClone(highProteinPrograms[0]);
 const daily=Array.from({length:7},(_,i)=>nutritionMenuTotals(plan,i+1));
 const week=nutritionMenuTotals(plan,undefined,1);
 assert.ok(Math.abs(week.protein-daily.reduce((s,d)=>s+d.protein,0))<.001);
 assert.ok(Math.abs(nutritionMenuTotals(setNutritionDirection(plan,'Gentle Gain'),1).protein/daily[0].protein-1.05)<.0001);
 const a=plan.activities.find(a=>a.kind==='meal');
 const recipe=findMealDish(programMeals(a)[0].text);
 const values=mealNutrition(recipe.ingredientItems);
 a.mealIngredients={Breakfast:[{id:'a',foodId:'custom-example',grams:100,label:'Sample',foodReference:{name:'Sample',dataset:'Custom',per100g:{...values,protein:null}}}]};
 assert.equal(nutritionMenuTotals(plan,1).protein,null);
 assert.equal(nutritionMenuTotals(plan,1).calories,daily[0].calories);
 assert.equal(nutritionMenuTotals(plan,undefined,1).protein,null);
 assert.deepEqual(nutritionMenuTotals(plan,2),daily[1]);
});

test('weekly protein compares scheduled grams to seven daily targets and skips unknowns',()=>{
 const {weeklyProteinComparison}=load('lib/nutrition/nutritionProgramDirection.ts');
 assert.equal(weeklyProteinComparison(665,'100'),'≈ 35 g below goal');
 assert.equal(weeklyProteinComparison(741.7,'100'),'≈ 42 g above goal');
 assert.equal(weeklyProteinComparison(700,'100'),'At goal');
 assert.equal(weeklyProteinComparison(699.8,'100'),'At goal');
 assert.equal(weeklyProteinComparison(null,'100'),null);
 for(const target of [undefined,'','0','-3','unknown'])assert.equal(weeklyProteinComparison(700,target),null);
});
test('Quick Prep rotates seven sweet snacks each week and keeps breakfast distinct',()=>{
 const plan=load('lib/programs/highProteinPrograms.ts').highProteinPrograms[0];
 for(let week=1;week<=plan.weeks;week++){
  const snacks=plan.activities.filter(a=>a.kind==='meal'&&a.week===week).map(a=>{
   const meals=programMeals(a);
   const snack=findMealDish(meals[3].text);
   assert.notEqual(meals[0].text,meals[3].text);
   assert.ok(snack.prep.activeMinutes<=5);
   assert.match(snack.title,/chocolate|berry|strawberry|apple|banana|orange/i);
   return snack.id;
  });
  assert.equal(new Set(snacks).size,7);
 }
});
