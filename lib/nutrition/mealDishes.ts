import type {MealIngredient} from './mealNutrition';
import rawDishes from './dishCatalog.json';
export type MealDish={foodCategory?:string;cuisine?:string;prep?:{activeMinutes:number;totalMinutes:number;basis:string};id:string;title:string;description:string;servings:number;mealTypes:string[];instructionBasis:string;ingredientItems:MealIngredient[];ingredients:string[];instructions:string[];portionNote:string;dietaryNotes:string[];image:{src:string;alt:string;kind:string;credit:string;promptFile:string}};
export const mealDishes:readonly MealDish[]=rawDishes;
/** Exact recipe identity only. Never guess an image from a keyword or cuisine. */
export function dishTitle(text:string){return text.split(/\s+\(use ingredients and preparation verified for /i)[0].trim().replace(/\.$/,'');}
const byTitle=new Map(mealDishes.map(dish=>[dish.title.toLocaleLowerCase(),dish]));
export function findMealDish(text:string):MealDish|undefined{return byTitle.get(dishTitle(text).toLocaleLowerCase());}

/** Search common protein names as well as exact dish and ingredient names. */
export function mealDishSearchText(dish:MealDish){
 const ids=new Set(dish.ingredientItems.map(item=>item.foodId)),tags:string[]=[];
 if(ids.has('egg')||ids.has('egg-raw'))tags.push('egg eggs');
 if(['salmon','tuna','cod'].some(id=>ids.has(id)))tags.push('fish seafood');
 if(ids.has('shrimp'))tags.push('seafood shellfish');
 if(['milk','greek-yogurt','cottage-cheese'].some(id=>ids.has(id)))tags.push('dairy');
 if(ids.has('beef-ground'))tags.push('beef');
 if(ids.has('turkey-ground'))tags.push('turkey');
 return `${dish.title} ${dish.description} ${dish.ingredients.join(' ')} ${tags.join(' ')}`.toLowerCase();
}

/** Portion changes keep the photo. Ingredient substitutions can change the dish. */
export function matchingPhotoRecipe(recipe: MealDish | undefined, rows: MealIngredient[] | undefined) {
  const ingredients = (items: MealIngredient[]) =>
    [...new Set(items.filter(item => item.foodId !== "water").map(item => item.foodId))].sort().join(",");
  return recipe && rows && ingredients(rows) === ingredients(recipe.ingredientItems) ? recipe : undefined;
}
