import type {SharedProgram} from '../programs/types';
import {programMeals} from './programMeals';
import {findMealDish} from './mealDishes';
import {mealIngredientRows,mealNutrition} from './mealNutrition';
import {mealRoutineGroups} from './mealRoutines';
export type NutritionDifficultyProfile={days:number;routineCount:number;flavorCount:number;maxDishRepeat:number;averageCalories:number|null;carbPercent:number|null;fatPercent:number|null;saturatedFatPercent:number|null;activeMinutes:number|null;elapsedMinutes:number|null;completeRecipes:boolean};
export function buildNutritionDifficultyProfile(program:SharedProgram):NutritionDifficultyProfile{
 const days=new Set<number>(),flavors=new Set<string>(),counts=new Map<string,number>();
 let calories=0,carbs=0,fat=0,saturated=0,active=0,elapsed=0,complete=true,satComplete=true;
 for(const activity of program.activities.filter(item=>item.kind==='meal')){
  days.add((activity.week-1)*7+activity.day);
  for(const meal of programMeals(activity)){
   const recipe=findMealDish(meal.text),rows=mealIngredientRows(activity,meal.index,recipe),nutrition=mealNutrition(rows);
   const key=recipe?.id||meal.text.trim().toLowerCase();counts.set(key,(counts.get(key)||0)+1);
   if(!recipe||!nutrition||nutrition.calories===null||nutrition.carbs===null||nutrition.fat===null||!recipe.prep){complete=false;continue;}
   calories+=nutrition.calories;carbs+=nutrition.carbs;fat+=nutrition.fat;active+=recipe.prep.activeMinutes;elapsed+=recipe.prep.totalMinutes;
   if(nutrition.saturatedFat===null)satComplete=false;else saturated+=nutrition.saturatedFat;
   const foods=new Set(rows?.map(row=>row.foodId));
   if(foods.has('ginger')||foods.has('tamari'))flavors.add('Ginger & savory soy');
   if(foods.has('cumin')||foods.has('paprika'))flavors.add('Warm spices');
   if(foods.has('lemon')||foods.has('lime'))flavors.add('Citrus');
   if(['oregano','rosemary','parsley','cilantro'].some(id=>foods.has(id)))flavors.add('Fresh herbs');
   if(foods.has('cinnamon'))flavors.add('Sweet spice');
   if(['apple','banana','orange','blueberry','strawberry','mixed-fruit','mixed-berries'].some(id=>foods.has(id)))flavors.add('Fruit');
   if(foods.has('tomato')||foods.has('crushed-tomato'))flavors.add('Tomato & savory');
  }
 }
 const n=days.size;
 return {days:n,routineCount:mealRoutineGroups(program).length,flavorCount:flavors.size,maxDishRepeat:Math.max(0,...counts.values()),averageCalories:complete&&n?calories/n:null,carbPercent:complete&&calories?carbs*4/calories*100:null,fatPercent:complete&&calories?fat*9/calories*100:null,saturatedFatPercent:complete&&satComplete&&calories?saturated*9/calories*100:null,activeMinutes:complete&&n?active/n:null,elapsedMinutes:complete&&n?elapsed/n:null,completeRecipes:complete};
}
