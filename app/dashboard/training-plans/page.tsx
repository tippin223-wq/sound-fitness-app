"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import GoalIdentityIcon from "@/components/dashboard/GoalIdentityIcon";
import GoalRecap from "@/components/dashboard/GoalRecap";
import goalStyles from "@/app/dashboard/goals/goals.module.css";
import type { GoalState } from "@/lib/planning/goals";
import StrengthPlanBuilder from "@/components/dashboard/StrengthPlanBuilder";
import { Info, Archive, Apple, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Dumbbell, HeartPulse, Target, Plus, Flag, BicepsFlexed, Flame, Activity, HeartHandshake, TrendingUp, PersonStanding, UserRound, Cake, Ruler, Scale, ArrowLeft } from "lucide-react";
import { useProfile } from "@/components/profile/ProfileProvider";
import MemberStatsRail from "@/components/profile/MemberStatsRail";
import DashboardExperience from "@/components/dashboard/DashboardExperience";
import SessionsCardNavigation from "@/components/dashboard/SessionsCardNavigation";
import styles from "./training-plans.module.css";
import { planningSnapshot, subscribePlanning } from "@/lib/planning/store";
import { readEligibleGoals } from "@/lib/planning/goals";
import { getActiveWorkoutPlanId, inspectWorkoutPlans, resolveActiveWorkoutPlan } from "@/lib/localData/workoutPlanData";
import {planProgramWeeks,planSessionTotals,planSessionLedger} from "@/lib/programs/planSessionTotals";
import {assignmentCompleted} from "@/lib/planning/logs";
import { ROUTES } from "@/lib/routes";

const directionIcons = {"Build Muscle":BicepsFlexed,"Lose Fat":Flame,Strength:Dumbbell,Maintain:Scale,"General Health":HeartPulse,Mobility:PersonStanding,Conditioning:Activity,Recovery:HeartHandshake,Performance:TrendingUp};

const sections = [
  { title: "Your training plan", label: "Overview", icon: ClipboardList },
  { title: "Choose your program", label: "Programs", icon: Dumbbell },
  { title: "Build your week", label: "Schedule", icon: CalendarDays },
  { title: "Connect your training areas", label: "Domains", icon: Target },
];
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-100/25 bg-cyan-300/10 px-4 py-3 text-sm font-bold text-cyan-100 hover:bg-cyan-300/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200";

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
  const [catalogWeeks,setCatalogWeeks]=useState<Record<string,number>>({});
  const durationRequests=JSON.stringify((records?.plans||[]).filter(item=>planProgramWeeks(item)===null).map(item=>({id:item.settings!.catalogProgramId!,version:item.settings?.catalogProgramVersion||"1"})));
  useEffect(()=>{const controller=new AbortController();const requests=JSON.parse(durationRequests) as Array<{id:string;version:string}>;const unique=[...new Map(requests.map(item=>[`${item.id}:${item.version}`,item])).values()];void Promise.all(unique.map(async item=>{try{const response=await fetch(`/api/program-catalog?id=${encodeURIComponent(item.id)}&version=${encodeURIComponent(item.version)}`,{signal:controller.signal});if(!response.ok)return;const data=await response.json();const weeks=data.definition?.weeks;if(Number.isInteger(weeks)&&weeks>0&&weeks<=52&&!controller.signal.aborted)setCatalogWeeks(current=>({...current,[`${item.id}:${item.version}`]:weeks}));}catch{}}));return()=>controller.abort();},[durationRequests]);
  const totals=(item:NonNullable<typeof plan>)=>planSessionTotals(item,catalogWeeks[`${item.settings?.catalogProgramId}:${item.settings?.catalogProgramVersion||"1"}`],assignmentCompleted);
  const goalTargetSummary=(snapshot:Partial<GoalState>|null|undefined)=>[
    snapshot?.planDirections?.includes("Build Muscle")&&Number(snapshot.muscleGain)>0?`+${snapshot.muscleGain} lb muscle`:null,
    snapshot?.planDirections?.includes("Lose Fat")&&Number(snapshot.fatLoss)>0?`−${snapshot.fatLoss} lb fat`:null,
    Number(snapshot?.targetWeeklySessions)>0?`${snapshot?.targetWeeklySessions} sessions/week`:null,
  ].filter(Boolean).join(" · ");
  const [pastPlanType,setPastPlanType]=useState<string|null>(null);
  const pastPlans=records?.plans.filter(item=>item.status!=="active"&&(item.settings?.programType||"Strength")===pastPlanType).sort((a,b)=>b.weekStartDate.localeCompare(a.weekStartDate))||[];
  const [ledgerPlanId,setLedgerPlanId]=useState<string|null>(null);
  const ledgerPlan=records?.plans.find(item=>item.id===ledgerPlanId);
  const ledgerRows=ledgerPlan?planSessionLedger(ledgerPlan,totals(ledgerPlan).weeks||1):[];
  const [planDetailsId,setPlanDetailsId]=useState<string|null>(null);
  const displayedPlan=records?.plans.find(item=>item.id===planDetailsId);
  const displayedGoal=goals?.goalBank?.find(goal=>goal.id===displayedPlan?.settings?.linkedGoalId);
  const [goalReviewOpen,setGoalReviewOpen]=useState(false);
  const [active, setActive] = useState(0);
  const [programIndex,setProgramIndex]=useState(0);
  const [builderType,setBuilderType]=useState<"Strength"|"Cardio"|"Nutrition"|"Recovery">("Strength");
  const [strengthBuilderOpen,setStrengthBuilderOpen]=useState(false);
  const programRail=useRef<HTMLDivElement>(null);
  const programTabs=[{label:"Strength",icon:Dumbbell,color:"#38bdf8"},{label:"Cardio",icon:Activity,color:"#fb923c"},{label:"Nutrition",icon:Apple,color:"#4ade80"},{label:"Recovery",icon:HeartPulse,color:"#c084fc"}];
  const programScrollTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(programScrollTimer.current)clearTimeout(programScrollTimer.current);},[]);
  const chooseProgram=(index:number)=>{
    const next=Math.max(0,Math.min(3,index));
    if(programScrollTimer.current)clearTimeout(programScrollTimer.current);
    setProgramIndex(next);
    const el=programRail.current;
    if(el)el.scrollTo({left:next*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  const rail = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(()=>{const el=tabs.current,tab=el?.children[0] as HTMLElement|undefined;if(el&&tab)el.scrollTo({left:tab.offsetLeft-el.offsetLeft-(el.clientWidth-tab.offsetWidth)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});},[active]);
  const choose = (index: number) => {
    const next = Math.max(0, Math.min(sections.length - 1, index));
    setActive(next);
    const el=rail.current; if(el)el.scrollTo({top:next*el.clientHeight,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  return <DashboardExperience headerOnly headerOnlyViewport>{ledgerPlan&&createPortal(<dialog className={`${styles.planDetailsDialog} ${styles.planLedgerDialog}`} aria-label="Full program session ledger" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setLedgerPlanId(null)}><button type="button" className={styles.planDetailsClose} aria-label="Close session ledger" onClick={()=>setLedgerPlanId(null)}>×</button><small>Program session ledger</small><h2>{ledgerPlan.title}</h2><p>{totals(ledgerPlan).remaining??"—"} sessions remaining · {totals(ledgerPlan).total??"—"} planned sessions</p><p>Dates follow your saved weekly routine across the full program. Future dates are the recurring plan; Calendar currently contains the configured week.</p><div className={styles.fullLedgerRows}>{ledgerRows.map(row=><div key={row.id}><small>Week {row.week}</small><time dateTime={row.date}>{new Date(`${row.date}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</time><span>{row.time}</span><strong>{row.title}</strong><small data-completed={Boolean(row.assignmentId&&assignmentCompleted(row.assignmentId))}>{row.assignmentId&&assignmentCompleted(row.assignmentId)?"Completed":"Planned"}</small></div>)}</div></dialog>,document.body)}{pastPlanType&&createPortal(<dialog className={styles.planDetailsDialog} aria-label={`Past ${pastPlanType.toLowerCase()} plans`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setPastPlanType(null)}><button type="button" className={styles.planDetailsClose} aria-label="Close past plans" onClick={()=>setPastPlanType(null)}>×</button><small><Archive aria-hidden="true"/></small><h2>Past {pastPlanType.toLowerCase()} plans</h2>{pastPlans.length?<div className={styles.pastPlanList}>{pastPlans.map(item=><button type="button" key={item.id} onClick={()=>{setPastPlanType(null);setPlanDetailsId(item.id);}}><strong>{item.title}</strong><span>Week of {item.weekStartDate} · {item.status=== "archived"?"Archived":"Inactive"}</span><ChevronRight aria-hidden="true"/></button>)}</div>:<p>No past plans for this program type yet.</p>}</dialog>,document.body)}{displayedPlan&&createPortal(<dialog className={styles.planDetailsDialog} aria-label="Training plan details" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setPlanDetailsId(null)}><button type="button" className={styles.planDetailsClose} aria-label="Close training plan details" onClick={()=>setPlanDetailsId(null)}>×</button><small>{displayedPlan.settings?.programType||"Strength"} plan</small><h2>{displayedPlan.title}</h2><div className={styles.planDetailFacts}><span>Total planned <b>{totals(displayedPlan).total??"…"} sessions</b></span><span>Program <b>{totals(displayedPlan).weeks??"…"} weeks</b></span><span>Weekly routine <b>{totals(displayedPlan).weekly} sessions</b></span><span>Week of <b>{displayedPlan.weekStartDate}</b></span>{displayedPlan.settings?.split&&<span>Split <b>{displayedPlan.settings.split}</b></span>}{displayedPlan.settings?.progression&&<span>Progression <b>{displayedPlan.settings.progression}</b></span>}{displayedGoal&&<span>Linked goal <b>{displayedGoal.title}</b></span>}</div>{displayedPlan.settings?.notes&&<p>{displayedPlan.settings.notes}</p>}<p>Full-program totals repeat the saved weekly routine across the program duration. Calendar currently contains the configured week.</p><Link href={ROUTES.dashboard.myPlan}>Review full schedule <ChevronRight aria-hidden="true"/></Link></dialog>,document.body)}{goalReviewOpen && createPortal(<dialog className={goalStyles.fullGoalRecapDialog} aria-label="Review active goal" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setGoalReviewOpen(false)} onClick={event=>{if(event.target===event.currentTarget)setGoalReviewOpen(false);}}><button type="button" className={goalStyles.fullRecapClose} aria-label="Close goal review" onClick={()=>setGoalReviewOpen(false)}>×</button>{goals ? <GoalRecap goalId={goals.activeGoalId} goals={{...goals,planDirections:goals.planDirections || []} as GoalState} currentWeightLb={Number(goals.currentWeight)>0?Number(goals.currentWeight):null} targetWeightLb={Number(goals.goalWeight)>0?Number(goals.goalWeight):null} displayUnit={metric?"kg":"lb"} startDate={goals.goalStartDate || ""}/> : <p>No active saved goal yet.</p>}</dialog>,document.body)}{strengthBuilderOpen && createPortal(<dialog className={styles.strengthBuilderDialog} aria-label={`Build ${builderType.toLowerCase()} plan`} style={{"--program-color":programTabs.find(tab=>tab.label===builderType)?.color} as import("react").CSSProperties} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setStrengthBuilderOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.builderClose} aria-label="Close strength plan builder" onClick={()=>setStrengthBuilderOpen(false)}>×</button><StrengthPlanBuilder key={builderType} embedded programType={builderType} onReturnToMenu={()=>{setStrengthBuilderOpen(false);choose(0);}}/></dialog>,document.body)}
    <div className={styles.shell}>
      <SessionsCardNavigation labelPrefix="training plans" accentColor="#e879f9" showTitle={false} showHorizontalIndicators={false} rows={sections.map((section,index)=>({title:section.title,cards:index===1?programTabs.map(item=>({title:item.label,icon:item.label === "Strength" ? "Workout" : item.label === "Nutrition" ? "Fuel" : "Plan"})):[{title:section.label,icon:"Plan"}]}))} row={active} card={active===1?programIndex:0} onRow={choose} onCard={chooseProgram} onNavigate={direction=>{if(direction === "up" || direction === "down")choose(active+(direction === "up" ? -1 : 1));else if(active===1)chooseProgram(programIndex+(direction === "left" ? -1 : 1));}}/>
      <header className={styles.tabs} data-hero={active===0}>
      {active === 0 && <div className={styles.heroNav}><Link href={ROUTES.dashboard.goals} className={styles.backGoalsLink} style={{color:"#fbbf24"}}><ChevronLeft aria-hidden="true"/><Flag aria-hidden="true"/><span className={styles.navigationLabel}><Flag aria-hidden="true" className={styles.navigationBackdropIcon}/><span>Back to goals</span></span></Link><button type="button" className={styles.exploreProgramsLink} onClick={()=>choose(1)}><span className={styles.navigationLabel}><Dumbbell aria-hidden="true" className={styles.navigationBackdropIcon}/><span>Explore programs</span></span><Dumbbell aria-hidden="true"/><ChevronRight aria-hidden="true"/></button></div>}
      {active !== 0 && <><p className={styles.eyebrow}>Training plans</p><h1 className={styles.title}>{sections[active].title}</h1></>}
      {active !== 0 && <nav aria-label="Training plan sections" className="mb-2 shrink-0 min-w-0"><div ref={tabs} className={styles.indicators}>
        {(active===1 ? programTabs : [{label:sections[active].label,icon:sections[active].icon,color:"#67e8f9"}]).map((item,index)=><button key={item.label} type="button" aria-current={(active===1?programIndex===index:true)?"step":undefined} onClick={()=>{if(active===1)chooseProgram(index);}} className={styles.indicator} style={{"--program-indicator-color":item.color} as import("react").CSSProperties} aria-label={item.label} title={item.label}><item.icon aria-hidden="true" className="h-5 w-5"/></button>)}
        </div><div className="mt-1 flex items-center justify-center gap-8">
        <button type="button" aria-label="Previous plan section" disabled={active === 1 ? programIndex === 0 : true} className="p-1 text-cyan-200 drop-shadow-[0_2px_0_#155e75] disabled:opacity-25" onClick={() => chooseProgram(programIndex-1)}><ChevronLeft className="h-6 w-6" /></button>
        <button type="button" aria-label="Next plan section" disabled={active === 1 ? programIndex === 3 : true} className="p-1 text-cyan-200 drop-shadow-[0_2px_0_#155e75] disabled:opacity-25" onClick={() => chooseProgram(programIndex+1)}><ChevronRight className="h-6 w-6" /></button>
      </div></nav>}
      </header><div ref={rail} tabIndex={0} aria-label="Training plans orbital shell" className={styles.viewport} onScroll={() => {
        const el = rail.current; if (!el?.clientHeight) return;
        const next = Math.max(0, Math.min(sections.length-1, Math.round(el.scrollTop/el.clientHeight)));
        setActive(next);
        Array.from(el.children).forEach((row,index)=>{(row as HTMLElement).style.setProperty("--orbit-offset",String(Math.max(-1,Math.min(1,index-el.scrollTop/el.clientHeight))));});
      }}>
        {sections.map((section,index) => <section key={section.label} aria-label={section.title} data-hero={index===0} className={styles.row}><div className={`${styles.card} ${index === 0 ? styles.hero : ""}`}>

          <div className="min-h-0 flex-1 overflow-y-auto pb-3 [scrollbar-width:thin]">
            {index === 0 ? <div className={styles.heroContent}>
              <div className={styles.heroIdentityRow}><div className={styles.memberIdentity}><Link href={ROUTES.dashboard.profile} className={styles.memberPhoto} aria-label="Open profile">{photo ? <img src={photo} alt=""/> : <UserRound aria-hidden="true"/>}</Link><div><h2>{name}</h2>{handle && <p>@{handle}</p>}</div></div><div className={styles.heroActiveGoal}><small>Active goal</small><strong className={styles.activeGoalTitle}><span className={styles.activeGoalArtwork} aria-hidden="true">{goals?.goalIcon ? <GoalIdentityIcon name={goals.goalIcon}/> : (goals?.planDirections || []).slice(0,2).map((direction,index)=>{const Icon=directionIcons[direction];return <Icon key={direction} data-secondary={index === 1}/>;})}</span>{goals?.goalTitle || goals?.primaryGoal || "Choose your training goals"}</strong>{goalTargetSummary(goals)&&<span className={styles.goalTargetLine}>{goalTargetSummary(goals)}</span>}<button type="button" className={styles.reviewGoalsButton} aria-haspopup="dialog" onClick={()=>setGoalReviewOpen(true)}>Review goals →</button></div></div>
              <MemberStatsRail stacked heightCm={height>0 ? height*(metric?1:2.54) : null} weightKg={weight>0 ? weight/(metric?1:2.2046226218) : null} accent="#e879f9">{age !== null && <span><Cake aria-hidden="true"/>{age} years</span>}{text("gender") && <span><UserRound aria-hidden="true"/>{text("gender")}</span>}{height>0 && <span><Ruler aria-hidden="true"/>{metric ? `${height} cm` : `${Math.floor(height/12)}′ ${height%12}″`}</span>}{weight>0 && <span><Scale aria-hidden="true"/>{weight} {metric?"kg":"lb"}</span>}</MemberStatsRail>
              {records?.issue && <p role="alert" className="text-xs text-amber-100">{records.issue}</p>}
              <div className={styles.heroSummary}><div className={styles.activeTrainingPlan}><ClipboardList aria-hidden="true"/><small>Active training plan</small><strong>{plan?.title || "Ready for your first plan"}</strong><span>{plan ? `Week of ${plan.weekStartDate}` : "Choose a program or build your weekly routine."}</span></div><div className={styles.prescription}><CalendarDays aria-hidden="true"/><div><small>Recommended weekly schedule</small><strong>{goals?.targetWeeklySessions || "3"}× per week</strong><strong>{goals?.sessionMinutes || "45"} min/session</strong><span>{Number(goals?.targetWeeklySessions || 3)*Number(goals?.sessionMinutes || 45)} minutes per week{!goals?.targetWeeklySessions ? " · starting recommendation" : ""}</span></div></div></div>

              <div className={styles.planDetails}>{plan ? <><span><Dumbbell aria-hidden="true"/><strong>{totals(plan).total??"…"}</strong> planned sessions</span><Link href={ROUTES.dashboard.myPlan}>Review your schedule <ChevronRight aria-hidden="true"/></Link></> : <><span><Dumbbell aria-hidden="true"/>Compare programs by split, difficulty and duration.</span><button type="button" onClick={()=>choose(1)}>Find your program <ChevronRight aria-hidden="true"/></button></>}</div>
            </div> : index === 1 ? <><div ref={programRail} className={styles.programColumns} aria-label="Program types" onScroll={event=>{event.stopPropagation();const el=event.currentTarget;if(programScrollTimer.current)clearTimeout(programScrollTimer.current);programScrollTimer.current=setTimeout(()=>{if(el.clientWidth)setProgramIndex(Math.max(0,Math.min(3,Math.round(el.scrollLeft/el.clientWidth))));},120);}}>{[
              {title:"Strength",Icon:Dumbbell,color:"#38bdf8",description:"Workouts, weekly sessions and progressive strength targets.",href:ROUTES.dashboard.createMyPlan,label:"Build strength plan"},
              {title:"Cardio",Icon:Activity,color:"#fb923c",description:"Running, cycling, conditioning and endurance goals.",href:ROUTES.performance.home,label:"Build cardio plan"},
              {title:"Nutrition",Icon:Apple,color:"#4ade80",description:"Calorie, macro and hydration targets that support your goal.",href:ROUTES.nutritionPortal.home,label:"Build nutrition plan"},
              {title:"Recovery",Icon:HeartPulse,color:"#c084fc",description:"Mobility, recovery and readiness alongside your training.",href:ROUTES.dashboard.recovery,label:"Build recovery plan"},
            ].map(({title,Icon,color,description,href,label})=><section key={title} className={styles.programColumn} style={{"--program-color":color} as import("react").CSSProperties}><header><Icon aria-hidden="true"/><h2>{title}</h2></header><p>{description}</p>{(()=>{const activePlan=records?.plans.find(item=>item.status==="active"&&(item.settings?.programType||"Strength")===title);if(!activePlan)return null;const bookings=activePlan.days.flatMap(day=>day.assignments),settings=activePlan.settings,sessionTotals=totals(activePlan);return <div className={styles.programSaved}><div className={styles.programSavedTop}><div className={styles.sessionsRemaining}><b>{sessionTotals.remaining??"…"}</b><span><small>sessions remaining</small><button type="button" className={styles.sessionsLedgerInfo} aria-label="View full program session ledger" aria-haspopup="dialog" onClick={()=>setLedgerPlanId(activePlan.id)}><Info aria-hidden="true"/></button></span></div><button type="button" className={styles.programSavedMain} aria-label={`View ${activePlan.title} plan details`} aria-haspopup="dialog" onClick={()=>setPlanDetailsId(activePlan.id)}><div className={styles.savedPlanIdentity}><Icon aria-hidden="true"/><div><small>Active {title.toLowerCase()} plan</small><strong>{activePlan.title}</strong></div><ChevronRight aria-hidden="true"/></div><div className={styles.savedPlanFacts}><span><CalendarDays aria-hidden="true"/><b>{sessionTotals.weekly}</b> sessions/week</span>{sessionTotals.weeks&&<span><CalendarDays aria-hidden="true"/><b>{sessionTotals.weeks}</b> weeks</span>}{settings?.split&&<span><ClipboardList aria-hidden="true"/>{settings.split}</span>}</div></button></div></div>;})()}{<button type="button" className={styles.programAdd} aria-haspopup="dialog" onClick={()=>{setBuilderType(title as typeof builderType);setStrengthBuilderOpen(true);}}><Plus aria-hidden="true"/><span>{label}</span></button>}<button type="button" className={styles.viewPastPlans} aria-haspopup="dialog" onClick={()=>setPastPlanType(title)}><Archive aria-hidden="true"/>View past plans</button></section>)}</div></> : index === 2 ? <div className="space-y-5"><p className="text-sm leading-relaxed text-slate-300">Use the existing planner to assign workouts, set training days and manage progression. Your saved plans remain the source for scheduled sessions.</p><div className="flex flex-wrap gap-3"><Link href={ROUTES.dashboard.createMyPlan} className={action}><CalendarDays className="h-4 w-4" />Build your week</Link><Link href={ROUTES.dashboard.myPlan} className={action}>Open plan manager</Link><Link href={ROUTES.dashboard.sessions} className={action}>Open Sessions</Link></div></div> : <div className="grid gap-3 sm:grid-cols-2">{[{label:"Sessions",icon:Dumbbell,href:ROUTES.dashboard.myPlan,detail:"Workouts, training days and progression."},{label:"Fuel",icon:Apple,href:ROUTES.nutritionPortal.home,detail:"Nutrition direction, meals and hydration."},{label:"Performance",icon:Target,href:ROUTES.performance.home,detail:"Cardio, benchmarks and personal records."},{label:"Recovery",icon:HeartPulse,href:ROUTES.dashboard.recovery,detail:"Recovery, mobility and check-ins."}].map(domain => <Link key={domain.label} href={domain.href} className="rounded-2xl border border-white/10 bg-white/[.025] p-4 hover:border-cyan-100/40"><domain.icon className="mb-3 h-6 w-6 text-cyan-200" /><h2 className="font-black">{domain.label}</h2><p className="mt-2 text-xs leading-relaxed text-slate-400">{domain.detail}</p></Link>)}</div>}
          </div>
        </div></section>)}
      </div>
    </div>
  </DashboardExperience>;
}
