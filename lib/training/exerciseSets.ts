export type ExerciseSetTarget={kind?:"set"|"rest";reps:string;rpe:number;restSeconds:number;weight?:number;controlMetric?:'weight'|'reps'|'both'};
export function validExerciseSets(value:unknown):value is ExerciseSetTarget[]{
 return Array.isArray(value)&&value.length>0&&value.length<=40&&value.some(item=>item?.kind!=="rest")&&value.filter(item=>item?.kind!=="rest").length<=20&&value.every(item=>item&&typeof item==='object'&&!Array.isArray(item)&&Object.keys(item).every(key=>['kind','reps','rpe','restSeconds','weight','controlMetric'].includes(key))&&(item.kind===undefined||item.kind==='set'||item.kind==='rest')&&typeof item.reps==='string'&&item.reps.trim().length>0&&item.reps.length<=60&&Number.isFinite(item.rpe)&&item.rpe>=1&&item.rpe<=10&&Number.isFinite(item.restSeconds)&&item.restSeconds>=0&&item.restSeconds<=600&&(item.controlMetric===undefined||['weight','reps','both'].includes(item.controlMetric))&&(item.weight===undefined||Number.isFinite(item.weight)&&item.weight>=0&&item.weight<=2000));
}
export function defaultExerciseSets(exercise:{sets:number;reps:string;restSeconds:number;rpe?:number},rpe=5):ExerciseSetTarget[]{
 return Array.from({length:Math.max(1,Math.min(20,exercise.sets))},()=>({reps:exercise.reps,rpe:exercise.rpe??rpe,restSeconds:exercise.restSeconds}));
}
export const exerciseSetSummary=(sets:ExerciseSetTarget[])=>sets.map((item,index)=>`${item.kind==='rest'?'Rest':index+1}: ${item.reps.slice(0,18)}${item.kind==='rest'?'':`, RPE ${item.rpe}`}${item.weight!==undefined?`, ${item.weight} lb`:''}${item.restSeconds?`, rest ${item.restSeconds}s`:''}`).join('; ');

/** Convert legacy attached recovery into visible standalone blocks without adding time. */
export function explicitSetRests(sets:ExerciseSetTarget[]):ExerciseSetTarget[]{
 return sets.flatMap((item,index)=>item.kind==='rest'?[item]:[{...item,restSeconds:0},...(item.restSeconds>0&&index<sets.length-1?[{kind:'rest' as const,reps:`${item.restSeconds} sec`,rpe:1,restSeconds:0}]:[])]);
}
export function resizeSetBlocks(sets:ExerciseSetTarget[],count:number):ExerciseSetTarget[]{
 let seen=0;const kept=sets.filter(item=>item.kind==='rest'?seen<count:++seen<=count);while(kept.at(-1)?.kind==='rest')kept.pop();const sample=sets.find(item=>item.kind!=='rest')!;for(let i=seen;i<count;i++)kept.push({...sample});return kept;
}
/** Use a range's midpoint as the starting target for a single-count rep control. */
export function singleSetReps(reps:string):number{
 const numbers=reps.match(/\d+(?:\.\d+)?/g)?.map(Number)||[];
 return Math.max(1,Math.min(100,Math.round(numbers.length?numbers.reduce((sum,value)=>sum+value,0)/numbers.length:10)));
}
