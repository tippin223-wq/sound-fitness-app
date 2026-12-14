const fs=require('fs'),path=require('path'),ts=require('typescript'),cache=new Map();
function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const api={};cache.set(file,api);new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)(api,name=>{const target=path.resolve(path.dirname(file),name);return name.endsWith('.json')?require(target):load(target+'.ts');});return api;}
const {dietaryNutritionPrograms}=load('lib/programs/dietaryNutritionPrograms.ts'),{withNutritionMealPlans}=load('lib/programs/nutritionMealPlans.ts'),{buildNutritionDifficultyProfile}=load('lib/nutrition/nutritionDifficultyProfile.ts');
const generalNames=['Training Fuel','Nutrition Maintenance','Nutrition for Fat Loss','Nutrition for Muscle Gain'];
const originals=['v1','expansion','endurance','splits','athletic'].flatMap(name=>require('../lib/programs/catalog.'+name+'.json'));
const programs=[...dietaryNutritionPrograms,...generalNames.map(title=>originals.find(p=>p.title===title)).filter(Boolean),...load('lib/programs/highProteinPrograms.ts').highProteinPrograms];
const profiles=Object.fromEntries(programs.map(program=>[program.title,buildNutritionDifficultyProfile(withNutritionMealPlans(program))]));
fs.writeFileSync('lib/nutrition/nutritionDifficultyProfiles.json',JSON.stringify(profiles,null,2)+'\n');
console.log(`${Object.keys(profiles).length} nutrition programs assessed from their actual recipe rotations`);
