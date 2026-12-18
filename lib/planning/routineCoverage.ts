import {allPlanDays} from "../programs/programCalendarSchedule";
import type {GoalState} from "./goals";
import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
import {validDateOnly} from "./dates";
import {parseLocationSchedule} from "./locationTrainingSchedule";

export type Coverage={checked:boolean;detail:string};
const dayMs=86400000;
const unavailable={checked:false,detail:"Choose an active goal with a target first."};
export function linkedPlans(plans:LocalWeeklyPlan[],goalId?:string){
  return plans.filter(plan=>goalId&&plan.status==="active"&&plan.settings?.linkedGoalId===goalId);
}

// Use the same Monday–Sunday week as the saved plan calendar.
export function routineTrainingCoverage(goals:Partial<GoalState>,plans:LocalWeeklyPlan[],today:string):Coverage{
  const sessions=Number(goals.targetWeeklySessions),minutes=Number(goals.sessionMinutes)||0;
  if(!goals.activeGoalId||!validDateOnly(today)||!(sessions>0))return unavailable;
  const first=Date.parse(today)-(new Date(today).getUTCDay()+6)%7*dayMs;
  const scheduled=new Set<string>();
  for(const plan of linkedPlans(plans,goals.activeGoalId)){
    if(!["Strength","Cardio","Recovery"].includes(plan.settings?.programType||""))continue;
    const slots=parseLocationSchedule(plan.settings?.weeklyWorkoutSchedule||plan.settings?.locationSchedule);
    for(const day of allPlanDays(plan)){
      if(day.kind==="rest"||!validDateOnly(day.date)||Date.parse(day.date)<first||Date.parse(day.date)>=first+7*dayMs)continue;
      for(const assignment of day.assignments){
        if(!assignment.templateId||!(assignment.templateExerciseCount>0)||!assignment.time)continue;
        if(minutes>0&&!slots.some(slot=>slot.day===day.dayOfWeek&&slot.time===assignment.time&&Number(slot.durationMinutes)>=minutes))continue;
        scheduled.add(day.date+"T"+assignment.time);
      }
    }
  }
  return {checked:scheduled.size>=sessions,detail:`${scheduled.size} of ${sessions} sessions scheduled this week${minutes>0?" lasting at least "+minutes+" minutes each":""}.`};
}

export function routineNutritionCoverage(goals:Partial<GoalState>,plans:LocalWeeklyPlan[],today:string,
  caloriesForDay:(plan:LocalWeeklyPlan,day:number)=>number|null):Coverage{
  const target=Number(goals.targetCalories);
  if(!goals.activeGoalId||!validDateOnly(today)||!(target>0))return unavailable;
  let calories=0,missing=false;
  const seen=new Set<string>();
  for(const plan of linkedPlans(plans,goals.activeGoalId)){
    if(plan.settings?.programType!=="Nutrition"||seen.has(plan.id)||!validDateOnly(plan.weekStartDate))continue;
    seen.add(plan.id);
    const day=(Date.parse(today)-Date.parse(plan.weekStartDate))/dayMs+1;
    if(day<1||day>(plan.settings.programDurationWeeks??Infinity)*7)continue;
    const amount=caloriesForDay(plan,day);
    if(amount===null||!Number.isFinite(amount)||amount<0)missing=true;
    else calories+=amount;
  }
  return {checked:calories>=target,detail:`${missing?"At least ":""}${Math.floor(calories).toLocaleString()} of ${target.toLocaleString()} calories scheduled today.${missing?" Some meal calories could not be verified.":""}`};
}
