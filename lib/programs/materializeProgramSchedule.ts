import {distanceIntervalPrescription} from "../training/exerciseIntervals";
import type {SharedProgram} from "./types";
import {exerciseDetailSummary,sessionExerciseRows,type SessionExerciseEdits} from "./sessionExercises";
import type {ProgramExerciseChoice} from "./exerciseChoices";
import {sessionPreparation} from "../training/sessionPreparation";
import type {WeeklyWorkoutSlot} from "../planning/weeklyWorkoutSchedule";
import type {LocalWorkoutBuilderTemplate,LocalWorkoutBuilderSelectedExercise} from "../localData/workoutBuilderData";
import {workoutVariations} from "./workoutVariations";
export function materializeProgramSchedule(program:SharedProgram,schedule:WeeklyWorkoutSlot[],edits:SessionExerciseEdits,choices:Record<string,ProgramExerciseChoice>,library:LocalWorkoutBuilderSelectedExercise[],resolve:(name:string)=>{libraryId:string}|null,createId:()=>string,now:string,guardrails:string[]=[]){
 const letters=workoutVariations(program);
 return schedule.map(slot=>{
  const activity=program.activities.find(a=>a.id===slot.workoutId&&a.kind==="workout");if(!activity)throw new Error("A scheduled workout is no longer in this program. Review your training week.");
  const main=sessionExerciseRows(activity.exercises||[],edits[activity.id]);
  if(!main.length)throw new Error(`Add exercises to Workout ${letters[activity.id]} before saving.`);
  const preparation=sessionPreparation(main.map(row=>row.exercise),program.id);
  const sections=[{name:"Warm-up",rows:sessionExerciseRows(preparation.warmup,edits[`${activity.id}:warmup`])},{name:"Main workout",rows:main},{name:"Cool-down",rows:sessionExerciseRows(preparation.cooldown,edits[`${activity.id}:cooldown`])}];
  const exercises=sections.flatMap(section=>section.rows.map(row=>{const choice=row.exercise.exerciseChoice||choices[row.exercise.name],direct="libraryId" in row.exercise?row.exercise.libraryId:undefined;const id=choice?.libraryId||direct||resolve(row.exercise.name)?.libraryId;const starter=section.name!=="Main workout"&&"instructions" in row.exercise&&"id" in row.exercise?row.exercise:null;const reference=starter?{id:String(starter.id),name:starter.name,body:"Mobility",pattern:"Mobility",goal:"Recovery",equipment:"Bodyweight"}:library.find(item=>item.id===id);if(!reference)throw new Error(`Review the exercise library match for ${row.exercise.name} before saving.`);return {...reference,name:choice?.variationName||row.exercise.name,workoutTargets:{schemaVersion:1 as const,...(row.exercise.setTargets?.length?{setTargets:row.exercise.setTargets}:{}),...(row.exercise.intervals?.length?{intervals:row.exercise.intervals}:{}),sets:String(row.exercise.sets),reps:distanceIntervalPrescription(row.exercise.intervals)||row.exercise.reps,restSeconds:String(row.exercise.restSeconds),notes:section.name+(exerciseDetailSummary(row.exercise)?`. ${exerciseDetailSummary(row.exercise)}`:"")+(section.name==="Main workout"&&guardrails.length?`. ${guardrails.join(" ")}`:"")+(starter?`. ${(starter.instructions as string[]).join(" ")}`:"")}};}));
  const template:LocalWorkoutBuilderTemplate={id:`program-workout-${createId()}`,title:`${program.title} · Workout ${letters[activity.id]}`,exercises,createdAt:now,updatedAt:now};
  return {day:slot.day,time:slot.time,template};
 });
}
