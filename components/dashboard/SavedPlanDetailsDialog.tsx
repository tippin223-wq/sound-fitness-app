"use client";
import {useEffect,useMemo,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {X,Dumbbell,CalendarDays,Clock3,Repeat2,ClipboardList,ListChecks,ChevronRight,ChevronLeft} from 'lucide-react';
import {readGoals} from '@/lib/planning/goals';
import {planningSnapshot,subscribePlanning} from '@/lib/planning/store';
import {getActiveWorkoutPlanId,inspectWorkoutPlans,resolveActiveWorkoutPlan,type LocalWeeklyPlan} from '@/lib/localData/workoutPlanData';
import {readWorkoutBuilderTemplates} from '@/lib/localData/workoutBuilderData';
import {localDate} from '@/lib/planning/dates';
import {assignmentCompleted} from '@/lib/planning/logs';
import {planSessionTotals} from '@/lib/programs/planSessionTotals';
import type {NutritionDayTargets} from "./NutritionDayInfo";
import {savedMenu} from "@/lib/nutrition/savedMenu";
import {parseCustomProgram} from '@/lib/programs/customProgram';
import {applyWorkoutChanges,parseWorkoutChanges} from '@/lib/programs/workoutSlots';
import {parseSessionExercises} from '@/lib/programs/sessionExercises';
import {parseProgramExerciseChoices} from '@/lib/programs/exerciseChoices';
import {parseWeeklyWorkoutSchedule} from '@/lib/planning/weeklyWorkoutSchedule';
import type {SharedProgram} from '@/lib/programs/types';
import {ROUTES} from '@/lib/routes';
import WorkoutVariationPopup from './WorkoutVariationPopup';
import type {ExerciseReference} from '@/lib/programs/exerciseReferences';
import ProgramWorkoutReview from './ProgramWorkoutReview';
import styles from './SavedPlanDetailsDialog.module.css';
const loaded=()=>{};

export default function SavedPlanDetailsDialog({plan:requestedPlan,onClose}:{plan?:LocalWeeklyPlan;onClose:()=>void}){
 useSyncExternalStore(subscribePlanning,planningSnapshot,planningSnapshot);
 const inspected=inspectWorkoutPlans(),plan=requestedPlan?inspected.plans.find(item=>item.id===requestedPlan.id):resolveActiveWorkoutPlan(inspected.plans,getActiveWorkoutPlanId());
 const [tab,setTab]=useState<'summary'|'workouts'>('summary'),[definition,setDefinition]=useState<SharedProgram|null>(null),[message,setMessage]=useState('');
 const [workoutView,setWorkoutView]=useState<{id:string;references:Record<string,ExerciseReference|null>}|null>(null);
 const goalId=plan?.settings?.linkedGoalId;
 const nutritionTargets=goalId?readGoals().goalBank?.find(goal=>goal.id===goalId)?.snapshot:undefined;
 const catalogId=plan?.settings?.catalogProgramId||'',version=plan?.settings?.catalogProgramVersion||'1';
 useEffect(()=>{setDefinition(null);setMessage('');if(!catalogId)return;const controller=new AbortController();setMessage('Loading saved program…');void fetch(`/api/program-catalog?id=${encodeURIComponent(catalogId)}&version=${encodeURIComponent(version)}`,{signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error('The original program is unavailable. Your saved workouts remain below.');const result=await response.json();if(result.definition?.id!==catalogId)throw new Error('Review this saved program reference.');if(!controller.signal.aborted){setDefinition(result.definition);setMessage('');}}).catch(cause=>{if(!controller.signal.aborted)setMessage(cause instanceof Error?cause.message:'Unable to load program.');});return()=>controller.abort();},[catalogId,version]);
 const program=useMemo(()=>{if(plan?.settings?.programType==='Nutrition')return savedMenu(plan,definition);
  const original=parseCustomProgram(plan?.settings?.customProgram)||definition;return original?applyWorkoutChanges(original,parseWorkoutChanges(plan?.settings?.workoutChanges)):null;},[plan?.settings?.customProgram,plan?.settings?.workoutChanges,plan?.settings?.programType,plan?.settings?.dietaryRestrictions,plan?.id,definition]);
 const totals=plan?planSessionTotals(plan,program?.weeks,assignmentCompleted,localDate()):null;
 const minutes=parseWeeklyWorkoutSchedule(plan?.settings?.weeklyWorkoutSchedule).reduce((sum,slot)=>sum+slot.durationMinutes,0);
 const assignments=plan?.days.flatMap(day=>day.assignments)||[],templates=readWorkoutBuilderTemplates();
 const uniqueAssignments=[...new Map(assignments.map(assignment=>[assignment.templateId||assignment.id,assignment])).values()];
 if(plan?.settings?.programType==='Nutrition'&&!inspected.issue){
  return <SavedMealPlanDetails program={program} start={plan.weekStartDate} nutritionTargets={nutritionTargets} message={message} onClose={onClose}/>;
 }
 return createPortal(<dialog className={styles.dialog} data-view={tab} aria-label="Saved training plan details" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={event=>{if(tab==='workouts'){event.preventDefault();setWorkoutView(null);setTab('summary');}else onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  {tab==='summary'?<header className={styles.header}><Dumbbell className={styles.artwork} aria-hidden="true"/><small>Plan details</small><h2>{plan?.title||'Your training plan'}</h2><button type="button" className={styles.close} aria-label="Close plan details" onClick={onClose}><X/></button></header>:<button type="button" className={styles.closeWorkoutView} aria-label="Close workouts" onClick={onClose}><X/></button>}
  {plan&&!inspected.issue?<>{tab==='summary'&&<nav className={styles.tabs} aria-label="Plan detail views"><button type="button" aria-pressed={tab==='summary'} onClick={()=>{setWorkoutView(null);setTab('summary');}}><ClipboardList/>Summary</button><button type="button" aria-pressed={false} onClick={()=>setTab('workouts')}><Dumbbell/>Workouts</button></nav>}<div className={styles.content}>
   {tab==='summary'?<section className={styles.summary} aria-label="Saved plan summary"><div className={styles.facts}><span><CalendarDays/><small>Duration</small><strong>{totals?.weeks?`${totals.weeks} weeks`:'Not recorded'}</strong></span><span><Repeat2/><small>Weekly sessions</small><strong>{totals?.weekly??0}</strong></span><span><ListChecks/><small>Sessions remaining</small><strong>{totals?.remaining??'Not recorded'}</strong></span>{minutes>0&&<span><Clock3/><small>Weekly time</small><strong>{minutes} min</strong></span>}{plan.settings?.split&&<span><Dumbbell/><small>Training split</small><strong>{plan.settings.split}</strong></span>}{plan.settings?.progression&&<span><Repeat2/><small>Progression</small><strong>{plan.settings.progression}</strong></span>}</div>{plan.settings?.notes&&<p className={styles.notes}>{plan.settings.notes}</p>}<button type="button" className={styles.reviewWorkouts} onClick={()=>setTab('workouts')}>Review workouts <ChevronRight/></button></section>:program?<><div className={styles.programReviewView} hidden={Boolean(workoutView)}><ProgramWorkoutReview nutritionTargets={nutritionTargets} planStartDate={plan.weekStartDate} key={program.id} initialProgram={program} programId={program.id} version={program.version} onLoad={loaded} headerAction={<button type="button" className={styles.backToPlan} onClick={()=>{setWorkoutView(null);setTab('summary');}}><ChevronLeft/>Back to plan details</button>} onWorkoutOpen={(id,references)=>setWorkoutView({id,references})} sessionExercises={parseSessionExercises(plan.settings?.sessionExercises)} exerciseChoices={parseProgramExerciseChoices(plan.settings?.exerciseChoices)}/></div>{workoutView&&<WorkoutVariationPopup embedded headerAction={<button type="button" className={styles.backToPlan} onClick={()=>{setWorkoutView(null);setTab('summary');}}><ChevronLeft/>Back to plan details</button>} program={program} activityId={workoutView.id} references={workoutView.references} choices={parseProgramExerciseChoices(plan.settings?.exerciseChoices)} edits={parseSessionExercises(plan.settings?.sessionExercises)} onClose={()=>setWorkoutView(null)}/>}</>:<div className={styles.savedWorkouts}><button type="button" className={styles.backToPlan} onClick={()=>{setWorkoutView(null);setTab('summary');}}><ChevronLeft/>Back to plan details</button>{message&&<p role="status">{message}</p>}{uniqueAssignments.map(assignment=>{const matches=templates.filter(template=>template.id===assignment.templateId),template=matches.length===1?matches[0]:null;return <section key={assignment.id}><h3><Dumbbell/>{assignment.templateTitle}</h3>{template?<ol>{template.exercises.map((exercise,index)=><li key={`${exercise.id}-${index}`}><span>{index+1}</span><strong>{exercise.name}</strong>{exercise.workoutTargets?.reps&&<small>{exercise.workoutTargets.reps}</small>}</li>)}</ol>:<p>Saved exercise details need review.</p>}</section>;})}{!uniqueAssignments.length&&<p>No workouts assigned to this plan.</p>}</div>}
  </div></>:<div className={styles.empty}><Dumbbell/><p>{inspected.issue||'No active training plan selected.'}</p><Link href={ROUTES.dashboard.trainingPlans}>Choose a program <ChevronRight/></Link></div>}
 </dialog>,document.body);
}

export function SavedMealPlanDetails({program,start,nutritionTargets,message,onClose}:{
 program:SharedProgram|null;start:string;nutritionTargets?:NutritionDayTargets;message:string;onClose:()=>void;
}){
  return createPortal(<dialog className={styles.dialog} data-view="workouts" aria-label="Meal plan details"
    ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={onClose}>
    <div className={styles.mealDetailsHeading}>Meal plan details
      <button type="button" className={styles.close} aria-label="Close meal plan details" onClick={onClose}><X/></button>
    </div>
    <div className={styles.content}>
      {program?<ProgramWorkoutReview key={program.id} initialProgram={program} programId={program.id}
        version={program.version} planStartDate={start} nutritionTargets={nutritionTargets} onLoad={loaded}/>:
        <p role="status">{message==='Loading saved program…'?'Loading meal plan…':'This saved menu is unavailable.'}</p>}
    </div>
  </dialog>,document.body);
}
