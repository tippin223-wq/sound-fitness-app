import {activateBankGoal,type GoalBankEntry} from "./goalBank";
import type {GoalState} from "./goals";
import {planningOwner,planningAccountGeneration,planningRecordVersion,planningKeys,planningStatus,readPlanning,writePlanningValues} from "./store";

/** Select an existing snapshot without validating or saving the goal creator. */
export function activateSavedGoal(id:string,editor:{account:string|null;generation:number;version:string}){
 if(planningOwner()!==editor.account||planningAccountGeneration()!==editor.generation)throw new Error("Your account changed. Reopen Goals before switching.");
 if(planningRecordVersion(planningKeys.goals)!==editor.version||planningStatus.startsWith("Sync conflict"))throw new Error("Saved goals changed. Reload the saved goals before switching.");
 const current=readPlanning<GoalState & {editorDraft?:unknown;editorDrafts?:unknown}>(planningKeys.goals,{} as GoalState);
 const entry:GoalBankEntry|undefined=current.goalBank?.find(goal=>goal.id===id&&!goal.completedAt);
 if(!entry?.snapshot||!entry.savedAt)throw new Error("Choose a saved, unfinished goal.");
 const selected=activateBankGoal(current,id);
 const goalKeys=new Set(["activeGoalId","goalBank","goalSavedAt","updatedAt",...(current.goalBank||[]).flatMap(goal=>Object.keys(goal.snapshot||{}))]);
 const annotations=Object.fromEntries(Object.entries(current).filter(([key])=>!goalKeys.has(key)));
 const next={...current,...selected,...annotations,editorDraft:current.editorDraft,editorDrafts:current.editorDrafts,goalSavedAt:entry.savedAt,updatedAt:entry.updatedAt};
 const profile=readPlanning<Record<string,unknown>>(planningKeys.profile,{});
 const snapshot=entry.snapshot;
 const projected={...profile,primaryGoal:snapshot.primaryGoal,secondaryGoal:snapshot.secondaryGoal||"",goalMode:snapshot.planDirections?.[0]||snapshot.goalMode,planDirections:snapshot.planDirections||[],trainingPriorityAreas:snapshot.priorityAreas||[],trainingPriorityDistribution:snapshot.priorityDistribution,wholeBodyPriority:Boolean(snapshot.wholeBodyPriority),goalDeadline:snapshot.goalDeadline,goalWeight:snapshot.goalWeight,sessionsPerWeek:snapshot.targetWeeklySessions,waterGoal:snapshot.waterGoal,planDirectionNotes:snapshot.planDirectionNotes};
 writePlanningValues({[planningKeys.goals]:next,[planningKeys.profile]:projected});
 return next;
}
