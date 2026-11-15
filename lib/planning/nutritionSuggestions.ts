import type {GoalState} from "./goals";
import {nutritionTargetLimits} from "./nutritionTargetLimits";
/** One calculation shared by initial fills and per-loader suggestion resets. */
export function nutritionSuggestions(weightLb:number|null,suggestedCalories:number|null,intakeCalories?:string):Partial<Record<keyof typeof nutritionTargetLimits,string>> {
 if(weightLb===null||!Number.isFinite(weightLb)||weightLb<=0||suggestedCalories===null||!Number.isFinite(suggestedCalories)||suggestedCalories<=0)return {};
 const cap=(key:keyof typeof nutritionTargetLimits,value:number)=>Math.max(0,Math.min(nutritionTargetLimits[key],Math.round(value)));
 const targetCalories=cap("targetCalories",suggestedCalories);
 const intake=Number(intakeCalories),calories=Number.isFinite(intake)&&intake>0?Math.min(intake,nutritionTargetLimits.targetCalories):targetCalories;
 const protein=cap("targetProtein",weightLb/2.2046226218*1.6),fat=cap("targetFat",calories*.3/9);
 return {targetCalories:String(targetCalories),targetProtein:String(protein),targetFat:String(fat),targetCarbs:String(cap("targetCarbs",(calories-protein*4-fat*9)/4)),targetFiber:String(cap("targetFiber",calories/1000*14)),waterGoal:"64"};
}

export function nutritionSuggestionDefaults(goals:Partial<GoalState>,suggestions:Partial<Record<keyof typeof nutritionTargetLimits,string>>):Partial<GoalState> {
 const patch:Partial<GoalState>={};
 if(goals.nutritionDefaultsVersion!=="2")patch.nutritionDefaultsVersion="2";
 for(const [key,value] of Object.entries(suggestions)) {
  const field=key as keyof typeof nutritionTargetLimits;
  if(!goals.nutritionCustomTargets?.includes(field)&&goals[field]!==value)patch[field]=value;
 }
 return patch;
}
export function nutritionTargetChoice<T extends Partial<GoalState>>(goals:T,field:keyof typeof nutritionTargetLimits,value:string,suggestions:Partial<Record<keyof typeof nutritionTargetLimits,string>>):T {
 const custom=(goals.nutritionCustomTargets||[]).filter(item=>item!==field);
 if(Number(value)!==Number(suggestions[field]))custom.push(field);
 return {...goals,[field]:value,nutritionCustomTargets:custom};
}
