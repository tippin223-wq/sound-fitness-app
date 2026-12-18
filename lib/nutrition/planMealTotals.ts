import type {MealEntry} from '../planning/mealValidation';
import type {ProgramActivity} from '../programs/types';
import {findMealDish} from './mealDishes';
import {mealIngredientRows,mealNutrition} from './mealNutrition';
import {programMeals} from './programMeals';

const kinds = ['Breakfast','Lunch','Dinner','Snack'];

// Logs have no plan ID. Consume each matching date and meal type only once,
// even when multiple snacks or duplicate log entries exist on the same day.
export function mealLogCounts(logs:readonly Pick<MealEntry,'date'|'kind'>[]){
  const counts = new Map<string,number>();
  for(const log of logs){
    const key = log.date+log.kind;
    counts.set(key,(counts.get(key)??0)+1);
  }
  return counts;
}

export function planMealTotals(activities:readonly ProgramActivity[],start:string,logs:readonly Pick<MealEntry,'date'|'kind'>[]|Map<string,number>,today:string){
  const counts=logs instanceof Map?logs:mealLogCounts(logs);
  let total=0,completed=0,missed=0;
  const weekly=new Map<number,number>();
  for(const activity of activities){
    if(activity.kind!=='meal'||typeof activity.prescription!=='string') continue;
    const day = new Date(start+'T00:00:00Z');
    day.setUTCDate(day.getUTCDate()+(activity.week-1)*7+activity.day-1);
    const date = day.toISOString().slice(0,10);
    for(const meal of programMeals(activity)){
      const key = date+(kinds[meal.index]??activity.extraMeals?.[meal.index-4]?.type);
      total++;
      weekly.set(activity.week,(weekly.get(activity.week)??0)+1);
      const available=counts.get(key)??0;
      if(available){completed++;counts.set(key,available-1);}
      else if(date<today)missed++;
    }
  }
  const values=Array.from(weekly.values());
  const min=total?Math.min(...values):0,max=total?Math.max(...values):0;
  return {total,min,max,weekly:min===max?String(min):min+"–"+max,completed,missed,remaining:total-completed-missed};
}

/** Use each active menu's current program week, including days without meals. */
export function weeklyNutrition(menus:readonly ({activities:readonly ProgramActivity[];start:string;weeks:number}|null)[],today:string){
  let count=0;
  let calories:number|null=0;
  for(const menu of menus){
    if(!menu)return {dailyMeals:null,calories:null};
    const elapsed=Date.parse(today+"T00:00:00Z")-Date.parse(menu.start+"T00:00:00Z");
    const week=Math.max(1,Math.min(menu.weeks,Math.floor(elapsed/604800000)+1));
    for(const activity of menu.activities){
      if(activity.kind!=="meal"||activity.week!==week)continue;
      if(typeof activity.prescription!=="string")return {dailyMeals:null,calories:null};
      for(const {index,text} of programMeals(activity)){
        count++;
        const rows=mealIngredientRows(activity,index,findMealDish(text));
        const kcal=mealNutrition(rows)?.calories;
        calories=calories==null||kcal==null?null:calories+kcal;
      }
    }
  }
  return {dailyMeals:count/7,calories};
}
