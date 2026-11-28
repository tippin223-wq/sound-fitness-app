import type {ProgramActivity} from "./types";
import {sessionExerciseRows,type SessionExerciseEdits} from "./sessionExercises";
import {sessionPreparation} from "../training/sessionPreparation";
export function sessionWorkload(activity:ProgramActivity,edits:SessionExerciseEdits={}){
 const rows=sessionExerciseRows(activity.exercises||[],edits[activity.id]);if(!rows.length)return null;
 const prep=sessionPreparation(rows.map(row=>row.exercise)),warm=sessionExerciseRows(prep.warmup,edits[`${activity.id}:warmup`]),cool=sessionExerciseRows(prep.cooldown,edits[`${activity.id}:cooldown`]);
 const duration=(exercise:{sets:number;reps:string;restSeconds:number})=>{const range=exercise.reps.match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/),first=Number(exercise.reps.match(/\d+(?:\.\d+)?/)?.[0]||8),amount=range?(Number(range[1])+Number(range[2]))/2:first,sides=/per side|each side|each leg|each arm/.test(exercise.reps)?2:1,work=/\bmin(?:ute)?s?\b/i.test(exercise.reps)?amount*60:/\bsec(?:ond)?s?\b/i.test(exercise.reps)?amount:amount*4;return exercise.sets*work*sides+Math.max(0,exercise.sets-1)*exercise.restSeconds+45;};
 return {seconds:[...warm,...rows,...cool].reduce((sum,row)=>sum+duration(row.exercise),0)+600,sets:rows.reduce((sum,row)=>sum+row.exercise.sets,0)};
}
export function estimateSessionMinutes(activity:ProgramActivity,edits:SessionExerciseEdits={}){const workload=sessionWorkload(activity,edits);return workload?Math.round(workload.seconds/60):undefined;}
