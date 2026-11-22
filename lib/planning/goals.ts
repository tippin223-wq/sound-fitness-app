import {allowsTwoMonthCheckIns} from "./goalCheckInDates";
import {validPriorityDistribution,type GoalPriorityDistribution} from "./goalPriorityDistribution";
import {weeklyTimeIssue,weeklyScheduleBudgetIssue,type GoalWeeklyTimePlan} from "./goalWeeklyTime";
import { validExerciseTargets, type AddedExerciseTarget } from "./exerciseTargetCatalog";
import { validCompositionReference, type CompositionReference } from "../compositionReference";
import { sixMonthGoalEnd } from "./goalDirectionLimits";
import { planningKeys, planningOwner, planningAccountGeneration, planningRecordVersion, readPlanning, writePlanningValues } from "./store";
import { activityTimestamp, localDate, validDateOnly } from "./dates";
import { validateGoalTargets } from "./goalNumbers";
import { hasUnpublishedActiveGoal, publishedGoalsView, mergeGoalBank, validGoalBank, type GoalBankEntry } from "./goalBank";

export const goalIds = ["Build Muscle", "Lose Fat", "Maintain", "Strength", "General Health", "Mobility", "Conditioning", "Recovery", "Performance"] as const;
export type GoalId = typeof goalIds[number];
export type GoalState = {
  weeklyTimePlan?:GoalWeeklyTimePlan;
  bodyCompositionReference?: CompositionReference;
  planDirections: GoalId[]; primaryGoal: GoalId; secondaryGoal: GoalId | "";
  constraintGoal: string; goalDeadline: string; goalMilestones: string; goalPriorityRanking: string;
  currentWeight: string; goalWeight: string; targetWeeklySessions: string; targetWeeklySets: string;
  targetProtein: string; targetSteps: string; stepsGoal: string; targetSleep: string; waterGoal: string;
  targetCalories?: string; targetCarbs?: string; targetFat?: string; targetFiber?: string;
  benchmarkGoal: string; goalMode: string; motivationFocus: string; planDirectionNotes: string;
  completedMilestones?: string[]; updatedAt?: string;
  goalBank?: GoalBankEntry[];
  activeGoalId?: string;
  goalSavedAt?: string;
  goalTitle?: string;
  goalIcon?: string;
  goalStartDate?: string;
  priorityAreas?: string[];
  priorityDistribution?:GoalPriorityDistribution;
  additionalTargets?: AddedExerciseTarget[];
  nutritionCustomTargets?: string[];
  wholeBodyPriority?: boolean;
  goalCheckInFrequency?: string;
sessionMinutes?: string;
trainingScheduleSource?: "recommended" | "custom";
trainingScheduleContext?: string;
muscleGain?: string;
fatLoss?: string;
strengthGain?: string;
mobilityGain?: string;
conditioningGain?: string;
nutritionDefaultsVersion?: string;
strengthTargetsVersion?: string;
benchTargetReps?: string;
squatTargetReps?: string;
deadliftTargetReps?: string;
benchTarget?: string;
squatTarget?: string;
deadliftTarget?: string;
pullupTarget?: string;
};
const goalTextFields = [
  "primaryGoal", "secondaryGoal", "constraintGoal", "goalDeadline", "goalMilestones", "goalPriorityRanking",
  "currentWeight", "goalWeight", "targetWeeklySessions", "targetWeeklySets", "targetProtein", "targetSteps",
  "stepsGoal", "targetSleep", "waterGoal", "benchmarkGoal", "goalMode", "motivationFocus", "planDirectionNotes", "updatedAt",
  "targetCalories", "targetCarbs", "targetFat", "targetFiber",
  "goalSavedAt", "goalStartDate", "activeGoalId", "goalTitle", "goalIcon", "goalCheckInFrequency", "sessionMinutes", "trainingScheduleSource", "trainingScheduleContext", "muscleGain", "fatLoss", "strengthGain", "mobilityGain", "conditioningGain", "benchTarget", "squatTarget", "deadliftTarget", "pullupTarget", "benchTargetReps", "squatTargetReps", "deadliftTargetReps", "strengthTargetsVersion", "nutritionDefaultsVersion",
] as const satisfies readonly (keyof GoalState)[];
const goalFields = new Set<string>([...goalTextFields, "planDirections", "completedMilestones", "goalBank", "priorityAreas", "wholeBodyPriority", "additionalTargets", "nutritionCustomTargets", "bodyCompositionReference", "weeklyTimePlan", "priorityDistribution"]);
const goalAliases: Record<string, GoalId> = { Bulk: "Build Muscle", Cut: "Lose Fat", "Build Strength": "Strength", "Improve Mobility": "Mobility", "Athletic Performance": "Performance", "Return to Training": "Recovery" };
export function normalizeGoalId(value: unknown): GoalId | undefined {
  if (typeof value !== "string") return;
  const label = value.trim().toLowerCase();
  return goalIds.find(id => id.toLowerCase() === label) || Object.entries(goalAliases).find(([alias]) => alias.toLowerCase() === label)?.[1];
}
function directionError(input: Partial<GoalState>): string | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return "Review your saved plan directions on Goals.";
  if (input.planDirections !== undefined && (!Array.isArray(input.planDirections) || input.planDirections.some(value => !normalizeGoalId(value)))) return "Choose only supported plan directions on Goals.";
  if (Array.isArray(input.planDirections) && new Set(input.planDirections.map(normalizeGoalId)).size > 2) return "Choose at most two plan directions on Goals.";
  if (input.planDirections === undefined && !normalizeGoalId(input.primaryGoal) && !normalizeGoalId(input.goalMode) && normalizeGoalId(input.secondaryGoal)) return "Choose a primary plan direction on Goals before a secondary direction.";
  for (const value of [input.primaryGoal, input.secondaryGoal]) {
    if (value != null && value !== "" && !normalizeGoalId(value)) return "Review the primary and secondary plan directions on Goals.";
  }
  return null;
}
function metadataError(input: Partial<GoalState>): string | null {
  if (input.bodyCompositionReference != null && !validCompositionReference(input.bodyCompositionReference)) return "Review the saved body-composition reference.";
  if(input.nutritionCustomTargets != null && (!Array.isArray(input.nutritionCustomTargets) || input.nutritionCustomTargets.some(key=>!["targetCalories","targetProtein","targetCarbs","targetFat","targetFiber","waterGoal"].includes(key))))return "Review your nutrition target choices.";
  for (const key of ["benchTargetReps","squatTargetReps","deadliftTargetReps"] as const) {
    if (input[key] != null && (!/^\d+$/.test(input[key]!) || Number(input[key]) < 1 || Number(input[key]) > 30)) return "Choose a rep target between 1 and 30.";
  }
  if(input.weeklyTimePlan!=null){const issue=weeklyTimeIssue(input.weeklyTimePlan,input.planDirections||[])||weeklyScheduleBudgetIssue(input);if(issue)return issue;}
  if (input.additionalTargets != null && !validExerciseTargets(input.additionalTargets)) return "Review your added exercise targets.";
  if (input.priorityAreas != null && (!Array.isArray(input.priorityAreas) || input.priorityAreas.some(area => typeof area !== "string" || !["Neck","Shoulders","Back","Glutes","Chest","Arms","Forearms","Core","Thighs","Calves / shins"].includes(area)))) return "Choose supported body areas to prioritize.";
  if(input.priorityDistribution!=null&&!validPriorityDistribution(input.priorityDistribution,input.priorityAreas||[]))return "Review training priority percentages: whole body and selected areas must total 100%.";
  if (input.wholeBodyPriority != null && typeof input.wholeBodyPriority !== "boolean") return "Review your whole-body training choice.";
  if (input.wholeBodyPriority && input.priorityAreas?.length) return "Choose whole-body training or specific priority areas.";
  if (input.goalCheckInFrequency != null && !["", "weekly", "fortnightly", "monthly", "twoMonths"].includes(input.goalCheckInFrequency)) return "Choose a supported goal check-in frequency.";
  if(input.goalCheckInFrequency==="twoMonths"&&!allowsTwoMonthCheckIns(input.goalStartDate||"",input.goalDeadline||""))return "Every two months requires a goal lasting at least four calendar months.";
  const fields = ["goalSavedAt", "goalStartDate", "activeGoalId", "goalTitle", "goalIcon", "constraintGoal", "goalDeadline", "goalMilestones", "goalPriorityRanking", "benchmarkGoal", "motivationFocus", "planDirectionNotes"] as const;
  if (fields.some(field => input[field] != null && typeof input[field] !== "string")) return "Review your goal notes, timeline, and milestones: these values must be text.";
  if (input.completedMilestones != null && (!Array.isArray(input.completedMilestones) || input.completedMilestones.some(value => typeof value !== "string" || !value.trim()) || new Set(input.completedMilestones).size !== input.completedMilestones.length)) return "Review completed goal milestones: use distinct, nonempty text values.";
  return null;
}
export function normalizeGoals(input: Partial<GoalState>): Partial<GoalState> {
  if (!input || typeof input !== "object" || Array.isArray(input)) input = {};
  input = { ...input };
  for (const key of goalTextFields) {
    const value = input[key];
    if (value != null && typeof value !== "string") (input as Record<string, unknown>)[key] = typeof value === "number" ? String(value) : "";
  }
  if (input.completedMilestones) input.completedMilestones = Array.isArray(input.completedMilestones) ? input.completedMilestones.filter(item => typeof item === "string") : [];
  const selectedPrimary = normalizeGoalId(input.primaryGoal) || normalizeGoalId(input.goalMode);
  const directions = Array.isArray(input.planDirections)
    ? [...new Set(input.planDirections.map(normalizeGoalId).filter((id): id is GoalId => Boolean(id)))].slice(0, 2)
    : selectedPrimary ? [...new Set([selectedPrimary, normalizeGoalId(input.secondaryGoal)].filter((id): id is GoalId => Boolean(id)))] : [];
  const primaryGoal = directions[0] || normalizeGoalId(input.primaryGoal) || "General Health";
  const secondaryGoal = directions[1] || "";
  return { ...input, activeGoalId: input.activeGoalId ?? (validGoalBank(input.goalBank) ? input.goalBank.find(entry => !entry.completedAt)?.id || "" : ""), planDirections: directions, primaryGoal, secondaryGoal, goalMode: primaryGoal,
    stepsGoal: input.stepsGoal || input.targetSteps || "", targetSteps: input.stepsGoal || input.targetSteps || "" };
}
export function readGoals(): Partial<GoalState> {
  const stored = readPlanning<Partial<GoalState>>(planningKeys.goals, {});
  return hasUnpublishedActiveGoal(stored) ? {} : normalizeGoals(stored);
}
export function savedGoalsIssue(input: Partial<GoalState>, now = new Date()): string | null {
  if (hasUnpublishedActiveGoal(input)) return "Save your goal before using it for planning.";
  const directionsError = directionError(input) || metadataError(input);
  if (directionsError) return directionsError;
  const goals = normalizeGoals(input);
  if (typeof input.updatedAt !== "string" || !goals.updatedAt || !Number.isFinite(activityTimestamp(goals.updatedAt)) || !goals.planDirections?.length || !goals.targetWeeklySessions || !goals.targetWeeklySets) return "Save your primary goal and weekly targets on Goals before creating a plan.";
  if (activityTimestamp(goals.updatedAt) > now.getTime() + 5 * 60 * 1000) return "Review and save your Goals again: their saved time is in the future.";
  const error = validateGoalTargets(input) || validateGoalTargets(goals);
  return error ? `Review your saved Goals before creating a plan: ${error}` : null;
}
export function requireSavedGoals() {
  const input = readPlanning<Partial<GoalState>>(planningKeys.goals, {});
  const error = savedGoalsIssue(input);
  if (error) throw new Error(error);
  return normalizeGoals(input);
}
/** Read planning-ready goals without hiding invalid raw answers through normalization. */
export function readEligibleGoals(now = new Date()): Partial<GoalState> | null {
  const input = readPlanning<Partial<GoalState>>(planningKeys.goals, {});
  return savedGoalsIssue(input, now) ? null : normalizeGoals(input);
}
export function goalSetupNextStep(input: Partial<GoalState>, unsaved = false): string {
  const error = directionError(input) || metadataError(input);
  if (error) return error;
  const goals = normalizeGoals(input);
  if (!goals.planDirections?.length) return "Choose your primary plan direction first, then review your weekly targets.";
  const targetError = validateGoalTargets(input) || validateGoalTargets(goals);
  if (targetError) return `Review your goal targets: ${targetError}`;
  if (unsaved || savedGoalsIssue(input)) return "Review and save your chosen goals and weekly targets before creating a plan.";
  if (!goals.goalDeadline) return "Your goals are ready for planning. Optionally add a timeline to track your intended target date.";
  if (!goals.goalMilestones?.trim()) return "Add milestones that describe the progress you want to review.";
  return "Review My Plan against your saved goals and recorded workout progress.";
}
export function validateGoals(goals: GoalState, today = localDate()): string | null {
  const directionsError = directionError(goals) || metadataError(goals);
  if (directionsError) return directionsError;
  if (!goals.planDirections.length) return "Choose a primary plan direction before saving.";
  const error = validateGoalTargets(goals);
  if (error) return error;
  if (goals.goalStartDate && !validDateOnly(goals.goalStartDate)) return "Choose a valid goal start date.";
  if (goals.goalDeadline && goals.goalDeadline > sixMonthGoalEnd(goals.goalStartDate || today)) return "Choose a target date within six months of your start date.";
  if (goals.goalStartDate && goals.goalDeadline && goals.goalDeadline < goals.goalStartDate) return "Choose a target date on or after your start date.";
  if (goals.goalDeadline && (!validDateOnly(goals.goalDeadline) || goals.goalDeadline < today)) return "Choose a valid goal deadline today or later.";
  return null;
}
export function saveGoalsRecord(goals: GoalState, projectedProfile?: Record<string, unknown>, editor?: { account: string | null; generation: number; version: string; allowDraft?: boolean }): GoalState {
  if (editor && (planningOwner() !== editor.account || planningAccountGeneration() !== editor.generation)) throw new Error("Your account changed. Reload Goals before saving.");
  if (editor && planningRecordVersion(planningKeys.goals) !== editor.version) throw new Error("Goals changed since you opened them. Your edits are still here. Copy them before reloading saved goals.");
  const directionsError = directionError(goals) || metadataError(goals);
  if (directionsError) throw new Error(directionsError);
  const targetError = validateGoalTargets(goals);
  if (targetError) throw new Error(targetError);
  const normalized = normalizeGoals(goals) as GoalState;
  const error = editor?.allowDraft && !normalized.planDirections.length ? validateGoalTargets(normalized) : validateGoals(normalized);
  if (error) throw new Error(error);
  const original = readPlanning<unknown>(planningKeys.goals, null);
  const previousBank = original && typeof original === "object" && "goalBank" in original ? original.goalBank : [];
  const bank = goals.goalBank ?? previousBank;
  if (!validGoalBank(bank)) throw new Error("Your goal bank needs review. Existing goals have been preserved.");
  const annotations = original && typeof original === "object" && !Array.isArray(original)
    ? Object.fromEntries(Object.entries(original).filter(([key]) => !goalFields.has(key))) : {};
  const updatedAt = new Date().toISOString();
  const mergedBank = mergeGoalBank(bank, {...normalized,goalSavedAt:updatedAt}, updatedAt);
  const selectedGoal = mergedBank.find(entry => entry.id === normalized.activeGoalId && !entry.completedAt)
    || (!normalized.activeGoalId ? mergedBank.find(entry => !entry.completedAt) : undefined);
  const next = { ...annotations, ...normalized, goalBank: mergedBank, activeGoalId: selectedGoal?.id || "", goalSavedAt:updatedAt, updatedAt };
  writePlanningValues(structuredClone({ [planningKeys.goals]: next, ...(projectedProfile ? { [planningKeys.profile]: projectedProfile } : {}) }));
  return next;
}
export const goalAdvice: Record<GoalId, string> = {
  "Build Muscle": "Plan repeatable muscle-group work and review planned sets against your weekly target.",
  "Lose Fat": "Keep strength sessions consistent and use your saved steps and nutrition targets for support.",
  Maintain: "Choose a repeatable weekly schedule that fits your available time.",
  Strength: "Repeat key movement patterns and record loads and reps before choosing the next progression.",
  "General Health": "Balance strength, conditioning, and mobility across the available training days.",
  Mobility: "Schedule repeatable movement practice and track a specific range-of-motion benchmark.",
  Conditioning: "Schedule conditioning alongside strength and allow recovery between demanding sessions.",
  Recovery: "Use your readiness and pain context to review planned work before each session.",
  Performance: "Tie each session to your selected performance benchmark and protect recovery days.",
};
