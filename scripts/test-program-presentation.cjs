const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(file){
 const api={};
 const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}});
 const local=require('node:module').createRequire(require('node:path').resolve(file));
 new Function('exports','require',source.outputText)(api,name=>name.endsWith('.json')?local(name):load(local.resolve(name+'.ts')));
 return api;
}
const api=load('lib/programs/programPresentation.ts');
test('flexibility previews use gentle intensity and stretching artwork',()=>{
 const program={title:'Upper-Body Flexibility',category:'Flexibility'};
 assert.equal(api.programIntensity(program),2);
 assert.match(api.programPhoto(program).src,/training-movement-break/);
});
test('photos follow specific program activity rather than the category',()=>{
 assert.equal(api.programPhoto({title:'Stationary Bike Aerobic Base',category:'Conditioning'}).src,'/news/cycling.jpg');
 assert.equal(api.programPhoto({title:'Swimming Aerobic Base'}).src,'/news/swimming.jpg');
 assert.equal(api.programPhoto({title:'Rowing Pacing Practice'}).src,'/programs/rowing-machines.jpg');
 assert.match(api.programPhoto({title:'Cycling Off-Bike Strength'}).src,/strength-support/);
 assert.match(api.programPhoto({title:'Dumbbell Muscle Builder'}).src,/training-progression/);
 for(const program of [...JSON.parse(fs.readFileSync('lib/programs/catalog.v1.json')), ...JSON.parse(fs.readFileSync('lib/programs/catalog.expansion.json'))])assert.ok(fs.existsSync('public'+api.programPhoto(program).src),program.title);
});
test('difficulty estimates are bounded, explicit scores respected and gentle plans easier',()=>{
 assert.equal(api.programDifficulty({title:'Anything',difficulty:8}),8);
 assert.ok(api.programDifficulty({title:'Gentle Recovery',category:'Recovery',sessionsPerWeek:2})<api.programDifficulty({title:'Barbell PR Preparation',category:'Strength',sessionsPerWeek:4}));
 for(const program of JSON.parse(fs.readFileSync('lib/programs/catalog.expansion.json'))){const score=api.programDifficulty(program);assert.ok(Number.isInteger(score)&&score>=1&&score<=10);}
});
test('duration descriptions express the actual difference in weeks or days',()=>{
 assert.equal(api.programTimelineNote(6,14),'4 weeks longer than your goal');
 assert.equal(api.programTimelineNote(4,42),'2 weeks shorter than your goal');
 assert.equal(api.programTimelineNote(6,42),'Matches your goal timeline');
 assert.equal(api.programTimelineNote(6,40),'2 days longer than your goal');
 assert.equal(api.programTimelineNote(6),'');
});

test('timeline comparisons explicitly name weeks and direction',()=>{assert.equal(api.programTimelineOffset(8,14),'≈6 weeks longer than goal');assert.equal(api.programTimelineOffset(4,42),'≈2 weeks shorter than goal');assert.equal(api.programTimelineOffset(6,42),'Matches goal timeline');assert.equal(api.programTimelineOffset(6), '');});

test('partial weeks round to whole-week comparisons',()=>{assert.equal(api.programTimelineOffset(8,61),'≈1 week shorter than goal');assert.equal(api.programTimelineOffset(12,61),'≈3 weeks longer than goal');assert.equal(api.programTimelineOffset(8,58),'Same length as goal');});
