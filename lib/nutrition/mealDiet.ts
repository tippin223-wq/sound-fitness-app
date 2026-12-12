import type {MealDish} from './mealDishes';
export function mealDishMatchesDiet(dish:MealDish,restrictions:readonly string[]){
 const diets=new Set(restrictions.map(value=>value.toLowerCase()));
 const plant=diets.has('vegan')||diets.has('halal')||diets.has('kosher');
 return !dish.ingredientItems.some(item=>
  (plant&&['egg-raw','egg','chicken-breast','salmon','greek-yogurt','beef-ground','tuna','cod','turkey-ground','shrimp','milk','cottage-cheese'].includes(item.foodId))||
  (diets.has('vegetarian')&&['chicken-breast','salmon','beef-ground','tuna','cod','turkey-ground','shrimp'].includes(item.foodId))||
  (diets.has('pescatarian')&&['chicken-breast','beef-ground','turkey-ground'].includes(item.foodId))||
  (diets.has('dairy-free')&&['greek-yogurt','milk','cottage-cheese'].includes(item.foodId)));
}
