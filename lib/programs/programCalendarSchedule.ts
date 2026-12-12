import type {LocalWeeklyPlan,LocalPlanDay} from '../localData/workoutPlanData';
export const allPlanDays=(plan:LocalWeeklyPlan)=>[...(Array.isArray(plan.days)?plan.days:[]),...(Array.isArray(plan.programDays)?plan.programDays:[])];
/** Materialize the saved recurring routine once; existing dated edits remain authoritative. */
export function withProgramCalendarSchedule(plan:LocalWeeklyPlan,weeks:number,options?:{refreshFrom?:LocalWeeklyPlan;isCompleted?:(id:string)=>boolean}):LocalWeeklyPlan{
 if(!Number.isInteger(weeks)||weeks<1||weeks>52)return plan;
 const existing=new Map((plan.programDays||[]).map(day=>[day.date,day]));
 const programDays:LocalPlanDay[]=[];
 for(let week=1;week<weeks;week++)for(const day of plan.days){
  const date=new Date(`${day.date}T12:00:00`);date.setDate(date.getDate()+week*7);
  const value=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const saved=existing.get(value),prior=options?.refreshFrom?.days.find(old=>old.date===day.date);
  const expected=prior?{...prior,id:`${prior.id}:program-week-${week+1}`,date:value,assignments:prior.assignments.map(assignment=>({...assignment,id:`${assignment.id}:program-week-${week+1}`}))}:undefined;
  const preserve=saved&&(!options?.refreshFrom||!expected||JSON.stringify(saved)!==JSON.stringify(expected)||saved.assignments.some(assignment=>options.isCompleted?.(assignment.id)));
  programDays.push(preserve?saved:{...day,id:`${day.id}:program-week-${week+1}`,date:value,assignments:day.assignments.map(assignment=>({...assignment,id:`${assignment.id}:program-week-${week+1}`}))});
 }
 const retainedDates=new Set(programDays.map(day=>day.date));
 for(const old of plan.programDays||[])if(!retainedDates.has(old.date)&&(!options?.refreshFrom||old.assignments.some(assignment=>options.isCompleted?.(assignment.id))))throw new Error('Review dated workouts before shortening this program. Completed sessions remain preserved.');
 if(plan.settings?.programDurationWeeks===weeks&&JSON.stringify(plan.programDays||[])===JSON.stringify(programDays))return plan;
 return {...plan,settings:{...plan.settings!,programDurationWeeks:weeks},programDays};
}
