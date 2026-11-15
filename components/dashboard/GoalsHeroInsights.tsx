"use client";

import { Flag, CalendarCheck, ChartNoAxesCombined } from "lucide-react";
import type { GoalState } from "@/lib/planning/goals";
import styles from "@/app/dashboard/goals/goals.module.css";

export default function GoalsHeroInsights({goals, onQuestion}: {
  goals: Partial<GoalState>; onQuestion: (index: number) => void;
}) {
  const hasDirection = Boolean(goals.planDirections?.length);
  const date = goals.goalDeadline ? new Date(`${goals.goalDeadline}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}) : "";
  const targets = [goals.planDirections?.includes("Build Muscle") && Number(goals.muscleGain)>0 ? `gain ${goals.muscleGain} lb muscle` : "",goals.planDirections?.includes("Lose Fat") && Number(goals.fatLoss)>0 ? `lose ${goals.fatLoss} lb fat` : ""].filter(Boolean).join(" · ");
  const frequency=({weekly:"weekly",fortnightly:"every two weeks",monthly:"monthly"} as Record<string,string>)[goals.goalCheckInFrequency || ""];
  const actions = [
    {Icon:Flag,title:"Destination",detail:hasDirection ? `${goals.planDirections!.join(" + ")}${targets ? ` · ${targets}` : ""}${date ? ` by ${date}.` : "."}` : "Choose your priorities, measurable targets and a target date.",action:hasDirection ? "Create another goal" : "Define your goals"},
    {Icon:CalendarCheck,title:"Routine",detail:Number(goals.targetWeeklySessions)>0 ? `${goals.targetWeeklySessions} sessions/week${goals.sessionMinutes ? ` · ${goals.sessionMinutes} min each` : ""}${Number(goals.targetCalories)>0 ? ` · ${goals.targetCalories} cal/day` : ""}. Build your training plan around this commitment.` : "Set your weekly sessions, session length and nutrition targets, then build a repeatable training plan."},
    {Icon:ChartNoAxesCombined,title:"Review",detail:frequency ? `Check in ${frequency}${date ? `, with a final review ${date}` : ""}. Compare your measurements and training results with your targets; adjust your plan as needed.` : "Choose a check-in frequency. Record training and relevant measurements, review progress and celebrate completed goals."},
  ];
  return <section className={styles.goalActionSummary} aria-labelledby="goal-action-summary-title">
    <h2 id="goal-action-summary-title">{goals.activeGoalId && goals.goalTitle ? <><small className={styles.heroActiveTitleLabel}>Active goal</small>{goals.goalTitle}</> : "Goal summary"}</h2>
    <div className={styles.goalActionCards}>
      {actions.map(({Icon, title, detail, action}, index) => {
        const content = <>
          <Icon aria-hidden="true" className={styles.goalActionIcon} />
          <span className={styles.goalActionCopy}><strong>{title}</strong><span className={styles.goalActionDetail}>{detail}</span>{index === 0 && <span className={styles.goalActionLink}>{action} →</span>}</span>
        </>;
        return index === 0
          ? <button type="button" key={title} className={styles.goalActionCard} onClick={() => onQuestion(0)}>{content}</button>
          : <div key={title} className={styles.goalActionCard}>{content}</div>;
      })}
    </div>
  </section>;
}
