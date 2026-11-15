import {exerciseTargetCatalog} from "./exerciseTargetCatalog";
import type {GoalState} from "./goals";
import type {RecentLift} from "./recentBenchmarks";
export type StrengthBenchmark={value:number;reps:number};
export function strengthBenchmarkValues(history:Record<string,RecentLift[]>,profile:Record<string,unknown>={},now=new Date()):Record<string,StrengthBenchmark> {
 const values:Record<string,StrengthBenchmark>={};
 const cutoff=new Date(now);const day=cutoff.getDate();cutoff.setDate(1);cutoff.setMonth(cutoff.getMonth()-3);cutoff.setDate(Math.min(day,new Date(cutoff.getFullYear(),cutoff.getMonth()+1,0).getDate()));cutoff.setHours(0,0,0,0);
 for(const item of Array.isArray(profile.benchmarks)?profile.benchmarks:[]) {
  const date=new Date(`${item.dateTested}T00:00:00`),match=String(item.current||"").match(/^(\d+(?:\.\d+)?)\s*(lb|lbs|kg|reps)$/i);
  if(!match||!Number.isFinite(date.getTime())||date<cutoff||date>now||Number(match[1])<=0)continue;
  values[item.id]={value:Number(match[1])*(match[2].toLowerCase()==="kg"?2.2046226218:1),reps:Number(item.reps)||10};
 }
 for(const [id,rows] of Object.entries(history))if(rows[0])values[id]={value:rows[0].weight,reps:rows[0].reps};
 return values;
}
export const strengthTargetExerciseIds:Record<string,string>={benchTarget:"bench-press",squatTarget:"squat",deadliftTarget:"deadlift"};
export function applyStrengthBenchmarkFloors<T extends Partial<GoalState>>(goals:T,benchmarks:Record<string,StrengthBenchmark>):T {
 const next={...goals};
 for(const [key,id] of Object.entries(strengthTargetExerciseIds)) {
  const field=key as keyof typeof strengthTargetExerciseIds;const best=benchmarks[id];
  if(best&&Number((goals as Record<string,unknown>)[field])>0)(next as Record<string,unknown>)[field]=String(Math.max(Number((goals as Record<string,unknown>)[field]),Math.round(best.value*10)/10));
 }
 next.additionalTargets=goals.additionalTargets?.map(item=>{const best=benchmarks[item.id];return best&&exerciseTargetCatalog.find(def=>def.id===item.id)?.unit.startsWith("lb")&&Number(item.value)>0?{...item,value:String(Math.max(Number(item.value),Math.round(best.value*10)/10))}:item;});
 return next;
}
