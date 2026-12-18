import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
import type {LocalWorkoutBuilderTemplate} from "../localData/workoutBuilderData";
import {readWorkoutTargets} from "./workoutTargets";
import {parseWeeklyWorkoutSchedule} from "./weeklyWorkoutSchedule";

export function weeklyPlanMetrics(plans:LocalWeeklyPlan[],templates:LocalWorkoutBuilderTemplate[]){
  const workouts=new Map(templates.map(t=>[t.id,t]));
  let minutes=0,sets=0,volume=0;
  let timed=true,hasSets=true,hasLoads=true;
  for(const plan of plans){
    const assignments=plan.days.flatMap(day=>day.assignments);
    const schedule=parseWeeklyWorkoutSchedule(plan.settings?.weeklyWorkoutSchedule);
    if(schedule.length!==assignments.length)timed=false;
    minutes+=schedule.reduce((sum,slot)=>sum+slot.durationMinutes,0);
    for(const assignment of assignments){
      const exercises=workouts.get(assignment.templateId??"")?.exercises;
      if(!exercises?.length){
        if(assignment.setsPerExercise&&assignment.templateExerciseCount)sets+=assignment.setsPerExercise*assignment.templateExerciseCount;
        else hasSets=false;
        hasLoads=false;
        continue;
      }
      for(const exercise of exercises){
        const target=readWorkoutTargets(exercise,assignment.setsPerExercise);
        if(/^(Warm-up|Cool-down)(\.|$)/.test(target.notes))continue;
        const blocks=target.issue?undefined:exercise.workoutTargets?.setTargets?.filter(block=>block.kind!=="rest");
        const count=blocks?.length||target.sets;
        if(!count){hasSets=false;continue;}
        sets+=count;
        if(!blocks?.length){hasLoads=false;continue;}
        for(const block of blocks){
          if(!block.weight||!/^\d+$/.test(block.reps.trim()))hasLoads=false;
          else volume+=block.weight*Number(block.reps);
        }
      }
    }
  }
  return {minutes:timed?minutes:null,sets:hasSets?sets:null,volumeLb:hasSets&&hasLoads&&volume>0?volume:null};
}

// Gross energy at a moderate 5 METs. The schedule does not record measured exertion.
export function estimatedCardioKcal(minutes:number|null,kg:number){
  return minutes&&Number.isFinite(kg)&&kg>0?Math.round(5*3.5*kg*minutes/200):null;
}
