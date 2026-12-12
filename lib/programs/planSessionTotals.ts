import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
export function planProgramWeeks(plan:LocalWeeklyPlan,catalogWeeks?:number):number|null {
 const valid=(n:unknown)=>Number.isInteger(n)&&Number(n)>=1&&Number(n)<=52;
 try {const edit=JSON.parse(plan.settings?.workoutChanges||"{}");if(valid(edit.weekLayout?.weeks))return edit.weekLayout.weeks;}catch{}
 if(valid(plan.settings?.programDurationWeeks))return plan.settings!.programDurationWeeks!;
 try {const custom=JSON.parse(plan.settings?.customProgram||"null");if(valid(custom?.weeks))return custom.weeks;}catch{}
 if(valid(catalogWeeks))return catalogWeeks!;
 return plan.settings?.catalogProgramId?null:1;
}
/** Full recurring-program totals; completion is counted from actual assignment evidence. */
export function planSessionTotals(plan:LocalWeeklyPlan,catalogWeeks:number|undefined,completed:(id:string)=>boolean){
 const weeks=planProgramWeeks(plan,catalogWeeks),assignments=plan.days.flatMap(day=>day.assignments);
 const scheduled=plan.programDays?.length?[...assignments,...plan.programDays.flatMap(day=>day.assignments)]:assignments;
 const total=plan.programDays?.length?scheduled.length:weeks===null?null:assignments.length*weeks;
 const done=scheduled.filter(assignment=>completed(assignment.id)).length;
 return {weeks,weekly:assignments.length,total,completed:done,remaining:total===null?null:Math.max(0,total-done)};
}

export function planSessionLedger(plan:LocalWeeklyPlan,weeks:number){
 if(plan.programDays?.length)return [...plan.days,...plan.programDays].flatMap(day=>day.assignments.map(assignment=>({id:assignment.id,assignmentId:assignment.id,week:Math.floor((Date.parse(`${day.date}T00:00:00Z`)-Date.parse(`${plan.weekStartDate}T00:00:00Z`))/86400000/7)+1,date:day.date,time:assignment.time||'',title:assignment.templateTitle}))).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 return Array.from({length:weeks},(_,week)=>plan.days.flatMap(day=>day.assignments.map(assignment=>{
  const date=new Date(`${day.date}T12:00:00`);date.setDate(date.getDate()+week*7);
  return {id:`${assignment.id}:week-${week+1}`,assignmentId:week===0?assignment.id:null,week:week+1,date:`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`,time:assignment.time||"",title:assignment.templateTitle};
 }))).flat().sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
}
