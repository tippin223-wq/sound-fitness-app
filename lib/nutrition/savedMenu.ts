import type {LocalWeeklyPlan} from "@/lib/localData/workoutPlanData";
import type {SharedProgram} from "@/lib/programs/types";
import {parseCustomProgram} from "@/lib/programs/customProgram";
import {parseWorkoutChanges} from "@/lib/programs/workoutSlots";
import {withNutritionMealPlans} from "@/lib/programs/nutritionMealPlans";
export function savedMenu(plan:LocalWeeklyPlan,definition?:SharedProgram|null):SharedProgram|null{
  const settings=plan.settings;
  const original=parseCustomProgram(settings?.customProgram)||definition;
  const layout=parseWorkoutChanges(settings?.workoutChanges).weekLayout;

  let restrictions:string[]=[];
  try{
    const values=JSON.parse(settings?.dietaryRestrictions||'[]');
    if(Array.isArray(values))restrictions=values.filter(value=>typeof value==='string');
  }catch{return null;}
  if(layout){
    // Saved edits contain the complete menu, even if its catalog version has retired.
    const base = original || {
      id:settings?.catalogProgramId||plan.id,version:Number(settings?.catalogProgramVersion)||1,
      category:'nutrition',goal:plan.goal||'',title:plan.title,status:'review' as const,
      audience:'',equipment:[],progression:[],dietaryPreferences:restrictions,exclusions:[],
      nutritionPolicy:'',rewards:[],totalLevels:0,pointsPerLevel:100 as const,sources:[],
    };
    return {...base,...layout,sessionsPerWeek:0};
  }
  return original?withNutritionMealPlans(original,restrictions):null;
}
