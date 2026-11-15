import type {PlanningLog} from "./logs";
import {sessionReportLogs} from "./sessionReporting";
import {workoutLoadInPounds} from "./loadUnitEvidence";
export type RecentLift={date:string;weight:number;reps:number;sessionId:string};
/** Best recorded load, then reps; one result per exercise per completed session. */
export function recentBenchmarks(logs:readonly PlanningLog[],now=new Date()):Record<string,RecentLift[]> {
 const cutoff=new Date(now);const day=cutoff.getDate();cutoff.setDate(1);cutoff.setMonth(cutoff.getMonth()-3);const last=new Date(cutoff.getFullYear(),cutoff.getMonth()+1,0).getDate();cutoff.setDate(Math.min(day,last));
 const result:Record<string,RecentLift[]>={};
 const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]/g,"");
 const aliases:Record<string,string>={benchpress:"bench-press",barbellbenchpress:"bench-press",squat:"squat",barbellsquat:"squat",backsquat:"squat",deadlift:"deadlift",barbelldeadlift:"deadlift",overheadpress:"overhead-press",dumbbellrow:"dumbbell-row",gobletsquat:"goblet-squat",pullups:"pull-ups",dips:"dips",pushups:"push-ups"};
 for(const log of sessionReportLogs(logs,now)) {
  for(const entry of log.entries) {
   const date=new Date(entry.date);if(!Number.isFinite(date.getTime())||date<cutoff||date>now)continue;
   const id=aliases[normalize(entry.exerciseId||"")] || aliases[normalize(entry.exerciseName)];if(!id)continue;
   const weight=workoutLoadInPounds(entry as unknown as Record<string,unknown>),reps=Number(entry.reps);
   if(weight===null||!Number.isInteger(reps)||reps<=0||Number(entry.sets)<=0)continue;
   const row={date:entry.date,weight,reps,sessionId:log.id};
   const list=result[id] ||= [];const existing=list.findIndex(item=>item.sessionId===log.id);
   if(existing<0)list.push(row);else if(weight>list[existing].weight||weight===list[existing].weight&&reps>list[existing].reps)list[existing]=row;
  }
 }
 for(const id of Object.keys(result))result[id]=result[id].sort((a,b)=>b.weight-a.weight||b.reps-a.reps||b.date.localeCompare(a.date));
 return result;
}

export type BenchmarkEdits=Record<string,{weight:number;reps:number}>;
/** Benchmark-only corrections never mutate completed workout records. */
export function applyBenchmarkEdits(history:Record<string,RecentLift[]>,edits:BenchmarkEdits={}):Record<string,RecentLift[]> {
 return Object.fromEntries(Object.entries(history).map(([id,rows])=>[id,rows.map(row=>{
  const edit=edits[`${id}:${row.sessionId}`];
  return edit&&Number.isFinite(edit.weight)&&edit.weight>=0&&Number.isInteger(edit.reps)&&edit.reps>0?{...row,weight:edit.weight,reps:edit.reps}:row;
 }).sort((a,b)=>b.weight-a.weight||b.reps-a.reps||b.date.localeCompare(a.date))]));
}

export function withProfileBenchmarks(history:Record<string,RecentLift[]>,profile:Record<string,unknown>,now=new Date()):Record<string,RecentLift[]> {
 const result={...history};const cutoff=new Date(now);cutoff.setMonth(cutoff.getMonth()-3);cutoff.setHours(0,0,0,0);
 for(const item of Array.isArray(profile.benchmarks)?profile.benchmarks:[]) {
  if(item.source==="rolling-workouts")continue;
  const match=String(item.current||"").match(/^(\d+(?:\.\d+)?)\s*(lb|lbs|kg)$/i),date=new Date(`${item.dateTested}T00:00:00`);
  if(!match||!Number.isFinite(date.getTime())||date<cutoff||date>now||Number(match[1])<=0)continue;
  const row={date:date.toISOString(),weight:Number(match[1])*(match[2].toLowerCase()==="kg"?2.2046226218:1),reps:Number(item.reps)||10,sessionId:`manual:${item.id}`};
  result[item.id]=[...(history[item.id]||[]),row];
 }
 return result;
}
