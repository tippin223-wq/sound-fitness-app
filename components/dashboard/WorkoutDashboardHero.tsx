"use client";
import {useEffect,useRef,useState,useSyncExternalStore,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {UserRound,Cake,Ruler,Scale,Flag,Target,Dumbbell,CalendarDays,CalendarClock,CalendarCheck2,Eye,Play,CirclePlus,ChevronRight,ChevronLeft,Sparkles,X,BicepsFlexed,Flame,Activity,HeartHandshake,PersonStanding} from 'lucide-react';
import {useProfile} from '@/components/profile/ProfileProvider';
import MemberStatsRail from '@/components/profile/MemberStatsRail';
import GoalIdentityIcon from './GoalIdentityIcon';
import GoalRecap from './GoalRecap';
import ScheduledWorkoutDialog from './ScheduledWorkoutDialog';
import SavedPlanDetailsDialog from './SavedPlanDetailsDialog';
import {readEligibleGoals,type GoalState} from '@/lib/planning/goals';
import {planningSnapshot,subscribePlanning} from '@/lib/planning/store';
import {getActiveWorkoutPlanId,inspectWorkoutPlans,resolveActiveWorkoutPlan,capturePlanEditor,ensureActiveProgramCalendar} from '@/lib/localData/workoutPlanData';
import {workoutPlanType} from '@/lib/programs/planType';
import {planProgramWeeks,planSessionTotals} from '@/lib/programs/planSessionTotals';
import {localDate} from '@/lib/planning/dates';
import type {latestTrainingWeek} from '@/lib/planning/sessionReporting';
import {assignmentCompleted} from '@/lib/planning/logs';
import {nextScheduledWorkout,type ScheduledWorkoutPreview} from '@/lib/planning/nextScheduledWorkout';
import {captureCalendarEditor,startCalendarWorkout,type LinkedCalendarItem,plannedCalendarItems,readIndependentCalendar,inspectCalendarSources} from '@/lib/planning/calendar';
import {ROUTES} from '@/lib/routes';
import goalStyles from '@/app/dashboard/goals/goals.module.css';
import type {SharedProgram} from "@/lib/programs/types";
import styles from './WorkoutDashboardHero.module.css';
const emptySnapshot={};
const directionIcons:Record<string,typeof Target>={'Build Muscle':BicepsFlexed,'Lose Fat':Flame,Strength:Dumbbell,Conditioning:Activity,Mobility:PersonStanding,Recovery:HeartHandshake};
const directionColors:Record<string,string>={'Build Muscle':'#c084fc','Lose Fat':'#fb7185',Strength:'#facc15',Conditioning:'#38bdf8',Mobility:'#2dd4bf',Recovery:'#34d399'};
const dateLabel=(value?:string)=>{const date=new Date(`${value}T12:00:00`);return Number.isFinite(date.getTime())?date.toLocaleDateString(undefined,{month:'short',day:'numeric'}):'';};

function usePlanCatalog(activePlan:ReturnType<typeof resolveActiveWorkoutPlan>){
 const [catalogInfo,setCatalogInfo]=useState<{id:string;version:string;weeks:number;definition:SharedProgram}|null>(null);
 const catalogId=activePlan?.settings?.catalogProgramId||'',catalogVersion=activePlan?.settings?.catalogProgramVersion||'1';
 useEffect(()=>{setCatalogInfo(null);if(!catalogId)return;const controller=new AbortController();void fetch(`/api/program-catalog?id=${encodeURIComponent(catalogId)}&version=${encodeURIComponent(catalogVersion)}`,{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{const program=data?.definition;if(!controller.signal.aborted&&program?.id===catalogId&&Number.isInteger(program.weeks)&&program.weeks>0&&program.weeks<=52)setCatalogInfo({id:catalogId,version:catalogVersion,weeks:program.weeks,definition:program});}).catch(()=>{});return()=>controller.abort();},[catalogId,catalogVersion]);
 return catalogInfo?.id===catalogId&&catalogInfo.version===catalogVersion?catalogInfo:null;
}

function WorkoutActions({item,onView}:{item:ScheduledWorkoutPreview & Partial<LinkedCalendarItem>;onView:()=>void}){
 const router=useRouter();
 const [starting,setStarting]=useState(false);
 const [error,setError]=useState("");
 const editor=item.assignmentId && !item.bookingId ? captureCalendarEditor() : null;
 function start(){
  if(!editor || starting)return;
  try {
   setStarting(true);
   router.push(startCalendarWorkout({time:"",notes:"",status:"",...item},editor));
  } catch(cause) {
   setStarting(false);
   setError(cause instanceof Error?cause.message:"Could not start this workout.");
  }
 }
 return <div>
  <div className={styles.workoutActions}>
   <button type="button" className={styles.start} aria-haspopup="dialog" onClick={onView}>
    <Eye aria-hidden="true"/>View workout
   </button>
   {editor&&<button type="button" className={`${styles.start} ${styles.startNow}`} disabled={starting} onClick={start}>
    <Play aria-hidden="true" fill="currentColor"/>{starting?"Starting…":"Start workout"}
   </button>}
  </div>
  {error&&<p role="alert">{error}</p>}
 </div>;
}

export default function WorkoutDashboardHero({openSchedule,message,reviewAction,completedWeek,selectedId,setSelectedId}:{openSchedule:()=>void;selectedId:string|null;setSelectedId:(id:string)=>void;completedWeek:ReturnType<typeof latestTrainingWeek>;message?:string;reviewAction?:ReactNode}){
 const {profile}=useProfile();
 const snapshot=useSyncExternalStore(subscribePlanning,planningSnapshot,()=>emptySnapshot),ready=snapshot!==emptySnapshot;
 const text=(key:string)=>typeof profile[key]==='string'?profile[key] as string:'';
 const name=text('fullName')||text('displayName')||'Member',handle=(text('username')||text('handle')).replace(/^@+/,'');
 const photo=text('profileImage')||text('avatarUrl'),metric=(profile.appPersonalization as Record<string,unknown>|undefined)?.preferredUnitSystem==='kg';
 const height=Number(text('height')),weight=Number(text('currentWeight')||text('weight')),birthday=new Date(`${text('birthday')}T12:00:00`),now=new Date();
 const age=Number.isFinite(birthday.getTime())?now.getFullYear()-birthday.getFullYear()-(now.getMonth()<birthday.getMonth()||now.getMonth()===birthday.getMonth()&&now.getDate()<birthday.getDate()?1:0):null;
 const goals=ready?readEligibleGoals():null,records=ready?inspectWorkoutPlans():null;
 const activePlan=records?resolveActiveWorkoutPlan(records.plans.filter(p=>workoutPlanType(p)==="Strength"),getActiveWorkoutPlanId()):null;
 const [scheduleIssue,setScheduleIssue]=useState('');
 const activeCatalog=usePlanCatalog(activePlan);
 const resolvedWeeks=activePlan?planProgramWeeks(activePlan,activeCatalog?.weeks):null,planRevision=JSON.stringify(activePlan);
 useEffect(()=>{if(!activePlan||resolvedWeeks===null){setScheduleIssue('');return;}try{ensureActiveProgramCalendar(activePlan.id,resolvedWeeks,capturePlanEditor(activePlan));setScheduleIssue('');}catch(cause){setScheduleIssue(cause instanceof Error?cause.message:'Review your program calendar.');}},[planRevision,resolvedWeeks]);
 const strengthPlans=records?.plans.filter(plan=>plan.status==="active"&&workoutPlanType(plan)==="Strength")??[];

 const strengthPlan=strengthPlans.find(plan=>plan.id===selectedId)??strengthPlans.find(plan=>plan.id===activePlan?.id)??strengthPlans[0]??null;
 const planIndex=strengthPlans.indexOf(strengthPlan);
 const multiple=strengthPlans.length>1;
 const touchStart=useRef<{x:number;y:number}|null>(null);
 const movePlan=(step:number)=>{
  const next=strengthPlans[planIndex+step];
  if(next)setSelectedId(next.id);
 };
 const otherCatalog=usePlanCatalog(strengthPlan===activePlan?null:strengthPlan);
 const catalogInfo=strengthPlan===activePlan?activeCatalog:otherCatalog;
 const [repairMessage,setRepairMessage]=useState("");
 const selectedRevision=JSON.stringify(strengthPlan);
 useEffect(()=>{
  setRepairMessage("");
  if(!strengthPlan||catalogInfo?.definition.id!=="muscle-building")return;
  const editor=capturePlanEditor(strengthPlan);
  let cancelled=false;
  void import("@/lib/planning/upgradeMuscleBuilding").then(({upgradeMuscleBuilding})=>{
    if(!cancelled)upgradeMuscleBuilding(catalogInfo.definition,editor);
  }).catch(cause=>{if(!cancelled)setRepairMessage(cause instanceof Error?cause.message:"Could not update the saved workout schedule.");});
  return ()=>{cancelled=true;};
 },[catalogInfo,selectedRevision]);
 const catalogWeeks=catalogInfo?.weeks;
 const totals=strengthPlan?planSessionTotals(strengthPlan,catalogWeeks,assignmentCompleted,localDate()):null;
 const calendarIssue=ready?inspectCalendarSources().issue:'';
 const nextWorkout=ready&&!calendarIssue?nextScheduledWorkout([...plannedCalendarItems().filter(item=>item.planId===strengthPlan?.id),...readIndependentCalendar<ScheduledWorkoutPreview>().filter(item=>/^(strength|hypertrophy|training|workout)$/i.test(item.type||""))],now):null;
 const [preview,setPreview]=useState<ScheduledWorkoutPreview|null>(null);
 const nextWorkoutTime=nextWorkout?.time?new Date(`${nextWorkout.date}T${nextWorkout.time}:00`).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'';
 const [recapOpen,setRecapOpen]=useState(false),[planDetailsOpen,setPlanDetailsOpen]=useState(false);
 const targetSummary=[Number(goals?.muscleGain)>0?`+${goals?.muscleGain} lb muscle`:null,Number(goals?.fatLoss)>0?`−${goals?.fatLoss} lb fat`:null].filter(Boolean).join(' · ');
 const recommendations=[
  !goals?{title:'Set your direction',detail:'Choose your next goal',href:ROUTES.dashboard.goals,Icon:Target,color:'#fbbf24'}:!strengthPlan?{title:'Find your strength plan',detail:'Choose a program for your goal',href:ROUTES.dashboard.trainingPlans,Icon:Dumbbell,color:'#e879f9'}:{title:'Check your schedule',detail:'See your planned sessions',href:ROUTES.dashboard.calendar,Icon:CalendarCheck2,color:'#67e8f9'},
  {title:'Start a new workout',detail:'Create your own workout',href:ROUTES.workoutBuilder.home,Icon:CirclePlus,color:'#5eead4'},
 ];
 return <div className={styles.hero}>
  <nav className={styles.heroNavigation} aria-label="Workout navigation"><Link href={ROUTES.dashboard.trainingPlans}><ChevronLeft aria-hidden="true"/><span className={styles.backProgramsLabel}><Dumbbell aria-hidden="true"/><span>Back to programs</span></span></Link></nav>
  <div className={`${styles.activeOverview} ${styles.identityAndGoal}`}>  <header className={styles.identity}><Link href={ROUTES.dashboard.profile} className={styles.photo} aria-label="Open profile">{photo?<img src={photo} alt=""/>:<UserRound aria-hidden="true"/>}</Link><div><h1>{name}</h1>{handle&&<p>@{handle}</p>}</div></header>   <section className={styles.goal}><span className={`${styles.sectionArtwork} ${styles.goalArtwork}`} aria-hidden="true">{goals?.planDirections?.slice(0,2).map(direction=>{const Icon=directionIcons[direction]||Target;return <Icon key={direction} style={{color:directionColors[direction]||'#fbbf24'}}/>;})}</span><h2><Flag aria-hidden="true"/>Active goal</h2>{goals?<><button type="button" className={styles.goalTitle} onClick={()=>setRecapOpen(true)} aria-haspopup="dialog">{goals.goalIcon?<GoalIdentityIcon name={goals.goalIcon}/>:<Target aria-hidden="true"/>}<strong>{goals.goalTitle||goals.primaryGoal||'Your goal'}</strong><ChevronRight aria-hidden="true"/></button>{targetSummary&&<p>{targetSummary}</p>}{goals.goalStartDate&&goals.goalDeadline&&<p className={styles.timeline}><CalendarDays aria-hidden="true"/>{dateLabel(goals.goalStartDate)} – {dateLabel(goals.goalDeadline)}</p>}</>:<Link className={styles.emptyLink} href={ROUTES.dashboard.goals}>Choose an active goal <ChevronRight aria-hidden="true"/></Link>}</section></div>
  <MemberStatsRail stacked heightCm={height>0?(metric?height:height*2.54):null} weightKg={weight>0?(metric?weight:weight*.45359237):null} accent="#67e8f9">{age!==null&&age>=0&&<span><Cake aria-hidden="true"/>{age} years</span>}{text('gender')&&<span><UserRound aria-hidden="true"/>{text('gender')}</span>}{height>0&&<span><Ruler aria-hidden="true"/>{metric?`${height} cm`:`${Math.floor(height/12)}′ ${height%12}″`}</span>}{weight>0&&<span><Scale aria-hidden="true"/>{weight} {metric?'kg':'lb'}</span>}</MemberStatsRail>
  <div className={styles.planOverview}>

   <section className={styles.plan}><Dumbbell className={styles.sectionArtwork} aria-hidden="true"/><h2><Dumbbell aria-hidden="true"/>Active strength plan{multiple&&<span>{planIndex+1} of {strengthPlans.length}</span>}</h2>
   {strengthPlan?<>
    <div className={multiple?styles.planSwitcher:undefined}
     onTouchStart={event=>{
      const touch=event.touches[0];
      touchStart.current=multiple&&event.touches.length===1?{x:touch.clientX,y:touch.clientY}:null;
     }}
     onTouchCancel={()=>{touchStart.current=null;}}
     onTouchEnd={event=>{
      const start=touchStart.current;
      touchStart.current=null;
      if(!start)return;
      const touch=event.changedTouches[0],dx=touch.clientX-start.x,dy=touch.clientY-start.y;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)movePlan(dx<0?1:-1);
     }}>
     {multiple&&<button type="button" className={styles.planArrow} aria-label="Previous strength plan" disabled={planIndex===0} onClick={()=>movePlan(-1)}><ChevronLeft/></button>}
     <button type="button" className={styles.planTitle} aria-haspopup="dialog" onClick={()=>setPlanDetailsOpen(true)}>
      <strong aria-live="polite">{strengthPlan.title}</strong>{!multiple&&<ChevronRight aria-hidden="true"/>}
     </button>
     {multiple&&<button type="button" className={styles.planArrow} aria-label="Next strength plan" disabled={planIndex===strengthPlans.length-1} onClick={()=>movePlan(1)}><ChevronRight/></button>}
    </div>
    {totals&&<div className={styles.planFacts}>
      <span><b>{totals.weekly}</b>{totals.weekly===1?"Session":"Sessions"}/week</span>
      {totals.remaining!==null&&<span><b>{totals.remaining}</b>Remaining</span>}
    </div>}
   </>:ready&&<Link className={styles.emptyLink} href={ROUTES.dashboard.trainingPlans}>{records?.issue?'Review saved plans':'Choose a strength plan'}<ChevronRight aria-hidden="true"/></Link>}</section>
  <section className={styles.nextWorkout}><CalendarDays className={styles.sessionArtwork} aria-hidden="true"/><h2><CalendarClock aria-hidden="true"/>Next scheduled workout</h2><div><strong>{nextWorkout?.title||(calendarIssue?'Review your calendar':'No upcoming workout scheduled')}</strong><p>{nextWorkout?`${dateLabel(nextWorkout.date)}${nextWorkoutTime?` · ${nextWorkoutTime}`:''}`:'Schedule a session in your calendar.'}</p></div>
   {nextWorkout?<WorkoutActions key={nextWorkout.id} item={nextWorkout} onView={()=>setPreview(nextWorkout)}/>:<button type="button" className={styles.start} onClick={openSchedule}><CalendarDays aria-hidden="true"/>Schedule workout<ChevronRight aria-hidden="true"/></button>}
  </section>
  </div>
  <section className={styles.completedWeek} aria-label="Completed training">
   <h2><Activity aria-hidden="true"/>Completed training
    <span>{dateLabel(completedWeek.start)} – {dateLabel(completedWeek.end)}, {completedWeek.end.slice(0,4)}</span>
   </h2>
   <dl>
    <div><dt>Workouts</dt><dd>{completedWeek.workouts}</dd></div>
    <div><dt>Days trained</dt><dd>{completedWeek.days}</dd></div>
    <div><dt>Sets</dt><dd>{completedWeek.sets}</dd></div>
    <div><dt>{completedWeek.partial?'Minutes (partial)':'Minutes'}</dt><dd>{completedWeek.minutes??'—'}</dd></div>
   </dl>
  </section>
  <section className={styles.recommendations}><h2><Sparkles aria-hidden="true"/>Recommended next steps</h2><div>{recommendations.map(({title,detail,href,Icon,color})=><Link key={title} href={href} onClick={href===ROUTES.dashboard.calendar?event=>{event.preventDefault();openSchedule();}:undefined} style={{'--recommendation-color':color} as import('react').CSSProperties}><Icon aria-hidden="true"/><div><strong>{title}</strong><span>{detail}</span></div><ChevronRight aria-hidden="true"/></Link>)}</div></section>
  {(message||reviewAction||records?.issue||scheduleIssue||repairMessage)&&<div className={styles.notice}>{message&&<p role="status">{message}</p>}{records?.issue&&<p>{records.issue}</p>}{scheduleIssue&&<p>{scheduleIssue}</p>}{repairMessage&&<p>{repairMessage}</p>}{reviewAction}</div>}
  {preview&&<ScheduledWorkoutDialog item={preview} onClose={()=>setPreview(null)}/>}
  {planDetailsOpen&&strengthPlan&&<SavedPlanDetailsDialog plan={strengthPlan} onClose={()=>setPlanDetailsOpen(false)}/>}
  {recapOpen&&goals&&createPortal(<dialog className={goalStyles.fullGoalRecapDialog} aria-label="Active goal recap" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setRecapOpen(false)}><button type="button" className={goalStyles.fullRecapClose} aria-label="Close goal recap" onClick={()=>setRecapOpen(false)}><X/></button><GoalRecap goalId={goals.activeGoalId} goals={{...goals,planDirections:goals.planDirections||[]} as GoalState} currentWeightLb={weight>0?(metric?weight/.45359237:weight):null} targetWeightLb={Number(goals.goalWeight)>0?Number(goals.goalWeight):null} displayUnit={metric?'kg':'lb'} startDate={goals.goalStartDate||''}/></dialog>,document.body)}
 </div>;
}
