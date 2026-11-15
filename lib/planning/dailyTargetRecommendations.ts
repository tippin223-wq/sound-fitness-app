import { goalDirectionLimits } from "./goalDirectionLimits";
import type { GoalState } from "./goals";
import { strengthTargetRecords } from "./strengthTargetLimits";
export const dailyStepsScale = 20000;
export const recommendedDailySteps = 7000;
const benchmarkIds = {benchTarget: "bench-press", squatTarget: "squat", deadliftTarget: "deadlift", pullupTarget: "pull-ups"} as const;
export function recommendedDailyTargets(profile: Record<string, unknown>): Partial<GoalState> {
  const result: Partial<GoalState> = {stepsGoal: String(recommendedDailySteps), targetSteps: String(recommendedDailySteps)};
  const benchmarks = Array.isArray(profile.benchmarks) ? profile.benchmarks : [];
  const settings = profile.appPersonalization as Record<string, unknown> | undefined;
  for (const [key, id] of Object.entries(benchmarkIds)) {
    const item = benchmarks.find(b => b && typeof b === "object" && b.id === id);
    const text = String(item?.current ?? "").trim();
    const match = text.match(/^(\d+(?:\.\d+)?)\s*(kg|lbs?|reps?)?$/i);
    if (!match || !(Number(match[1]) > 0)) { result[key as keyof typeof benchmarkIds] = "0"; continue; }
    const reps = key === "pullupTarget";
    const unit = match[2]?.toLowerCase();
    if (reps ? !!unit && !unit.startsWith("rep") : !!unit && unit.startsWith("rep")) { result[key as keyof typeof benchmarkIds] = "0"; continue; }
    const baseline = Number(match[1]) * (!reps && (unit === "kg" || !unit && settings?.preferredUnitSystem === "kg") ? 2.2046226218 : 1);
    const max = reps ? 500 : strengthTargetRecords[key as keyof typeof strengthTargetRecords].max;
    // Never infer a baseline from malformed or impossible benchmark values.
    result[key as keyof typeof benchmarkIds] = baseline > max ? "0" : String(Math.min(max, reps ? Math.floor(baseline) + 1 : Math.round(baseline * 1.025 / 2.5) * 2.5));
  }
  return result;
}
export function withDailyTargetDefaults(goals: Partial<GoalState>, profile: Record<string, unknown>): Partial<GoalState> {
  const result = {...goals};
  // Retire the old state where all three lifts were filled to their record limits.
  // Explicit targets entered with the current controls survive subsequent loads.
  const resetLegacyStrength = goals.strengthTargetsVersion !== "1" && Object.entries(strengthTargetRecords).every(([key,record])=>Number(goals[key as keyof typeof strengthTargetRecords]) >= record.max);
  result.strengthTargetsVersion = "1";
  for (const key of ["benchTarget", "squatTarget", "deadliftTarget", "pullupTarget"] as const) {
    if (resetLegacyStrength || goals[key] == null || !String(goals[key]).trim()) result[key] = "0";
  }
  if (goals.planDirections?.includes("Build Muscle") && (goals.muscleGain == null || !String(goals.muscleGain).trim())) result.muscleGain = String(Math.min(2,goalDirectionLimits(goals.goalStartDate,goals.goalDeadline).muscleGain));
  return result;
}

/** Keep legacy targets in the same range the current controls can display. */
export function boundedDailyTargets(goals: Partial<GoalState>): Partial<GoalState> {
  const result = {...goals};
  for (const [key, record] of Object.entries(strengthTargetRecords)) {
    const field = key as keyof typeof strengthTargetRecords;
    const value = Number(goals[field]);
    if (goals[field] != null && String(goals[field]).trim() && Number.isFinite(value)) result[field] = String(Math.max(0, Math.min(record.max, value)));
  }
  for (const [key,max] of Object.entries(goalDirectionLimits(goals.goalStartDate,goals.goalDeadline))) {
    const field = key as "muscleGain" | "fatLoss" | "strengthGain" | "mobilityGain" | "conditioningGain";
    const value = Number(goals[field]);
    if (goals[field] != null && String(goals[field]).trim() && Number.isFinite(value)) result[field] = String(Math.max(0,Math.min(max,value)));
  }
  return result;
}
