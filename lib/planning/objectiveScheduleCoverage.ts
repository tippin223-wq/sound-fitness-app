import {allPlanDays} from "../programs/programCalendarSchedule";
import type {GoalState} from "./goals";
import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
import {workoutTemplateContentVersion,type LocalWorkoutBuilderTemplate,type LocalWorkoutBuilderSelectedExercise} from "../localData/workoutBuilderData";
import {exerciseLibrary} from "../training/exerciseLibrary";
import {parseLocationSchedule} from "./locationTrainingSchedule";
import {validDateOnly} from "./dates";
import {compoundScheduleTargets,goalScheduleMinutes,type ObjectiveScheduleTarget} from "./objectiveScheduleTargets";

const typeFor=(direction:string)=>direction==="Conditioning"?"Cardio":["Mobility","Recovery"].includes(direction)?"Recovery":"Strength";
const patterns:Record<string,{category:string;areas:string[]}>={
 squat:{category:"Squat",areas:["Thighs","Glutes","Core"]},hinge:{category:"Hinge",areas:["Thighs","Glutes","Back"]},deadlift:{category:"Hinge",areas:["Thighs","Glutes","Back"]},
 lunge:{category:"Squat",areas:["Thighs","Glutes"]},"step up":{category:"Squat",areas:["Thighs","Glutes"]},"hip thrust":{category:"Hinge",areas:["Glutes"]},"hip thrust / bridge":{category:"Hinge",areas:["Glutes"]},
 "chest press":{category:"Push",areas:["Chest","Arms","Shoulders"]},"horizontal push":{category:"Push",areas:["Chest","Arms","Shoulders"]},"shoulder press":{category:"Push",areas:["Shoulders","Arms"]},"overhead press":{category:"Push",areas:["Shoulders","Arms"]},"vertical push":{category:"Push",areas:["Shoulders","Arms"]},
 row:{category:"Pull",areas:["Back","Arms"]},"horizontal pull":{category:"Pull",areas:["Back","Arms"]},"vertical pull":{category:"Pull",areas:["Back","Arms"]},
};
export function compound(exercise:LocalWorkoutBuilderSelectedExercise){
 const exact=exerciseLibrary.filter(item=>item.id===exercise.id);
 const named=exact.length?exact:exerciseLibrary.filter(item=>item.name===exercise.name);
 const source=named.length===1?named[0]:null;
 const pattern=String(source?.pattern||exercise.coreMovementPattern||exercise.pattern||"").toLowerCase().replace(/[-_]/g," ").trim();
 return patterns[pattern]||null;
}
/** Count only dated, active, goal-linked assignments with verified workouts and times. */
export function objectiveScheduleCoverage(goal:Partial<GoalState>,goalId:string|undefined,target:ObjectiveScheduleTarget,plans:LocalWeeklyPlan[],templates:LocalWorkoutBuilderTemplate[]){
 const empty={scheduled:0,percent:0,checked:false,detail:`0 / ${target.required} ${target.kind==="minutes"?"min":"compound blocks"} / week · 0%`};
 const start=goal.goalStartDate||"",end=goal.goalDeadline||"";
 if(!goalId||!validDateOnly(start)||!validDateOnly(end)||end<start||target.required<=0)return empty;
 const first=Date.parse(`${start}T00:00:00Z`),length=Math.round((Date.parse(`${end}T00:00:00Z`)-first)/86400000)+1;
 if(length>367)return empty;
 const buckets=compoundScheduleTargets(goal,target.direction,false);
 const weeks=Array.from({length:Math.ceil(length/7)},(_,index)=>({days:Math.min(7,length-index*7),minutes:0,buckets:buckets.map(bucket=>({area:bucket.area,count:0,categories:new Set<string>()}))}));
 const targetType=typeFor(target.direction),sameType=(goal.planDirections||[]).filter(direction=>typeFor(direction)===targetType);
 const own=goalScheduleMinutes(goal,target.direction);
 const typeBudget=sameType.reduce((sum,direction)=>sum+goalScheduleMinutes(goal,direction),0)+(targetType==="Strength"?goalScheduleMinutes(goal,"Strength foundation"):0);
 const share=typeBudget>0?Math.min(1,own/typeBudget):0;
 if(!share)return empty;
 const seen=new Set<string>();
 for(const plan of plans){
  if(plan.status!=="active"||plan.settings?.linkedGoalId!==goalId||plan.settings.programType!==targetType)continue;
  const slots=parseLocationSchedule(plan.settings.locationSchedule);
  for(const day of allPlanDays(plan)){
   if(!validDateOnly(day.date)||day.date<start||day.date>end||day.kind==="rest"||["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date(`${day.date}T00:00:00Z`).getUTCDay()]!==day.dayOfWeek)continue;
   const week=weeks[Math.floor((Date.parse(`${day.date}T00:00:00Z`)-first)/604800000)];
   for(const assignment of day.assignments){
    const matches=templates.filter(template=>template&&template.id===assignment.templateId&&Array.isArray(template.exercises)&&template.exercises.every(exercise=>exercise&&typeof exercise.id==="string"&&typeof exercise.name==="string")),template=matches.length===1?matches[0]:null;
    if(!template||!template.exercises.length||!assignment.time)continue;
    if(assignment.templateContentVersion?assignment.templateContentVersion!==workoutTemplateContentVersion(template):assignment.templateTitle!==template.title||assignment.templateExerciseCount!==template.exercises.length)continue;
    const matching=slots.filter(slot=>slot.day===day.dayOfWeek&&slot.time===assignment.time),slot=matching.length===1?matching[0]:null;
    if(!slot||!Number.isFinite(slot.durationMinutes)||Number(slot.durationMinutes)<=0)continue;
    const key=`${day.date}:${assignment.time}`;if(seen.has(key))continue;seen.add(key);
    week.minutes+=Number(slot.durationMinutes)*share;
    // One occurrence is one exercise block, regardless of overlapping muscle involvement.
    for(const exercise of template.exercises){
     if(!(Number(assignment.setsPerExercise)>0))continue;
     const movement=compound(exercise);if(!movement)continue;
     const bucket=week.buckets.filter(item=>item.area==="Whole body"||movement.areas.includes(item.area)).sort((a,b)=>a.count/(buckets.find(item=>item.area===a.area)?.required||1)-b.count/(buckets.find(item=>item.area===b.area)?.required||1))[0];
     if(bucket){bucket.count+=share;bucket.categories.add(movement.category);}
    }
   }
  }
 }
 const scaled=weeks.map(week=>{
  const bucket=week.buckets.find(item=>item.area===target.area);
  const count=target.kind==="minutes"?week.minutes:bucket?.count||0;
  const required=target.kind==="minutes"?target.required*week.days/7:Math.max(1,Math.ceil(target.required*week.days/7));
  const percent=Math.min(count/required,target.categories?((bucket?.categories.size||0)/Math.min(target.categories,Math.ceil(required))):1,1)*100;
  return {scheduled:count*7/week.days,percent};
 });
 const scheduled=Math.round(Math.min(...scaled.map(item=>item.scheduled))*10)/10,percent=Math.max(0,Math.floor(Math.min(...scaled.map(item=>item.percent))));
 return {scheduled,percent,checked:percent>=100,detail:`${scheduled} / ${target.required} ${target.kind==="minutes"?"min":"compound blocks"} / week · ${percent}%${target.categories?` · ${Math.min(...weeks.map(week=>week.buckets.find(item=>item.area===target.area)?.categories.size||0))} movement categories`:""}`};
}
