import {priorityDistributionSummary} from "./goalPriorityDistribution";
import { exerciseTargetCatalog } from "./exerciseTargetCatalog";
import type { GoalState } from "./goals";
import { compositionGoalRows, validCompositionReference } from "../compositionReference";

export type GoalBankEntry = {
  id: string; key: string; title: string; target: string; unit: string;
  createdAt: string; updatedAt: string; savedAt?: string; completedAt?: string; reviewDate?: string; snapshot?: Omit<Partial<GoalState>, "goalBank">; legacyEntries?: GoalBankEntry[];
};

/** Update an active goal while editing; completed goals retain their original target. */
export function mergeGoalBank(entries: GoalBankEntry[], goals: Partial<GoalState>, now: string): GoalBankEntry[] {
  if (!goals.planDirections?.length) return entries.map(entry => ({...entry}));
  const targets: Array<[string, string, string, string]> = [
    ["priorityAreas", "Priority areas", goals.priorityDistribution ? priorityDistributionSummary(goals) : goals.wholeBodyPriority ? "Whole body" : goals.priorityAreas?.join(", ") || "", ""],
    ["direction", "Training direction", goals.planDirections?.join(" + ") || "", ""],
    ["goalWeight", "Body weight", goals.goalWeight || "", "lb"],
    ["targetWeeklySessions", "Weekly sessions", goals.targetWeeklySessions || "", "sessions / week"],
    ["targetWeeklySets", "Weekly sets", goals.targetWeeklySets || "", "sets / week"],
    ["stepsGoal", "Daily steps", goals.stepsGoal || goals.targetSteps || "", "steps / day"],
    ["targetSleep", "Sleep", goals.targetSleep || "", "hours / night"],
    ["waterGoal", "Water", goals.waterGoal || "", "oz / day"],
    ["targetCalories", "Calories", goals.targetCalories || "", "cal / day"],
    ["targetProtein", "Protein", goals.targetProtein || "", "g / day"],
    ["targetCarbs", "Carbs", goals.targetCarbs || "", "g / day"],
    ["targetFat", "Fat", goals.targetFat || "", "g / day"],
    ["targetFiber", "Fiber", goals.targetFiber || "", "g / day"],
    ["benchmarkGoal", "Performance benchmark", goals.benchmarkGoal || "", ""],
    ["goalMilestones", "Milestones", goals.goalMilestones || "", ""],
  ];
  if(goals.weeklyTimePlan){
    targets.push(["weeklyTimePlan","Total weekly fitness time",goals.weeklyTimePlan.totalMinutes,"min / week"]);
    for(const direction of goals.planDirections||[])targets.push([`weeklyTime:${direction}`,direction,goals.weeklyTimePlan.goals[direction]||"","min / week"]);
    if(Number(goals.weeklyTimePlan.strengthMinutes)>0)targets.push(["weeklyStrengthFoundation","Strength foundation",goals.weeklyTimePlan.strengthMinutes,"min / week"]);
  }
  if (validCompositionReference(goals.bodyCompositionReference)) {
    for (const [label, value] of compositionGoalRows(goals.bodyCompositionReference, goals.planDirections.includes("Build Muscle") ? Number(goals.muscleGain) || 0 : 0, goals.planDirections.includes("Lose Fat") ? Number(goals.fatLoss) || 0 : 0)) {
      targets.push([`composition:${label}`, label, value, ""]);
    }
  }
  const defaultReps=(goals.planDirections?.[0] || goals.primaryGoal) === "Strength" ? "5" : "10";
  for (const [key,label] of [["benchTarget","Bench press"],["squatTarget","Squat"],["deadliftTarget","Deadlift"]] as const) {
    if(Number(goals[key])>0) targets.push([key,label,`${goals[key]} lb × ${goals[`${key}Reps`] || defaultReps}`,"reps"]);
  }
  for (const added of goals.additionalTargets || []) {
    const definition=exerciseTargetCatalog.find(item=>item.id === added.id);
    if(definition && Number(added.value)>0) targets.push([added.id,definition.label,added.value,definition.unit.startsWith("lb") ? `${definition.unit} × ${added.reps || defaultReps} reps` : definition.unit]);
  }
  const {goalBank: _bank, activeGoalId: _active, goalSavedAt: _savedAt, updatedAt: _updated, editorDraft:_draft,editorDrafts:_drafts, ...snapshot} = goals as Partial<GoalState> & {editorDraft?:unknown;editorDrafts?:unknown};
  if (snapshot.bodyCompositionReference) snapshot.bodyCompositionReference = {...snapshot.bodyCompositionReference};
  snapshot.benchTargetReps ||= defaultReps;
  snapshot.squatTargetReps ||= defaultReps;
  snapshot.deadliftTargetReps ||= defaultReps;
  if(snapshot.additionalTargets) snapshot.additionalTargets=snapshot.additionalTargets.map(item=>{
    const definition=exerciseTargetCatalog.find(target=>target.id===item.id);
    return definition?.unit.startsWith("lb") ? {...item,reps:item.reps || defaultReps} : item;
  });
  const title = goals.goalTitle?.trim() || goals.planDirections.join(" + ");
  const target = targets.filter(([, , value]) => value.trim()).map(([, label, value, unit]) => `${label}: ${value} ${unit}`.trim()).join("\n");
  const legacy = entries.filter(entry => entry.key !== "overall-goal");
  const bank = entries.filter(entry => entry.key === "overall-goal").map(entry => ({...entry}));
  const active = goals.activeGoalId ? bank.find(entry => entry.id === goals.activeGoalId && !entry.completedAt) : bank.find(entry => !entry.completedAt);
  const reviewDate = goals.goalDeadline || "";
  if (active) {
    Object.assign(active, {title, target, reviewDate, snapshot, updatedAt: now, ...(goals.goalSavedAt ? {savedAt:goals.goalSavedAt} : {})});
    if (legacy.length) active.legacyEntries = [...(active.legacyEntries || []), ...legacy];
  } else if (!bank.some(entry => entry.title === title && entry.target === target && entry.reviewDate === reviewDate)) {
    if(bank.filter(entry=>!entry.completedAt).length>=10)throw new Error("You can work towards up to ten goals at a time. Complete an existing goal before adding another.");
    bank.push({id: `overall-goal:${now}`, key: "overall-goal", title, target, unit: "", reviewDate, snapshot, ...(goals.goalSavedAt ? {savedAt:goals.goalSavedAt} : {}), createdAt: legacy[0]?.createdAt || now, updatedAt: now, ...(legacy.length ? {legacyEntries: legacy} : {})});
  }
  return bank;
}

export function completeBankGoal(entries: GoalBankEntry[], id: string, now: string): GoalBankEntry[] {
  return entries.map(entry => entry.id === id && !entry.completedAt ? {...entry, completedAt: now, updatedAt: now} : entry);
}

export function validGoalBank(value: unknown): value is GoalBankEntry[] {
  return Array.isArray(value) && value.every(entry => entry && typeof entry === "object" &&
    ["id", "key", "title", "target", "unit", "createdAt", "updatedAt"].every(key => typeof entry[key] === "string") &&
    (!entry.completedAt || typeof entry.completedAt === "string"));
}

/** Activate a full saved goal without borrowing targets from the previous goal. */
export function activateBankGoal(current: Partial<GoalState>, id: string): Partial<GoalState> {
  const entry = current.goalBank?.find(item => item.id === id && !item.completedAt);
  if (!entry?.snapshot) throw new Error("This goal has no saved details to activate.");
  const snapshot = entry.snapshot;
  const cleared = Object.fromEntries(Object.entries(current).filter(([key]) => !["goalBank", "activeGoalId", "bodyCompositionReference"].includes(key)).map(([key,value]) => [key, Array.isArray(value) ? [] : typeof value === "boolean" ? false : ""]));
  return {...cleared, ...snapshot, goalTitle: entry.title, goalDeadline: entry.reviewDate || snapshot.goalDeadline || "", goalBank: current.goalBank, activeGoalId: id};
}

/** Auto-created legacy entries remain stored as drafts until explicitly saved. */
export function publishedGoalsView(goals: Partial<GoalState>): Partial<GoalState> {
  if (!validGoalBank(goals.goalBank)) return {};
  const bank = goals.goalBank.filter(entry => Boolean(entry.savedAt || entry.completedAt));
  const active = bank.find(entry => entry.id === goals.activeGoalId && !entry.completedAt);
  return active?.snapshot ? {...active.snapshot,goalTitle:active.title,goalBank:bank,activeGoalId:active.id,goalSavedAt:active.savedAt,updatedAt:goals.updatedAt} : {goalBank:bank};
}
export function hasUnpublishedActiveGoal(goals: Partial<GoalState>): boolean {
  if (!validGoalBank(goals.goalBank) || !goals.goalBank.some(entry=>entry.key === "overall-goal")) return false;
  return !goals.goalBank.some(entry=>entry.id === goals.activeGoalId && Boolean(entry.savedAt) && !entry.completedAt);
}
