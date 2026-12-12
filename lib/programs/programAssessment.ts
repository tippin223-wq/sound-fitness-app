import {sessionWorkload} from "./sessionDuration";
import {exerciseWorkload} from '../training/exerciseWorkload';
import type {ProgramExerciseChoice} from './exerciseChoices';
import {sessionPreparation} from '../training/sessionPreparation';
import {sessionExerciseRows,type SessionExerciseEdits} from './sessionExercises';
import type {SharedProgram} from './types';
import {programDifficulty,programIntensity} from './programPresentation';
import {programFilterMetadata} from './programTaxonomy';
export function programWorkload(program:SharedProgram,edits:SessionExerciseEdits={}){
 const days=new Map<string,{seconds:number;sets:number}>();
 let weightedRpe=0,ratedSets=0;
 for(const activity of (program.activities||[]).filter(activity=>activity.kind==='workout')){
  const workload=sessionWorkload(activity,edits,program.id);if(!workload)continue;
  const {sets,seconds}=workload;
  const key=`${activity.week}:${activity.day}`,day=days.get(key)||{seconds:0,sets:0};
  day.seconds+=seconds;day.sets+=sets;days.set(key,day);
  const rpe=program.trainingPhases?.find(phase=>activity.week>=phase.startWeek&&activity.week<=phase.endWeek)?.rpe??programIntensity(program);
  if(rpe!==null){weightedRpe+=rpe*sets;ratedSets+=sets;}
 }
 const total=[...days.values()];
 return {minutes:total.length?Math.round(total.reduce((sum,day)=>sum+day.seconds,0)/total.length/60):programFilterMetadata(program).sessionMinutes,
  sets:total.length?Math.round(total.reduce((sum,day)=>sum+day.sets,0)/total.length):undefined,
  averageRpe:ratedSets?Math.round(weightedRpe/ratedSets*10)/10:programIntensity(program)};
}
export function programAssessment(program:SharedProgram,edits:SessionExerciseEdits={}){
 const {minutes,sets,averageRpe}=programWorkload(program,edits);
 const score=(value:number,max:number)=>Math.max(0,Math.min(10,Math.round(value/max*10)));
 return [
  {key:'difficulty',label:'Difficulty',short:'Difficulty',score:programDifficulty(program),value:`${programDifficulty(program)}/10`,color:'#c084fc',basis:'Editorial difficulty based on the program’s experience and technical demands.'},
  {key:'effort',label:'Average RPE',short:'Avg RPE',score:averageRpe??0,value:averageRpe===null?'Not rated':`${averageRpe}/10`,color:'#fb7185',basis:'Planned working-set RPE averaged across the full program, weighted by set count. Uses the overall effort estimate when weekly phase targets are absent. Warm-up and cool-down effort are excluded.'},
  {key:'frequency',label:'Weekly frequency',short:'Frequency',score:score(program.sessionsPerWeek,7),value:`${program.sessionsPerWeek}× / week`,color:'#fbbf24',basis:'Scheduled sessions per week; the full meter represents seven sessions.'},
  {key:'session',label:'Average training-day time',short:'Day time',score:minutes?score(minutes,150):0,value:minutes?`≈${minutes} min`:'Not specified',color:'#38bdf8',basis:'Estimated average full training day, combining all sessions that day. Includes warm-up and cool-down movements, five minutes of easy movement before and after, working sets, between-set rest and 45-second exercise transitions. Repetitions use four seconds each and the midpoint of ranges; timed work uses its listed duration. The meter fills at 150 minutes.'},
  {key:'volume',label:'Average working sets per training day',short:'Work sets',score:sets!==undefined?score(sets,30):0,value:sets!==undefined?`≈${sets} sets`:'Not specified',color:'#34d399',basis:'Average main-exercise sets across scheduled training days, including your edits. Warm-up and cool-down sets are excluded. The full meter represents 30 sets, not a recommendation.'},
 ];
}

/** Aggregate the shared per-exercise allocation model; never invent extra sets. */
export function programBodyEmphasis(program:SharedProgram,edits:SessionExerciseEdits={},choices:Record<string,ProgramExerciseChoice>={}){
 const regions=[
  {key:'chest',label:'Chest',short:'Chest',color:'#fb7185',muscles:['chest']},
  {key:'upperBack',label:'Upper back',short:'Upper back',color:'#38bdf8',muscles:['upper-back','trapezius']},
  {key:'shoulders',label:'Shoulders',short:'Shoulders',color:'#fbbf24',muscles:['deltoids']},
  {key:'arms',label:'Arms & grip',short:'Arms',color:'#e879f9',muscles:['biceps','triceps','forearm']},
  {key:'legs',label:'Legs & glutes',short:'Legs/glutes',color:'#c084fc',muscles:['quadriceps','hamstring','gluteal','calves','adductors','hip-flexors','tibialis']},
  {key:'lowerBack',label:'Lower back',short:'Lower back',color:'#fb923c',muscles:['lower-back']},
  {key:'core',label:'Core',short:'Core',color:'#34d399',muscles:['abs','obliques']},
  {key:'neck',label:'Neck',short:'Neck',color:'#7dd3fc',muscles:['neck']},
 ].map(region=>({...region,sets:0}));
 for(const activity of (program.activities||[]).filter(activity=>activity.kind==='workout'))for(const {exercise} of sessionExerciseRows(activity.exercises||[],edits[activity.id])){
  if(!Number.isFinite(exercise.sets)||exercise.sets<=0)continue;
  const chosen=exercise.exerciseChoice||choices[exercise.name];
  const rating=exerciseWorkload(chosen?.variationName||exercise.name);
  for(const contribution of rating.contributions){const region=regions.find(region=>region.muscles.includes(contribution.muscle));if(region)region.sets+=exercise.sets*contribution.percent/100;}
 }
 const total=regions.reduce((sum,region)=>sum+region.sets,0),highest=Math.max(...regions.map(region=>region.sets));
 return regions.map(({muscles,...region})=>({...region,score:highest?region.sets/highest*10:0,value:total?`≈${Math.round(region.sets/total*100)}%`:'Not mapped'}));
}

/** Sum each section independently so the same movement retains its role. */
export function programExerciseSummary(program:SharedProgram,edits:SessionExerciseEdits={}){
 type Section='warmup'|'main'|'cooldown';
 const totals=new Map<string,{name:string;section:Section;appearances:number;sets:number}>();
 for(const activity of program.activities.filter(activity=>activity.kind==='workout')){
  const main=sessionExerciseRows(activity.exercises||[],edits[activity.id]);
  const preparation=sessionPreparation(main.map(row=>row.exercise),program.id);
  const sections:Array<{section:Section;rows:ReturnType<typeof sessionExerciseRows>}>= [
   {section:'warmup',rows:sessionExerciseRows(preparation.warmup,edits[`${activity.id}:warmup`])},
   {section:'main',rows:main},
   {section:'cooldown',rows:sessionExerciseRows(preparation.cooldown,edits[`${activity.id}:cooldown`])},
  ];
  for(const {section,rows} of sections){
   const seen=new Set<string>();
   for(const {exercise} of rows){
    const key=`${section}:${exercise.name.trim().toLowerCase()}`;
    const row=totals.get(key)||{name:exercise.name,section,appearances:0,sets:0};
    row.sets+=exercise.sets;
    if(!seen.has(key)){row.appearances++;seen.add(key);}
    totals.set(key,row);
   }
  }
 }
 const order={warmup:0,main:1,cooldown:2};
 return [...totals.values()].sort((a,b)=>order[a.section]-order[b.section]);
}

export function programIntensityTimeline(program:SharedProgram){
 const overall=programIntensity(program);
 return Array.from({length:Math.max(1,program.weeks)},(_,index)=>{
  const week=index+1,phase=program.trainingPhases?.find(phase=>week>=phase.startWeek&&week<=phase.endWeek);
  return {week,rpe:phase?.rpe??overall,phase:phase?.name||'Overall program effort',authored:Boolean(phase)};
 });
}
