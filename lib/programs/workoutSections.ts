import {exerciseAnatomy,loadConflicts,type Area} from "../training/exerciseAnatomy";
import type {ProgramExerciseChoice} from "./exerciseChoices";
import {careIssue} from "./recoveryProtection";
import {programCategory} from "./programTaxonomy";
import {sessionPreparation} from "../training/sessionPreparation";
import {sessionExerciseRows,type SessionExerciseEdits} from "./sessionExercises";
import type {SharedProgram,ProgramActivity} from "./types";

export function workoutSections(program:SharedProgram|string|undefined,activity:ProgramActivity,edits:SessionExerciseEdits){
 const main=sessionExerciseRows(activity.exercises||[],edits[activity.id]);
 const id=typeof program==="object"?program.id:program;
 const recovery=typeof program==="object"&&program.title?programCategory(program).domain==="Recovery":Boolean(id?.startsWith("recovery-modality-"));
 if(recovery)return {main,warmup:[],cooldown:[],recovery};
 const prep=sessionPreparation(main.map(row=>row.exercise),id);
 return {main,recovery,warmup:sessionExerciseRows(prep.warmup,edits[activity.id+":warmup"]),cooldown:sessionExerciseRows(prep.cooldown,edits[activity.id+":cooldown"])};
}

export function workoutMinimumIssue(program:SharedProgram,edits:SessionExerciseEdits){
 if(programCategory(program).domain==="Nutrition")return "";
 for(const activity of program.activities){
  if(activity.kind!=="workout")continue;
  const {main,warmup,cooldown,recovery}=workoutSections(program,activity,edits);
  const issue=careIssue(program.recoveryAreas,main.map(row=>row.exercise));
  if(issue)return "Week "+activity.week+", day "+activity.day+". "+issue;
  const section=recovery?(main.length<5?"recovery":""):warmup.length<2?"warm-up":main.length<2?"main workout":cooldown.length<2?"cool-down":"";
  if(section)return `Week ${activity.week}, day ${activity.day} needs at least ${recovery?5:2} exercises in the ${section}.`;
 }
 return "";
}

/** Include programmed preparation, local edits and previously selected variations. */
export function programLoadWarnings(program:SharedProgram,edits:SessionExerciseEdits,choices:Record<string,ProgramExerciseChoice>,pain:Area[]){
 const warnings=new Map<string,string>();
 if(!pain.length)return [];
 for(const activity of program.activities){
  if(activity.kind!=="workout")continue;
  const {warmup,main,cooldown}=workoutSections(program,activity,edits);
  for(const {exercise} of [...warmup,...main,...cooldown]){
   const name=exercise.exerciseChoice?.variationName||choices[exercise.name]?.variationName||exercise.name;
   const conflicts=loadConflicts(exerciseAnatomy(name,exercise.semanticModifierIds),pain);
   const key=name+" "+conflicts.join();
   if(conflicts.length&&!warnings.has(key))warnings.set(key,`Week ${activity.week}, day ${activity.day} · ${name} · ${conflicts.join(", ")}`);
  }
 }
 return [...warnings.values()];
}
