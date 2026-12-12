const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
function load(file){const api={};new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(api,name=>require(path.resolve(path.dirname(file),name)));return api;}
const {mealDishes,findMealDish}=load('lib/nutrition/mealDishes.ts');
const {programMeals}=load('lib/nutrition/programMeals.ts');
const {dietaryNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts');
test('every dish in every current rotation has a complete exact recipe',()=>{
 const seen=new Set();
 for(const program of dietaryNutritionPrograms)for(const activity of program.activities.filter(a=>a.kind==='meal'))for(const meal of programMeals(activity)){
 const dish=findMealDish(meal.text);assert.ok(dish,meal.text);seen.add(dish.id);
 assert.ok(dish.mealTypes.length);assert.ok(dish.mealTypes.every(type=>['Breakfast','Lunch','Dinner','Snack'].includes(type)));assert.ok(dish.instructionBasis);assert.ok(dish.description);assert.ok(dish.ingredients.length);assert.ok(dish.instructions.length>=2);assert.equal(dish.servings,1);
 assert.ok(dish.ingredients.every(item=>/\d|Water for steaming/.test(item)),dish.title);
 assert.equal(dish.image.kind,'ai-generated');assert.ok(dish.image.credit);assert.match(dish.portionNote,/not automatically scaled/);
 }
 assert.ok(seen.size>=38);assert.equal(mealDishes.length,135);
 assert.equal(new Set(mealDishes.map(dish=>dish.image.src  )).size,mealDishes.length);
});
test('edited and unknown dishes never inherit a merely similar photo or recipe',()=>{
 assert.equal(findMealDish('Chicken and rice'),undefined);
 assert.equal(findMealDish('Cinnamon oats with berries and peanut butter'),undefined);
 assert.ok(findMealDish('Cinnamon oats with berries (use ingredients and preparation verified for vegan).'));
 const activity=dietaryNutritionPrograms[0].activities.find(a=>a.kind==='meal');
 const extra={...activity,extraMeals:[{id:'my-meal',type:'Snack',time:'16:00',dish:'My custom sandwich'}]};
 assert.equal(programMeals(extra).at(-1).text,'My custom sandwich');assert.equal(findMealDish(programMeals(extra).at(-1).text),undefined);
});
test('each recipe image exists locally and is delivered as an optimized WebP',()=>{
 for(const dish of mealDishes){const file=path.join('public',dish.image.src);assert.ok(fs.existsSync(file),dish.image.src);const bytes=fs.readFileSync(file);assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<800000,dish.id);}
});
