"use client";

import { useId, type ReactNode } from "react";
import { Info, Gauge, CalendarDays, Dumbbell, Timer } from "lucide-react";
import { goalRealism, type GoalRealismInput } from "@/lib/planning/goalRealism";
import styles from "@/app/dashboard/goals/goals.module.css";

export default function GoalRealismMeter({input, compact = false, displayUnit = "lb", infoId: providedInfoId, showInfoButton = true, showChange = true, sessions, sessionMinutes, checkIn, onRecap, targetSummary}: {input: GoalRealismInput; compact?: boolean; displayUnit?: "kg" | "lb"; infoId?:string; showInfoButton?:boolean; showChange?:boolean; sessions?:string; sessionMinutes?:string; checkIn?:string; onRecap?:()=>void; targetSummary?:ReactNode}) {
  const generatedInfoId = useId();
  const infoId=providedInfoId || generatedInfoId;
  const energyInfoId = `${generatedInfoId}-energy`;
  const estimate = goalRealism(input);
  const difficulty = estimate?.score ?? null;
  const label = difficulty === null ? "" : difficulty <= 2 ? "Very easy" : difficulty <= 4 ? "Easy" : difficulty <= 6 ? "Moderate" : difficulty <= 8 ? "Difficult" : "Very difficult";
  const color = !estimate ? "#94a3b8" : estimate.score <= 3 ? "#34d399" : estimate.score <= 5 ? "#fbbf24" : estimate.score <= 7 ? "#fb923c" : "#fb7185";
  const changeLb = input.currentWeightLb !== null && input.targetWeightLb !== null ? input.targetWeightLb - input.currentWeightLb : null;
  const displayChange = changeLb === null ? null : Number((changeLb / (displayUnit === "kg" ? 2.2046226218 : 1)).toFixed(1));
  const dailyEquivalent = changeLb !== null && input.days > 0 ? Math.abs(changeLb) * 3500 / input.days : null;
  const direction = changeLb !== null && changeLb < 0 ? "deficit" : "surplus";
  return <section className={`${styles.realismMeter} ${compact ? styles.compactAchievability : ""}`} aria-label="Goal difficulty estimate">
    {onRecap && <button type="button" className={styles.fullRecapTrigger} onClick={onRecap}><CalendarDays aria-hidden="true"/>Full goal recap</button>}
    <div className={styles.realismHeading} aria-live="polite" aria-atomic="true">
      <strong>Goal difficulty</strong>
      {showInfoButton && <button type="button" className={styles.goalEnergyInfo} popoverTarget={infoId} aria-label="How goal difficulty is calculated"><Info size={14} aria-hidden="true" /></button>}
    </div>

    <div className={styles.difficultyTargetsRow}>
    <div role="meter" aria-label="Estimated goal difficulty" aria-valuemin={1} aria-valuemax={10} aria-valuenow={difficulty ?? undefined} aria-valuetext={estimate ? `${difficulty} out of 10, ${label}` : "Not enough information"} className={styles.achievabilityDial} style={{background:`conic-gradient(${Array.from({length:10},(_,index)=>`${difficulty !== null && index < difficulty ? ["#38bdf8","#22d3ee","#34d399","#a3e635","#facc15","#fbbf24","#fb923c","#f97316","#fb7185","#ef4444"][index] : "#33415570"} ${index*36}deg ${index*36+30}deg, transparent ${index*36+30}deg ${(index+1)*36}deg`).join(",")})`}}>
      <div><Gauge className={styles.difficultyBackdrop} aria-hidden="true"/><strong>{difficulty ?? "—"}<small>/10</small></strong><span>{label || "Choose a target"}</span></div>
    </div>
    {targetSummary && <div className={styles.difficultyTargetSummary}>{targetSummary}</div>}
    </div>
    <div className={styles.difficultyOutcomeRow}>
    {showChange && displayChange !== null && <p className={styles.achievabilityChange} aria-live="polite">{displayChange > 0 ? "+" : displayChange < 0 ? "−" : ""}{Math.abs(displayChange)} {displayUnit}{input.days > 0 && <small> over {input.days} days</small>}</p>}
    {dailyEquivalent !== null && <div className={styles.goalEnergyEstimate}>
      <div className={styles.goalEnergyLabel}>
        <strong>{dailyEquivalent === 0 ? "Maintain scale weight" : `Energy-equivalent ${direction}`}</strong>
        {dailyEquivalent > 0 && <button type="button" className={styles.goalEnergyInfo} popoverTarget={energyInfoId} aria-label={`About the energy-equivalent ${direction}`}><Info size={14} aria-hidden="true" /></button>}
      </div>
      {dailyEquivalent > 0 && <span>{Math.round(dailyEquivalent).toLocaleString()} cal/day</span>}
    </div>}
    </div>
    {(sessions || sessionMinutes || checkIn || onRecap) && <div className={styles.difficultySchedule}>{sessions && <span><Dumbbell aria-hidden="true"/>{sessions} sessions/week</span>}{sessionMinutes && <span><Timer aria-hidden="true"/>{sessionMinutes} min/session</span>}{!onRecap && checkIn && <span><CalendarDays aria-hidden="true"/>{checkIn} check-ins</span>}</div>}

    <div id={energyInfoId} popover="auto" className={styles.realismInfoPopup}>
      <h3>Energy-equivalent {direction}</h3>
      <p>This puts your net scale-weight goal into daily calorie terms to give context for the pace shown above.</p>
      <p>We multiply the pounds you want to {direction === "deficit" ? "lose" : "gain"} by 3,500 calories, then divide by your days remaining.</p>
      <p>It is a rough comparison, not a daily intake target or a prediction of muscle gain. Changes in water, fat, lean tissue and metabolism affect actual results. The difficulty score also considers separate fat-loss and muscle-gain targets, so it may differ from this net-weight comparison.</p>
      <button type="button" popoverTarget={energyInfoId} popoverTargetAction="hide">Close</button>
    </div>
    <div id={infoId} popover="auto" className={styles.realismInfoPopup}>
      <h3>Goal difficulty</h3>
      <p>Planning difficulty estimate. Loss is compared with a static 500 cal/day deficit, roughly 1 lb/week. Gain is compared with 0.3 lb/week, a cautious reference informed by average lean-mass changes in resistance-training studies. Scale weight and lean mass include more than muscle. Actual results vary with training history, nutrition, recovery and metabolic adaptation.</p>
      {estimate && <p>Your pace comparison: {Number(estimate.lossPerWeek.toFixed(2))} lb/week fat loss or scale loss; {Number(estimate.gainPerWeek.toFixed(2))} lb/week muscle gain or scale gain. The score uses the larger of loss ÷ 1 lb/week and gain ÷ 0.3 lb/week, then rounds 1 + 5 × that ratio within 1–10.</p>}
      <p>The 1–10 rating is an app planning scale, with higher scores indicating greater difficulty. It does not measure your personal chance of success. For combined fat-loss and muscle-gain goals, the more demanding pace sets the score; the two penalties are not added together.</p>
      <p>Calorie equivalents use 3,500 cal per pound of net scale change, divided by your days remaining. This static comparison is not an intake recommendation or a muscle-gain calorie calculation. Metabolic adaptation and changes in water, fat and lean tissue affect actual results.</p>
      <a href="https://www.niddk.nih.gov/health-information/professionals/diabetes-discoveries-practice/nih-body-weight-planner" target="_blank" rel="noreferrer">NIH weight-change guidance</a>{" · "}
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7068252/" target="_blank" rel="noreferrer">Resistance-training research</a>
      <button type="button" popoverTarget={infoId} popoverTargetAction="hide">Close</button>
    </div>
  </section>;
}
