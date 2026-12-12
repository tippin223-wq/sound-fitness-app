const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const source=fs.readFileSync('app/dashboard/sessions/page.tsx','utf8'),ast=ts.createSourceFile('sessions.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let declaration;function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)==='handleTrainingJourneyPointerDown')declaration=node.getText(ast);ts.forEachChild(node,visit);}visit(ast);assert.ok(declaration);
function fixture(interactive){
 const start={current:{x:0,y:0}},moved={current:true},wheel={current:false},calls={focus:0,capture:0};
 class Element{closest(){return interactive?{}:null;}}
 const code=ts.transpileModule(`const ${declaration};return handleTrainingJourneyPointerDown;`,{compilerOptions:{module:1,target:9}}).outputText;
 const handler=new Function('trainingJourneyPointerStartRef','trainingJourneyPointerMovedRef','trainingJourneyWheelCaptureRef','Element',code)(start,moved,wheel,Element);
 handler({pointerType:'mouse',button:0,pointerId:1,clientX:20,clientY:30,target:new Element(),currentTarget:{focus(){calls.focus++;},setPointerCapture(){calls.capture++;}}});return {start,moved,wheel,calls};
}
test('hero navigation links and controls retain native clicks without orbit pointer capture',()=>{const result=fixture(true);assert.equal(result.calls.capture,0);assert.equal(result.calls.focus,0);assert.equal(result.start.current,null);assert.equal(result.moved.current,false);});
test('dragging the background still activates orbit navigation',()=>{const result=fixture(false);assert.equal(result.calls.capture,1);assert.equal(result.calls.focus,1);assert.deepEqual(result.start.current,{x:20,y:30});});
