"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Scale, BicepsFlexed, Flame, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import styles from "@/app/dashboard/goals/goals.module.css";

const rounded = (value: number) => Number(value.toFixed(1));
const signed = (value: number) => `${rounded(value) > 0 ? "+" : rounded(value) < 0 ? "−" : ""}${Math.abs(rounded(value))}`;

function BodyTargetRing({ label, current, goal, change, unit, Icon, tone, detail, missing, estimated = false, active = false, showGoal = false }: {
  label: string; current: number | null; goal: number | null; change: number;
  unit: "lb" | "kg"; Icon: LucideIcon; tone: string; detail?: string; missing?: string; estimated?: boolean; active?: boolean; showGoal?: boolean;
}) {
  const known = current !== null && goal !== null;
  const scale = known ? Math.max(current, goal) : 0;
  const baseline = known && scale > 0 ? current / scale * 100 : 0;
  const delta = known && scale > 0 ? Math.abs(goal - current) / scale * 100 : 0;
  const offset = known && scale > 0 ? Math.min(current, goal) / scale * 100 : 0;
  const displayedValue = showGoal ? goal : current;
  const previewArc = known && scale > 0 ? (showGoal ? goal : current) / scale * 100 : 0;
  const changeColor = change > 0 ? "#4ade80" : change < 0 ? "#fb7185" : "#cbd5e1";
  return <div className={styles.bodyTargetMetric} data-animating={active} style={{"--body-target-tone":tone} as CSSProperties}>
    <span className={styles.bodyTargetColumnAura} aria-hidden="true">{Array.from({length:10},(_,index)=><i key={index} style={{left:`${8 + (index * 29) % 84}%`,"--column-drift":`${(index * 13) % 25 - 12}px`,animationDelay:`${-index * .63}s`,animationDuration:`${3.4 + (index % 4) * .6}s`} as CSSProperties}/>)}</span>
    <header className={styles.bodyTargetMetricHeading} data-motion={label === "Weight" ? "scale" : label === "Muscle mass" ? "flex" : "fire"}><h3>{label}{active&&<span key={showGoal?"intended":"current"} className={styles.bodyTargetTransitionTimer} role="img" aria-label="Next animation transition in five seconds"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2"/><circle className={styles.bodyTargetCountdownArc} cx="12" cy="12" r="9" pathLength="100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" transform="rotate(-90 12 12)"/></svg></span>}</h3>{estimated && <small className={styles.bodyTargetDefaultLabel}>Started from default</small>}{label === "Weight" ? <svg className={styles.bodyTargetHeadingIcon} style={{color:tone}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v17M8 21h8"/><g className={styles.bodyScaleBeam}><path d="M4 7h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z"/><path d="M2 14a3 3 0 0 0 6 0m8 0a3 3 0 0 0 6 0"/></g><circle cx="12" cy="7" r="1"/></svg> : label === "Muscle mass" ? <svg className={styles.bodyTargetHeadingIcon} style={{color:tone}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 20v-8c-2-2-5-2-7 0l-3 5M21 20c-4 2-9 2-13 0l-2-2"/><path className={styles.bodyBicepContour} d="M13 15c1-3 4-4 6-2"/><g className={styles.bodyFlexForearm}><path d="m6 18-3-8 1-6 4-1 2 2-1 3-2-1 2 7"/><path d="m4 4 3 1M3 10l4 1"/></g></svg> : <svg className={styles.bodyTargetHeadingIcon} style={{color:tone}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className={styles.bodyFlameOuter} d="M12 2c2 6-3 7-1 11 2-1 4-3 4-6 5 5 6 9 3 13-3 4-11 3-13-1C2 14 7 10 8 7c0 4 1 5 2 5-1-4 1-6 2-10Z"/><path className={styles.bodyFlameInner} d="M12 12c1 3-2 4-1 6 1 0 2-1 3-3 4 5-1 9-4 6-2-2 0-5 2-9Z"/><path className={styles.bodyFlameTongue} d="M17 2c2 2 1 4 0 5-1-1-2-3 0-5Z"/></svg>}<span className={styles.bodyTargetParticles} aria-hidden="true">{Array.from({length:14},(_,index)=><i key={index} style={{"--particle-x":`${((index * 17) % 55) - 27}px`,"--particle-drift":`${((index * 23) % 49) - 24}px`,"--particle-rise":`${24 + (index * 11) % 35}px`,"--particle-turn":`${index % 2 ? 110 : -135}deg`,animationDelay:`${-index * .37}s`,animationDuration:`${1.7 + (index % 6) * .29}s`} as CSSProperties}/>)}</span></header>
    <div className={styles.bodyTargetRing} role="img" aria-label={`${label}: current ${current === null ? "not recorded" : `${rounded(current)} ${unit}`}; goal ${goal === null ? "unavailable" : `${rounded(goal)} ${unit}`}; planned change ${signed(change)} ${unit}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="49" fill="none" stroke={tone} strokeOpacity=".18" strokeWidth=".6" />
        <circle cx="50" cy="50" r="39" fill="none" stroke={tone} strokeOpacity=".12" strokeWidth=".6" />
        <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke="#33415570" strokeWidth="6" />
        {known && <>
          <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke={tone} strokeOpacity=".65" strokeWidth="6" strokeDasharray={`${baseline} 100`} />
          {delta > 0 && <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke={changeColor} strokeWidth="6" strokeDasharray={`${delta} 100`} strokeDashoffset={-offset} />}
        </>}
        {active && known && <circle key={showGoal ? "intended" : "current"} className={styles.bodyTargetPreviewArc} cx="50" cy="50" r="44" pathLength="100" fill="none" stroke={showGoal && change > 0 ? changeColor : tone} strokeWidth="7" strokeDasharray={`${previewArc} 100`} />}
        {active && showGoal && known && change < 0 && delta > 0 && <>
          <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke="#020617" strokeWidth="9" strokeDasharray={`${delta} 100`} strokeDashoffset={-offset}/>
          <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke="#f43f5e" strokeWidth="3" strokeDasharray={`${delta} 100`} strokeDashoffset={-offset}/>
          <circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke="#fff1f2" strokeWidth="8" strokeDasharray=".35 100" strokeDashoffset={-offset}/>
        </>}
      </svg>
      <span className={styles.bodyLoaderParticles} aria-hidden="true">{Array.from({length:8},(_,index)=><i key={index} style={{"--spark-angle":`${index * 45}deg`,animationDelay:`${-index * .31}s`,animationDuration:`${2.1 + index * .13}s`} as CSSProperties}/>)}</span>
      <div className={styles.bodyTargetRingValue}><small>{showGoal ? (label === "Weight" ? "Intended weight" : "Approx. intended") : "Current"}</small><strong className={active ? styles.bodyTargetPreviewNumber : undefined} key={showGoal ? "intended" : "current"} style={{ color: tone }}>{displayedValue === null ? "—" : rounded(displayedValue)}<span className={styles.bodyTargetInlineUnit}> {unit}</span></strong><span className={styles.bodyTargetInlineChange} style={{color:changeColor,visibility:showGoal ? "visible" : "hidden"}}>{signed(change)} {unit}</span></div>
    </div>
    <small className={styles.bodyTargetPercentChange} style={{color:changeColor,visibility:active && known && current > 0 ? "visible" : "hidden"}}>{known && current > 0 ? `${signed((goal - current) / current * 100)}% change` : "\u00a0"}</small>
    {missing && <Link className={styles.bodyTargetMissing} href={ROUTES.dashboard.profile}>{missing}</Link>}

  </div>;
}

export default function GoalWeightFigure({ current, goal, muscle, fat, unit, currentMuscle = null, bodyFatPercent = null, muscleEstimated = false, fatEstimated = false }: {
  current: number; goal: number; muscle: number; fat: number; unit: "lb" | "kg";
  currentMuscle?: number | null; bodyFatPercent?: number | null;
  muscleEstimated?: boolean; fatEstimated?: boolean;
}) {
  const [animationStep, setAnimationStep] = useState(0);
  const animatedMetric = Math.floor(animationStep / 2);
  const showGoal = animationStep % 2 === 1;
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setAnimationStep(step => (step + 1) % 6);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);
  const muscleBaseline = currentMuscle !== null && Number.isFinite(currentMuscle) && currentMuscle > 0 && currentMuscle <= current ? currentMuscle : null;
  const fatBaseline = bodyFatPercent !== null && Number.isFinite(bodyFatPercent) && bodyFatPercent > 0 && bodyFatPercent < 100 ? current * bodyFatPercent / 100 : null;
  const projectedMuscle = muscleBaseline === null ? null : Number((muscleBaseline + muscle).toFixed(6));
  const projectedFat = fatBaseline === null ? null : Number((fatBaseline - fat).toFixed(6));
  const inconsistent = (projectedMuscle !== null && projectedMuscle > goal) || (projectedFat !== null && (projectedFat < 0 || projectedFat > goal)) || (projectedMuscle !== null && projectedFat !== null && projectedMuscle + projectedFat > goal);
  const muscleGoal = !inconsistent ? projectedMuscle : null;
  const fatGoal = !inconsistent ? projectedFat : null;
  return <figure className={styles.bodyTargetFigure} aria-label="Body target totals and planned changes">
    <div className={styles.bodyTargetRings}>
      <BodyTargetRing active={animatedMetric === 0} showGoal={animatedMetric === 0 && showGoal} label="Weight" current={current} goal={goal} change={rounded(goal - current)} unit={unit} Icon={Scale} tone="#fbbf24" detail={`${signed((goal - current) / current * 100)}% of current weight`} />
      <BodyTargetRing active={animatedMetric === 1} showGoal={animatedMetric === 1 && showGoal} label="Muscle mass" current={muscleBaseline} goal={muscleGoal} change={muscle} unit={unit} Icon={BicepsFlexed} tone="#c084fc" estimated={muscleEstimated} missing={muscleBaseline === null ? "Add muscle mass in Profile" : undefined} />
      <BodyTargetRing active={animatedMetric === 2} showGoal={animatedMetric === 2 && showGoal} label="Body fat" current={fatBaseline} goal={fatGoal} change={-fat} unit={unit} Icon={Flame} tone="#fb923c" estimated={fatEstimated} detail={bodyFatPercent !== null && fatGoal !== null ? `${rounded(bodyFatPercent)}% → ~${rounded(fatGoal / goal * 100)}% body fat` : undefined} missing={fatBaseline === null ? "Add body fat % in Profile" : undefined} />
    </div>

    {inconsistent && <p className={styles.bodyTargetWarning}>Your body measurements and planned changes do not fit the goal weight. Review your Profile measurements and goal direction amounts.</p>}
    <div id="body-target-information" popover="auto" className={styles.realismInfoPopup}>
      <h3>Body target estimates</h3>
      {(muscleEstimated || fatEstimated) && <p>Values marked (default) use population averages as a starting reference. Their projected totals remain estimates that started from a default; achieving a goal does not turn them into measured body composition.</p>}
      <p>For default-based composition values, starting fat mass is current weight × the default body-fat percentage; starting muscle mass uses the default muscle fraction from Profile. The projected total adds muscle gain or subtracts fat loss. A new measurement is needed to verify body composition.</p>
      <p>Planned weight change: {signed((goal - current) / current * 100)}% of current weight.</p>
      {bodyFatPercent !== null && fatGoal !== null && <p>Body fat percentage: {rounded(bodyFatPercent)}% currently → approximately {rounded(fatGoal / goal * 100)}% at the intended weight.</p>}
      <p>Each ring compares your current total with your planned goal total. The highlighted segment shows the amount you want to gain or lose, rather than progress already achieved.</p>
      <p>Goal weight = current weight + selected muscle gain − selected fat loss. Approximate goal muscle mass = muscle mass recorded in Profile + selected muscle gain.</p>
      <p>Current fat mass = current weight × body fat percentage from Profile. Approximate goal fat mass subtracts selected fat loss. Goal body fat percentage uses that fat mass divided by goal weight.</p>
      <p>These are projections from your recorded measurements and chosen targets. Muscle mass is not inferred from lean mass. New measurements are needed to track actual changes; water and other tissue changes can affect scale weight.</p>
      <button type="button" popoverTarget="body-target-information" popoverTargetAction="hide">Close</button>
    </div>
  </figure>;
}
