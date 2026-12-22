import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
import type {ProgramActivity} from "../programs/types";
import {planSessionLedger} from "../programs/planSessionTotals";
import {workoutPlanType} from "../programs/planType";
import {programMeals, mealSlot} from "../nutrition/programMeals";
import {mealIngredientRows,mealNutrition} from "../nutrition/mealNutrition";
import {dishTitle,findMealDish} from "../nutrition/mealDishes";
import {localDate} from "./dates";

export type CalendarPlan = {
  plan: LocalWeeklyPlan;
  weeks: number;
  menu?: ProgramActivity[];
};
export type TrainingEvent = {date:string; time:string; title:string; planId:string; type:string; calories?:number|null};

export function shiftDate(date:string, days:number) {
  const next=new Date(date+"T12:00:00");
  next.setDate(next.getDate()+days);
  return localDate(next);
}

export function trainingEvents(plans:CalendarPlan[]) {
  const events:TrainingEvent[]=[];
  for(const {plan,weeks,menu} of plans){
    if(plan.status!=="active")continue;
    const type=workoutPlanType(plan), planId=plan.id;
    if(type!=="Nutrition"){
      for(const {date,time,title} of planSessionLedger(plan,weeks)){
        events.push({date,time,title,planId,type});
      }
      continue;
    }
    for(const item of menu??[]){
      if(item.kind!=="meal")continue;
      const date=shiftDate(plan.weekStartDate,(item.week-1)*7+item.day-1);
      for(const {index,text} of programMeals(item)){
        const {name,time}=mealSlot(item,index);
        const calories=mealNutrition(mealIngredientRows(item,index,findMealDish(text)))?.calories??null;
        events.push({date,time,title:name+" · "+dishTitle(text),planId,type,calories});
      }
    }
  }
  return events.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
}

// Sum only the visible plans. Never present a partial meal total as a full day.
export function plannedDayCalories(entries:TrainingEvent[]){
  let total:number|undefined;
  for(const entry of entries){
    if(entry.type!=="Nutrition")continue;
    if(entry.calories==null)return null;
    total=(total??0)+entry.calories;
  }
  return total===undefined?undefined:Math.round(total);
}

export function calendarPeriod(anchor:string,month:boolean){
  const day=new Date(anchor+"T12:00:00");
  const start=shiftDate(anchor,month?1-day.getDate():-day.getDay());
  const length=month?new Date(day.getFullYear(),day.getMonth()+1,0).getDate():7;
  return Array.from({length},(_,i)=>shiftDate(start,i));
}
