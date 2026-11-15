import type { GoalState } from "@/lib/planning/goals";
import { exerciseTargetCatalog } from "@/lib/planning/exerciseTargetCatalog";
import { compositionGoalRows, validCompositionReference } from "@/lib/compositionReference";
import styles from "@/app/dashboard/goals/goals.module.css";

export default function GoalRecap({ goals, currentWeightLb, targetWeightLb, displayUnit, startDate, onEdit }: {
  goals: GoalState; currentWeightLb: number | null; targetWeightLb: number | null;
  displayUnit: "kg" | "lb"; startDate: string; onEdit: (question: number) => void;
}) {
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
  const sections: { title: string; question: number; rows: [string, string][] }[] = [
    { title: "Goal & timeline", question: 0, rows: [["Goal", goals.goalTitle?.trim() || "Not set"], ["Start", date(startDate)], ["Target date", date(goals.goalDeadline)]] },
    { title: "Direction", question: 1, rows: [["Primary", goals.planDirections[0] || "Not set"], ["Secondary", goals.planDirections[1] || "None selected"],
      ...(goals.planDirections.includes("Build Muscle") ? [["Muscle to gain", amount(goals.muscleGain, "lb")]] as [string, string][] : []),
      ...(goals.planDirections.includes("Lose Fat") ? [["Fat to lose", amount(goals.fatLoss, "lb")]] as [string, string][] : []),
      ...(goals.planDirections.includes("Strength") ? [["Strength gain on a key lift", amount(goals.strengthGain, "lb")]] as [string, string][] : []),
      ...(goals.planDirectionNotes ? [["Notes", goals.planDirectionNotes]] as [string, string][] : [])] },
    { title: "Training priorities", question: 2, rows: [["Areas", goals.wholeBodyPriority ? "Whole body" : goals.priorityAreas?.join(", ") || "Not set"]] },
    { title: "Training & recovery", question: 3, rows: [["Sessions", amount(goals.targetWeeklySessions, "/ week")], ["Session length", amount(goals.sessionMinutes, "min")], ["Weekly sets", amount(goals.targetWeeklySets, "/ week")], ["Sleep", amount(goals.targetSleep, "hours / night")], ["Steps", amount(goals.stepsGoal || goals.targetSteps, "/ day")]] },
    { title: "Check-ins", question: 4, rows: [["Frequency", ({ weekly: "Every week", fortnightly: "Every two weeks", monthly: "Every month" } as Record<string, string>)[goals.goalCheckInFrequency || ""] || "Not set"], ...(goals.goalMilestones ? [["Milestones", goals.goalMilestones]] as [string, string][] : [])] },
    { title: "Strength & exercise targets", question: 5, rows: strengthRows.length ? strengthRows : [["Targets", "None selected (optional)"]] },
    { title: "Daily nutrition", question: 6, rows: [["Calories", amount(goals.targetCalories, "cal / day")], ["Protein", amount(goals.targetProtein, "g / day")], ["Carbs", amount(goals.targetCarbs, "g / day")], ["Fat", amount(goals.targetFat, "g / day")], ["Fiber", amount(goals.targetFiber, "g / day")], ["Water", amount(goals.waterGoal, "oz / day")]] },
    { title: "Body target", question: 7, rows: [["Current weight", weight(currentWeightLb)], ["Goal weight", weight(targetWeightLb)], ...(validCompositionReference(goals.bodyCompositionReference) ? compositionGoalRows(goals.bodyCompositionReference, goals.planDirections.includes("Build Muscle") ? Number(goals.muscleGain) || 0 : 0, goals.planDirections.includes("Lose Fat") ? Number(goals.fatLoss) || 0 : 0) : [])] },
  ];
  return <section className={styles.goalRecap} aria-label="Entire goal recap">
    <h3>Your goal recap</h3>
    <div className={styles.goalRecapGrid}>{sections.map(section => <section key={section.title} className={styles.goalRecapSection}>
      <header><h4>{section.title}</h4><button type="button" aria-label={`Edit ${section.title.toLowerCase()}`} onClick={() => onEdit(section.question)}>Edit</button></header>
      <dl>{section.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>)}</div>
  </section>;
}
