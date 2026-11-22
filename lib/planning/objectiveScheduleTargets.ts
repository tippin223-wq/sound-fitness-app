import type {GoalState} from "./goals";
import {normalizePriorityDistribution} from "./goalPriorityDistribution";
import {weeklyTimeIssue} from "./goalWeeklyTime";

export type ObjectiveScheduleTarget={kind:"minutes"|"compound";direction:string;required:number;area?:string;categories?:number};
export const strengthGoalDirections=["Build Muscle","Strength","Lose Fat","Maintain","General Health","Performance"];
export function goalScheduleMinutes(goal:Partial<GoalState>,direction:string){
 if(goal.weeklyTimePlan&&!weeklyTimeIssue(goal.weeklyTimePlan,goal.planDirections||[]))return Number(direction==="Strength foundation"?goal.weeklyTimePlan.strengthMinutes:goal.weeklyTimePlan.goals[direction as keyof typeof goal.weeklyTimePlan.goals])||0;
 return goal.planDirections?.length===1&&goal.planDirections[0]===direction?Math.max(0,Number(goal.targetWeeklySessions)*Number(goal.sessionMinutes)||0):0;
}
/** Product scheduling minimum, not an exercise dose or a guaranteed outcome. */
export function compoundScheduleTargets(goal:Partial<GoalState>,direction:string,highIntensity:boolean){
 if(!strengthGoalDirections.includes(direction)&&direction!=="Strength foundation")return [];
 const minutes=goalScheduleMinutes(goal,direction);
 if(!minutes)return [];
 const shares=normalizePriorityDistribution(goal.priorityAreas||[],goal.priorityDistribution);
 const buckets=[["Whole body",shares.wholeBody],...Object.entries(shares.areas)] as [string,number][];
 return buckets.filter(([,share])=>share>0).map(([area,share])=>{
  const allocated=Math.round(minutes*share/100*10)/10;
  const required=Math.max(1,Math.floor(allocated/30)*(highIntensity?2:1));
  const target:ObjectiveScheduleTarget={kind:"compound",direction,area,required,...(area==="Whole body"?{categories:Math.min(4,required)}:{})};
  return {area,minutes:allocated,required,target,value:`${required} compound-lift block${required===1?"":"s"}${area==="Whole body"?` across ${target.categories} movement categor${target.categories===1?"y":"ies"}`:` for ${area.toLowerCase()}`}\n${Math.floor(allocated)} minutes per week`};
 });
}
