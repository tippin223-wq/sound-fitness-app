import {mealDishes} from '../nutrition/mealDishes';
import {mealDishMatchesDiet} from '../nutrition/mealDiet';
import {mealNutrition} from '../nutrition/mealNutrition';
import {dietaryNutritionPrograms} from './dietaryNutritionPrograms';
import type {SharedProgram} from './types';

const styles = [
 {key:'quick',title:'High-Protein Quick Prep',weeks:4,focus:'Quick meals with a sweet, high-protein snack when your dietary preferences allow.'},
 {key:'plant',title:'High-Protein Plant Kitchen',weeks:6,focus:'Rotate tofu, beans, lentils and edamame throughout the week.'},
 {key:'variety',title:'High-Protein Variety',weeks:8,focus:'Try a different combination of protein sources each day.'},
] as const;
type Style = typeof styles[number];
const slots=['Breakfast','Lunch','Dinner','Snack'];
const proteins=mealDishes.map(dish=>({dish,grams:mealNutrition(dish.ingredientItems)?.protein??0}));

function menu(style:Style,restrictions:readonly string[]){
 const diet=style.key==='plant'?[...restrictions,'Vegan']:restrictions;
 const pools=slots.map(slot=>proteins.filter(({dish,grams})=>
   grams>=(slot==='Snack'?15:25)&&dish.mealTypes.includes(slot)&&mealDishMatchesDiet(dish,diet)
 ).sort((a,b)=>style.key==='quick'?(a.dish.prep?.activeMinutes??Infinity)-(b.dish.prep?.activeMinutes??Infinity):b.grams-a.grams));
 // Reserve dessert before choosing breakfast because shakes can fill both slots.
 const desserts=style.key==='quick'?[
  'chocolate-banana-protein-shake','strawberry-greek-yogurt-oat-cup',
  'apple-cinnamon-greek-yogurt-bowl','cottage-cheese-berry-bowl',
  'banana-cinnamon-greek-yogurt-parfait','lemon-berry-greek-yogurt','orange-cinnamon-greek-yogurt',
 ].flatMap(id=>pools[3].filter(({dish})=>dish.id===id)):[];
 return (day:number)=>{
  const used=new Set<string>();
  const dessert=desserts.length?desserts[day%desserts.length].dish:undefined;
  if(dessert)used.add(dessert.id);
  return pools.map((pool,i)=>{
   if(i===3&&dessert)return dessert.title;
   const size=style.key==='quick'?Math.min(pool.length,7):pool.length;
   const start=(day+Math.floor(day/size)+i*3)%size;
   const pick=pool.slice(start,size).concat(pool.slice(0,start)).find(({dish})=>!used.has(dish.id))??pool[start];
   used.add(pick.dish.id);
   return pick.dish.title;
  });
 };
}

function build(style:Style,restrictions:readonly string[]):SharedProgram{
 // Reuse the matching calendar, hydration activities and reward schedule.
 const base=dietaryNutritionPrograms.find(p=>p.weeks===style.weeks&&p.category==='Sustainable Eating')!;
 const id='nutrition-protein-'+style.key;
 const select=menu(style,restrictions);
 return {...base,id,title:style.title,version:1,category:'nutrition',
  audience:style.focus+' Core portions provide at least 25 g protein per main meal and 15 g per snack. Adjust to your needs.',
  dietaryPreferences:style.key==='plant'?['Vegan']:['Omnivore'],
  nutritionPolicy:base.nutritionPolicy?.replace('Default: unrestricted omnivore menu.',style.key==='plant'?'Default: plant-based menu.':'Default: unrestricted omnivore menu.'),
  rewards:base.rewards.map(r=>({...r,id:id+':v1:level:'+r.level,asset:r.asset.replace(base.id,id)})),
  activities:base.activities.map(a=>{
   const copy={...a,id:id+':v1:w'+a.week+':d'+a.day+':'+a.kind};
   if(a.kind!=='meal')return copy;
   const [breakfast,lunch,dinner,snack]=select((a.week-1)*7+a.day-1);
   const title='High-protein daily menu';
   return {...copy,title,signal:{...a.signal,title},prescription:`Breakfast: ${breakfast}. Lunch: ${lunch}. Dinner: ${dinner}. Optional snack to meet your target: ${snack}. ${style.focus}`};
  })};
}

export const highProteinPrograms=styles.map(style=>build(style,[]));
export function adaptProteinMenu(program:SharedProgram,restrictions:string[]){
 const style=styles.find(s=>program.id==='nutrition-protein-'+s.key);
 if(!style)return program;
 const selected=style.key==='plant'?[...new Set(['Vegan',...restrictions])]:restrictions;
 const scheduled=build(style,selected);
 const menus=new Map(scheduled.activities.filter(a=>a.kind==='meal').map(a=>[a.id,a.prescription]));
 return {...program,dietaryPreferences:selected,activities:program.activities.map(a=>{
  const prescription=menus.get(a.id);
  return prescription&&!a.mealIngredients&&!a.extraMeals?.length?{...a,prescription}:a;
 })};
}
