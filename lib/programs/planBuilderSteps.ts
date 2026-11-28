export const planBuilderSteps=["choose-plan","structure","preferences","select-program","review-plan","execution","rules"] as const;
export type PlanBuilderStep=typeof planBuilderSteps[number];

export function canNavigatePlanStep(target:PlanBuilderStep,current:PlanBuilderStep,completed:readonly PlanBuilderStep[],hasProgram:boolean,currentReady:boolean){
 const index=planBuilderSteps.indexOf(target),currentIndex=planBuilderSteps.indexOf(current);
 if(index<0||currentIndex<0)return false;
 if(index===0)return true;
 if(index>=4&&!hasProgram)return false;
 return planBuilderSteps.slice(0,index).every(step=>completed.includes(step)||(step===current&&currentReady&&index===currentIndex+1));
}

/** Older drafts can retain their data while the timing UI is deferred. */
export function restoredPlanBuilderStep(step:string):PlanBuilderStep{return step==="focus"?"execution":step==="identity"?"structure":planBuilderSteps.includes(step as PlanBuilderStep)?step as PlanBuilderStep:"choose-plan";}
