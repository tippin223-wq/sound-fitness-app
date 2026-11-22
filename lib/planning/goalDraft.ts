import type {GoalState} from "./goals";
import {planningKeys,planningOwner,planningAccountGeneration,planningRecordVersion,readPlanning,writePlanning,planningStatus} from "./store";
export type GoalDraft={id:string;updatedAt:string;answers:Omit<Partial<GoalState>,"goalBank">};
const validDraft=(draft:unknown):draft is GoalDraft=>Boolean(draft&&typeof draft==="object"&&typeof (draft as GoalDraft).id==="string"&&typeof (draft as GoalDraft).updatedAt==="string"&&(draft as GoalDraft).answers&&typeof (draft as GoalDraft).answers==="object"&&!Array.isArray((draft as GoalDraft).answers));
export function readGoalDrafts():GoalDraft[]{
 const record=readPlanning<{editorDraft?:GoalDraft;editorDrafts?:GoalDraft[]}>(planningKeys.goals,{});
 const drafts=Array.isArray(record.editorDrafts)?record.editorDrafts.filter(validDraft):[];
 if(validDraft(record.editorDraft)&&!drafts.some(draft=>draft.id===record.editorDraft!.id))drafts.unshift(record.editorDraft);
 return drafts;
}
export function readGoalDraft():GoalDraft|null{return readGoalDrafts()[0]||null;}
export function saveGoalDraft(goals:GoalState,editor:{account:string|null;generation:number;version:string}) {
 if(planningOwner()!==editor.account || planningAccountGeneration()!==editor.generation)throw new Error("Your account changed. Reload Goals before saving.");
 if(planningRecordVersion(planningKeys.goals)!==editor.version || planningStatus.startsWith("Sync conflict"))throw new Error("Goals changed. Review the latest saved data before saving your draft.");
 const {goalBank:_bank,editorDraft:_draft,editorDrafts:_drafts,...answers}=goals as GoalState & {editorDraft?:unknown;editorDrafts?:unknown};
 const record=readPlanning<Record<string,unknown>>(planningKeys.goals,{});
 const draft:GoalDraft={id:goals.activeGoalId || crypto.randomUUID(),updatedAt:new Date().toISOString(),answers};
 const drafts=readGoalDrafts();
 if(!drafts.some(item=>item.id===draft.id)&&drafts.length>=10)throw new Error("You can keep up to ten draft goals. Continue and save an existing draft before adding another.");
 writePlanning(planningKeys.goals,{...record,editorDraft:draft,editorDrafts:[draft,...drafts.filter(item=>item.id!==draft.id)]});
 return draft;
}
