const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const api={};
new Function('exports',ts.transpileModule(fs.readFileSync('lib/programs/catalogPages.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(api);
const programs=Array.from({length:11},(_,index)=>({program_id:String(index),title:`Program ${index}`}));
test('recommended pages lead, keep recommendation rank and never repeat in browsing',()=>{
 const pages=api.buildProgramPages(programs,['5','3','8','1','7'],2);
 assert.deepEqual(pages.slice(0,2).map(page=>[page.kind,page.programs.map(p=>p.program_id)]),[['recommended',['5','3']],['recommended',['8','1']]]);
 const all=pages.flatMap(page=>page.programs.map(p=>p.program_id));
 assert.equal(all.length,11);assert.equal(new Set(all).size,11);
 assert.deepEqual(pages.slice(2).flatMap(page=>page.programs.map(p=>p.program_id)),['0','2','4','6','7','9','10']);
});
test('partial recommendation pages remain separate and filtered-out candidates stay absent',()=>{
 const pages=api.buildProgramPages(programs.slice(0,4),['2','missing','2'],2);
 assert.deepEqual(pages.map(page=>[page.kind,page.programs.map(p=>p.program_id)]),[['recommended',['2']],['browse',['0','1']],['browse',['3']]]);
});
test('without goal matches the original order is retained, with duplicate identities removed',()=>{
 const pages=api.buildProgramPages([programs[0],programs[1],programs[0]],[],2);
 assert.deepEqual(pages.map(page=>[page.kind,page.programs.map(p=>p.program_id)]),[['browse',['0','1']]]);
 assert.deepEqual(api.buildProgramPages([],['0'],2),[]);
});
