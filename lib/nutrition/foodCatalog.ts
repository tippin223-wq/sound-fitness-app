import type {FoodNutrients,MealIngredient} from './mealNutrition';
export type IndexedFood={id:string;fdcId?:number;name:string;source:string;release:string;category:string;url?:string;brand?:string;barcode?:string;per100g:FoodNutrients;portions:Array<{label:string;grams:number}>};
export const foodNutrientKeys=['calories','protein','carbs','fat','saturatedFat','fiber','calcium','iron','magnesium','potassium','sodium','vitaminC','vitaminA','vitaminD','vitaminB12'] as const;
export function foodPortionNutrients(food:IndexedFood,grams:number):FoodNutrients{
 return Object.fromEntries(foodNutrientKeys.map(key=>[key,food.per100g[key]===null?null:food.per100g[key]*grams/100])) as FoodNutrients;
}
export function foodAsIngredient(food:IndexedFood,grams:number):MealIngredient{
 if(!Number.isFinite(grams)||grams<=0||grams>10000)throw new Error('Choose a portion between 0 and 10,000 grams.');
 return {id:crypto.randomUUID(),foodId:food.id,grams,label:`${Number(grams.toFixed(2))} g ${food.name}`,foodReference:{name:food.name,dataset:`${food.source} · ${food.release}`,url:food.url,per100g:food.per100g}};
}
export {validFoodSnapshot} from './mealNutrition';
