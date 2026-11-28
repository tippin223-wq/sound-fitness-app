const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function loadHandler(file,name,context){
 const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let declaration;
 function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name)declaration=node.getText(ast);ts.forEachChild(node,visit);}visit(ast);assert.ok(declaration);
 const code=ts.transpileModule(`const ${declaration};return ${name};`,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
 return new Function(...Object.keys(context),code)(...Object.values(context));
}
const windowStub={matchMedia:()=>({matches:false})};
test('rapid catalogue arrow clicks advance from the requested page while animation is still on the old page',()=>{
 const positions=[],labels=[],pending={current:null},rail={clientWidth:100,scrollLeft:0,scrollTo:value=>positions.push(value.left)};
 const move=loadHandler('components/dashboard/SharedProgramCatalog.tsx','goToProgramPage',{programRail:{current:rail},requestedProgramPage:pending,programPageCount:6,programPageTimer:{current:null},setProgramPage:value=>labels.push(value),window:windowStub,clearTimeout:()=>{}});
 move(1);move(1);move(1);move(-1);move(1);
 assert.deepEqual(labels,[1,2,3,2,3]);assert.deepEqual(positions,[100,200,300,200,300]);
 pending.current=null;rail.scrollLeft=400;move(1);assert.equal(labels.at(-1),5);move(1);assert.equal(labels.at(-1),5);
});
test('rapid workout-day arrows continue across weeks without waiting for the old day to settle',()=>{
 const days=[1,3,5,8,10,12],requestedDay={current:null},indices=[],weeks=[],positions=[];
 const move=loadHandler('components/dashboard/ProgramWorkoutReview.tsx','goDay',{days,dayIndex:0,requestedDay,scrollTimer:{current:null},setDayIndex:value=>indices.push(value),setWeek:value=>weeks.push(value),dayRail:{current:{clientWidth:100,scrollTo:value=>positions.push(value.left)}},window:windowStub,clearTimeout:()=>{}});
 move(1);move(1);move(1);move(1);move(-1);
 assert.deepEqual(indices,[1,2,3,4,3]);assert.deepEqual(weeks,[1,1,2,2,2]);assert.deepEqual(positions,[100,200,300,400,300]);
});

test('week changes land directly on the target week with one animation rather than traversing intervening days',()=>{
 const program={activities:[1,3,5,8,10,12,15].map((day,index)=>({kind:'workout',week:Math.floor((day-1)/7)+1,day:(day-1)%7+1,id:String(index)}))};
 const scrolls=[],animations=[],indices=[],weeks=[],requestedDay={current:null};
 const pages=Array.from({length:7},(_,index)=>({animate:(frames,options)=>{animations.push({index,frames,options});return {cancel:()=>{}};}}));
 const choose=loadHandler('components/dashboard/ProgramWorkoutReview.tsx','chooseWeek',{program,setProgressOpen:()=>{},setWeek:value=>weeks.push(value),setDayIndex:value=>indices.push(value),requestedDay,dayIndex:0,scrollTimer:{current:null},weekTransition:{current:null},dayRail:{current:{clientWidth:100,children:pages,scrollTo:value=>scrolls.push(value)}},window:windowStub,clearTimeout:()=>{}});
 choose(2);choose(3);
 assert.deepEqual(indices,[3,6]);assert.deepEqual(scrolls,[{left:300,behavior:'instant'},{left:600,behavior:'instant'}]);assert.deepEqual(animations.map(item=>item.index),[3,6]);assert.ok(animations.every(item=>item.options.duration===240));
});
