import type {SharedProgram,ProgramActivity} from './types';
import {dietaryNutritionPrograms,nutritionRoutineMeals,nutritionCuisineIndex} from './dietaryNutritionPrograms';
import {adaptProteinMenu} from './highProteinPrograms';
import {programCategory} from './programTaxonomy';
import {programMeals,substituteMealDish} from '../nutrition/programMeals';
import {findMealDish} from '../nutrition/mealDishes';

/** Complete editorial templates at selection time; never overwrite a member's meal edits. */
export function withNutritionMealPlans(program:SharedProgram,restrictions:string[]=[],preserveEdits=false):SharedProgram {
 if(programCategory(program).domain!=='Nutrition')return program;
 // Legacy diet-specific records retain their dietary identity even when the
 // member has not added a separate restriction in this editor.
 if(!restrictions.length&&!program.dietaryPreferences.some(value=>value.toLowerCase()==='omnivore')&&program.dietaryPreferences.length<8)restrictions=program.dietaryPreferences;
 restrictions=restrictions.map(value=>['Vegan','Vegetarian','Pescatarian','Dairy-free','Halal','Kosher'].find(name=>name.toLowerCase()===value.toLowerCase())||value);
 if(!preserveEdits&&restrictions.length&&program.id.startsWith('nutrition-protein-'))return adaptProteinMenu(program,restrictions);
 const template=dietaryNutritionPrograms.find(item=>item.category===programCategory(program).label)||dietaryNutritionPrograms[0];
 let changed=false;
 const activities=[...program.activities];
 for(let week=1;week<=program.weeks;week++)for(let day=1;day<=7;day++){
  const sample=template.activities.filter(item=>item.week===(week-1)%template.weeks+1&&item.day===day);
  for(const kind of ['meal','hydration'] as const){
   const index=activities.findIndex(item=>item.week===week&&item.day===day&&item.kind===kind);
   const existing=activities[index];
   const complete=existing&&(kind==='hydration'||programMeals(existing).filter(meal=>meal.index<3).length===3);
   if(complete)continue;
   const source=sample.find(item=>item.kind===kind)!;
   const next:ProgramActivity={...source,id:existing?.id||`${program.id}:meal-plan:w${week}:d${day}:${kind}`,week,day,points:existing?.points||0};
   if(index>=0)activities[index]=next;else activities.push(next);
   changed=true;
  }
 }
 let result=changed?{...program,activities}:program;
 // Older editorial records used meal names without linked recipes. Supply full
 // recipes for those slots, retaining existing times and known ingredient edits.
 if(!preserveEdits&&!program.id.startsWith('custom-'))for(const activity of result.activities.filter(item=>item.kind==='meal')){
  const sample=template.activities.find(item=>item.kind==='meal'&&item.week===(activity.week-1)%template.weeks+1&&item.day===activity.day)!;
  for(const meal of programMeals(activity).filter(item=>item.index<4))if(!findMealDish(meal.text)&&!activity.mealIngredients?.[['Breakfast','Lunch','Dinner','Snack'][meal.index]]){
   const replacement=programMeals(sample).find(item=>item.index===meal.index);
   if(replacement)result=substituteMealDish(result,activity.id,meal.index,replacement.text.replace(/\.$/,''));
  }
 }
 // Refresh repetitive editorial menus as a whole; never manufacture variety
 // from a date, title suffix or tiny serving-size change.
 const counts=new Map<string,number>();
 for(const activity of result.activities.filter(item=>item.kind==='meal')){
  const key=JSON.stringify(programMeals(activity).filter(meal=>meal.index<4).map(meal=>findMealDish(meal.text)?.id||meal.text));
  counts.set(key,(counts.get(key)||0)+1);
 }
 const needsVariety=[...counts.values()].some(count=>count>4);
 const expanded=program.id.startsWith('nutrition-cuisine-')&&program.version>=6;
 if(needsVariety||!preserveEdits&&expanded&&restrictions.length){
  const cuisineIndex=nutritionCuisineIndex(program.title);
  const refreshed=result.activities.map(activity=>{
   if(activity.kind!=='meal'||activity.mealIngredients||activity.extraMeals?.length||preserveEdits&&programMeals(activity).some(meal=>!findMealDish(meal.text)))return activity;
   const titles=nutritionRoutineMeals((activity.week-1)*7+activity.day,program.weeks*7,cuisineIndex,restrictions,programCategory(program).label==='Muscle Gain');
   const slots=programMeals(activity).filter(meal=>meal.index<4);
   let next=activity;
   for(const slot of slots){const single=substituteMealDish({...program,activities:[next]},next.id,slot.index,titles[slot.index]);next=single.activities[0];}
   return next;
  });
  result={...result,activities:refreshed};
 }
 const plantOnly=restrictions.some(value=>['Vegan','Halal','Kosher'].includes(value));
 const noMeat=plantOnly||restrictions.some(value=>['Vegetarian','Pescatarian'].includes(value));
 const unused=(slot:number,candidates:string[])=>{
  const existing=new Set(result.activities.filter(item=>item.kind==='meal').flatMap(activity=>programMeals(activity).filter(meal=>meal.index===slot).map(meal=>findMealDish(meal.text)?.title)));
  return candidates.find(title=>!existing.has(title))||candidates[0];
 };
 const replacements:Record<string,string>={
  ...(noMeat?{'Chicken rice and vegetable bowl':unused(1,['Ginger tofu and vegetable rice bowl','Lemon lentil rice salad'])}:{}),
  ...(plantOnly||restrictions.includes('Vegetarian')?{'Lemon salmon with potatoes and broccoli':unused(2,['Tomato lentil stew with rice','Garlic tofu and broccoli with rice'])}:{}),
  ...(plantOnly?{'Egg and black-bean breakfast bowl':unused(0,['Ginger tofu rice bowl','Tomato and chickpea breakfast bowl'])}:{}),
  ...(plantOnly||restrictions.includes('Dairy-free')?{'Greek yogurt with berries':unused(3,['Steamed edamame','Roasted chickpeas'])}:{}),
 };
 for(const activity of result.activities.filter(item=>item.kind==='meal'))for(const meal of programMeals(activity)){
  const title=findMealDish(meal.text)?.title,replacement=title&&replacements[title];
  if(replacement)result=substituteMealDish(result,activity.id,meal.index,replacement);
 }
 return restrictions.length?{...result,dietaryPreferences:restrictions}:result;
}
