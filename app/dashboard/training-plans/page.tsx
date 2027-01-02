"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import GoalIdentityIcon from "@/components/dashboard/GoalIdentityIcon";
import {parseWorkoutChanges} from "@/lib/programs/workoutSlots";
import {savedMenu} from "@/lib/nutrition/savedMenu";
import {trainingEvents} from "@/lib/planning/trainingCalendar";
import TrainingCalendar from "./TrainingCalendar";
import PlanRail from "./PlanRail";
import {occupiesPlanSlot,workoutPlanType} from "@/lib/programs/planType";
import {inspectMealHistory} from "@/lib/planning/meals";
import {localDate} from "@/lib/planning/dates";
import {weeklyNutrition,mealLogCounts,planMealTotals} from "@/lib/nutrition/planMealTotals";
import PlanProgressRow from "@/components/dashboard/PlanProgressRow";
import SavedMealPlanRow from "@/components/dashboard/SavedMealPlanRow";
import type {SharedProgram} from "@/lib/programs/types";
import SavedPlanDetailsDialog from "@/components/dashboard/SavedPlanDetailsDialog";
import GoalRecap from "@/components/dashboard/GoalRecap";
import goalStyles from "@/app/dashboard/goals/goals.module.css";
import type { GoalState } from "@/lib/planning/goals";
import StrengthPlanBuilder from "@/components/dashboard/StrengthPlanBuilder";
import { Archive, Apple, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Dumbbell, Timer, HeartPulse, Target, Flag, BicepsFlexed, Flame, Activity, HeartHandshake, TrendingUp, PersonStanding, UserRound, Cake, Ruler, Scale, ArrowLeft } from "lucide-react";
import { useProfile } from "@/components/profile/ProfileProvider";
import MemberStatsRail from "@/components/profile/MemberStatsRail";
import DashboardExperience from "@/components/dashboard/DashboardExperience";
import SessionsCardNavigation from "@/components/dashboard/SessionsCardNavigation";
import profileStyles from "@/components/profile/ProfileHero.module.css";
import styles from "./training-plans.module.css";
import { planningSnapshot, subscribePlanning } from "@/lib/planning/store";
import { readEligibleGoals } from "@/lib/planning/goals";
import { updateWorkoutPlan, setActiveWorkoutPlan, getActiveWorkoutPlanId, inspectWorkoutPlans, resolveActiveWorkoutPlan } from "@/lib/localData/workoutPlanData";
import {planProgramWeeks,planSessionTotals,planSessionLedger,sessionStatus} from "@/lib/programs/planSessionTotals";
import {weeklyPlanMetrics,estimatedCardioKcal} from "@/lib/planning/weeklyPlanMetrics";
import {readWorkoutBuilderTemplates} from "@/lib/localData/workoutBuilderData";
import {parseWeeklyWorkoutSchedule} from "@/lib/planning/weeklyWorkoutSchedule";
import {assignmentCompleted} from "@/lib/planning/logs";
import { ROUTES } from "@/lib/routes";

const directionIcons = {"Build Muscle":BicepsFlexed,"Lose Fat":Flame,Strength:Dumbbell,Maintain:Scale,"General Health":HeartPulse,Mobility:PersonStanding,Conditioning:Activity,Recovery:HeartHandshake,Performance:TrendingUp};

const programTabs=[
  {label:"Strength",icon:Dumbbell,color:"#38bdf8",description:"Workouts, weekly sessions and progressive strength targets."},
  {label:"Cardio",icon:Activity,color:"#fb923c",description:"Cardio, conditioning, speed, agility and sport-specific training."},
  {label:"Nutrition",icon:Apple,color:"#4ade80",description:"Calorie, macro and hydration targets that support your goal."},
  {label:"Recovery",icon:HeartPulse,color:"#c084fc",description:"Choose mobility, stretching, foam rolling, cold therapy, leg elevation or compression."},
];
const programLabel=(value:string)=>value==="Cardio"?"Cardio & Athletic Training":value;

const trainingAreas = [
  {label:"Sessions", heading:"Next workout", description:"Schedule a strength workout in your plan.", icon:Dumbbell, href:ROUTES.dashboard.sessions, color:"#38bdf8"},
  {label:"Cardio", heading:"Next cardio workout", description:"Schedule a cardio workout in your plan.", icon:Activity, href:ROUTES.dashboard.cardio, color:"#fb923c"},
  {label:"Fuel", heading:"Next meal", description:"Choose a nutrition plan to see your next meal.", icon:Apple, href:ROUTES.nutritionPortal.home, color:"#4ade80"},
  {label:"Performance", heading:"Next goal review", description:"Set a review date in Goals to track your progress.", icon:TrendingUp, href:ROUTES.performance.home, color:"#fb923c"},
  {label:"Recovery", heading:"Next recovery session", description:"Schedule a recovery session in your plan.", icon:HeartPulse, href:ROUTES.dashboard.recovery, color:"#c084fc"},
];

function TrainingAreaMenu() {
  const [open,setOpen]=useState(false);
  const container=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    const dismiss=(event:PointerEvent)=>{
      if(!container.current?.contains(event.target as Node))setOpen(false);
    };
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("keydown",escape);
    };
  },[open]);

  return <div className={styles.areaMenu} ref={container}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}}>
    <button type="button" ref={trigger} aria-label="Go to training areas" title="Go to training areas"
      aria-expanded={open} aria-controls={open?"training-area-links":undefined} onClick={()=>setOpen(value=>!value)}>
      <Target size={21} aria-hidden="true"/><span>Go to</span><ChevronDown size={14} aria-hidden="true"/>
    </button>
    {open&&<nav id="training-area-links" aria-label="Training areas">
      {trainingAreas.map(({label,href,icon:Icon,color})=>
        <Link key={label} href={href} onClick={()=>setOpen(false)}>
          <Icon size={19} color={color} aria-hidden="true"/>{label}<ChevronRight size={15} aria-hidden="true"/>
        </Link>)}
    </nav>}
  </div>;
}

const sections = [
  { title: "Your training plan", label: "Overview", icon: ClipboardList },
  { title: "Choose your program", label: "Programs", icon: Dumbbell },
  { title: "Build your week", label: "Schedule", icon: CalendarDays },
  { title: "Your training areas", label: "Areas", icon: Target },
];
export default function TrainingPlansPage() {
  const {profile}=useProfile();
  const text=(key:string)=>typeof profile[key] === "string" ? profile[key] as string : "";
  const name=text("fullName") || text("displayName") || "Member";
  const handle=(text("username") || text("handle")).replace(/^@+/,"");
  const photo=text("profileImage") || text("avatarUrl");
  const preferences=profile.appPersonalization as Record<string,unknown>|undefined;
  const metric=preferences?.preferredUnitSystem === "kg";
  const height=Number(text("height")),weight=Number(text("currentWeight") || text("weight"));
  const birthday=new Date(`${text("birthday")}T12:00:00`),now=new Date();
  const age=Number.isFinite(birthday.getTime()) ? now.getFullYear()-birthday.getFullYear()-(now.getMonth()<birthday.getMonth() || (now.getMonth()===birthday.getMonth()&&now.getDate()<birthday.getDate()) ? 1 : 0) : null;
  const snapshot = useSyncExternalStore(subscribePlanning, () => JSON.stringify(planningSnapshot()), () => "{}");
  const ready = snapshot !== "{}";
  const goals = ready ? readEligibleGoals() : null;
  const records = ready ? inspectWorkoutPlans() : null;
  const plan = records ? resolveActiveWorkoutPlan(records.plans, getActiveWorkoutPlanId()) : null;
  const [definitions,setDefinitions]=useState<Record<string,SharedProgram>>({});
  const durationRequests=JSON.stringify((records?.plans||[]).filter(item=>planProgramWeeks(item)===null||(occupiesPlanSlot(item)&&item.settings?.programType==="Nutrition"&&item.settings.catalogProgramId&&!parseWorkoutChanges(item.settings.workoutChanges).weekLayout)).map(item=>({id:item.settings!.catalogProgramId!,version:item.settings?.catalogProgramVersion||"1"})));
  useEffect(()=>{const controller=new AbortController();const requests=JSON.parse(durationRequests) as Array<{id:string;version:string}>;const unique=[...new Map(requests.map(item=>[`${item.id}:${item.version}`,item])).values()];void Promise.all(unique.map(async item=>{try{const response=await fetch(`/api/program-catalog?id=${encodeURIComponent(item.id)}&version=${encodeURIComponent(item.version)}`,{signal:controller.signal});if(!response.ok)return;const data=await response.json();const weeks=data.definition?.weeks;if(Number.isInteger(weeks)&&weeks>0&&weeks<=52&&!controller.signal.aborted)setDefinitions(current=>({...current,[`${item.id}:${item.version}`]:data.definition}));}catch{}}));return()=>controller.abort();},[durationRequests]);
  const today=localDate();
  const progress=new Map<string,ReturnType<typeof planSessionTotals>>();
  const totals=(item:NonNullable<typeof plan>)=>{
    const cached=progress.get(item.id);
    if(cached)return cached;
    const result=planSessionTotals(item,definitions[`${item.settings?.catalogProgramId}:${item.settings?.catalogProgramVersion||"1"}`]?.weeks,assignmentCompleted,today);
    progress.set(item.id,result);
    return result;
  };
  const goalTargetSummary=(snapshot:Partial<GoalState>|null|undefined)=>[
    snapshot?.planDirections?.includes("Build Muscle")&&Number(snapshot.muscleGain)>0?`+${snapshot.muscleGain} lb muscle`:null,
    snapshot?.planDirections?.includes("Lose Fat")&&Number(snapshot.fatLoss)>0?`−${snapshot.fatLoss} lb fat`:null,
    Number(snapshot?.targetWeeklySessions)>0?`${snapshot?.targetWeeklySessions} sessions/week`:null,
  ].filter(Boolean).join(" · ");
  const [pastPlanType,setPastPlanType]=useState<string|null>(null);
  const pastPlans=records?.plans.filter(item=>!occupiesPlanSlot(item)&&(item.settings?.programType||"Strength")===pastPlanType).sort((a,b)=>b.weekStartDate.localeCompare(a.weekStartDate))||[];
  const [ledgerPlanId,setLedgerPlanId]=useState<string|null>(null);
  const ledgerPlan=records?.plans.find(item=>item.id===ledgerPlanId);
  const ledgerRows=ledgerPlan?planSessionLedger(ledgerPlan,totals(ledgerPlan).weeks||1).map(row=>({...row,status:sessionStatus(row,assignmentCompleted,today)})):[];
  const [planDetailsId,setPlanDetailsId]=useState<string|null>(null);
  const displayedPlan=records?.plans.find(item=>item.id===planDetailsId);
  const [goalReviewOpen,setGoalReviewOpen]=useState(false);
  const [active, setActive] = useState(0);
  const [programIndex,setProgramIndex]=useState(0);
  const [areaIndex,setAreaIndex]=useState(0);
  const chooseArea=(index:number)=>setAreaIndex(Math.max(0,Math.min(trainingAreas.length-1,index)));
  const {label:areaLabel,heading:areaHeading,description:areaDescription,href:areaHref,icon:AreaIcon,color:areaColor}=trainingAreas[areaIndex];
  const [builderType,setBuilderType]=useState<"Strength"|"Cardio"|"Nutrition"|"Recovery">("Strength");
  const [strengthBuilderOpen,setStrengthBuilderOpen]=useState(false);
  const chooseProgram=(index:number)=>setProgramIndex(Math.max(0,Math.min(programTabs.length-1,index)));
  const swipeStart=useRef<{x:number;y:number}|null>(null);
  const lastWheel=useRef(0);
  const insidePlanRail=(target:EventTarget)=>target instanceof Element&&Boolean(target.closest("."+styles.heroPlanRail)?.parentElement?.querySelector("."+styles.planArrow));
  const rail = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(()=>{const el=tabs.current,tab=el?.children[0] as HTMLElement|undefined;if(el&&tab)el.scrollTo({left:tab.offsetLeft-el.offsetLeft-(el.clientWidth-tab.offsetWidth)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});},[active]);
  const choose = (index: number) => {
    const next = Math.max(0, Math.min(sections.length - 1, index));
    setActive(next);
    const el=rail.current; if(el)el.scrollTo({top:next*el.clientHeight,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  const [activationIssue,setActivationIssue]=useState('');
  const activateSavedPlan=(id:string)=>{try{setActiveWorkoutPlan(id);setPastPlanType(null);setActivationIssue('');}catch(error){setActivationIssue(error instanceof Error?error.message:'Plan could not be activated.');}};
  const slottedPlans=records?.plans.filter(occupiesPlanSlot)||[];
  const activePlans=slottedPlans.filter(item=>item.status==="active");
  const initialized=useRef(false);
  useEffect(()=>{
    if(!records||initialized.current)return;
    initialized.current=true;
    const initial=plan||activePlans[0]||slottedPlans[0];
    const index=initial?programTabs.findIndex(tab=>tab.label===workoutPlanType(initial)):0;
    if(index>0)setProgramIndex(index);
  },[records,plan]);
  const nutrition=activePlans.filter(item=>workoutPlanType(item)==="Nutrition");
  const workouts=activePlans.filter(item=>workoutPlanType(item)!=="Nutrition");
  const savedMenus=slottedPlans.filter(item=>workoutPlanType(item)==="Nutrition");
  const history=savedMenus.length?inspectMealHistory():null;
  const logs=mealLogCounts(history?.meals??[]);
  // An unlinked log goes to the oldest matching menu first.
  const menus=new Map(nutrition.slice().sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).map(item=>{
    const menu=savedMenu(item,definitions[`${item.settings?.catalogProgramId}:${item.settings?.catalogProgramVersion||"1"}`]);
    return [item.id,menu?{activities:menu.activities,weeks:menu.weeks,meals:planMealTotals(menu.activities,item.weekStartDate,logs,today)}:null];
  }));
  // Paused menus keep their details without consuming active plans' meal logs.
  const displayMenus=new Map(menus);
  for(const item of savedMenus){
    if(item.status!=="paused")continue;
    const menu=savedMenu(item,definitions[`${item.settings?.catalogProgramId}:${item.settings?.catalogProgramVersion||"1"}`]);
    if(menu)displayMenus.set(item.id,{activities:menu.activities,weeks:menu.weeks,meals:planMealTotals(menu.activities,item.weekStartDate,history?.meals??[],today)});
  }
  const calendarPlans=activePlans.map(item=>({plan:item,weeks:totals(item).weeks??1,menu:menus.get(item.id)?.activities}));
  const reviewDate=goals?.goalDeadline;
  const nowTime=new Date().toTimeString().slice(0,5);
  const upcoming=active===3 && areaLabel!=="Performance"
    ? trainingEvents(calendarPlans.filter(({plan})=>{
        const type=workoutPlanType(plan);
        if(areaLabel==="Sessions")return type==="Strength";
        if(areaLabel==="Cardio")return type==="Cardio";
        return type===(areaLabel==="Fuel"?"Nutrition":"Recovery");
      })).find(event=>event.date>today||(event.date===today&&(!event.time||event.time>=nowTime)))
    : undefined;
  const review=areaLabel==="Performance"&&reviewDate&&reviewDate>=today?reviewDate:undefined;
  const previewDate=upcoming?.date??review;
  const previewTitle=upcoming?.title||(review?(goals?.goalTitle||"Review your progress"):areaDescription);
  const previewDetails=[
    previewDate===today?"Today":previewDate&&new Date(previewDate+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"}),
    upcoming?.time&&new Date(upcoming.date+"T"+upcoming.time).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),
    upcoming?.calories!=null&&Math.round(upcoming.calories).toLocaleString("en-US")+" calories"
  ].filter(Boolean).join(" · ");
  const weeklyByType=new Map<string,number>();
  for(const item of workouts){
    const type=workoutPlanType(item);
    weeklyByType.set(type,(weeklyByType.get(type)??0)+totals(item).weekly);
  }
  const weeklySessions=Array.from(weeklyByType.values()).reduce((sum,count)=>sum+count,0);
  const {dailyMeals,calories}=weeklyNutrition(nutrition.map(item=>{
    const menu=menus.get(item.id);
    return menu?{...menu,start:item.weekStartDate}:null;
  }),today);
  const templates=workouts.length?readWorkoutBuilderTemplates():[];
  const bars=programTabs.map(tab=>{
    const plans=activePlans.filter(item=>workoutPlanType(item)===tab.label);
    const value=tab.label==="Nutrition"?dailyMeals:weeklyByType.get(tab.label)??0;
    let detail="",hint="";
    if(value&&tab.label==="Nutrition"){
      if(calories!=null)detail=Math.round(calories/7).toLocaleString()+" kcal/day";
    }else if(value){
      const {minutes,sets,volumeLb}=weeklyPlanMetrics(plans,templates);
      if(tab.label==="Cardio"){
        const burn=estimatedCardioKcal(minutes,metric?weight:weight*0.45359237);
        if(burn!=null){
          detail="≈"+burn.toLocaleString()+" kcal burned";
          hint="Estimated weekly calories burned at moderate intensity (5 METs)";
        }
      }else if(tab.label==="Strength"&&volumeLb!=null){
        detail=Math.round(metric?volumeLb*0.45359237:volumeLb).toLocaleString()+(metric?" kg·reps":" lb·reps");
        hint="Weekly training volume from planned weights and reps";
      }else if(sets)detail=sets.toLocaleString()+(sets===1?" set":" sets");
      if(!detail&&minutes)detail=minutes+" min";
    }
    return {...tab,activeCount:plans.length,value,detail,hint};
  });
  const levels=Math.max(4,...bars.map(bar=>Math.ceil(bar.value??0)));
  const weeklyMinutes=workouts.reduce((sum,item)=>sum+parseWeeklyWorkoutSchedule(item.settings?.weeklyWorkoutSchedule||'').reduce((minutes,slot)=>minutes+slot.durationMinutes,0),0);
  const renderActivePlan=(activePlan:NonNullable<typeof plan>,Icon:typeof Dumbbell)=>{const settings=activePlan.settings;
    if(settings?.programType==="Nutrition")return <SavedMealPlanRow plan={activePlan} {...displayMenus.get(activePlan.id)} issue={Boolean(history?.issue)} onOpen={()=>setPlanDetailsId(activePlan.id)}/>;
    const sessionTotals=totals(activePlan);return <div className={styles.programSaved}><div className={styles.programSavedTop}><PlanProgressRow counts={sessionTotals} unit="sessions" onLedger={()=>setLedgerPlanId(activePlan.id)}/><button type="button" className={styles.programSavedMain} aria-label={`View ${activePlan.title} plan details`} aria-haspopup="dialog" onClick={()=>setPlanDetailsId(activePlan.id)}><div className={styles.savedPlanIdentity}><div><small><Icon aria-hidden="true"/>{activePlan.status==="paused"?"Paused":"Active"} {programLabel(activePlan.settings?.programType||"Strength").toLowerCase()} plan</small><strong>{activePlan.title}</strong></div></div><div className={styles.savedPlanFacts}><span><CalendarDays aria-hidden="true"/><b>{sessionTotals.weekly}</b> {sessionTotals.weekly===1?"session":"sessions"}/week</span>{sessionTotals.weeks&&<span><CalendarDays aria-hidden="true"/><b>{sessionTotals.weeks}</b> {sessionTotals.weeks===1?"week":"weeks"}</span>}{settings?.split&&<span><ClipboardList aria-hidden="true"/>{settings.split}</span>}</div></button></div></div>;};
  const renderPlans=(tab:typeof programTabs[number])=>{
    const plans=slottedPlans.filter(item=>workoutPlanType(item)===tab.label);
    return <PlanRail key={tab.label+plans.map(item=>item.id).join(",")} type={tab.label} plans={plans}
      renderPlan={item=>renderActivePlan(item,tab.icon)}
      add={()=>{setBuilderType(tab.label as typeof builderType);setStrengthBuilderOpen(true);}}
      changeStatus={(item,status)=>{
        try{
          if(status==="active")setActiveWorkoutPlan(item.id);
          else updateWorkoutPlan(item.id,{status});
          setActivationIssue("");
        }catch(error){setActivationIssue(error instanceof Error?error.message:"Could not update this plan.");}
      }}/>;
  };
  const selectedType=programTabs[programIndex];
  return <DashboardExperience headerOnly headerOnlyViewport>{ledgerPlan&&createPortal(<dialog className={`${styles.planDetailsDialog} ${styles.planLedgerDialog}`} aria-label="Full program session ledger" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setLedgerPlanId(null)}><button type="button" className={styles.planDetailsClose} aria-label="Close session ledger" onClick={()=>setLedgerPlanId(null)}>×</button><small>Program session ledger</small><h2>{ledgerPlan.title}</h2><p>{totals(ledgerPlan).remaining??"—"} sessions remaining · {totals(ledgerPlan).completed} completed · {totals(ledgerPlan).missed??"—"} missed · {totals(ledgerPlan).total??"—"} planned sessions</p><p>Dates follow your saved routine across the full program. Review individual sessions in Calendar.</p><div className={styles.fullLedgerRows}>{ledgerRows.map(row=><div key={row.id}><small>Week {row.week}</small><time dateTime={row.date}>{new Date(`${row.date}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</time><span>{row.time}</span><strong>{row.title}</strong><small data-completed={row.status==="Completed"}>{row.status}</small></div>)}</div></dialog>,document.body)}{pastPlanType&&createPortal(<dialog className={styles.planDetailsDialog} aria-label={`Past ${pastPlanType.toLowerCase()} plans`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setPastPlanType(null)}><button type="button" className={styles.planDetailsClose} aria-label="Close past plans" onClick={()=>setPastPlanType(null)}>×</button><small><Archive aria-hidden="true"/></small><h2>Past {programLabel(pastPlanType).toLowerCase()} plans</h2>{pastPlans.length?<div className={styles.pastPlanList}>{pastPlans.map(item=><div key={item.id}><button type="button" onClick={()=>{setPastPlanType(null);setPlanDetailsId(item.id);}}><strong>{item.title}</strong><span>Week of {item.weekStartDate} · {item.status=== "archived"?"Archived":"Saved draft"}</span><ChevronRight aria-hidden="true"/></button>{item.status==='draft'&&<button type="button" className={styles.activateSavedPlan} onClick={()=>{activateSavedPlan(item.id);}}>Activate plan</button>}</div>)}{activationIssue&&<p role="alert">{activationIssue}</p>}</div>:<p>No past plans for this program type yet.</p>}</dialog>,document.body)}{displayedPlan&&<SavedPlanDetailsDialog plan={displayedPlan} onClose={()=>setPlanDetailsId(null)}/>}{goalReviewOpen && createPortal(<dialog className={goalStyles.fullGoalRecapDialog} aria-label="Review active goal" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setGoalReviewOpen(false)} onClick={event=>{if(event.target===event.currentTarget)setGoalReviewOpen(false);}}><button type="button" className={goalStyles.fullRecapClose} aria-label="Close goal review" onClick={()=>setGoalReviewOpen(false)}>×</button>{goals ? <GoalRecap goalId={goals.activeGoalId} goals={{...goals,planDirections:goals.planDirections || []} as GoalState} currentWeightLb={Number(goals.currentWeight)>0?Number(goals.currentWeight):null} targetWeightLb={Number(goals.goalWeight)>0?Number(goals.goalWeight):null} displayUnit={metric?"kg":"lb"} startDate={goals.goalStartDate || ""}/> : <p>No active saved goal yet.</p>}</dialog>,document.body)}{strengthBuilderOpen && createPortal(<dialog className={styles.strengthBuilderDialog} aria-label={`Build ${programLabel(builderType).toLowerCase()} plan`} style={{"--program-color":programTabs.find(tab=>tab.label===builderType)?.color} as import("react").CSSProperties} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setStrengthBuilderOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.builderClose} aria-label="Close strength plan builder" onClick={()=>setStrengthBuilderOpen(false)}>×</button><StrengthPlanBuilder key={builderType} embedded programType={builderType} onReturnToMenu={()=>{setStrengthBuilderOpen(false);chooseProgram(programTabs.findIndex(tab=>tab.label===builderType));choose(0);}}/></dialog>,document.body)}
    <div className={styles.shell}>
      <SessionsCardNavigation labelPrefix="training plans" accentColor="#e879f9" showTitle={false} showHorizontalIndicators={false} rows={sections.map((section,index)=>({title:section.title,cards:index===1?programTabs.map(item=>({title:programLabel(item.label),icon:item.label === "Strength" ? "Workout" : item.label === "Nutrition" ? "Fuel" : "Plan"})):index===3?trainingAreas.map(area=>({title:area.label,icon:area.label})):[{title:section.label,icon:"Plan"}]}))} row={active} card={active===1?programIndex:active===3?areaIndex:0} onRow={choose} onCard={active===3?chooseArea:chooseProgram} onNavigate={direction=>{if(direction === "up" || direction === "down")choose(active+(direction === "up" ? -1 : 1));else if(active===1)chooseProgram(programIndex+(direction === "left" ? -1 : 1));else if(active===3)chooseArea(areaIndex+(direction==="left"?-1:1));}}/>
      <header className={styles.tabs} data-hero={active===0}>
      {active === 0 && <div className={styles.heroNav}><Link href={ROUTES.dashboard.goals} className={styles.backGoalsLink} style={{color:"#fbbf24"}}><ChevronLeft aria-hidden="true"/><Flag aria-hidden="true"/><span className={styles.navigationLabel}><Flag aria-hidden="true" className={styles.navigationBackdropIcon}/><span>Back to goals</span></span></Link><TrainingAreaMenu/></div>}
      {active !== 0 && <><p className={styles.eyebrow}>Training plans</p><h1 className={styles.title}>{sections[active].title}</h1></>}
      {active === 1 && <nav aria-label="Training plan sections" className="mb-2 shrink-0 min-w-0"><div ref={tabs} className={styles.indicators}>
        {programTabs.map((item,index)=><button key={item.label} type="button" aria-current={programIndex===index?"step":undefined} onClick={()=>chooseProgram(index)} className={styles.indicator} style={{"--program-indicator-color":item.color} as import("react").CSSProperties} aria-label={programLabel(item.label)} title={programLabel(item.label)}><item.icon aria-hidden="true" className="h-5 w-5"/></button>)}
        </div></nav>}
      </header><div ref={rail} tabIndex={0} aria-label="Training plans orbital shell" className={styles.viewport} onScroll={() => {
        const el = rail.current; if (!el?.clientHeight) return;
        const next = Math.max(0, Math.min(sections.length-1, Math.round(el.scrollTop/el.clientHeight)));
        setActive(next);
        Array.from(el.children).forEach((row,index)=>{(row as HTMLElement).style.setProperty("--orbit-offset",String(Math.max(-1,Math.min(1,index-el.scrollTop/el.clientHeight))));});
      }}>
        {sections.map((section,index) => <section key={section.label} aria-label={section.title} data-hero={index===0} data-schedule={index===2||undefined} className={styles.row}><div className={`${styles.card} ${index === 0 ? styles.hero : ""}`}>

          <div className={index===0?styles.heroBody:"min-h-0 flex-1 overflow-y-auto pb-3 [scrollbar-width:thin]"}>
            {index === 0 ? <div className={styles.heroContent}>
              <div className={styles.heroIdentityRow}><div className={styles.memberIdentity}><Link href={ROUTES.dashboard.profile} className={styles.memberPhoto} aria-label="Open profile">{photo ? <img src={photo} alt=""/> : <UserRound aria-hidden="true"/>}</Link><div><h2>{name}</h2>{handle && <p>@{handle}</p>}</div></div><div className={styles.heroActiveGoal}><small>Active goal</small><strong className={styles.activeGoalTitle}><span className={styles.activeGoalArtwork} aria-hidden="true">{goals?.goalIcon ? <GoalIdentityIcon name={goals.goalIcon}/> : (goals?.planDirections || []).slice(0,2).map((direction,index)=>{const Icon=directionIcons[direction];return <Icon key={direction} data-secondary={index === 1}/>;})}</span>{goals?.goalTitle || goals?.primaryGoal || "Choose your training goals"}</strong>{goalTargetSummary(goals)&&<span className={styles.goalTargetLine}>{goalTargetSummary(goals)}</span>}<button type="button" className={styles.reviewGoalsButton} aria-haspopup="dialog" onClick={()=>setGoalReviewOpen(true)}>Review goals →</button></div></div>
              <MemberStatsRail stacked heightCm={height>0 ? height*(metric?1:2.54) : null} weightKg={weight>0 ? weight/(metric?1:2.2046226218) : null} accent="#e879f9">{age !== null && <span><Cake aria-hidden="true"/>{age} years</span>}{text("gender") && <span><UserRound aria-hidden="true"/>{text("gender")}</span>}{height>0 && <span><Ruler aria-hidden="true"/>{metric ? `${height} cm` : `${Math.floor(height/12)}′ ${height%12}″`}</span>}{weight>0 && <span><Scale aria-hidden="true"/>{weight} {metric?"kg":"lb"}</span>}</MemberStatsRail>
              {records?.issue && <p role="alert" className="text-xs text-amber-100">{records.issue}</p>}
              <section className={styles.heroActivePlans} aria-label="Active training plans">
                <div className={styles.typeTabs} role="group" aria-label="Weekly schedule by category"
                  data-empty={!activePlans.length} style={{"--levels":levels} as import("react").CSSProperties}>
                  {bars.map(({label,icon:Icon,color,value,activeCount,detail,hint},i)=>{
                    const number=value===null?"—":Number(value.toFixed(1));
                    const unit=label==="Nutrition"?"meals/day":"sessions/wk";
                    return <button type="button" key={label} style={{"--program-color":color} as import("react").CSSProperties}
                      aria-label={`${label}, ${activeCount} active ${activeCount===1?"plan":"plans"}, ${value===null?"schedule unavailable":number+" "+unit}${detail?", "+detail:""}. ${hint} Choose program`}
                      onClick={()=>{chooseProgram(i);choose(1);}}>
                      <Icon aria-hidden="true"/>{label}
                      <span className={styles.activeCount}><b>{activeCount}</b> active</span>
                      <span className={styles.scheduleBar} aria-hidden="true">
                        {Array.from({length:Math.ceil(value??0)},(_,level)=>
                          <i key={level} style={{"--fill":Math.min(1,(value??0)-level)*100+"%"} as import("react").CSSProperties}/>)}
                      </span>
                      <span className={styles.barValue}><b>{number}</b> {unit}</span>
                      {detail&&<span className={styles.barDetail} title={hint||undefined}>({detail})</span>}
                    </button>;
                  })}
                </div>
              </section>
              <section className={styles.totalWeeklySchedule} aria-label="Total weekly schedule">
                <h3><CalendarDays aria-hidden="true"/>Total weekly schedule</h3>
                <div>
                  {(!nutrition.length||workouts.length>0)&&<div className={styles.trainingTotals}>
                    <span><Dumbbell aria-hidden="true"/><b>{weeklySessions}</b><span>Fitness {weeklySessions===1?"session":"sessions"}<br/>per week</span></span>
                    {weeklyMinutes>0&&<span><Timer aria-hidden="true"/><b>{weeklyMinutes}</b><span>Training minutes<br/>per week</span></span>}
                  </div>}
                  {nutrition.length>0&&<span><Apple aria-hidden="true"/><b>{calories==null?"—":Math.round(calories).toLocaleString()}</b><span>Planned meal<br/>calories per week</span></span>}
                </div>
              </section>

              <div className={styles.planDetails}>{plan ? <>{activePlans.length>1||plan.settings?.programType==="Nutrition"?null:<span><Dumbbell aria-hidden="true"/><strong>{totals(plan).total??"…"}</strong> planned sessions</span>}<button type="button" onClick={()=>choose(2)}>Review your schedule <ChevronDown aria-hidden="true"/></button></> : <><span><Dumbbell aria-hidden="true"/>Compare programs by split, difficulty and duration.</span><button type="button" onClick={()=>choose(1)}>Find your program <ChevronRight aria-hidden="true"/></button></>}</div>
            </div> : index === 1 ? <div className={styles.programColumns} role="group" aria-label="Program types"
              style={{"--program-color":selectedType.color} as import("react").CSSProperties}
              onTouchStart={event=>{
                const touch=event.touches[0];
                swipeStart.current=event.touches.length===1&&!insidePlanRail(event.target)?{x:touch.clientX,y:touch.clientY}:null;
              }}
              onTouchCancel={()=>{swipeStart.current=null;}}
              onTouchEnd={event=>{
                const start=swipeStart.current;
                swipeStart.current=null;
                if(!start)return;
                const touch=event.changedTouches[0];
                const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
                if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)chooseProgram(programIndex+(dx<0?1:-1));
              }}
              onWheel={event=>{
                if(insidePlanRail(event.target)||Math.abs(event.deltaX)<=Math.abs(event.deltaY))return;
                const now=Date.now();
                if(now-lastWheel.current>180)chooseProgram(programIndex+Math.sign(event.deltaX));
                lastWheel.current=now;
              }}>
              <header>
                <button type="button" aria-label="Previous program type" disabled={programIndex===0} onClick={()=>chooseProgram(programIndex-1)}><ChevronLeft aria-hidden="true"/></button>
                <div className={styles.programTitles} aria-live="polite">
                  {programTabs.map(({label,icon:Icon},i)=><h2 key={label} aria-hidden={i!==programIndex}><Icon aria-hidden="true"/>{programLabel(label)}</h2>)}
                </div>
                <button type="button" aria-label="Next program type" disabled={programIndex===programTabs.length-1} onClick={()=>chooseProgram(programIndex+1)}><ChevronRight aria-hidden="true"/></button>
              </header>
              <div className={styles.programPanels}>
                {programTabs.map((tab,i)=><section key={tab.label} aria-hidden={i!==programIndex} inert={i!==programIndex} className={styles.programColumn}
                  style={{"--program-color":tab.color} as import("react").CSSProperties}>
                  <p>{tab.description}</p>
                  {renderPlans(tab)}
                  {activationIssue&&i===programIndex&&<p role="alert">{activationIssue}</p>}
                  <button type="button" className={styles.viewPastPlans} aria-haspopup="dialog" onClick={()=>{setActivationIssue("");setPastPlanType(tab.label);}}><Archive aria-hidden="true"/>View past plans</button>
                </section>)}
              </div>
            </div> : index === 2 ? (records?.issue ? <p role="alert">{records.issue}</p> : active===2 && <TrainingCalendar
              plans={calendarPlans}
              types={programTabs} onOpen={setPlanDetailsId} onChoose={()=>choose(1)}
            />) : <nav className={styles.areaLinks} aria-label="Training area shortcuts"
              style={{"--area-color":areaColor} as import("react").CSSProperties}
              onKeyDown={event=>{
                if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
                event.preventDefault();
                chooseArea(areaIndex+(event.key==="ArrowLeft"?-1:1));
              }}
              onTouchStart={event=>{
                const touch=event.touches[0];
                swipeStart.current=event.touches.length===1?{x:touch.clientX,y:touch.clientY}:null;
              }}
              onTouchCancel={()=>{swipeStart.current=null;}}
              onTouchEnd={event=>{
                const start=swipeStart.current;
                swipeStart.current=null;
                if(!start)return;
                const touch=event.changedTouches[0];
                const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
                if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)chooseArea(areaIndex+(dx<0?1:-1));
              }}>
              <div className={`${profileStyles.goalsProceedContent} ${styles.areaProceed}`}>
                <div className={styles.areaSelector}>
                  <button type="button" aria-label="Previous training area" disabled={areaIndex===0} onClick={()=>chooseArea(areaIndex-1)}><ChevronLeft/></button>
                  <AreaIcon aria-hidden="true" className={profileStyles.goalsProceedIcon}/>
                  <button type="button" aria-label="Next training area" disabled={areaIndex===trainingAreas.length-1} onClick={()=>chooseArea(areaIndex+1)}><ChevronRight/></button>
                </div>
                <div className={styles.areaPreview} aria-live="polite" aria-atomic="true">
                  <h2>{areaHeading}</h2>
                  <p>{previewTitle}</p>
                  {previewDetails&&<div className={styles.areaDetails}>{previewDetails}</div>}
                </div>
                <Link href={areaHref} className={profileStyles.goalsProceedAction}>
                  <AreaIcon aria-hidden="true" className={profileStyles.navigationBackdropIcon}/>Proceed to {areaLabel} <span aria-hidden="true">›</span>
                </Link>
              </div>
            </nav>}
          </div>
        </div></section>)}
      </div>
    </div>
  </DashboardExperience>;
}
