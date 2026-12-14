const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const path=require('node:path'),cache=new Map();
function load(name,base=path.resolve('lib/programs')){
 const file=path.resolve(base,name);
 if(file.endsWith('.json'))return require(file);
 if(cache.has(file))return cache.get(file);
 const api={};cache.set(file,api);
 const js=ts.transpileModule(fs.readFileSync(file+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
 new Function('require','exports',js)(id=>load(id,path.dirname(file)),api);
 return api;
}
const {filterCatalog}=load('filterCatalog');
const programs=[{title:'Long strength',weeks:12,sessionsPerWeek:4,status:'review'},{title:'Short strength',weeks:4,sessionsPerWeek:2,status:'published'},{title:'Nutrition',weeks:8,sessionsPerWeek:0,status:'review'},{title:'Unknown frequency',weeks:8,status:'review'}];
const defaults={duration:'all',frequency:'all',search:'',sort:'name'};
test('combines duration, frequency and name without changing source',()=>{const before=JSON.stringify(programs);assert.deepEqual(filterCatalog(programs,{...defaults,duration:'short',frequency:'2',search:' STRENGTH '}).map(p=>p.title),['Short strength']);assert.equal(JSON.stringify(programs),before);assert.equal(filterCatalog(programs,{...defaults,frequency:'0'}).length,4);assert.equal(filterCatalog(programs,{...defaults,frequency:'4+'}).length,4);});
test('supports duration boundaries, empty results and goal matching',()=>{assert.equal(filterCatalog(programs,{...defaults,duration:'medium'}).length,2);assert.equal(filterCatalog(programs,{...defaults,duration:'long'}).length,1);assert.equal(filterCatalog(programs,{...defaults,duration:'extended'}).length,0);assert.equal(filterCatalog(programs,{...defaults,duration:'goal'},42).length,3);assert.equal(filterCatalog(programs,{...defaults,duration:'goal'}).length,0);});
test('sorts by duration, frequency or distance to goal with deterministic name ties',()=>{assert.equal(filterCatalog(programs,{...defaults,sort:'shortest'})[0].weeks,4);assert.equal(filterCatalog(programs,{...defaults,sort:'longest'})[0].weeks,12);assert.equal(filterCatalog(programs,{...defaults,sort:'fewest'})[0].title,'Nutrition');assert.equal(filterCatalog(programs,{...defaults,sort:'closest'},56)[0].weeks,8);});

test('editorial review status does not restrict catalog choices',()=>{assert.equal(filterCatalog(programs,defaults).length,programs.length);});

const preferences=load('programPreferences');
test('duration and difficulty rank by proximity without excluding nonmatches',()=>{const data=[{title:'Exact',weeks:8,difficulty:5,sessionsPerWeek:3,status:'review'},{title:'Near',weeks:10,difficulty:5,sessionsPerWeek:3,status:'review'},{title:'Hard',weeks:8,difficulty:8,sessionsPerWeek:4,status:'review'},{title:'Far',weeks:16,difficulty:9,sessionsPerWeek:3,status:'review'}];const before=JSON.stringify(data);assert.deepEqual(filterCatalog(data,{...defaults,sort:'preferences',weeks:'8',difficulty:'5'}).map(p=>p.title),['Exact','Near','Hard','Far']);assert.equal(filterCatalog(data,{...defaults,sort:'preferences',weeks:'1',difficulty:'10'}).length,4);assert.deepEqual(filterCatalog(data,{...defaults,sort:'preferences',weeks:'any',difficulty:'8'}).map(p=>p.title),['Hard','Far','Exact','Near']);assert.equal(filterCatalog(data,{...defaults,sort:'preferences',weeks:'8',difficulty:'5',frequency:'3'}).length,4);assert.equal(JSON.stringify(data),before);assert.equal(preferences.programPreferenceDistance(data[0],'any',''),0);});
test('recommendations choose an available duration near the goal timeline without rewriting candidates',()=>{const data=[{title:'Short',weeks:8,difficulty:4},{title:'Long',weeks:12,difficulty:7}];const before=JSON.stringify(data);assert.deepEqual(preferences.recommendProgramPreferences(data,61,'Beginner',['Build Muscle']),{weeks:8,difficulty:4});assert.deepEqual(preferences.recommendProgramPreferences(data,84,'Advanced',['Strength']),{weeks:12,difficulty:7});assert.equal(JSON.stringify(data),before);assert.ok(preferences.recommendProgramPreferences([],undefined,undefined,[]).weeks>=1);});

test('duration recommendations cap at sixteen while longer programs remain browsable',()=>{const data=[{title:'Sixteen',weeks:16,difficulty:5,status:'review'},{title:'Twenty',weeks:20,difficulty:5,status:'review'}];assert.equal(preferences.recommendProgramPreferences(data,180,'Intermediate',['Build Muscle']).weeks,16);assert.equal(filterCatalog(data,{...defaults,sort:'preferences',weeks:'16'}).length,2);assert.equal(preferences.recommendProgramPreferences([],365,undefined,[]).weeks,16);});

test('weekly sessions prioritize the closest schedule without changing the available count',()=>{const data=[{title:'Two',weeks:8,difficulty:5,sessionsPerWeek:2,status:'review'},{title:'Three',weeks:8,difficulty:5,sessionsPerWeek:3,status:'review'},{title:'Six',weeks:8,difficulty:5,sessionsPerWeek:6,status:'review'}];assert.deepEqual(filterCatalog(data,{...defaults,sort:'preferences',frequency:'3'}).map(p=>p.title),['Three','Two','Six']);assert.deepEqual(filterCatalog(data,{...defaults,sort:'preferences',frequency:'7'}).map(p=>p.title),['Six','Three','Two']);for(let days=1;days<=7;days++)assert.equal(filterCatalog(data,{...defaults,sort:'preferences',frequency:String(days)}).length,3);assert.equal(filterCatalog(data,{...defaults,sort:'preferences',frequency:'all'}).length,3);});

test('nutrition recommendations select a whole difficulty step while retaining precise menu scores',()=>{
 const menu={title:'High-Protein Plant Kitchen',category:'nutrition',weeks:6,nutritionDifficultyScore:5.6};
 assert.deepEqual(preferences.recommendProgramPreferences([menu],42,'Intermediate',[]),{weeks:6,difficulty:6});
 assert.equal(menu.nutritionDifficultyScore,5.6);
 assert.equal(preferences.programPreferenceDistance(menu,'6','any'),0);
});
