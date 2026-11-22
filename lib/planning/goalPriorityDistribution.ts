export type GoalPriorityDistribution={wholeBody:number;areas:Record<string,number>};
const percent=(value:unknown):value is number=>typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=100&&value%5===0;
function shares(units:number,keys:string[],weights:Record<string,number>):Record<string,number>{
 if(!keys.length)return {};
 const sum=keys.reduce((n,key)=>n+(weights[key]||0),0);
 const exact=keys.map(key=>units*(sum?(weights[key]||0)/sum:1/keys.length));
 const result=exact.map(Math.floor);let remaining=units-result.reduce((n,value)=>n+value,0);
 const order=keys.map((_,index)=>index).sort((a,b)=>(exact[b]-result[b])-(exact[a]-result[a]));
 for(const index of order){if(!remaining)break;result[index]++;remaining--;}
 return Object.fromEntries(keys.map((key,index)=>[key,result[index]*5]));
}
export function normalizePriorityDistribution(areas:readonly string[],value?:GoalPriorityDistribution):GoalPriorityDistribution {
 const selected=[...new Set(areas)];
 if(!selected.length)return {wholeBody:100,areas:{}};
 const weights=Object.fromEntries(selected.map(area=>[area,percent(value?.areas?.[area])?value!.areas[area]:20]));
 const sum=Object.values(weights).reduce((n,value)=>n+value,0);
 if(sum<=100)return {wholeBody:100-sum,areas:weights};
 return {wholeBody:0,areas:shares(20,selected,weights)};
}
export function adjustPriorityDistribution(areas:readonly string[],value:GoalPriorityDistribution|undefined,key:string,next:number):GoalPriorityDistribution {
 const current=normalizePriorityDistribution(areas,value);
 if(!Number.isFinite(next)||(key!=="wholeBody"&&!areas.includes(key)))return current;
 const bounded=Math.max(0,Math.min(100,Math.round(next/5)*5));
 const keys=["wholeBody",...new Set(areas)];
 if(keys.length===1)return current;
 const weights={wholeBody:current.wholeBody,...current.areas};
 const others=keys.filter(item=>item!==key);
 const allocated={...shares((100-bounded)/5,others,weights),[key]:bounded};
 return {wholeBody:allocated.wholeBody,areas:Object.fromEntries(areas.map(area=>[area,allocated[area]]))};
}
export function validPriorityDistribution(value:unknown,areas:readonly string[]):value is GoalPriorityDistribution {
 if(!value||typeof value!=="object"||Array.isArray(value))return false;
 const plan=value as GoalPriorityDistribution;
 if(!percent(plan.wholeBody)||!plan.areas||typeof plan.areas!=="object"||Array.isArray(plan.areas))return false;
 const keys=Object.keys(plan.areas);
 return keys.length===new Set(areas).size&&keys.every(area=>areas.includes(area)&&percent(plan.areas[area]))&&plan.wholeBody+Object.values(plan.areas).reduce((sum,value)=>sum+value,0)===100;
}
export function priorityDistributionSummary(goal:{priorityAreas?:string[];wholeBodyPriority?:boolean;priorityDistribution?:GoalPriorityDistribution}):string {
 if(goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,goal.priorityAreas||[]))return [`Whole body ${goal.priorityDistribution.wholeBody}%`,...Object.entries(goal.priorityDistribution.areas).filter(([,share])=>share>0).map(([area,share])=>`${area} ${share}%`)].join(" · ");
 return goal.wholeBodyPriority?"Whole body":goal.priorityAreas?.join(", ")||"Not set";
}

export function activePriorityAreas(goal:{priorityAreas?:string[];wholeBodyPriority?:boolean;priorityDistribution?:GoalPriorityDistribution}):string[] {
 const areas=goal.priorityAreas||[];
 if(goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,areas))return areas.filter(area=>goal.priorityDistribution!.areas[area]>0);
 return goal.wholeBodyPriority?[]:areas;
}

/** Planning preferences vary by objective; they are not measured muscle-activation percentages. */
export function priorityGoalRecommendation(direction:string,goal:{priorityAreas?:string[];wholeBodyPriority?:boolean;priorityDistribution?:GoalPriorityDistribution}):string {
 const scope=goal.priorityDistribution&&validPriorityDistribution(goal.priorityDistribution,goal.priorityAreas||[])?`${priorityDistributionSummary(goal)}. `:goal.wholeBodyPriority?"Whole-body coverage. ":goal.priorityAreas?.length?`Priority areas: ${goal.priorityAreas.join(", ")}. `:"Whole-body coverage. ";
 const methods:Record<string,string>={
  "Build Muscle":"Use these shares to guide exercise selection and weekly working-set emphasis within the muscle-building goal. Account for compound lifts that involve several muscles.",
  Strength:"Use these shares to guide strength practice and supporting sets within this goal, alongside the selected lift targets.",
  "Lose Fat":"Use these shares to guide exercise choices within this goal. They describe training emphasis and do not predict where body fat will be lost.",
  Maintain:"Use these shares to guide the balance of strength and movement practice used to maintain current abilities.",
  "General Health":"Use these shares to guide movement variety and attention to selected areas within a balanced activity routine.",
  Mobility:"Use these shares to guide mobility-practice time and movement choices for the selected areas, within this goal's allotted time.",
  Conditioning:"Use these shares to guide conditioning activity choices where practical. They are preference weights, not exact percentages of muscle involvement; an activity may still use other areas.",
  Recovery:"Use these shares to guide comfortable movement practice for the selected areas. Respect recorded limits; percentages never require working through pain or increasing load.",
  Performance:"Use these shares to guide sport or skill practice and supporting work relevant to the selected areas, while preserving the demands of the chosen activity.",
 };
 return scope+(methods[direction]||"Use the shares as exercise-selection preferences within this goal.");
}
