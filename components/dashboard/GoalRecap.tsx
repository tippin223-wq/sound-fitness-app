"use client";
import {priorityDistributionSummary} from "@/lib/planning/goalPriorityDistribution";
import {goalRecapPages} from "@/lib/planning/goalRecapPages";
import GoalRecapQuickEdit from "./GoalRecapQuickEdit";
import {planningKeys,planningRecordVersion,readPlanning,subscribePlanning} from "@/lib/planning/store";
import {validGoalBank} from "@/lib/planning/goalBank";
import GoalIdentityIcon from "./GoalIdentityIcon";
import GoalChoiceInfo from "./GoalChoiceInfo";
import type {ObjectiveScheduleTarget} from "@/lib/planning/objectiveScheduleTargets";
import TrainingObjectiveCheck from "./TrainingObjectiveCheck";
import {useRef,useState,useLayoutEffect,useSyncExternalStore} from "react";
import {ChevronLeft,ChevronRight,BicepsFlexed,Activity,Flame,HeartPulse,HeartHandshake,TrendingUp,Flag,CalendarDays,Compass,PersonStanding,CalendarClock,CalendarCheck,Dumbbell,Apple,Scale} from "lucide-react";
import type { GoalState } from "@/lib/planning/goals";
import { exerciseTargetCatalog } from "@/lib/planning/exerciseTargetCatalog";
import { compositionGoalRows, validCompositionReference } from "@/lib/compositionReference";
import styles from "@/app/dashboard/goals/goals.module.css";
import {useProfile} from "@/components/profile/ProfileProvider";
import {trainingSchedulingObjectiveGroups} from "@/lib/planning/trainingPlanObjectives";

export default function GoalRecap({ goals:initialGoals, currentWeightLb:initialCurrentWeight, targetWeightLb:initialTargetWeight, displayUnit, startDate:initialStartDate, onEdit, goalId,onUpdate,onSavedRecord }: {
  goals: GoalState; currentWeightLb: number | null; targetWeightLb: number | null;
  displayUnit: "kg" | "lb"; startDate: string; goalId?:string; onEdit?: (question: number) => void; onUpdate?:(goal:GoalState)=>void;onSavedRecord?:()=>void;
}) {
  const version=useSyncExternalStore(subscribePlanning,()=>planningRecordVersion(planningKeys.goals),()=>"");
  const stored=version&&goalId?readPlanning<Partial<GoalState>>(planningKeys.goals,{}):null;
  const entry=validGoalBank(stored?.goalBank)?stored.goalBank.find(item=>item.id===goalId):undefined;
  const goals=entry?.snapshot?{...initialGoals,...entry.snapshot,goalTitle:entry.title} as GoalState:initialGoals;
  const currentWeightLb=entry?.snapshot?(Number(goals.currentWeight)>0?Number(goals.currentWeight):null):initialCurrentWeight;
  const targetWeightLb=entry?.snapshot?(Number(goals.goalWeight)>0?Number(goals.goalWeight):null):initialTargetWeight;
  const startDate=entry?.snapshot?goals.goalStartDate||entry.createdAt.slice(0,10):initialStartDate;
  const [editingSection,setEditingSection]=useState<number|null>(null);
  const [saveNotice,setSaveNotice]=useState("");
  const quickEdit=Boolean(goalId?entry?.savedAt&&!entry.completedAt:onUpdate);
  const edit=(question:number)=>{if(quickEdit){setSaveNotice("");setEditingSection(question);}else onEdit?.(question);};
  const {profile}=useProfile();
  const rail=useRef<HTMLDivElement>(null);
  const measuring=useRef<HTMLDivElement>(null);
  const [layout,setLayout]=useState({columns:1,pages:[[[0]] ] as number[][][]});
  const [pageIndex,setPageIndex]=useState(0);
  const weight = (value: number | null) => value === null ? "Not set" : `${Number((value / (displayUnit === "kg" ? 2.2046226218 : 1)).toFixed(1))} ${displayUnit}`;
  const amount = (value: string | undefined, unit: string) => value?.trim() ? `${value} ${unit}` : "Not set";
  const date = (value: string | undefined) => value ? new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Not set";
  const defaultReps = goals.planDirections[0] === "Strength" ? "5" : "10";
  const strengthRows: [string, string][] = [];
  for (const [key, label] of [["benchTarget", "Bench press"], ["squatTarget", "Squat"], ["deadliftTarget", "Deadlift"]] as const) {
    if (Number(goals[key]) > 0) strengthRows.push([label, `${goals[key]} lb × ${goals[`${key}Reps`] || defaultReps} reps`]);
  }
  for (const target of goals.additionalTargets || []) {
    const definition = exerciseTargetCatalog.find(item => item.id === target.id);
    if (definition && Number(target.value) > 0) strengthRows.push([definition.label, `${target.value} ${definition.unit}${definition.unit.startsWith("lb") ? ` × ${target.reps || defaultReps} reps` : ""}`]);
  }
  const sections: { title: string; question: number; objectiveStart?:boolean;objectiveShared?:boolean; objectiveDirection?:string; objectiveRank?:number; checkLabels?:string[];scheduleTargets?:(ObjectiveScheduleTarget|undefined)[]; rows: [string, string][] }[] = [
    { title: "Goal & timeline", question: 0, rows: [["Goal", goals.goalTitle?.trim() || "Not set"], ["Start", date(startDate)], ["Target date", date(goals.goalDeadline)]] },
    { title: "Direction", question: 1, rows: [["Primary", goals.planDirections[0] || "Not set"], ["Secondary", goals.planDirections[1] || "None selected"],
      ...(goals.planDirections.includes("Build Muscle") ? [["Muscle to gain", amount(goals.muscleGain, "lb")]] as [string, string][] : []),
      ...(goals.planDirections.includes("Lose Fat") ? [["Fat to lose", amount(goals.fatLoss, "lb")]] as [string, string][] : []),
      ...(goals.planDirectionNotes ? [["Notes", goals.planDirectionNotes]] as [string, string][] : [])] },
    { title: "Training priorities", question: 2, rows: [["Areas", priorityDistributionSummary(goals)]] },
    { title: "Training schedule", question: 3, rows: [["Sessions", amount(goals.targetWeeklySessions, "/ week")], ["Session length", amount(goals.sessionMinutes, "min")], ["Weekly sets", amount(goals.targetWeeklySets, "/ week")], ["Sleep", amount(goals.targetSleep, "hours / night")], ["Steps", amount(goals.stepsGoal || goals.targetSteps, "/ day")]] },
    { title: "Time per goal", question: 4, rows: [["Total weekly time", amount(String(Number(goals.targetWeeklySessions)*Number(goals.sessionMinutes)), "min")], ...goals.planDirections.map(direction=>[direction, amount(goals.weeklyTimePlan?.goals[direction], "min / week")] as [string,string]), ...(Number(goals.weeklyTimePlan?.strengthMinutes)>0 ? [["Strength foundation",amount(goals.weeklyTimePlan?.strengthMinutes,"min / week")]] as [string,string][] : [])] },
    { title: "Check-ins", question: 5, rows: [["Frequency", ({ weekly: "Every week", fortnightly: "Every two weeks", monthly: "Every month", twoMonths: "Every two months" } as Record<string, string>)[goals.goalCheckInFrequency || ""] || "Not set"], ...(goals.goalMilestones ? [["Milestones", goals.goalMilestones]] as [string, string][] : [])] },
    { title: "Strength & exercise targets", question: 6, rows: strengthRows.length ? strengthRows : [["Targets", "None selected (optional)"]] },
    { title: "Daily nutrition", question: 7, rows: [["Calories", amount(goals.targetCalories, "cal / day")], ["Protein", amount(goals.targetProtein, "g / day")], ["Carbs", amount(goals.targetCarbs, "g / day")], ["Fat", amount(goals.targetFat, "g / day")], ["Fiber", amount(goals.targetFiber, "g / day")], ["Water", amount(goals.waterGoal, "oz / day")]] },
    { title: "Body target recap", question: 8, rows: [["Current weight", weight(currentWeightLb)], ["Goal weight", weight(targetWeightLb)], ...(validCompositionReference(goals.bodyCompositionReference) ? compositionGoalRows(goals.bodyCompositionReference, goals.planDirections.includes("Build Muscle") ? Number(goals.muscleGain) || 0 : 0, goals.planDirections.includes("Lose Fat") ? Number(goals.fatLoss) || 0 : 0) : [])] },
  ];
  const schedulingGroups=trainingSchedulingObjectiveGroups(goals,profile);
  const commitments=schedulingGroups.flatMap(group=>group.sections.filter(section=>section.title==="Weekly commitment").flatMap(section=>section.rows.map(row=>({...row,label:row.label==="Strength foundation"?row.label:`Goal ${group.rank+1} · ${group.direction}`}))));
  if(commitments.length)sections.push({title:"Weekly commitment",question:9,objectiveStart:true,objectiveShared:true,checkLabels:commitments.map(row=>row.checkLabel),scheduleTargets:commitments.map(row=>row.target),rows:commitments.map(row=>[row.label,row.value])});
  schedulingGroups.forEach(group=>group.sections.filter(section=>section.title!=="Weekly commitment").forEach((section,index)=>sections.push({title:section.title,question:9,objectiveStart:index===0,objectiveDirection:group.direction,objectiveRank:group.rank,checkLabels:section.rows.map(row=>row.checkLabel),scheduleTargets:section.rows.map(row=>row.target),rows:section.rows.map(row=>[row.label,row.value])})));
  const sectionIcons=[CalendarDays,Compass,PersonStanding,CalendarClock,CalendarClock,CalendarCheck,Dumbbell,Apple,Scale,Flag];
  const renderSection=(section:typeof sections[number],measure=false)=>{const Icon=section.question===9?({"Weekly commitment":CalendarClock,"Workout types":Dumbbell,"Compound lifts":Dumbbell,"Starting volume":TrendingUp,"Adjustments":HeartHandshake}[section.title]||Flag):sectionIcons[section.question] || Flag;return <section key={`${section.objectiveDirection||"goal"}:${section.title}`} className={styles.goalRecapSection}>
    {!section.objectiveShared&&<header><h4><Icon aria-hidden="true"/>{section.question===9?`Scheduled ${section.title.toLowerCase()}`:section.title}</h4>{section.title==="Compound lifts"&&<GoalChoiceInfo title="Compound scheduling minimum"><p>Plan at least one compound-lift block per 30 allocated minutes, or two when your intensity preference is 7–10 and no areas of concern are recorded. Short allocations still get one block. A block is one scheduled exercise occurrence with its sets, rest and setup; repeat exercises can count again.</p><p>Whole-body blocks span squat, hinge, push and pull categories. Body-area shares guide exercise emphasis, not exact muscle-training time. Mobility and conditioning retain time-based targets.</p><p>Coverage counts active, goal-linked plans with dated workouts and confirmed times across the goal timeline. Drafts and unverified assignments do not count.</p><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noreferrer">Resistance-training guidance</a></GoalChoiceInfo>}</header>}
    <dl>{section.rows.map(([label,value],rowIndex)=>section.question===9?<div key={label} className={styles.recapObjectiveRow}><dt className={styles.recapObjectiveTerm}>{label}</dt><dd className={styles.recapObjectiveLayout}><small className={styles.recapRecommendationLabel} data-area-title={section.scheduleTargets?.[rowIndex]?.kind==="compound"||undefined} aria-hidden="true">{label}</small><span className={styles.recapPlannedCheck}><TrainingObjectiveCheck goals={goals} target={section.scheduleTargets?.[rowIndex]} inline unavailable={section.title==="Weekly commitment"&&!goals.weeklyTimePlan} measure={measure} goalId={goalId} label={section.checkLabels?.[rowIndex]||section.title} value={value}/></span><span className={styles.recapRecommendationText}>{section.scheduleTargets?.[rowIndex]?.kind==="compound"?<><span>{value.split("\n")[0]}</span><small className={styles.compoundWeeklyMinutes}>{value.split("\n")[1]}</small></>:value}</span></dd></div>:<div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>;};
  const contentKey=JSON.stringify(sections);
  useLayoutEffect(()=>{
    const el=rail.current,measure=measuring.current;if(!el||!measure)return;
    const fit=()=>{
      const columns=Math.max(1,Math.floor((el.clientWidth+24)/324));
      measure.style.width=`${(el.clientWidth-(columns-1)*24)/columns}px`;
      const available=el.clientHeight;
      if(available<=0)return;
      const heights=Array.from(measure.children).map(child=>(child as HTMLElement).getBoundingClientRect().height);
      const pages=goalRecapPages(heights,available,columns,sections.flatMap((section,index)=>section.objectiveStart?[index]:[]),16,68);
      setLayout({columns,pages});setPageIndex(current=>Math.min(current,Math.max(0,pages.length-1)));
    };
    const observer=new ResizeObserver(fit);observer.observe(el);observer.observe(measure);fit();return()=>observer.disconnect();
  },[contentKey]);
  const firstSection=sections[layout.pages[pageIndex]?.[0]?.[0]??-1];
  const objectivePage=firstSection?.question===9?firstSection:undefined;
  const ObjectiveIcon=({"Build Muscle":BicepsFlexed,"Conditioning":Activity,"Strength":Dumbbell,"Lose Fat":Flame,"General Health":HeartPulse,"Recovery":HeartHandshake,"Mobility":PersonStanding,"Performance":TrendingUp,"Maintain":Scale} as Record<string,typeof Flag>)[objectivePage?.objectiveDirection||""]||Flag;
  return <section className={styles.goalRecap} aria-label="Entire goal recap">
    <header className={styles.recapPermanentHeader}>
      <div className={styles.recapGoalIdentity}><span className={styles.recapEyebrow}>Goal recap</span><h3><GoalIdentityIcon name={goals.goalIcon}/><span>{goals.goalTitle?.trim()||"Your goal"}</span></h3><p><time dateTime={startDate}>{date(startDate)}</time><span aria-hidden="true"> – </span><time dateTime={goals.goalDeadline}>{date(goals.goalDeadline)}</time></p>{saveNotice&&<small role="status">{saveNotice}</small>}</div>
      {(quickEdit||onEdit)&&<button type="button" className={styles.recapHeaderEdit} aria-label="Edit goal" onClick={()=>edit(0)}><svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><g transform="rotate(36 18 18)">
 <path d="M12 10H24V26H12Z" fill="#b87724"/>
 <path d="M12 10H16V26H12Z" fill="#e4ad43"/>
 <path d="M16 10H21V26H16Z" fill="#ffe09a"/>
 <path d="M21 10H24V26H21Z" fill="#aa6b20"/>
 <path d="M13 11H14V24H13Z" fill="#fff1b6" opacity=".8"/>
 <path d="M12 26L18 34L24 26Z" fill="#dbb28a"/>
 <path d="M18 26V34L24 26Z" fill="#aa7853"/>
 <path d="M15.5 30.7L18 34L20.5 30.7Z" fill="#172131"/>
 <path d="M12 10V5Q12 2 15 2H21Q24 2 24 5V10Z" fill="#cf879a"/>
 <path d="M13 5Q13 3 15 3H19V7H13Z" fill="#f3b3bf"/>
 <path d="M21 3Q24 3 24 6V10H21Z" fill="#9f576e"/>
 <path d="M11.5 7.5H24.5V11.5H11.5Z" fill="#c5cfda" stroke="#536278" strokeWidth=".65"/>
 <path d="M12 8H20V9H12Z" fill="#f4f7fb"/>
 <path d="M21 8H24V11H21Z" fill="#7e8c9e"/>
 </g></svg></button>}
    </header>
    <nav className={styles.recapArrows} aria-label="Goal recap sections"><button type="button" aria-label="Previous recap sections" disabled={pageIndex===0} onClick={()=>setPageIndex(current=>current-1)}><ChevronLeft aria-hidden="true"/></button><span>Page {pageIndex+1} of {layout.pages.length}</span><button type="button" aria-label="Next recap sections" disabled={pageIndex>=layout.pages.length-1} onClick={()=>setPageIndex(current=>current+1)}><ChevronRight aria-hidden="true"/></button></nav>
    <div ref={rail} className={styles.recapPages}>
      <div ref={measuring} className={styles.recapMeasure} aria-hidden="true">{sections.map(section=>renderSection(section,true))}</div>
      <div className={styles.recapPage} data-objectives={Boolean(objectivePage)} style={{gridTemplateColumns:`repeat(${layout.columns},minmax(0,1fr))`}}>
        {objectivePage&&<div className={`${styles.recapObjectiveGroup} ${styles.recapPageObjectiveHeading}`} data-secondary={objectivePage.objectiveRank===1}><p className={styles.recapObjectiveEyebrow}>Scheduled training plan objectives</p><h3>{objectivePage.objectiveShared?<CalendarClock aria-hidden="true"/>:<ObjectiveIcon aria-hidden="true"/>}<span>{objectivePage.objectiveShared?"Scheduled weekly commitment":`Goal ${(objectivePage.objectiveRank||0)+1} · ${objectivePage.objectiveDirection}`}</span></h3>{objectivePage.objectiveShared&&<small className={styles.sharedWeeklyScheduleTotal}>{Number(goals.targetWeeklySessions)*Number(goals.sessionMinutes)||goals.weeklyTimePlan?.totalMinutes||"—"} min / week · {goals.targetWeeklySessions||"—"} × {goals.sessionMinutes||"—"} min</small>}</div>}
        {(layout.pages[pageIndex] || []).map((column,index)=><div className={styles.recapColumn} key={index}>{column.map(sectionIndex=>renderSection(sections[sectionIndex]))}</div>)}
      </div>
    </div>

    {editingSection!==null&&<GoalRecapQuickEdit initial={goals} goalId={goalId} section={editingSection} onUpdate={onUpdate} onClose={()=>setEditingSection(null)} onSaved={()=>{setEditingSection(null);setSaveNotice(goalId?"Changes saved":"Changes applied");onSavedRecord?.();}}/>}
  </section>;
}
