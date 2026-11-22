"use client";
import {Activity,BicepsFlexed,Dumbbell,Flame,HeartPulse,PersonStanding,Target,Info,Clock3} from "lucide-react";
import {useEffect} from "react";
import GoalTimeSplitDial from "./GoalTimeSplitDial";
import type {GoalId} from "@/lib/planning/goals";
import {needsSeparateStrength,weeklyTimeRecommendation,normalizeWeeklyTimeSplit,adjustWeeklyTimeSplit,type GoalWeeklyTimePlan} from "@/lib/planning/goalWeeklyTime";
import styles from "./GoalWeeklyTimeSplit.module.css";
const icons:Partial<Record<GoalId,typeof Target>>={"Build Muscle":BicepsFlexed,"Strength":Dumbbell,"Lose Fat":Flame,"Conditioning":Activity,"General Health":HeartPulse,"Recovery":HeartPulse,"Mobility":PersonStanding};
const duration=(minutes:number)=>[minutes>=60?`${Math.floor(minutes/60)} hr`:"",minutes%60||minutes<60?`${minutes%60} min`:""].filter(Boolean).join(" ");
export default function GoalWeeklyTimeSplit({directions,value,onChange,totalMinutes,recommendationOnly=false}:{directions:GoalId[];value?:GoalWeeklyTimePlan;onChange?:(value:GoalWeeklyTimePlan)=>void;totalMinutes?:number;recommendationOnly?:boolean}){
 const stored=value?.goals&&typeof value.goals==="object"?value:{totalMinutes:"",strengthMinutes:"0",goals:{}};
 const rawPlan=totalMinutes===undefined?stored:{...stored,totalMinutes:String(totalMinutes)};
 const total=Number(rawPlan.totalMinutes),ready=Number.isInteger(total)&&total>=15&&total<=2100;
 const plan=ready&&!recommendationOnly?normalizeWeeklyTimeSplit(rawPlan,directions):rawPlan;
 const rawKey=JSON.stringify(rawPlan),normalizedKey=JSON.stringify(plan);
 useEffect(()=>{if(ready&&!recommendationOnly&&rawKey!==normalizedKey)onChange?.(JSON.parse(normalizedKey) as GoalWeeklyTimePlan);},[ready,recommendationOnly,rawKey,normalizedKey,onChange]);
 const recommendation=weeklyTimeRecommendation(total,directions);
 const update=(direction:GoalId|"foundation",minutes:number)=>onChange?.(adjustWeeklyTimeSplit(plan,directions,direction,minutes));
 const FirstIcon=icons[directions[0]]||Target,SecondIcon=icons[directions[1]]||Target;
 return <section className={styles.root} data-preview={recommendationOnly} aria-label="Weekly fitness time by goal">
  {totalMinutes === undefined ? <label className={styles.total}><span>Total training time <small>per week</small></span><span><input type="number" aria-label="Total fitness minutes per week" min={15} max={2100} step={1} placeholder="Choose" value={plan.totalMinutes} onChange={event=>onChange?.({totalMinutes:event.target.value,strengthMinutes:"0",goals:Object.fromEntries(directions.map(direction=>[direction,"0"]))})}/><b>min</b></span></label> : <div className={`${styles.scheduleTotal} ${recommendationOnly?"":styles.trainingTotalSummary}`}>{recommendationOnly?<><strong>{duration(total)} / week</strong><span>Recommended split</span></>:<><span className={styles.trainingTotalTitle}><Clock3 aria-hidden="true"/>Total training time</span><strong>{duration(total)} <small>per week</small></strong></>}</div>}
  {ready&&<><div className={styles.suggestion}>{!recommendationOnly&&<span>Suggested split</span>}<details><summary aria-label="How the weekly time split is suggested"><Info/></summary><p>The recommended strength foundation uses half your weekly training time, up to 120 minutes. A strength-related goal includes that time. Changing either goal automatically transfers minutes from the other, keeping your weekly total fixed. Adjustments move five minutes at a time. Each selected goal keeps at least five minutes. Click the Suggested flag inside the loader to restore the recommendation.</p></details></div>
   {recommendationOnly ? <div className={styles.cards}>
    {directions.map((direction,index)=>{const Icon=icons[direction]||Target;return <div key={direction} className={styles.card} data-secondary={index===1}><Icon aria-hidden="true"/><small>Goal {index+1} · {direction}</small><span><strong className={styles.previewMinutes}>{duration(Number(recommendation.goals[direction]))}</strong><b>per week</b></span></div>;})}
    {needsSeparateStrength(directions)&&<div className={styles.card} data-foundation="true"><Dumbbell aria-hidden="true"/><small>Strength foundation</small><span><strong className={styles.previewMinutes}>{duration(Number(recommendation.strengthMinutes))}</strong><b>per week</b></span></div>}
   </div> : <>
    {directions[0]&&<GoalTimeSplitDial first={{name:directions[0],minutes:Number(plan.goals[directions[0]])||0,icon:<FirstIcon/>}} second={directions[1]?{name:directions[1],minutes:Number(plan.goals[directions[1]])||0,icon:<SecondIcon/>}:undefined} onChange={minutes=>update(directions[0],minutes)} suggestedFirst={Number(recommendation.goals[directions[0]])} onUseSuggestion={()=>onChange?.(recommendation)}/>}
    {needsSeparateStrength(directions)&&<div className={styles.foundationControl}><Dumbbell aria-hidden="true"/><span>Strength foundation</span><button type="button" aria-label="Decrease weekly strength foundation minutes" onClick={()=>update("foundation",Number(plan.strengthMinutes)-5)}>−</button><strong>{duration(Number(plan.strengthMinutes))}</strong><button type="button" aria-label="Increase weekly strength foundation minutes" onClick={()=>update("foundation",Number(plan.strengthMinutes)+5)}>+</button></div>}
   </>}

  </>}
 </section>;
}
