import {profileTrainingIntensity} from "../programs/programPresentation";
import type {GoalState} from "./goals";
import type {LocalWeeklyPlan} from "../localData/workoutPlanData";
import {workoutTemplateContentVersion,type LocalWorkoutBuilderTemplate} from "../localData/workoutBuilderData";
import {parseWeeklyWorkoutSchedule} from "./weeklyWorkoutSchedule";
import {parseLocationSchedule} from "./locationTrainingSchedule";
import {compound} from "./objectiveScheduleCoverage";
import {activePriorityAreas} from "./goalPriorityDistribution";
import {localDate,validDateOnly} from "./dates";
export function emphasisCompoundMinimum(profile:Record<string,unknown>={}) {
 const raw=profile.trainingIntensity;
 const intensity=raw!==null&&raw!==undefined&&raw!==""&&Number.isFinite(Number(raw))?Math.max(0,Math.min(10,Number(raw))):profileTrainingIntensity(profile)??0;
 return intensity<=3?1:intensity<=6?2:3;
}
/** Actual assignments in one explicitly labeled saved week, never goal progress or completion. */
export function goalWeeklyScheduling(goal:Partial<GoalState>,goalId:string|undefined,plans:LocalWeeklyPlan[],templates:LocalWorkoutBuilderTemplate[],today=localDate(),profile:Record<string,unknown>={}) {
 const monday=new Date(`${today}T12:00:00`);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));const currentWeek=localDate(monday);
 const eligible=plans.filter(plan=>goalId&&plan.status==="active"&&plan.settings?.linkedGoalId===goalId&&validDateOnly(plan.weekStartDate));
 const week=eligible.some(plan=>plan.weekStartDate===currentWeek)?currentWeek:eligible.map(plan=>plan.weekStartDate).sort().at(-1)||currentWeek;
 let sessions=0,minutes=0,cardioMinutes=0,unknownDurations=0;
 const areas=activePriorityAreas(goal).filter(area=>area!=="Whole body");const matched=new Map<string,number>();const required=emphasisCompoundMinimum(profile);
 for(const plan of eligible.filter(plan=>plan.weekStartDate===week)){
  const savedSchedule=parseWeeklyWorkoutSchedule(plan.settings?.weeklyWorkoutSchedule);
  const slots=savedSchedule.length?savedSchedule:parseLocationSchedule(plan.settings?.locationSchedule);
  for(const day of plan.days){if(day.kind==="rest")continue;
   for(const assignment of day.assignments){
    if(!assignment.time)continue;
    const matches=templates.filter(template=>template.id===assignment.templateId),template=matches.length===1?matches[0]:null;
    if(!template?.exercises.length)continue;
    if(assignment.templateContentVersion?assignment.templateContentVersion!==workoutTemplateContentVersion(template):assignment.templateTitle!==template.title||assignment.templateExerciseCount!==template.exercises.length)continue;
    sessions++;
    const times=slots.filter(slot=>slot.day===day.dayOfWeek&&slot.time===assignment.time);
    const durations=[...new Set(times.map(slot=>Number(slot.durationMinutes)).filter(n=>n>0))];
    const duration=durations.length===1?durations[0]:0;if(!duration)unknownDurations++;
    minutes+=duration;if(plan.settings?.programType==="Cardio")cardioMinutes+=duration;
    for(const exercise of template.exercises){
     if(/^(Warm-up|Cool-down)/.test(exercise.workoutTargets?.notes||""))continue;
     const movement=compound(exercise);if(!movement)continue;
     for(const area of areas){const normalized=/back/i.test(area)?"Back":/biceps|triceps|arms/i.test(area)?"Arms":area;if(movement.areas.includes(normalized))matched.set(area,(matched.get(area)||0)+1);}
    }
   }
  }
 }
 return {week,sessions,minutes,cardioMinutes,unknownDurations,areas:areas.map(area=>({area,count:matched.get(area)||0,required,scheduled:(matched.get(area)||0)>=required}))};
}
