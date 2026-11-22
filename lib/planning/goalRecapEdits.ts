import {applyStrengthBenchmarkFloors,strengthBenchmarkValues} from "./strengthBenchmarkGoals";
import {recentBenchmarks,withProfileBenchmarks,applyBenchmarkEdits,type BenchmarkEdits} from "./recentBenchmarks";
import {readStatsWorkoutLogs} from "./statsSource";
import {validateGoals,type GoalState} from "./goals";
import {mergeGoalBank,validGoalBank} from "./goalBank";
import {planningOwner,planningAccountGeneration,planningRecordVersion,planningKeys,planningStatus,readPlanning,writePlanningValues} from "./store";

export const recapEditableKeys=["weeklyTimePlan","goalTitle","goalIcon","goalStartDate","goalDeadline","planDirections","primaryGoal","secondaryGoal","muscleGain","fatLoss","strengthGain","planDirectionNotes","priorityAreas","priorityDistribution","wholeBodyPriority","targetWeeklySessions","sessionMinutes","targetWeeklySets","goalCheckInFrequency","benchTarget","benchTargetReps","squatTarget","squatTargetReps","deadliftTarget","deadliftTargetReps","additionalTargets","targetCalories","targetProtein","targetCarbs","targetFat","targetFiber","waterGoal","nutritionCustomTargets","goalWeight","trainingScheduleSource"] as const satisfies readonly (keyof GoalState)[];
export type RecapEditor={account:string|null;generation:number;version:string;profileVersion:string};
export function captureRecapEditor():RecapEditor {return {account:planningOwner(),generation:planningAccountGeneration(),version:planningRecordVersion(planningKeys.goals),profileVersion:planningRecordVersion(planningKeys.profile)};}
/** Update exactly one saved entry; preserve its identity, other goals and creator drafts. */
export function applyGoalRecapEdits(record:GoalState,id:string,edits:Partial<GoalState>,now=new Date().toISOString()) {
 if(!validGoalBank(record.goalBank))throw new Error("The goal bank needs review. No goals were changed.");
 const entry=record.goalBank.find(item=>item.id===id);
 if(!entry?.snapshot || !entry.savedAt || entry.completedAt)throw new Error("Only saved, unfinished goals can be edited here.");
 const patch=Object.fromEntries(recapEditableKeys.filter(key=>Object.hasOwn(edits,key)).map(key=>[key,edits[key]])) as Partial<GoalState>;
 if(patch.planDirections){patch.primaryGoal=patch.planDirections[0];patch.secondaryGoal=patch.planDirections[1]||"";}
 const directions=patch.planDirections||entry.snapshot.planDirections||[];
 const weight=Number(entry.snapshot.currentWeight);
 if(weight>0&&directions.some(item=>item==="Build Muscle"||item==="Lose Fat"))patch.goalWeight=String(Number((weight+(directions.includes("Build Muscle")?Number(patch.muscleGain??entry.snapshot.muscleGain)||0:0)-(directions.includes("Lose Fat")?Number(patch.fatLoss??entry.snapshot.fatLoss)||0:0)).toFixed(1)));
 const goal={...entry.snapshot,...patch,goalTitle:patch.goalTitle??entry.title,activeGoalId:id,goalSavedAt:now} as GoalState;
 if(!goal.goalTitle?.trim())throw new Error("Give your goal a name.");
 const error=validateGoals(goal);if(error)throw new Error(error);
 const updated=mergeGoalBank([entry],goal,now)[0];
 const goalBank=record.goalBank.map(item=>item.id===id?updated:item);
 const next={...record,...(record.activeGoalId===id?patch:{}),goalBank,updatedAt:now,...(record.activeGoalId===id?{goalSavedAt:now}:{})};
 return {record:next,goal:updated.snapshot as GoalState};
}
export function saveGoalRecapEdits(id:string,edits:Partial<GoalState>,editor:RecapEditor) {
 if(!editor.account || planningOwner()!==editor.account || planningAccountGeneration()!==editor.generation)throw new Error("Your account changed. Close and reopen the recap before saving.");
 if(planningRecordVersion(planningKeys.goals)!==editor.version || planningRecordVersion(planningKeys.profile)!==editor.profileVersion || planningStatus.startsWith("Sync conflict"))throw new Error("Saved planning data changed. Your edits remain here; reopen the recap before saving over newer data.");
 const current=readPlanning<GoalState>(planningKeys.goals,{} as GoalState);
 const profile=readPlanning<Record<string,unknown>>(planningKeys.profile,{});
 const previous=current.goalBank?.find(item=>item.id===id)?.snapshot;
 const strengthKeys=["benchTarget","squatTarget","deadliftTarget","additionalTargets"] as const;
 if(strengthKeys.some(key=>JSON.stringify(edits[key])!==JSON.stringify(previous?.[key]))){
  const history=applyBenchmarkEdits(withProfileBenchmarks(recentBenchmarks(readStatsWorkoutLogs()),profile),profile.benchmarkHistoryEdits as BenchmarkEdits);
  const bounded=applyStrengthBenchmarkFloors(edits,strengthBenchmarkValues(history,profile));
  if(strengthKeys.some(key=>JSON.stringify(bounded[key])!==JSON.stringify(edits[key])))throw new Error("An active strength target cannot be lower than its recent benchmark. Edit the benchmark in Profile if it is incorrect.");
 }
 const result=applyGoalRecapEdits(current,id,edits);
 // Profile mirrors apply only to the active saved goal; preserve all other profile fields.
 const goal=result.goal;
 const projection={...profile,primaryGoal:goal.primaryGoal,secondaryGoal:goal.secondaryGoal,goalMode:goal.planDirections[0],planDirections:goal.planDirections,trainingPriorityAreas:goal.priorityAreas||[],trainingPriorityDistribution:goal.priorityDistribution,wholeBodyPriority:Boolean(goal.wholeBodyPriority),goalDeadline:goal.goalDeadline,goalWeight:goal.goalWeight,sessionsPerWeek:goal.targetWeeklySessions,waterGoal:goal.waterGoal,planDirectionNotes:goal.planDirectionNotes};
 writePlanningValues({[planningKeys.goals]:result.record,...(current.activeGoalId===id?{[planningKeys.profile]:projection}:{})});
 return result;
}
