"use client";
import {proteinText,calorieText} from "@/lib/nutrition/mealNutrition";
import {nutritionMenuTotals} from "@/lib/nutrition/nutritionProgramDirection";
import {useMemo} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import type {SharedProgram} from '@/lib/programs/types';
import MealRoutineBrowser from './MealRoutineBrowser';
import NutritionDayInfo,{type NutritionDayTargets} from './NutritionDayInfo';
import {mealRoutineLabels} from '@/lib/nutrition/mealRoutines';
import routineStyles from './MealScheduleTimeline.module.css';

const monthColors=['#93c5fd','#f9a8d4','#86efac','#c4b5fd','#fda4af','#fbbf24','#fb923c','#facc15','#a3e635','#fb923c','#c4b5fd','#7dd3fc'];
export default function MealScheduleTimeline({program,programDay:day,startDate,nutritionTargets,onProgramChange,hasPrevious,hasNext,onStep}:{
 program:SharedProgram; programDay:number; startDate?:string; nutritionTargets?:NutritionDayTargets;
 onProgramChange?:(program:SharedProgram)=>void; hasPrevious:boolean; hasNext:boolean; onStep:(direction:number)=>void;
}){
 const routines=useMemo(()=>mealRoutineLabels(program),[program.activities,program.weeks]);
 const menu=nutritionMenuTotals(program,day);
 const date=startDate?new Date(`${startDate}T12:00:00`):null;
 const dated=date&&Number.isFinite(date.getTime())?date:null;
 if(dated)dated.setDate(dated.getDate()+day-1);
 return <nav className={routineStyles.singleDay} aria-label="Program meal schedule">
  <button type="button" aria-label="Previous day" disabled={!hasPrevious} onClick={()=>onStep(-1)}><ChevronLeft/></button>
  <div className={routineStyles.dayHeader}>
   {routines[day]&&<MealRoutineBrowser program={program} label={routines[day]} onChange={onProgramChange}/>}
   <div className={routineStyles.dayText}>
    <div aria-live="polite" aria-atomic="true">
     <strong>Day {day} of {program.weeks*7}</strong>
     {dated&&<span style={{color:monthColors[dated.getMonth()]}}>{dated.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span>}
    </div>
    <div className={routineStyles.dayCalories}>
     <span>{calorieText(menu.calories)}<b>{proteinText(menu.protein)}</b></span>
     <NutritionDayInfo day={day} calories={menu.calories??undefined} protein={menu.protein??undefined} targets={nutritionTargets}/>
    </div>
   </div>
  </div>
  <button type="button" aria-label="Next day" disabled={!hasNext} onClick={()=>onStep(1)}><ChevronRight/></button>
 </nav>;
}
