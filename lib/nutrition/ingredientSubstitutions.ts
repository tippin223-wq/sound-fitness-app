import {mealFoods,type MealIngredient} from './mealNutrition';
const groups=[
 ['chickpeas','white-beans','lentils','pinto-beans','black-beans','tofu','edamame'],
 ['egg','chicken-breast','salmon','tofu','edamame'],
 ['greek-yogurt','soy-yogurt'],
 ['rice','brown-rice','quinoa'],
 ['potato','sweet-potato'],
 ['spinach','cabbage','broccoli','zucchini','pepper','carrot','mushroom'],
 ['tomato','crushed-tomato'],
 ['apple','orange','grapes','banana','mixed-fruit','strawberry','blueberry','raspberry','blackberry','mixed-berries'],
 ['lemon','lime'],['parsley','cilantro'],['oregano','rosemary'],
];
export function ingredientSubstitutions(foodId:string,restrictions:readonly string[]=[]){
 const diets=new Set(restrictions.map(value=>value.toLowerCase()));
 const plant=diets.has('vegan')||diets.has('halal')||diets.has('kosher');
 const excluded=new Set<string>(plant?['egg','chicken-breast','salmon','greek-yogurt']:[]);
 if(diets.has('vegetarian'))for(const id of ['chicken-breast','salmon'])excluded.add(id);
 if(diets.has('pescatarian'))excluded.add('chicken-breast');
 if(diets.has('dairy-free'))excluded.add('greek-yogurt');
 const ids=[...new Set(groups.filter(group=>group.includes(foodId)).flat())];
 return ids.filter(id=>id!==foodId&&!excluded.has(id)).flatMap(id=>{const food=mealFoods.find(food=>food.id===id);return food?[food]:[];});
}
/** Keep the measured portion explicit; equal grams do not imply equal nutrition. */
export function substituteIngredient(ingredient:MealIngredient,foodId:string):MealIngredient{
 const food=mealFoods.find(food=>food.id===foodId);
 return food?{...ingredient,foodId,label:`${ingredient.grams} g ${food.label}`} : ingredient;
}
