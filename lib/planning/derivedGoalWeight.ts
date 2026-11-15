/** Net scale-weight target from explicitly selected muscle-gain and fat-loss amounts. */
export function derivedGoalWeight(currentWeightLb:number|null,directions:readonly string[],muscleGain:unknown,fatLoss:unknown):number|null {
 if(currentWeightLb===null||!Number.isFinite(currentWeightLb)||currentWeightLb<=0)return null;
 const amount=(value:unknown)=>{const n=Number(value);return Number.isFinite(n)?Math.max(0,n):0;};
 const target=currentWeightLb+(directions.includes("Build Muscle")?amount(muscleGain):0)-(directions.includes("Lose Fat")?amount(fatLoss):0);
 return target>0?Math.round(target*100)/100:null;
}
