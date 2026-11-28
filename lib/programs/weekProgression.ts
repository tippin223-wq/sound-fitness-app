import type {SharedProgram} from "./types";
import {programCategory} from "./programTaxonomy";
/** Report the authored week and actual prescription changes; never invent automatic load increases. */
export function weekProgression(program:SharedProgram,week:number){
 const workouts=program.activities.filter(activity=>activity.kind==="workout");
 const current=workouts.filter(activity=>activity.week===week),previous=workouts.filter(activity=>activity.week===week-1);
 const phase=Math.min(program.progression.length-1,Math.floor((week-1)*program.progression.length/program.weeks));
 const authored=program.trainingPhases?.find(item=>week>=item.startWeek&&week<=item.endWeek);
 const focus=authored?.focus || program.progression[phase] || "Review this week against your recorded progress.";
 const strength=programCategory(program).domain==="Strength";
 const sets=(activities:typeof workouts)=>activities.reduce((sum,activity)=>sum+(activity.exercises || []).reduce((n,exercise)=>n+exercise.sets,0),0);
 const totalSets=strength?sets(current):null,previousSets=strength&&week>1?sets(previous):null;
 const changes=new Set<string>();
 for(const activity of current)for(const exercise of activity.exercises || []){
  const before=previous.find(item=>item.day===activity.day)?.exercises?.find(item=>item.name===exercise.name);
  if(before&&(before.sets!==exercise.sets||before.reps!==exercise.reps||before.restSeconds!==exercise.restSeconds||before.tempo!==exercise.tempo))changes.add(exercise.name);
 }
 const hasPrevious=previous.length>0;
 const summary=week===1?"Establish your starting technique and repeatable baseline.":changes.size?`${changes.size} exercise ${changes.size===1?"prescription changes":"prescriptions change"} from week ${week-1}.`:hasPrevious?"Same exercise prescription; progress within the ranges when ready.":"Review the scheduled work for this week.";
 return {rpe:authored?.rpe,phaseRange:authored?`Weeks ${authored.startWeek}–${authored.endWeek}`:undefined,phase:authored?.name || ["Foundation","Build","Consolidate"][Math.min(2,Math.max(0,phase))] || "Progress",focus,summary,totalSets,setChange:totalSets!==null&&previousSets!==null?totalSets-previousSets:null,changedExercises:[...changes]};
}
