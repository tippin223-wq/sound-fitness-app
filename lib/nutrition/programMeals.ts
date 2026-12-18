import type {ProgramActivity,SharedProgram} from '../programs/types';
const labels=['Breakfast','Lunch','Dinner','Optional snack to meet your target'] as const;
export function programMeals(activity:ProgramActivity){return [...labels.map((label,index)=>{const start=activity.prescription.indexOf(label+': ');if(start<0)return null;const from=start+label.length+2,next=index<3?activity.prescription.indexOf(labels[index+1]+': ',from):-1;const text=activity.prescription.slice(from,next<0?undefined:next).trim();return {index,text:index===3?text.split('. ')[0].replace(/\.+$/,'')+'.':text};}).filter((meal):meal is {index:number;text:string}=>meal!==null),...(activity.extraMeals||[]).map((meal,index)=>({index:index+4,text:meal.dish}))];}

/** Replace one scheduled meal, retaining its time and all other days and slots. */
export function substituteMealDish(program:SharedProgram,activityId:string,index:number,title:string):SharedProgram{
 const activity=program.activities.find(item=>item.id===activityId&&item.kind==='meal');
 const current=activity&&programMeals(activity).find(meal=>meal.index===index),name=title.trim();
 if(!activity||!current||!name)return program;
 const key=index<4?['Breakfast','Lunch','Dinner','Snack'][index]:activity.extraMeals?.[index-4]?.id||`meal-${index}`;
 const ingredients={...activity.mealIngredients};delete ingredients[key];
 let modified:ProgramActivity;
 if(index>=4){modified={...activity,extraMeals:activity.extraMeals?.map((meal,slot)=>slot===index-4?{...meal,dish:name}:meal),mealIngredients:Object.keys(ingredients).length?ingredients:undefined};}
 else{const label=labels[index]+': ',start=activity.prescription.indexOf(label)+label.length;
 modified={...activity,prescription:activity.prescription.slice(0,start)+name.replace(/\.$/,'')+'.'+activity.prescription.slice(start+current.text.length),mealIngredients:Object.keys(ingredients).length?ingredients:undefined};}
 return {...program,activities:program.activities.map(item=>item.id===activity.id?modified:item)};
}

const names = ["Breakfast", "Lunch", "Dinner", "Snack"];
const defaults = ["08:00", "12:00", "18:00", "15:00"];

export function mealSlot(activity:ProgramActivity,index:number){
  const extra=activity.extraMeals?.[index-4];
  return {
    name: extra?.type ?? names[index] ?? "Meal",
    time: extra?.time || activity.mealTimes?.[names[index]] || defaults[index] || "16:00",
  };
}
