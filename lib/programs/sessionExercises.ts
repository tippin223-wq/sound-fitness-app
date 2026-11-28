import type {ProgramActivity} from './types';
export type SessionExercise=NonNullable<ProgramActivity['exercises']>[number];
export type AddedSessionExercise=SessionExercise & {id:string;libraryId:string};
export type SessionExerciseEdit={removed:number[];added:AddedSessionExercise[];order?:string[]};
export type SessionExerciseEdits=Record<string,SessionExerciseEdit>;
export function parseSessionExercises(value:unknown):SessionExerciseEdits {
 if(typeof value!=='string'||value.length>150000)return {};
 try{const parsed=JSON.parse(value);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};const result:SessionExerciseEdits={};
 for(const [id,raw] of Object.entries(parsed).slice(0,500)){
  if(id.length>250||!raw||typeof raw!=='object')continue;
  const entry=raw as SessionExerciseEdit;if(!Array.isArray(entry.removed)||!Array.isArray(entry.added))continue;
  const order=Array.isArray(entry.order)?[...new Set(entry.order.filter(key=>typeof key==='string'&&key.length<=100))].slice(0,120):undefined;
  result[id]={...(order?{order}:{}),removed:[...new Set(entry.removed.filter(index=>Number.isInteger(index)&&index>=0&&index<100))],added:entry.added.filter(e=>e&&typeof e.id==='string'&&e.id.length<=100&&typeof e.libraryId==='string'&&e.libraryId.length<=200&&typeof e.name==='string'&&e.name.length<=200&&Number.isInteger(e.sets)&&e.sets>=1&&e.sets<=10&&typeof e.reps==='string'&&e.reps.length<=60&&Number.isFinite(e.restSeconds)&&e.restSeconds>=0&&e.restSeconds<=600).slice(0,20)};
 }return result;}catch{return {};}
}
export function sessionExerciseRows(original:SessionExercise[],edit?:SessionExerciseEdit){
 const rows=[...original.flatMap((exercise,index)=>edit?.removed.includes(index)?[]:[{key:`original-${index}`,exercise,originalIndex:index,addedId:null as string|null}]),...(edit?.added||[]).map(exercise=>({key:exercise.id,exercise,originalIndex:null as number|null,addedId:exercise.id}))];
 return edit?.order ? rows.sort((a,b)=>{const ai=edit.order!.indexOf(a.key),bi=edit.order!.indexOf(b.key);return (ai<0?999:ai)-(bi<0?999:bi);}) : rows;
}
export function validSessionExercises(value:unknown){
 if(value===undefined||value==='')return true;
 if(typeof value!=='string'||value.length>150000)return false;
 try{const raw=JSON.parse(value);if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>500)return false;
 const normalized=parseSessionExercises(value);
 return Object.entries(raw).every(([id,entry])=>{
  const clean=normalized[id],data=entry as SessionExerciseEdit;
  return clean&&data&&(data.order===undefined||(Array.isArray(data.order)&&clean.order?.length===data.order.length))&&Object.keys(data).every(key=>['removed','added','order'].includes(key))&&Array.isArray(data.removed)&&Array.isArray(data.added)&&clean.removed.length===data.removed.length&&clean.added.length===data.added.length&&new Set(clean.added.map(e=>e.id)).size===clean.added.length&&clean.added.every(e=>e.id.length>0&&e.libraryId.length>0&&e.name.trim().length>0);
 });}catch{return false;}
}
