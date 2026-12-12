import {allPlanDays} from "../programs/programCalendarSchedule";
import type { GoalState } from "./goals";
import type { LocalWeeklyPlan } from "../localData/workoutPlanData";
import { validDateOnly } from "./dates";
import { parseLocationSchedule } from "./locationTrainingSchedule";

/** Read-only coverage, never inferred from favorites, drafts or manual objective ticks. */
export function routineTrainingCoverage(goals: Partial<GoalState>, plans: LocalWeeklyPlan[]) {
  const start=goals.goalStartDate || "", end=goals.goalDeadline || "";
  const sessions=Number(goals.targetWeeklySessions), minutes=Number(goals.sessionMinutes);
  if(!goals.activeGoalId || !validDateOnly(start) || !validDateOnly(end) || !(sessions>0) || !(minutes>0)) return {checked:false,detail:"Save a goal with dates and a weekly routine first."};
  const first=Date.parse(`${start}T00:00:00Z`), last=Date.parse(`${end}T00:00:00Z`), days=Math.round((last-first)/86400000)+1;
  if(days<1 || days>367)return {checked:false,detail:"Review the goal timeline before checking coverage."};
  const scheduled=new Map<string,number>();
  for(const plan of plans){
    if(plan.status!=="active" || plan.settings?.linkedGoalId!==goals.activeGoalId || !["Strength","Cardio","Recovery"].includes(plan.settings?.programType || ""))continue;
    const slots=parseLocationSchedule(plan.settings.locationSchedule);
    for(const day of allPlanDays(plan)){
      if(!validDateOnly(day.date) || day.date<start || day.date>end || day.kind==="rest")continue;
      for(const assignment of day.assignments){
        if(!assignment.templateId || assignment.templateExerciseCount<1 || !assignment.time)continue;
        const matching=slots.filter(slot=>slot.day===day.dayOfWeek && slot.time===assignment.time);
        if(matching.length!==1 || !(Number(matching[0].durationMinutes)>=minutes))continue;
        const key=`${day.date}:${assignment.time}`;
        scheduled.set(key,Math.max(scheduled.get(key)||0,(assignment.setsPerExercise||0)*assignment.templateExerciseCount));
      }
    }
  }
  let matched=0,total=0;
  for(let offset=0;offset<days;offset+=7){
    const blockDays=Math.min(7,days-offset), from=first+offset*86400000,to=from+blockDays*86400000;
    const entries=[...scheduled].filter(([key])=>{const date=Date.parse(`${key.slice(0,10)}T00:00:00Z`);return date>=from&&date<to;});
    const required=Math.ceil(sessions*blockDays/7), sets=Number(goals.targetWeeklySets)||0;
    total++;
    if(entries.length>=required && (!sets || entries.reduce((sum,[,count])=>sum+count,0)>=Math.ceil(sets*blockDays/7)))matched++;
  }
  return {checked:matched===total,detail:`${matched} of ${total} goal weeks covered · ${sessions} sessions/week, ${minutes} min/session${Number(goals.targetWeeklySets)>0?`, ${goals.targetWeeklySets} sets/week`:""}. Only active, goal-linked plans with assigned workouts and confirmed session durations count.`};
}
