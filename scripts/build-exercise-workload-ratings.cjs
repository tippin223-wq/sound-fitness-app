const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file);const mod={exports:{}};cache.set(file,mod.exports);new Function('require','exports','module',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:7}}).outputText)(name=>name.startsWith('@/')?load(name.slice(2)+'.ts'):name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),mod.exports,mod);return mod.exports;}
const {exerciseLibrary}=load('lib/training/exerciseLibrary.ts'),cards=load('lib/training/coreMovementPatternCards.ts'),{rateExerciseWorkload}=load('lib/training/exerciseWorkloadModel.ts');
const entries=new Map();const normalize=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
const definitions=cards.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS;
for(const exercise of exerciseLibrary){const def=definitions.find(def=>[def.name,...def.aliases].some(alias=>normalize(alias)===normalize(exercise.name)));entries.set(exercise.id,rateExerciseWorkload({...exercise,pattern:def?.id||exercise.pattern}));}
for(const def of definitions){entries.set(def.id,rateExerciseWorkload({id:def.id,name:def.name,pattern:def.id,muscles:def.muscles}));for(const variation of cards.getCoreMovementPatternSemanticVariations(def.id))entries.set(variation.id,rateExerciseWorkload({id:variation.id,name:variation.name,pattern:def.id,muscles:def.muscles}));}
const unmapped=[...entries.values()].filter(entry=>!entry.contributions.length);
const snapshot={modelVersion:1,updated:'2026-11-26',policy:'Editorial estimates, not measured muscle activation. Fractions are allocation weights, not interchangeable direct hypertrophy sets.',sources:['https://pubmed.ncbi.nlm.nih.gov/28151780/','https://pubmed.ncbi.nlm.nih.gov/31356511/','https://pubmed.ncbi.nlm.nih.gov/35162922/'],exercises:[...entries.values()]};
fs.writeFileSync('lib/training/exerciseWorkloadRatings.json',JSON.stringify(snapshot,null,2)+'\n');
console.log(JSON.stringify({rated:entries.size,unmapped:unmapped.map(item=>({id:item.exerciseId,name:item.name,pattern:item.pattern}))},null,2));
