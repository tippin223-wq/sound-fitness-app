import type {GoalState} from "./goals";
/** Preserve manual edits until the goal inputs that informed them change. */
export function goalScheduleDefaults(goals:Partial<GoalState>,context:string,sessions:number,minutes:number):Partial<GoalState> {
 if(goals.trainingScheduleSource === "custom" && goals.trainingScheduleContext === context) return {};
 const patch:Partial<GoalState>={};
 if(goals.targetWeeklySessions !== String(sessions))patch.targetWeeklySessions=String(sessions);
 if(goals.sessionMinutes !== String(minutes))patch.sessionMinutes=String(minutes);
 if(goals.trainingScheduleContext !== context)patch.trainingScheduleContext=context;
 if(goals.trainingScheduleSource !== "recommended")patch.trainingScheduleSource="recommended";
 return patch;
}
