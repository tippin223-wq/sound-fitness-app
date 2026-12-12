import {validExerciseSets,exerciseSetSummary} from "../training/exerciseSets";
import {validExerciseIntervals,intervalSummary} from "../training/exerciseIntervals";
import type {ProgramActivity} from './types';
export type SessionExercise=NonNullable<ProgramActivity['exercises']>[number];
export type AddedSessionExercise=SessionExercise & {id:string;libraryId:string};
export type ExerciseDetails=Partial<Pick<SessionExercise,'exerciseType'|'semanticModifierIds'|'exerciseChoice'|'sets'|'reps'|'restSeconds'|'rpe'|'distance'|'distanceUnit'|'pace'|'targetZone'|'tempo'|'modifier'|'intervals'|'setTargets'>>;
export type SessionExerciseEdit={removed:number[];added:AddedSessionExercise[];order?:string[];details?:Record<string,ExerciseDetails>};
export function validExerciseDetails(value:unknown):value is ExerciseDetails {
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([key,v])=>{
  if(key==='exerciseType')return ['strength','cardio','mobility','recovery'].includes(String(v));
  if(key==='semanticModifierIds')return Array.isArray(v)&&v.length<=30&&v.every(id=>typeof id==='string'&&id.length<=100);
  if(key==='exerciseChoice')return Boolean(v&&typeof v==='object'&&['libraryId','variationId','variationName'].every(field=>typeof (v as Record<string,unknown>)[field]==='string'&&String((v as Record<string,unknown>)[field]).length<=200));
  if(key==='setTargets')return Array.isArray(v)&&v.length===0||validExerciseSets(v);
  if(key==='intervals')return Array.isArray(v)&&v.length===0||validExerciseIntervals(v);
  if(key==='sets')return Number.isInteger(v)&&Number(v)>=1&&Number(v)<=10;
  if(key==='reps')return typeof v==='string'&&v.trim().length>0&&v.length<=60;
  if(key==='restSeconds')return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=600;
  if(key==='rpe')return typeof v==='number'&&Number.isFinite(v)&&v>=1&&v<=10;
  if(key==='targetZone')return Number.isInteger(v)&&Number(v)>=1&&Number(v)<=5;
  if(key==='distance')return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=20000000;
  if(key==='distanceUnit')return ['mi','km','m'].includes(String(v));
  if(key==='pace')return ['Continuous','Intervals','Progressive','Recovery','Variable','Continuous · steady','Recovery · easy','Variable / hills'].includes(String(v));
  if(key==='tempo')return typeof v==='string'&&v.length<=100;
  if(key==='modifier')return typeof v==='string'&&v.length<=1000;
  return false;
 });
}
export type SessionExerciseEdits=Record<string,SessionExerciseEdit>;
export function exerciseDetailSummary(exercise:SessionExercise){
 return [exercise.tempo?`Tempo: ${exercise.tempo}`:null,exercise.setTargets?.length?`Sets: ${exerciseSetSummary(exercise.setTargets)}`:null,exercise.intervals?.length?`Intervals: ${intervalSummary(exercise.intervals)}`:null,exercise.rpe!==undefined?`RPE ${exercise.rpe}/10`:null,exercise.distance!==undefined?`Distance: ${exercise.distance} ${exercise.distanceUnit||'mi'}`:null,exercise.pace?`Pace: ${exercise.pace}`:null,exercise.targetZone?`Target Zone ${exercise.targetZone}`:null,exercise.modifier?`Variation: ${exercise.modifier}`:null].filter(Boolean).join(' · ');
}
export function parseSessionExercises(value:unknown):SessionExerciseEdits {
 if(typeof value!=='string'||value.length>150000)return {};
 try{const parsed=JSON.parse(value);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};const result:SessionExerciseEdits={};
 for(const [id,raw] of Object.entries(parsed).slice(0,500)){
  if(id.length>250||!raw||typeof raw!=='object')continue;
  const entry=raw as SessionExerciseEdit;if(!Array.isArray(entry.removed)||!Array.isArray(entry.added))continue;
  const order=Array.isArray(entry.order)?[...new Set(entry.order.filter(key=>typeof key==='string'&&key.length<=100))].slice(0,120):undefined;
  const details=entry.details&&typeof entry.details==='object'&&!Array.isArray(entry.details)?Object.fromEntries(Object.entries(entry.details).filter(([key,value])=>key.length>0&&key.length<=100&&validExerciseDetails(value)).slice(0,120)):undefined;
  result[id]={...(details?{details}:{}),...(order?{order}:{}),removed:[...new Set(entry.removed.filter(index=>Number.isInteger(index)&&index>=0&&index<100))],added:entry.added.filter(e=>e&&typeof e.id==='string'&&e.id.length<=100&&typeof e.libraryId==='string'&&e.libraryId.length<=200&&typeof e.name==='string'&&e.name.length<=200&&Number.isInteger(e.sets)&&e.sets>=1&&e.sets<=10&&typeof e.reps==='string'&&e.reps.length<=60&&Number.isFinite(e.restSeconds)&&e.restSeconds>=0&&e.restSeconds<=600).slice(0,20)};
 }return result;}catch{return {};}
}
export function sessionExerciseRows(original:SessionExercise[],edit?:SessionExerciseEdit){
 const rows=[...original.flatMap((exercise,index)=>edit?.removed.includes(index)?[]:[{key:`original-${index}`,exercise,originalIndex:index,addedId:null as string|null}]),...(edit?.added||[]).map(exercise=>({key:exercise.id,exercise,originalIndex:null as number|null,addedId:exercise.id}))];
 for(const row of rows){if(edit?.details?.[row.key])row.exercise={...row.exercise,...edit.details[row.key]};if(row.exercise.exerciseChoice)row.exercise={...row.exercise,name:row.exercise.exerciseChoice.variationName};if(row.exercise.setTargets?.length)row.exercise={...row.exercise,sets:row.exercise.setTargets.filter(item=>item.kind!=='rest').length,restSeconds:0};if(row.exercise.intervals?.length)row.exercise={...row.exercise,sets:row.exercise.intervals.filter(item=>item.kind!=='rest').length,restSeconds:0};}
 return edit?.order ? rows.sort((a,b)=>{const ai=edit.order!.indexOf(a.key),bi=edit.order!.indexOf(b.key);return (ai<0?999:ai)-(bi<0?999:bi);}) : rows;
}
export function validSessionExercises(value:unknown){
 if(value===undefined||value==='')return true;
 if(typeof value!=='string'||value.length>150000)return false;
 try{const raw=JSON.parse(value);if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>500)return false;
 const normalized=parseSessionExercises(value);
 return Object.entries(raw).every(([id,entry])=>{
  const clean=normalized[id],data=entry as SessionExerciseEdit;
  return clean&&data&&(data.details===undefined||(data.details&&typeof data.details==='object'&&!Array.isArray(data.details)&&Object.keys(data.details).length<=120&&Object.keys(data.details).length===Object.keys(clean.details||{}).length))&&(data.order===undefined||(Array.isArray(data.order)&&clean.order?.length===data.order.length))&&Object.keys(data).every(key=>['removed','added','order','details'].includes(key))&&Array.isArray(data.removed)&&Array.isArray(data.added)&&clean.removed.length===data.removed.length&&clean.added.length===data.added.length&&new Set(clean.added.map(e=>e.id)).size===clean.added.length&&clean.added.every(e=>e.id.length>0&&e.libraryId.length>0&&e.name.trim().length>0);
 });}catch{return false;}
}
