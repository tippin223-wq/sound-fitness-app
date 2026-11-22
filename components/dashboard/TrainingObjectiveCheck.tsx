"use client";
import GoalChoiceInfo from "./GoalChoiceInfo";
import styles from "@/app/dashboard/goals/goals.module.css";
import type {GoalState} from "@/lib/planning/goals";
import type {ObjectiveScheduleTarget} from "@/lib/planning/objectiveScheduleTargets";
import {objectiveScheduleCoverage} from "@/lib/planning/objectiveScheduleCoverage";
import {validDateOnly} from "@/lib/planning/dates";
import {parseLocationSchedule} from "@/lib/planning/locationTrainingSchedule";
import {readWorkoutBuilderTemplates,workoutTemplateContentVersion} from "@/lib/localData/workoutBuilderData";
import {useState,useSyncExternalStore} from "react";
import {inspectWorkoutPlans,requireValidWorkoutPlans,writeWorkoutPlans} from "@/lib/localData/workoutPlanData";
import {subscribePlanning,planningRecordVersion,planningKeys} from "@/lib/planning/store";

export default function TrainingObjectiveCheck({goalId,label,value,goals,target,measure=false,inline=false,unavailable=false}:{goals?:Partial<GoalState>;target?:ObjectiveScheduleTarget;goalId?:string;label:string;value:string;measure?:boolean;inline?:boolean;unavailable?:boolean}){
 const version=useSyncExternalStore(subscribePlanning,()=>`${planningRecordVersion(planningKeys.plans)}:${planningRecordVersion(planningKeys.templates)}`,()=>"");
 const [error,setError]=useState("");
 const plans=version?inspectWorkoutPlans().plans:[];
 const templates=readWorkoutBuilderTemplates();
 const eligible=plans.filter(plan=>goalId&&plan.settings?.linkedGoalId===goalId&&plan.status==="active"&&plan.days.some(day=>validDateOnly(day.date)&&(!goals?.goalStartDate||day.date>=goals.goalStartDate)&&(!goals?.goalDeadline||day.date<=goals.goalDeadline)&&day.kind!=="rest"&&day.assignments.some(assignment=>{
   const matches=templates.filter(template=>template?.id===assignment.templateId&&Array.isArray(template.exercises));const template=matches.length===1?matches[0]:null;
   const slots=parseLocationSchedule(plan.settings?.locationSchedule).filter(slot=>slot.day===day.dayOfWeek&&slot.time===assignment.time);
   return template&&template.exercises.length>0&&assignment.time&&slots.length===1&&Number(slots[0].durationMinutes)>0&&(assignment.templateContentVersion?assignment.templateContentVersion===workoutTemplateContentVersion(template):assignment.templateTitle===template.title&&assignment.templateExerciseCount===template.exercises.length);
 })));

 const token=JSON.stringify([label,value]);
 const coverage=target&&goals?objectiveScheduleCoverage(goals,goalId,target,plans,templates):null;
 const confirmed=eligible.some(plan=>{try{return (JSON.parse(plan.settings?.objectiveChecks || "[]") as unknown[]).includes(token);}catch{return false;}});
 const checked=coverage?coverage.checked:confirmed;
 const percent=Math.max(0,Math.min(100,coverage?.percent??(checked?100:0)));
 const progress=coverage?coverage.detail:`${eligible.length} scheduled plan${eligible.length===1?"":"s"} · ${checked?100:0}% confirmed`;
 const change=(next:boolean)=>{
  try{
   if(unavailable)throw new Error("Set the weekly time for this goal first.");
   const current=requireValidWorkoutPlans();
   const ids=new Set(eligible.map(plan=>plan.id));
   if(!ids.size)throw new Error("Schedule a program linked to this goal first.");
   writeWorkoutPlans(current.map(plan=>{
    if(!ids.has(plan.id)||!plan.settings||plan.settings.linkedGoalId!==goalId||plan.status==="archived"||!plan.days.some(day=>day.assignments.length>0))return plan;
    let checks:string[]=[];try{const parsed:unknown=JSON.parse(plan.settings.objectiveChecks || "[]");if(Array.isArray(parsed))checks=parsed.filter((item):item is string=>typeof item==="string");}catch{}
    return {...plan,updatedAt:new Date().toISOString(),settings:{...plan.settings,objectiveChecks:JSON.stringify([...new Set(next?[...checks,token]:checks.filter(item=>item!==token))])}};
   }));setError("");
  }catch(cause){setError(cause instanceof Error?cause.message:"Could not save objective status.");}
 };
 return <span className={inline?styles.objectiveCheckControl:styles.objectiveStandaloneControl}>
  <span className={styles.objectiveCheckboxRing} data-complete={checked}>
   <svg viewBox="0 0 40 40" role="progressbar" aria-label={`${label} scheduled coverage`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
    <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="2.5"/>
    <circle className={styles.objectiveCheckboxArc} cx="20" cy="20" r="17" pathLength="100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${percent} 100`} transform="rotate(-90 20 20)"/>
   </svg><span className={styles.objectiveCheckboxPercent} aria-hidden="true">{percent}%</span>
  </span>
  <span className={styles.objectiveScheduledCaption}>Scheduled<GoalChoiceInfo title={`Scheduled · ${target?.area||label.split(" · ").pop()}`}>
   <p>({progress})</p>
   <p>{coverage?"Counts verified, dated workouts in active plans linked to this goal. The percentage reflects the least-covered week across your goal timeline.":"Confirm this objective after scheduling it in a linked plan. This is a planning confirmation, not workout completion."}</p>
   {!coverage&&<button type="button" disabled={measure||unavailable||!eligible.length} onClick={()=>change(!checked)}>{checked?"Remove confirmation":"Confirm scheduled"}</button>}
   {error&&<p role="alert">{error}</p>}
  </GoalChoiceInfo></span>
 </span>;
}
