import type {SharedProgram} from '../programs/types';
import {programMeals} from './programMeals';
import {findMealDish} from './mealDishes';
import {mealFoods,mealNutrition,mealIngredientKey,mealIngredientRows} from './mealNutrition';
import {portionPercent,type EatingDirection} from './portionLevels';
export {eatingDirections,type EatingDirection} from './portionLevels';
export function coreNutritionTitle(title:string){
 if(/^Nutrition (for Fat Loss|for Muscle Gain|Maintenance)$/.test(title))return 'Everyday Nutrition';
 return / (Fat Loss|Sustainable Eating|Muscle Gain)$/.test(title)?title.replace(/ (Fat Loss|Sustainable Eating|Muscle Gain)$/, ' Kitchen'):title;
}
export function coreNutritionCatalog<T extends {title:string;category?:string}>(programs:T[]):T[]{
 const result=new Map<string,T>();
 for(const program of programs){
  if(!['nutrition','fat loss','sustainable eating','muscle gain'].includes((program.category||'').toLowerCase())){result.set(`other:${result.size}`,program);continue;}
  const title=coreNutritionTitle(program.title).trim(),existing=result.get(title);
  if(!existing||/Sustainable Eating$|Nutrition Maintenance$/.test(program.title))result.set(title,{...program,title});
 }
 return [...result.values()];
}
/** Relative menu-portion presets, not individualized calorie prescriptions. Existing edits scale proportionally. */
export function setNutritionDirection(program:SharedProgram,direction:EatingDirection):SharedProgram{
 const previous=program.nutritionDirection||'Sustainable Eating';
 const ratio=portionPercent[direction]/portionPercent[previous];
 return {...program,title:coreNutritionTitle(program.title).trim(),nutritionDirection:direction,activities:program.activities.map(activity=>{
  if(activity.kind!=='meal'||ratio===1)return activity;
  const mealIngredients={...activity.mealIngredients};
  for(const meal of programMeals(activity)){
   const rows=mealIngredientRows(activity,meal.index,findMealDish(meal.text));
   if(rows)mealIngredients[mealIngredientKey(activity,meal.index)]=rows.map(row=>({...row,grams:Math.round(row.grams*ratio*1000)/1000,label:`${Math.round(row.grams*ratio*10)/10} g ${mealFoods.find(food=>food.id===row.foodId)?.label||row.foodId}`}));
  }
  return {...activity,mealIngredients};
 })};
}

export function nutritionMenuTotals(program:SharedProgram,day?:number,week?:number){
 let calories:number|null=0,protein:number|null=0;
 let count=0;
 for(const activity of program.activities){
  if(activity.kind!=='meal'||(day!==undefined&&(activity.week-1)*7+activity.day!==day)||(week!==undefined&&activity.week!==week))continue;
  const meals=programMeals(activity);
  if(!meals.length)return {calories:null,protein:null};
  for(const meal of meals){
   const values=mealNutrition(mealIngredientRows(activity,meal.index,findMealDish(meal.text)));
   calories=calories==null||values?.calories==null?null:calories+values.calories;
   protein=protein==null||values?.protein==null?null:protein+values.protein;
   count++;
  }
 }
 return count?{calories,protein}:{calories:null,protein:null};
}

export function nutritionMenuCalories(program:SharedProgram,day?:number,week?:number){
 return nutritionMenuTotals(program,day,week).calories;
}

/** Compare planned portions with seven days of the linked goal, before rounding. */
export function weeklyProteinComparison(scheduled:number|null,dailyGoal?:string){
 const daily=Number(dailyGoal);
 if(scheduled==null||!Number.isFinite(scheduled)||!Number.isFinite(daily)||daily<=0)return null;
 const difference=scheduled-daily*7;
 const grams=Math.round(Math.abs(difference));
 if(!grams)return 'At goal';
 return `≈ ${grams.toLocaleString()} g ${difference>0?'above':'below'} goal`;
}
