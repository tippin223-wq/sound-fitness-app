import reference from './foodReference.json';
import type {ProgramActivity} from '../programs/types';
import type {MealDish} from './mealDishes';
export type MealIngredient={id:string;foodId:string;grams:number;label:string;foodReference?:{name:string;dataset:string;url?:string;per100g:FoodNutrients}};
export type FoodNutrients={calories:number|null;protein:number|null;carbs:number|null;fat:number|null;saturatedFat:number|null;fiber:number|null;calcium:number|null;iron:number|null;magnesium:number|null;potassium:number|null;sodium:number|null;vitaminC:number|null;vitaminA:number|null;vitaminD:number|null;vitaminB12:number|null};
export type FoodReference={id:string;label:string;reference:string;dataset:string;per100g:FoodNutrients;sources:{fdcId:number;url:string}[]};
export const mealFoods:readonly FoodReference[]=reference;
export function mealIngredientKey(activity:ProgramActivity,index:number){return index<4?['Breakfast','Lunch','Dinner','Snack'][index]:activity.extraMeals?.[index-4]?.id||`meal-${index}`;}
export function mealIngredientRows(activity:ProgramActivity,index:number,recipe?:MealDish):MealIngredient[]|undefined{const override=activity.mealIngredients?.[mealIngredientKey(activity,index)];return override!==undefined?override:recipe?.ingredientItems;}
export function ingredientNutrition(item:MealIngredient):FoodNutrients|undefined{const food=mealFoods.find(food=>food.id===item.foodId)||(validFoodSnapshot(item.foodReference)?item.foodReference:undefined);if(!food||!Number.isFinite(item.grams)||item.grams<0)return;return Object.fromEntries(Object.entries(food.per100g).map(([key,value])=>[key,value===null?null:value*item.grams/100])) as FoodNutrients;}
export function mealNutrition(rows:readonly MealIngredient[]|undefined):FoodNutrients|undefined{if(rows===undefined)return;const values=rows.map(ingredientNutrition);if(values.some(value=>!value))return;const keys=Object.keys(mealFoods[0].per100g) as (keyof FoodNutrients)[];return Object.fromEntries(keys.map(key=>[key,values.some(value=>value![key]===null)?null:values.reduce((sum,value)=>sum+(value![key]||0),0)])) as FoodNutrients;}
export function calorieText(value:number|null|undefined){return value===undefined||value===null?'Calories unavailable':`≈ ${Math.round(value).toLocaleString()} kcal`;}

/** Saved source values preserve the food as selected even when upstream labels change. */
export function validFoodSnapshot(value:unknown):value is NonNullable<MealIngredient['foodReference']>{
 if(!value||typeof value!=='object')return false;
 const row=value as Record<string,unknown>,nutrients=row.per100g as Record<string,unknown>|undefined;
 return typeof row.name==='string'&&row.name.length<=500&&typeof row.dataset==='string'&&row.dataset.length<=300&&(row.url===undefined||typeof row.url==='string'&&row.url.startsWith('https://'))&&!!nutrients&&Object.keys(reference[0].per100g).every(key=>nutrients[key]===null||typeof nutrients[key]==='number'&&Number.isFinite(nutrients[key])&&(nutrients[key] as number)>=0&&(nutrients[key] as number)<=1000000);
}

export function proteinText(grams:number|null|undefined,precision=0){
 if(grams==null)return 'Protein unavailable';
 if(grams>0&&grams<0.1)return '<0.1 g protein';
 return grams.toLocaleString(undefined,{maximumFractionDigits:precision})+' g protein';
}
export function nutritionText(values?:Pick<FoodNutrients,'calories'|'protein'>){
 return calorieText(values?.calories)+' · '+proteinText(values?.protein,1);
}
