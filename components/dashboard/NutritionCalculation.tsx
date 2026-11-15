import {nutritionTargetLimits} from "@/lib/planning/nutritionTargetLimits";
import type {CalorieCalculation} from "@/lib/planning/goalCalorieSuggestion";
import type {GoalState} from "@/lib/planning/goals";
const n=(value:number)=>Number(value.toFixed(2)).toLocaleString("en-US",{maximumFractionDigits:2});
export default function NutritionCalculation({field,weightLb,intake,suggestions,calculation}:{field:string;weightLb?:number;intake:string;suggestions:Partial<GoalState>;calculation?:CalorieCalculation}) {
 const result=Number(suggestions[field as keyof GoalState]);
 if(suggestions[field as keyof GoalState]==null)return <p>Add your Profile details and goal timeline to calculate this suggestion.</p>;
 const calories=Math.min(Number(intake)||Number(suggestions.targetCalories),nutritionTargetLimits.targetCalories),kg=(weightLb||0)/2.2046226218;
 let lines:string[]=[];
 if(field==="targetCalories"&&calculation) {
  const c=calculation;
  lines=[`Weight: ${n(c.weightLb)} lb ÷ 2.20462 = ${n(c.weightKg)} kg`,
  `Resting energy: (10 × ${n(c.weightKg)}) + (6.25 × ${n(c.heightCm)}) − (5 × ${c.age}) ${c.sexOffset>=0?"+":"−"} ${Math.abs(c.sexOffset)} = ${n(c.resting)} cal/day`,
  `Maintenance: ${n(c.resting)} × ${c.activityFactor} = ${n(c.rawMaintenance)} cal/day → ${n(Math.round(c.rawMaintenance/50)*50)} displayed (nearest 50)`,
  `Goal adjustment: (${n(c.goalWeightLb)} − ${n(c.weightLb)}) × 3,500 ÷ ${c.days} days = ${n(c.desiredAdjustment)} cal/day`,
  `Applied adjustment: ${n(c.appliedAdjustment)} cal/day after the goal-direction rules and −500 / +250 limits`,
  `Intake: max(${n(c.floor)} minimum, ${n(c.rawMaintenance)} + ${n(c.appliedAdjustment)}) = ${n(Math.max(c.floor,c.rawMaintenance+c.appliedAdjustment))} cal/day`,
  `Round up to 50: ${n(Math.ceil(Math.max(c.floor,c.rawMaintenance+c.appliedAdjustment)/50)*50)} cal/day`];
 } else if(field==="targetProtein")lines=[`${n(weightLb||0)} lb ÷ 2.20462 = ${n(kg)} kg`,`${n(kg)} kg × 1.6 g/kg = ${n(kg*1.6)} g/day`];
 else if(field==="targetFat")lines=[`${n(calories)} cal/day × 0.30 = ${n(calories*.3)} cal from fat`,`${n(calories*.3)} ÷ 9 cal/g = ${n(calories*.3/9)} g/day`];
 else if(field==="targetCarbs") {const protein=Number(suggestions.targetProtein),fat=Number(suggestions.targetFat);lines=[`Protein allocation: ${n(protein)} g × 4 = ${n(protein*4)} cal`,`Fat allocation: ${n(fat)} g × 9 = ${n(fat*9)} cal`,`(${n(calories)} − ${n(protein*4)} − ${n(fat*9)}) ÷ 4 = ${n((calories-protein*4-fat*9)/4)} g/day`];}
 else if(field==="targetFiber")lines=[`${n(calories)} cal/day ÷ 1,000 × 14 g = ${n(calories/1000*14)} g/day`];
 else if(field==="waterGoal")lines=[`App starting value: 64 US fl oz/day`,`64 × 29.5735 = 1,892.7 mL ≈ 1.89 L/day. This is a default, not a calculated personal requirement.`];
 return <section aria-label="Your worked calculation" className="my-3 space-y-2 text-sm"><h3 className="font-bold text-amber-200">Your calculation</h3><ol className="list-decimal space-y-2 pl-5 text-slate-200">{lines.map((line,index)=><li key={index}>{line}</li>)}</ol><p className="font-bold text-amber-100">Suggestion after rounding and control limits: {n(result)} {field==="targetCalories"?"cal/day":field==="waterGoal"?"oz/day":"g/day"}</p>{field==="targetCarbs"&&<small className="text-slate-400">Uses the suggested protein and fat allocations; a negative remainder is kept at zero.</small>}</section>;
}
