"use client";
import Image from 'next/image';
import {programMeals as meals,substituteMealDish} from '@/lib/nutrition/programMeals';
import {mealIngredientKey,mealIngredientRows,mealNutrition,calorieText} from '@/lib/nutrition/mealNutrition';
import MealIngredientsEditor from './MealIngredientsEditor';
import {findMealDish,dishTitle} from '@/lib/nutrition/mealDishes';
import {useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {ChevronRight,Sunrise,Sun,Apple,Moon,UtensilsCrossed,Pencil,X} from 'lucide-react';
import type {SharedProgram} from '@/lib/programs/types';
import type {NutritionDayTargets} from "./NutritionDayInfo";
import MealDetailsInfo from './MealDetailsInfo';
import MealOrbitCarousel from './MealOrbitCarousel';
import AddMealButton from './AddMealButton';
import MealIngredientPages from './MealIngredientPages';
import MealScheduleTimeline from './MealScheduleTimeline';
import reviewStyles from './ProgramWorkoutReview.module.css';
import styles from './NutritionProgramReview.module.css';
const names=['Breakfast','Lunch','Dinner','Snack'];
const mealIcons={Breakfast:Sunrise,Lunch:Sun,Dinner:Moon,Snack:Apple};
const defaultTimes=['08:00','12:00','18:00','15:00'];
function clock(time:string){const [hour,minute]=time.split(':').map(Number);return `${hour%12||12}:${String(minute).padStart(2,'0')} ${hour>=12?'PM':'AM'}`;}

function letter(index:number){return String.fromCharCode(65+index%26)+(index>=26?Math.floor(index/26):'');}
export default function NutritionProgramReview({program,programDay,planStartDate,dailyCalories,nutritionTargets,initialMealIndex=0,onDayChange,onChange,onProceed,proceedDisabled}:{program:SharedProgram;programDay:number;planStartDate?:string;dailyCalories?:number;nutritionTargets?:NutritionDayTargets;initialMealIndex?:number;onDayChange?:(day:number,index:number)=>void;onChange?:(program:SharedProgram)=>void;onProceed?:()=>void;proceedDisabled?:boolean}){
 const [mealIndex,setMealIndex]=useState(initialMealIndex),[editing,setEditing]=useState(false),[draft,setDraft]=useState(''),[draftTime,setDraftTime]=useState('08:00');
 const total=program.weeks*7,currentDay=Math.min(programDay,total),week=Math.ceil(currentDay/7),weekday=(currentDay-1)%7+1;
 const today=program.activities.filter(activity=>activity.week===week&&activity.day===weekday),activity=today.find(activity=>activity.kind==='meal'),options=activity?meals(activity).sort((a,b)=>{const time=(index:number)=>(index>=4?activity.extraMeals?.[index-4]?.time:activity.mealTimes?.[names[index]])||defaultTimes[index]||'16:00';return time(a.index).localeCompare(time(b.index))||a.index-b.index;}):[],selected=options.find(meal=>meal.index===mealIndex)||options[0];
 const variants=useMemo(()=>{const result=Array.from({length:4},()=>[] as string[]);for(const item of program.activities.filter(item=>item.kind==='meal'))for(const meal of meals(item))if(!(result[meal.index]||=[]).includes(meal.text))result[meal.index].push(meal.text);return result;},[program.activities]);
 const mealName=selected?(names[selected.index]||activity?.extraMeals?.[selected.index-4]?.type||"Meal"):"Meal";
 const recipe=selected?findMealDish(selected.text):undefined;
 const ingredientRows=activity&&selected?mealIngredientRows(activity,selected.index,recipe):undefined;
 const nutrients=mealNutrition(ingredientRows);
 const sourceReference=ingredientRows?.find(row=>row.foodReference)?.foodReference;
 const photoRecipe=recipe&&[...new Set(ingredientRows?.filter(row=>row.foodId!=='water').map(row=>row.foodId))].sort().join(',')===[...new Set(recipe.ingredientItems.filter(row=>row.foodId!=='water').map(row=>row.foodId))].sort().join(',')?recipe:undefined;
 const title=selected?`${mealName} ${letter(variants[selected.index].indexOf(selected.text))}`:'Daily meal plan';
 return <section className={styles.review} aria-label="Nutrition program meals">
  {photoRecipe&&<figure className={styles.dishPhoto}><Image unoptimized key={photoRecipe.id} src={photoRecipe.image.src} alt={photoRecipe.image.alt} width={1024} height={683} sizes="(max-width: 760px) 100vw, 760px" loading="lazy"/><figcaption>Illustrative image</figcaption></figure>}
  <section className={styles.meal} aria-label={title}>
   <MealScheduleTimeline onProgramChange={onChange} nutritionTargets={nutritionTargets} dailyCalories={dailyCalories} startDate={planStartDate} program={program} programDay={programDay} onSelect={(day,index)=>{onDayChange?.(day,index);setMealIndex(index);setEditing(false);}}/>

   {selected&&<div className={styles.dishContent}><MealOrbitCarousel items={options.map(meal=>({id:meal.index,name:names[meal.index]||activity?.extraMeals?.[meal.index-4]?.type||'Meal',time:(meal.index>=4?activity?.extraMeals?.[meal.index-4]?.time:activity?.mealTimes?.[names[meal.index]])||defaultTimes[meal.index]||'16:00'}))} selected={Math.max(0,options.findIndex(meal=>meal.index===selected?.index))} calories={calorieText(nutrients?.calories)} onSelect={index=>{setMealIndex(options[index].index);setEditing(false);}} tools={<>{selected&&onChange&&<button type="button" className={styles.mealEditPencil} aria-label="Edit selected meal and time" onClick={()=>{setDraft(selected.text);setDraftTime((selected.index>=4?activity?.extraMeals?.[selected.index-4]?.time:activity?.mealTimes?.[names[selected.index]])||defaultTimes[selected.index]||'16:00');setEditing(true);}}><Pencil/></button>}{onChange&&<AddMealButton program={program} day={programDay} onChange={onChange} onAdded={index=>{setMealIndex(index);setEditing(false);}}/>}</>}/><div className={styles.mealHeading}><h3>{selected?dishTitle(selected.text):title}</h3>{selected&&<MealDetailsInfo mealType={mealName} recipe={recipe} image={photoRecipe?.image} modified={Boolean(activity?.mealIngredients?.[mealIngredientKey(activity,selected.index)])} nutrients={nutrients} onSubstitute={onChange&&activity?dish=>onChange(substituteMealDish(program,activity.id,selected.index,dish.title)):undefined} title={dishTitle(selected.text)} ingredients={ingredientRows?.map(item=>item.label)||[]} alternatives={variants[selected.index].filter(text=>text!==selected.text).map(text=>text.split(' (')[0].replace(/\.$/,''))}/>}</div><div className={styles.dishIngredients}><p className={styles.mealDescription}>{recipe?.description||(sourceReference?`Food reference: ${sourceReference.dataset}.`:'Your custom meal.')}</p><h4 className={styles.ingredientHeading}>Ingredients{onChange&&activity&&selected&&<MealIngredientsEditor ingredients={ingredientRows||[]} onSave={rows=>onChange({...program,activities:program.activities.map(item=>item.id===activity.id?{...item,mealIngredients:{...item.mealIngredients,[mealIngredientKey(item,selected.index)]:rows}}:item)})}/>}</h4>{ingredientRows?<MealIngredientPages key={`${recipe?.id||selected.index}`} ingredients={ingredientRows} restrictions={program.dietaryPreferences} onSubstitute={onChange&&activity&&selected?replacement=>onChange({...program,activities:program.activities.map(item=>item.id===activity.id?{...item,mealIngredients:{...item.mealIngredients,[mealIngredientKey(item,selected.index)]:ingredientRows.map(row=>row.id===replacement.id?replacement:row)}}:item)}):undefined}/>:<p>Ingredients have not been listed for this custom dish.</p>}</div></div>}
   {editing&&selected&&activity&&createPortal(<dialog className={styles.mealDialog} aria-label={`Edit ${title}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setEditing(false)}><button type="button" className={styles.dialogClose} aria-label="Close meal editor" onClick={()=>setEditing(false)}><X/></button><h2>Edit {title}</h2><form className={styles.addMealForm} onSubmit={event=>{event.preventDefault();if(!draft.trim()||!draftTime)return;onChange?.({...program,activities:program.activities.map(item=>item.id===activity.id?{...item,...(selected.index>=4?{extraMeals:item.extraMeals?.map((meal,index)=>index===selected.index-4?{...meal,dish:draft.trim(),time:draftTime}:meal)}:{prescription:item.prescription.replace(selected.text,draft.trim().replace(/\.?$/,'.')),mealTimes:{...item.mealTimes,[names[selected.index]]:draftTime}})}:item)});setEditing(false);}}><label>Meal<textarea value={draft} onChange={event=>setDraft(event.target.value)} required/></label><label>Time<input type="time" step="300" value={draftTime} onChange={event=>setDraftTime(event.target.value)} required/></label><button type="submit" disabled={!draft.trim()||!draftTime}>Save meal</button></form></dialog>,document.body)}
  </section>

  {today.filter(activity=>activity.kind==='review'||activity.kind==='lesson').map(item=><details key={item.id}><summary>{item.title}</summary><p>{item.prescription}</p></details>)}
  {onProceed&&<div className={`${reviewStyles.sessionExerciseActions} ${styles.mealProceedRow}`}><button className={reviewStyles.reviewProceed} type="button" disabled={proceedDisabled} onClick={onProceed}>Proceed <ChevronRight/></button></div>}
 </section>;
}
