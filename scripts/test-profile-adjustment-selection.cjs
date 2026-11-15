const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('components/profile/ProfileExperience.tsx','utf8');
const start=source.indexOf('function TrainingAdjustmentChoices('),end=source.indexOf('\nfunction CardioMethodPicker',start);
const jsx=(type,props)=>({type,props});const api={};
const Card=()=>null;
vm.runInNewContext(ts.transpileModule('export '+source.slice(start,end),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports:api,require:()=>({jsx,jsxs:jsx}),useState:()=>[undefined,()=>{}],ProfileSelectionRail:()=>null,CompactSelectableCard:Card,SelectorIcon:()=>null,toggleArrayValue:(items,value)=>items.includes(value)?items.filter(item=>item!==value):[...items,value]});
const walk=node=>node&&typeof node==='object'?[node,...[node.props?.children].flat(Infinity).flatMap(walk)]:[];
for(const kind of ['movements','adjustments'])test(kind+': None clears choices and any choice clears None',()=>{
 let selected=['Existing selection'];
 const render=()=>walk(api.TrainingAdjustmentChoices({kind,selected,onChange:value=>{selected=Array.from(value);}}));
 let nodes=render();nodes.find(node=>node.type==='input'&&node.props.type==='checkbox').props.onChange({target:{checked:true}});
 assert.deepEqual(selected,['None']);
 nodes=render();nodes.find(node=>node.type===Card).props.onClick();
 assert.equal(selected.includes('None'),false);assert.equal(selected.length,1);
 nodes=render();nodes.find(node=>node.type==='input').props.onChange({target:{checked:true}});
 nodes=render();nodes.find(node=>node.type==='input').props.onChange({target:{checked:false}});
 assert.deepEqual(selected,[]);
});
