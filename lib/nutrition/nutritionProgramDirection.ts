import type {SharedProgram} from '../programs/types';
import {programMeals} from './programMeals';
import {findMealDish} from './mealDishes';
import {mealFoods,mealNutrition,mealIngredientKey,mealIngredientRows} from './mealNutrition';
export const eatingDirections=['Fat Loss','Sustainable Eating','Muscle Gain'] as const;
export type EatingDirection=typeof eatingDirections[number];
const portions={'Fat Loss':.9,'Sustainable Eating':1,'Muscle Gain':1.1};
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
 const ratio=portions[direction]/portions[previous];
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

export function nutritionMenuCalories(program:SharedProgram,day?:number,week?:number):number|null{
 const meals=program.activities.filter(a=>a.kind==='meal'&&(day===undefined||(a.week-1)*7+a.day===day)&&(week===undefined||a.week===week));
 if(!meals.length)return null;
 let total=0;
 for(const activity of meals)for(const meal of programMeals(activity)){
  const calories=mealNutrition(mealIngredientRows(activity,meal.index,findMealDish(meal.text)))?.calories;
  if(calories===undefined||calories===null)return null;
  total+=calories;
 }
 return total;
}
