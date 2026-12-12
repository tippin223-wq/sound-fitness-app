import type {SharedProgram} from '../programs/types';
import {programMeals,substituteMealDish} from './programMeals';
import {dishTitle,findMealDish} from './mealDishes';
import {mealIngredientRows} from './mealNutrition';

function routineLetter(index:number){
 let label='';
 do{label=String.fromCharCode(65+index%26)+label;index=Math.floor(index/26)-1;}while(index>=0);
 return label;
}
/** Identify the full day's meals and portions, independently of dates and times. */
export function mealRoutineLabels(program:SharedProgram):Record<number,string>{
 const signatures=new Map<string,string>(),labels:Record<number,string>={};
 for(let day=1;day<=program.weeks*7;day++){
  const activities=program.activities.filter(activity=>activity.kind==='meal'&&(activity.week-1)*7+activity.day===day);
  if(!activities.length)continue;
  const meals=activities.flatMap(activity=>programMeals(activity).map(meal=>{
   const recipe=findMealDish(meal.text),ingredients=mealIngredientRows(activity,meal.index,recipe);
   return {type:meal.index<4?['Breakfast','Lunch','Dinner','Snack'][meal.index]:activity.extraMeals?.[meal.index-4]?.type,title:(recipe?.id||dishTitle(meal.text)).toLowerCase(),ingredients:ingredients?.map(row=>({food:row.foodId,grams:row.grams})).sort((a,b)=>a.food.localeCompare(b.food)||a.grams-b.grams)};
  }));
  const signature=JSON.stringify(meals);
  if(!signatures.has(signature))signatures.set(signature,routineLetter(signatures.size));
  labels[day]=signatures.get(signature)!;
 }
 return labels;
}

export function mealRoutineGroups(program:SharedProgram){
 const groups=new Map<string,{label:string;days:number[]}>();
 for(const [day,label] of Object.entries(mealRoutineLabels(program))){
  if(!groups.has(label))groups.set(label,{label,days:[]});
  groups.get(label)!.days.push(Number(day));
 }
 return [...groups.values()];
}

/** Routine edits apply to its existing occurrences, not unrelated program days. */
export function replaceRoutineDish(program:SharedProgram,days:readonly number[],index:number,title:string){
 let result=program;
 for(const activity of program.activities.filter(item=>item.kind==='meal'&&days.includes((item.week-1)*7+item.day)))result=substituteMealDish(result,activity.id,index,title);
 return result;
}
export function addRoutineDish(program:SharedProgram,days:readonly number[],title:string,type:'Breakfast'|'Lunch'|'Dinner'|'Snack',time:string,id:string):SharedProgram{
 return {...program,activities:program.activities.map(activity=>activity.kind==='meal'&&days.includes((activity.week-1)*7+activity.day)?{...activity,extraMeals:[...(activity.extraMeals||[]),{id:`${activity.id}:${id}`,type,time,dish:title}]}:activity)};
}
