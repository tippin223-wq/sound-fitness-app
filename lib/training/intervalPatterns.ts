import {convertExerciseDistance,type ExerciseInterval} from './exerciseIntervals';

export const intervalPatterns=['Continuous','Intervals','Progressive','Recovery','Variable'] as const;
export function intervalPatternName(value?:string){return intervalPatterns.find(pattern=>value?.startsWith(pattern))||'Continuous';}

/** Distribute existing work across a preset without changing total work time or distance. */
export function applyIntervalPattern(intervals:ExerciseInterval[],pattern:string):ExerciseInterval[]{
 const work=intervals.filter(item=>item.kind!=='rest');
 if(!work.length)return intervals;
 const sample=work[0],name=intervalPatternName(pattern);
 const total=work.reduce((sum,item)=>sum+item.durationSeconds,0);
 const requested=name==='Continuous'?1:name==='Variable'?5:name==='Intervals'?4:3;
 const count=Math.max(1,Math.min(requested,Math.floor(total)));
 const unit=sample.distanceUnit||'mi';
 const distance=work.some(item=>item.distance!==undefined)?work.reduce((sum,item)=>sum+convertExerciseDistance(item.distance||0,item.distanceUnit||unit,unit),0):undefined;
 const effort=Math.max(1,Math.min(10,Math.round(sample.rpe)));
 const offsets=name==='Progressive'?[-1,0,1]:name==='Variable'?[-1,1,-2,2,0]:[];
 const rest=name==='Intervals'?60:name==='Recovery'||name==='Variable'?30:0;
 const result:ExerciseInterval[]=[];
 for(let index=0;index<count;index++){
  const duration=Math.floor(total/count)+(index<total%count?1:0);
  result.push({...sample,kind:'work',durationSeconds:duration,restSeconds:0,rpe:name==='Recovery'?2:Math.max(1,Math.min(10,effort+(offsets[index]||0))),targetZone:name==='Recovery'?1:sample.targetZone,...(distance!==undefined?{distance:distance/count,distanceUnit:unit}:{}),...(sample.timeGoalSeconds!==undefined?{timeGoalSeconds:duration}:{})});
  if(rest&&index<count-1)result.push({kind:'rest',durationSeconds:rest,rpe:1,targetZone:1,restSeconds:0});
 }
 return result;
}
