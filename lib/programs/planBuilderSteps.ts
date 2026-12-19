export const planBuilderSteps=["choose-plan","structure","preferences","select-program","review-plan","execution","rules","final-review"] as const;
export type PlanBuilderStep=typeof planBuilderSteps[number];

export function canNavigatePlanStep(target:PlanBuilderStep,current:PlanBuilderStep,completed:readonly PlanBuilderStep[],hasProgram:boolean,currentReady:boolean,steps:readonly PlanBuilderStep[]=planBuilderSteps){
 const index=steps.indexOf(target),currentIndex=steps.indexOf(current);
 if(index<0||currentIndex<0)return false;
 if(index===0)return true;
 if(planBuilderSteps.indexOf(target)>=4&&!hasProgram)return false;
 return steps.slice(0,index).every(step=>completed.includes(step)||(step===current&&currentReady&&index===currentIndex+1));
}

/** Older drafts can retain their data while the timing UI is deferred. */
export function restoredPlanBuilderStep(step:string):PlanBuilderStep{return step==="focus"?"execution":step==="identity"?"structure":planBuilderSteps.includes(step as PlanBuilderStep)?step as PlanBuilderStep:"choose-plan";}

const stepsWithoutRules=planBuilderSteps.filter(step=>step!=="rules");
export function programBuilderSteps(programType:string,progressionOptions:readonly string[]=[]):readonly PlanBuilderStep[]{
 return programType==="Nutrition"||progressionOptions.length===1?stepsWithoutRules:planBuilderSteps;
}

export function visiblePlanStep(step:PlanBuilderStep,steps:readonly PlanBuilderStep[]):PlanBuilderStep{
 return step==="rules"&&!steps.includes("rules")?"final-review":step;
}
