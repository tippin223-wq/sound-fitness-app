const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const api={};cache.set(file,api);new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(api,name=>{if(!name.startsWith('.')&&!name.startsWith('@/'))return require(name);const target=name.startsWith('@/')?path.resolve(name.slice(2)):path.resolve(path.dirname(file),name);return name.endsWith('.json')?require(target):load(target+'.ts');});return api;}
const catalog=load('lib/nutrition/foodCatalog.server.ts'),{foodPortionNutrients,foodAsIngredient,validFoodSnapshot}=load('lib/nutrition/foodCatalog.ts'),{ingredientNutrition}=load('lib/nutrition/mealNutrition.ts');
test('USDA catalog indexes complete source releases and ordinary foods without health filtering',()=>{
 const result=catalog.searchIndexedFoods('');assert.equal(result.totalIndexed,13649);assert.deepEqual(result.sources,{FNDDS:5432,Foundation:424,'SR Legacy':7793});
 for(const q of ['pancakes','hamburger','pizza','ice cream','french fries','omelette','eggs']){const hits=catalog.searchIndexedFoods(q);assert.ok(hits.total>0,q);assert.ok(hits.foods.every(f=>f.id.startsWith('usda:')&&f.url.startsWith('https://fdc.nal.usda.gov/')));}
 const a=catalog.searchIndexedFoods('','FNDDS',1),b=catalog.searchIndexedFoods('','FNDDS',2);assert.equal(a.total,5432);assert.ok(!a.foods.some(f=>b.foods.some(other=>other.id===f.id)));
});
test('food portion snapshots preserve values, provenance and unknown nutrients through plan persistence',()=>{
 const food=catalog.searchIndexedFoods('pancakes').foods.find(f=>f.per100g.calories!==null),before=JSON.stringify(food);assert.ok(food.portions.some(p=>p.grams>0));
 const row=foodAsIngredient(food,150),nutrition=ingredientNutrition(row);assert.ok(validFoodSnapshot(row.foodReference));assert.equal(nutrition.calories,food.per100g.calories*1.5);assert.equal(JSON.stringify(food),before);
 const {dietaryNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts'),{workoutChangesBetween,parseWorkoutChanges,applyWorkoutChanges}=load('lib/programs/workoutSlots.ts');
 const base=dietaryNutritionPrograms[0],entry=base.activities.find(a=>a.kind==='meal'),id='tracked-food';const modified={...base,activities:base.activities.map(a=>a.id===entry.id?{...a,extraMeals:[{id,type:'Breakfast',time:'08:15',dish:food.name}],mealIngredients:{...a.mealIngredients,[id]:[row]}}:a)};
 const restored=applyWorkoutChanges(base,parseWorkoutChanges(JSON.stringify(workoutChangesBetween(base,modified))));assert.deepEqual(restored.activities.find(a=>a.id===entry.id).mealIngredients[id],[row]);
 const unknown={...food,per100g:{...food.per100g,protein:null}};assert.equal(foodPortionNutrients(unknown,200).protein,null);assert.equal(ingredientNutrition(foodAsIngredient(unknown,200)).protein,null);
 assert.throws(()=>foodAsIngredient(food,0));assert.throws(()=>foodAsIngredient(food,NaN));assert.equal(validFoodSnapshot({...row.foodReference,per100g:{...row.foodReference.per100g,calories:NaN}}),false);
});
test('public food search API validates sources, searches and exposes absent branded configuration honestly',async()=>{
 const {GET}=load('app/api/foods/route.ts');const response=await GET(new Request('http://localhost/api/foods?q=pancakes'));const data=await response.json();assert.equal(response.status,200);assert.ok(data.total>0);assert.equal(data.foods.length,6);
 const invalid=await GET(new Request('http://localhost/api/foods?source=unknown'));assert.equal(invalid.status,400);
 const missing=await GET(new Request('http://localhost/api/foods?id=usda:missing'));assert.equal(missing.status,404);
 const fdc=process.env.FDC_API_KEY,usda=process.env.USDA_API_KEY;delete process.env.FDC_API_KEY;delete process.env.USDA_API_KEY;try{const branded=await GET(new Request('http://localhost/api/foods?source=Branded&q=cereal'));assert.equal(branded.status,503);assert.equal((await branded.json()).configurationRequired,true);}finally{if(fdc!==undefined)process.env.FDC_API_KEY=fdc;if(usda!==undefined)process.env.USDA_API_KEY=usda;}
});


test('branded adapter preserves label data and handles upstream rate limits without invented nutrients',async()=>{
 const {GET}=load('app/api/foods/route.ts'),originalFetch=global.fetch,key=process.env.FDC_API_KEY;process.env.FDC_API_KEY='test-only-not-a-secret';
 try{
  global.fetch=async()=>new Response(JSON.stringify({totalHits:1,foods:[{fdcId:999999,description:'Example cereal',brandOwner:'Example brand',gtinUpc:'0012345678905',servingSize:30,servingSizeUnit:'g',foodNutrients:[{nutrientId:1008,value:400},{nutrientId:1003,value:8}]}]}),{status:200,headers:{'Content-Type':'application/json'}});
  const response=await GET(new Request('http://localhost/api/foods?source=Branded&q=cereal')),data=await response.json(),food=data.foods[0];assert.equal(food.source,'Branded');assert.equal(food.barcode,'0012345678905');assert.equal(food.per100g.carbs,null);assert.equal(foodPortionNutrients(food,30).calories,120);assert.ok(food.portions.some(p=>p.grams===30));
  global.fetch=async()=>new Response('',{status:429});const limited=await GET(new Request('http://localhost/api/foods?source=Branded&q=cereal'));assert.equal(limited.status,502);assert.deepEqual((await limited.json()).foods,[]);
 }finally{global.fetch=originalFetch;if(key===undefined)delete process.env.FDC_API_KEY;else process.env.FDC_API_KEY=key;}
});
