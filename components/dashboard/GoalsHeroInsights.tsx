"use client";

import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import { Flag, Sparkles, CalendarCheck, ChartNoAxesCombined, ArrowLeftRight, Plus, Info, Clock3, CalendarDays, Flame, Target, BicepsFlexed, Dumbbell, Activity, HeartPulse, HeartHandshake, TrendingUp, PersonStanding, Scale } from "lucide-react";
import type { GoalState } from "@/lib/planning/goals";
import styles from "@/app/dashboard/goals/goals.module.css";

import {CalendarMonthIcon} from "./CalendarMonthHeading";
import {calendarMonthColor} from "@/lib/calendar-themes";
import {usePlanningDay} from "@/lib/planning/usePlanningDay";
import {validDateOnly} from "@/lib/planning/dates";
import RoutinePlanChecks from "./RoutinePlanChecks";
import HeroGoalCheckIn from "./HeroGoalCheckIn";
import GoalIdentityIcon,{suggestedGoalIcon} from "./GoalIdentityIcon";

export default function GoalsHeroInsights({goals, onQuestion,onGoalBank,onReview}: {
  goals: Partial<GoalState>; onReview:()=>void; onGoalBank:()=>void; onQuestion: (index: number) => void;
}) {
  const [routineInfo,setRoutineInfo]=useState(false);
  const [effectRow,setEffectRow]=useState(0);
  const heroRef=useRef<HTMLElement>(null);
  useEffect(()=>{setEffectRow(0);let visible=true;const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});if(heroRef.current)observer.observe(heroRef.current);const timer=setInterval(()=>{if(visible&&document.visibilityState==="visible")setEffectRow(value=>1-value);},8000);return()=>{observer.disconnect();clearInterval(timer);};},[goals.activeGoalId]);
  const hasDirection = Boolean(goals.planDirections?.length);
  const date = goals.goalDeadline ? new Date(`${goals.goalDeadline}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}) : "";
  const currentDay=usePlanningDay();
  const now = currentDay ? new Date(`${currentDay}T12:00:00`) : new Date();
  const reviewDay = goals.goalDeadline?.split("-").map(Number);
  const daysAway = reviewDay?.length === 3 ? Math.round((Date.UTC(reviewDay[0],reviewDay[1]-1,reviewDay[2])-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000) : null;
  const reviewCountdown = daysAway === null || !Number.isFinite(daysAway) ? "" : daysAway === 0 ? "Today" : daysAway > 0 ? `${daysAway} ${daysAway===1?"day":"days"} away` : `${Math.abs(daysAway)} ${daysAway===-1?"day":"days"} ago`;
  const targets = [goals.planDirections?.includes("Build Muscle") && Number(goals.muscleGain)>0 ? `gain ${goals.muscleGain} lb muscle` : "",goals.planDirections?.includes("Lose Fat") && Number(goals.fatLoss)>0 ? `lose ${goals.fatLoss} lb fat` : ""].filter(Boolean).join(" · ");
  const frequency=({weekly:"weekly",fortnightly:"every two weeks",monthly:"monthly",twoMonths:"every two months"} as Record<string,string>)[goals.goalCheckInFrequency || ""];
  const directionIcons:Record<string,typeof Flag>={"Build Muscle":BicepsFlexed,"Lose Fat":Flame,Strength:Dumbbell,Conditioning:Activity,"General Health":HeartPulse,Recovery:HeartHandshake,Performance:TrendingUp,Mobility:PersonStanding,Maintain:Scale};
  const month=goals.goalDeadline?new Date(`${goals.goalDeadline}T12:00:00`).toLocaleDateString(undefined,{month:"long",year:"numeric"}):"";
  const startDate=goals.goalStartDate || goals.goalBank?.find(entry=>entry.id===goals.activeGoalId)?.createdAt.slice(0,10) || "";
  const timelineDate=(value:string,target=false)=>{if(!validDateOnly(value))return null;const date=new Date(`${value}T12:00:00`);return <span className={`${styles.heroGoalTimelineDate} ${target?styles.heroGoalTargetDate:""}`} style={{color:calendarMonthColor(date.getMonth())}}><span><CalendarMonthIcon month={date.getMonth()}/>{date.toLocaleDateString(undefined,{month:"long"})}</span> {date.getDate()}</span>;};
  const startDay=validDateOnly(startDate)?new Date(`${startDate}T12:00:00`):null;
  const elapsed=startDay?Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(startDay.getFullYear(),startDay.getMonth(),startDay.getDate()))/86400000):null;
  const startCountdown=elapsed===null?"":elapsed===0?"Starts today":elapsed>0?`${elapsed} ${elapsed===1?"day":"days"} ago`:`Starts in ${-elapsed} ${elapsed===-1?"day":"days"}`;
  const changeMeter=(kind:"muscle"|"fat")=>{
    const muscle=kind==="muscle",value=Number(muscle?goals.muscleGain:goals.fatLoss)||0;
    const enabled=goals.planDirections?.includes(muscle?"Build Muscle":"Lose Fat");
    const delta=enabled?value:0,weight=Number(goals.currentWeight)||0;
    const fill=weight>0?Math.min(100,delta/weight*100):0;
    const Icon=muscle?BicepsFlexed:Flame;
    return <span className={styles.heroComposition} style={{"--change-color":muscle?"#4ade80":"#fb7185"} as import("react").CSSProperties} title="Change as a proportion of starting body weight"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" pathLength="100" fill="none" stroke="#ffffff20" strokeWidth="3"/><circle cx="22" cy="22" r="19" pathLength="100" fill="none" stroke="var(--change-color)" strokeWidth="3" strokeDasharray={`${fill} 100`} transform="rotate(-90 22 22)"/></svg><Icon aria-hidden="true"/><span className={styles.heroMeterParticles} aria-hidden="true">{Array.from({length:3},(_,particle)=><i key={particle} style={{"--sparkle-index":particle} as import("react").CSSProperties}/>)}</span><span><b>{delta>0?(muscle?"+":"−"):""}{delta} lb</b><small>{muscle?"Muscle":"Fat"}</small></span></span>;
  };
  const actions=[{Icon:Flag,title:"Destination"},{Icon:CalendarCheck,title:"Routine"}];
  return <section ref={heroRef} className={styles.goalActionSummary} aria-labelledby="goal-action-summary-title">
    <h2 id="goal-action-summary-title">{goals.activeGoalId && goals.goalTitle ? <><span className={styles.activeGoalEyebrowRow}><button type="button" className={styles.swapGoalControl} aria-label="Create another goal" onClick={()=>onQuestion(0)}><Plus aria-hidden="true"/></button><small className={styles.heroActiveTitleLabel}>Active goal</small><button type="button" className={styles.swapGoalControl} aria-label="Change active goal in goal bank" onClick={onGoalBank}><ArrowLeftRight aria-hidden="true"/><span>Swap goal</span></button></span><span className={styles.activeGoalNameRow}><button type="button" className={styles.heroGoalTitleButton} style={{fontSize:goals.goalTitle.length>46?14:goals.goalTitle.length>32?16:undefined}} aria-label={`Review active goal: ${goals.goalTitle}`} aria-haspopup="dialog" onClick={onReview}><GoalIdentityIcon name={goals.goalIcon || suggestedGoalIcon(goals.goalTitle)} className={styles.heroGoalIdentityIcon}/><span className={styles.heroGoalNameText}>{goals.goalTitle}</span></button></span>{validDateOnly(startDate)&&<span className={`${styles.heroGoalTimeline} ${styles.heroThreeDateTimeline}`}><span className={styles.heroTimelinePoint}>{timelineDate(startDate)}<small>{startCountdown}</small></span><span className={styles.heroTimelineDash} aria-hidden="true">–</span><span className={styles.heroTimelinePoint}>{currentDay&&<><time dateTime={currentDay} style={{color:calendarMonthColor(now.getMonth())}}>{now.toLocaleDateString(undefined,{month:"long",day:"numeric"})}</time><small>Today</small></>}</span>{goals.goalDeadline&&validDateOnly(goals.goalDeadline)&&<><span className={styles.heroTimelineDash} aria-hidden="true">–</span><span className={styles.heroTimelinePoint}>{timelineDate(goals.goalDeadline,true)}<small>{reviewCountdown}</small></span></>}</span>}</> : "Goal summary"}</h2>
    <div className={styles.goalActionCards}>
      {actions.map(({Icon, title}, index) => {
        const content = <>
          <span className={styles.heroSectionLabel} data-heading={index===0?"destination":"routine"}><span className={styles.heroTitleSparkles} aria-hidden="true">{Array.from({length:4},(_,sparkle)=><Sparkles key={sparkle} style={{"--sparkle-index":sparkle} as import("react").CSSProperties}/>)}</span><Icon aria-hidden="true" className={styles.goalActionIcon} /><strong>{title}</strong>{index===1 && <button type="button" className={styles.heroInlineIcon} aria-label="How routines are recommended" aria-haspopup="dialog" onClick={()=>setRoutineInfo(true)}><Info aria-hidden="true"/></button>}</span>
          <span className={styles.goalActionCopy}><span className={`${styles.goalActionDetail} ${index>0?styles.lateralHeroMetrics:""}`}>{index===0 ? <><span className={styles.destinationLayout}><span className={styles.rankedDirections}>{goals.planDirections?.length?goals.planDirections.slice(0,2).map((direction,rank)=>{const DirectionIcon=directionIcons[direction] || Target;return <span key={direction} data-secondary={rank===1}><small>{rank===0?"1st":"2nd"}</small><DirectionIcon aria-hidden="true"/><b>{direction}</b><span className={styles.heroObjectiveParticles} aria-hidden="true">{Array.from({length:3},(_,particle)=><Sparkles key={particle} style={{"--sparkle-index":particle} as import("react").CSSProperties}/>)}</span></span>;}):"Choose your priorities"}</span><span className={styles.compositionStack}>{changeMeter("muscle")}{changeMeter("fat")}</span></span></> : index===1 ? <><span className={`${styles.heroMetric} ${styles.heroRoutineMetric}`} data-plan-check="true" style={{"--metric-color":"#67e8f9"} as import("react").CSSProperties}><RoutinePlanChecks goals={goals} kind="physical"/><CalendarCheck aria-hidden="true"/><strong className={styles.heroRoutineValue}>{goals.targetWeeklySessions || "—"}<span>×</span></strong><small className={styles.heroRoutineLabel}>sessions / week</small></span><span className={`${styles.heroMetric} ${styles.heroRoutineMetric}`} style={{"--metric-color":"#c4b5fd"} as import("react").CSSProperties}><Clock3 aria-hidden="true"/><strong className={styles.heroRoutineValue}>{goals.sessionMinutes || "—"}</strong><small className={styles.heroRoutineLabel}>min / session</small></span>{Number(goals.targetCalories)>0 && <span className={`${styles.heroMetric} ${styles.heroRoutineMetric}`} data-plan-check="true" style={{"--metric-color":"#fdba74"} as import("react").CSSProperties}><RoutinePlanChecks goals={goals} kind="nutrition"/><Flame aria-hidden="true"/><strong className={styles.heroRoutineValue}>{Number(goals.targetCalories).toLocaleString()}</strong><small className={styles.heroRoutineLabel}>cal / day</small></span>}{goals.goalDeadline && <HeroGoalCheckIn key={`${startDate}:${goals.goalDeadline}:${goals.goalCheckInFrequency}`} start={startDate} end={goals.goalDeadline} frequency={goals.goalCheckInFrequency || ""} effectsActive={effectRow===1}/>}</> : <><span className={styles.heroMetric}><CalendarCheck aria-hidden="true"/>{frequency ? `Check in ${frequency}` : "Choose a check-in frequency"}</span>{date && <span className={styles.heroMetric}><Flag aria-hidden="true"/>Final review {date}</span>}</>}</span></span>
        </>;
        return <div key={title} className={styles.goalActionCard} data-effects-active={effectRow===index} data-effect-row={index===0?"destination":"routine"}>{content}</div>;
      })}
    </div>
    {routineInfo && createPortal(<dialog className={styles.routineInfoDialog} aria-label="How routines are recommended" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setRoutineInfo(false)}><button type="button" aria-label="Close routine information" onClick={()=>setRoutineInfo(false)}>×</button><h3><CalendarCheck aria-hidden="true"/>Your routine</h3><p>Your chosen goal directions, measurable targets and start-to-target timeline guide the suggested weekly sessions and session length. You can adjust those suggestions in Training & Recovery before saving your goal.</p><p>This summary shows your saved routine, including any adjustments you made. Your training plan then uses it alongside your available training locations and times.</p></dialog>,document.body)}
  </section>;
}


