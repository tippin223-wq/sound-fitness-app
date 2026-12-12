import images from './ingredientImages.json';
export type IngredientImage={id:string;label:string;src:string;alt:string;credit:string};
export const ingredientImages:readonly IngredientImage[]=images;
const byFoodId=new Map(ingredientImages.map(image=>[image.id,image]));
/** Match the food reference ID, never a loose word in the ingredient label. */
export function ingredientImage(foodId:string){return byFoodId.get(foodId);}
