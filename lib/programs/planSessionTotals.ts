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
export function sessionStatus(row:{assignmentId:string|null;date:string},completed:(id:string)=>boolean,today:string){
 if(row.assignmentId&&completed(row.assignmentId))return "Completed";
 return row.date<today?"Missed":"Planned";
}

export function planSessionTotals(plan:LocalWeeklyPlan,catalogWeeks:number|undefined,completed:(id:string)=>boolean,today:string){
 const weeks=planProgramWeeks(plan,catalogWeeks);
 const weekly=plan.days.reduce((count,day)=>count+day.assignments.length,0);
 const rows=planSessionLedger(plan,weeks??1);
 const total=weeks===null&&!plan.programDays?.length?null:rows.length;
 let done=0,missed=0;
 for(const row of rows){
  const status=sessionStatus(row,completed,today);
  if(status==="Completed")done++;
  if(status==="Missed")missed++;
 }
 return {weeks,weekly,total,completed:done,missed:total===null?null:missed,remaining:total===null?null:total-done-missed};
}

export function planSessionLedger(plan:LocalWeeklyPlan,weeks:number){
 if(plan.programDays?.length)return [...plan.days,...plan.programDays].flatMap(day=>day.assignments.map(assignment=>({id:assignment.id,assignmentId:assignment.id,week:Math.floor((Date.parse(`${day.date}T00:00:00Z`)-Date.parse(`${plan.weekStartDate}T00:00:00Z`))/86400000/7)+1,date:day.date,time:assignment.time||'',title:assignment.templateTitle}))).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 return Array.from({length:weeks},(_,week)=>plan.days.flatMap(day=>day.assignments.map(assignment=>{
  const date=new Date(`${day.date}T12:00:00`);date.setDate(date.getDate()+week*7);
  return {id:`${assignment.id}:week-${week+1}`,assignmentId:week===0?assignment.id:null,week:week+1,date:`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`,time:assignment.time||"",title:assignment.templateTitle};
 }))).flat().sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
}
