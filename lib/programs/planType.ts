/** Legacy weekly plans belong to Strength. */
export function workoutPlanType(plan:{settings?:unknown}):string{
 const value=(plan.settings as {programType?:unknown}|undefined)?.programType;
 return typeof value==='string'&&value.trim()?value.trim():'Strength';
}

export const MAX_ACTIVE_PLANS_PER_TYPE = 3;
type PlanRecord = {settings?:unknown;status?:unknown;id?:unknown};
export function isProgramPlan(plan:PlanRecord){
  return Boolean((plan.settings as {programType?:string}|undefined)?.programType);
}
export function occupiesPlanSlot(plan:PlanRecord){
  return plan.status==="active"||plan.status==="paused";
}
export function withinPlanLimit(plans:readonly PlanRecord[]){
  const counts=new Map<string,number>();
  for (const plan of plans){
    if(!occupiesPlanSlot(plan))continue;
    const type=workoutPlanType(plan);
    const count=(counts.get(type)??0)+1;
    if(count>MAX_ACTIVE_PLANS_PER_TYPE)return false;
    counts.set(type,count);
  }
  return true;
}
