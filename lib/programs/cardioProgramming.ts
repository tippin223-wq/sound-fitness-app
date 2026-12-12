import {simpleExerciseSemanticName} from "../training/walkingSemantics";
import type {SharedProgram,ProgramActivity} from "./types";
import {isAthleticProgram,programCategory} from "./programTaxonomy";
type Exercise=NonNullable<ProgramActivity["exercises"]>[number];
const movement=(text:string)=>/stationary.*cycl/i.test(text)?"Stationary cycling":/cycl|bike|ride|cadence/i.test(text)?"Cycling":/rowing|easy row|steady row/i.test(text)?"Indoor rowing":/elliptical/i.test(text)?"Elliptical":/pool.walk|water.leg/i.test(text)?"Pool walking":/swim/i.test(text)?"Swimming":/run|jog/i.test(text)?"Easy running":/hill|hike|trail/i.test(text)?"Hiking":"Brisk walking";
const aerobic=(text:string)=>/walk|jog|run|rowing|easy row|steady row|ride|cycl|cadence|elliptical|swim|pool|water.leg|cardio|brisk repeats|long easy/i.test(text)&&!/band|lunge|step.up|sit.to.stand/.test(text);
/** Concrete editorial prescriptions for catalog previews; user-authored routines are untouched. */
export function withCardioProgramming(source:SharedProgram,options?:{legacyAerobicPreview?:boolean}):SharedProgram {
 if(source.cardioProgrammingVersion===1||source.id.startsWith("custom-")||programCategory(source).domain!=="Cardio"||isAthleticProgram(source)&&!options?.legacyAerobicPreview)return source;
 const phases=Array.from({length:Math.ceil(source.weeks/2)},(_,index)=>({name:index===0?"Aerobic foundation":index===Math.ceil(source.weeks/2)-1&&source.weeks>=6?"Consolidate":index%2?"Build duration":"Build consistency",startWeek:index*2+1,endWeek:Math.min(source.weeks,index*2+2),rpe:index===0?3:index===Math.ceil(source.weeks/2)-1?3:Math.min(5,3+Math.ceil(index/2)),focus:"Use conversational pacing. Increase duration gradually only when the prior sessions feel comfortable; repeat or shorten a week when needed."}));
 const activities=source.activities.map(activity=>{
  if(activity.kind!=="workout"||activity.id.startsWith("user-workout-"))return activity;
  const phase=Math.floor((activity.week-1)/2),consolidate=source.weeks>=6&&activity.week>source.weeks-2,step=consolidate?Math.max(0,phase-1):phase;
  const weekdaySlot=source.activities.filter(a=>a.kind==="workout"&&a.week===activity.week).sort((a,b)=>a.day-b.day).findIndex(a=>a.id===activity.id);
  let exercises:Exercise[];
  if(!activity.exercises?.length){
   if(/run-walk|running-endurance/.test(source.id)){
    const jog=Math.min(5,1+step*.5),rounds=Math.min(6,4+(weekdaySlot%3===2?1:0)+Math.floor(step/2));
    exercises=[{name:"Run / walk intervals",sets:rounds,reps:`${jog} min easy jog`,restSeconds:step>=3?90:120,tempo:"Walk throughout recovery; maintain conversational effort"}];
   }else if(/interval/.test(source.id))exercises=[{name:"Brisk walking intervals",sets:Math.min(8,4+step),reps:"1 min brisk walk",restSeconds:120,tempo:"Easy walking throughout each recovery; no all-out efforts"}];
   else {const name=source.id==="5k-performance"?"Easy running":["Brisk walking","Stationary cycling","Indoor rowing"][weekdaySlot%3];const minutes=(source.id==="cardio-foundations"?10:source.id==="5k-performance"?15:15)+Math.min(20,step*3)+(weekdaySlot%3===2?5:0);exercises=[{name,sets:1,reps:`${minutes} min at conversational effort`,restSeconds:0}];}
  }else exercises=activity.exercises.map(exercise=>{
   if(/full.body resistance practice/i.test(exercise.name))return {...exercise,name:"Bodyweight squat",sets:2,reps:"8–10",restSeconds:60};
   if(/wall acceleration position/i.test(exercise.name))return {...exercise,name:"Marching drill",sets:2,reps:"30 sec controlled marching",restSeconds:45};
   if(!aerobic(exercise.name))return exercise;
   const mode=movement(`${exercise.name} ${source.title}`),budget=Math.max(5,Math.round((15+Math.min(20,step*3))/activity.exercises!.length));
   if(/interval|repeat|one.minute|cadence|run.walk|jog.*walk/i.test(exercise.name))return {...exercise,name:`${mode} intervals`,sets:Math.max(2,Math.min(6,Math.floor(budget/3))),reps:"1 min controlled effort",restSeconds:120,tempo:`Easy ${mode.toLowerCase()} throughout recovery; keep effort controlled`};
   return {...exercise,name:simpleExerciseSemanticName(mode),sets:1,reps:`${budget} min at conversational effort`,restSeconds:0,tempo:"Smooth, comfortable pacing"};
  });
  const summary=exercises.map(e=>`${e.sets>1?`${e.sets} rounds × `:""}${e.name}: ${e.reps}${e.restSeconds?`; ${e.restSeconds} sec recovery`:""}`).join(". ");
  return {...activity,exercises,prescription:`${summary}. Warm up gently before the main work and cool down afterward. ${phases[Math.min(phase,phases.length-1)].focus}`};
 });
 return {...source,cardioProgrammingVersion:1,activities,trainingPhases:phases,progression:phases.map(phase=>phase.focus),sources:[...new Set([...source.sources,"https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/","https://www.cdc.gov/physical-activity-basics/measuring/index.html"])]};
}
