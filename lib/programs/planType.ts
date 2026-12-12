/** Legacy weekly plans belong to Strength; each program area has its own active plan. */
export function workoutPlanType(plan:{settings?:unknown}):string{
 const value=(plan.settings as {programType?:unknown}|undefined)?.programType;
 return typeof value==='string'&&value.trim()?value.trim():'Strength';
}
