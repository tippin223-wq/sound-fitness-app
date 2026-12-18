import type {SharedProgram} from './types';
import {programCategory} from './programTaxonomy';
export type TrainingPhase={name:string;startWeek:number;endWeek:number;rpe:number;focus:string};
export function trainingPhases(program:SharedProgram):TrainingPhase[]{
 const domain=programCategory(program).domain;
 if(domain==='Nutrition')return [];
 const easy=domain==='Recovery'||/technique reset|prenatal|postnatal|return.*illness/i.test(program.title);
 const count=Math.ceil(program.weeks/2);
 return Array.from({length:count},(_,index)=>{
  const recovery=count>=3&&index===count-1;
  if(domain==="Recovery"){
   const [name,focus]=recovery?["Consolidate & recover","Keep the range comfortable. Shorten holds or do fewer reps if needed."]:
    index===0?["Foundation","Start with comfortable holds and slow, controlled repetitions."]:
    index%2===1?["Build gradually","When movement feels easy, extend a hold or add one slow rep within the prescribed range."]:
    ["Refine control","Keep times and repetitions steady while you practice smooth, comfortable movement."];
   return {name,startWeek:index*2+1,endWeek:Math.min(program.weeks,index*2+2),rpe:recovery?2:2+index%2,focus};
  }
  const name=recovery?'Consolidate & recover':index===0?'Foundation':index%3===1?'Build capacity':index%3===2?'Develop intensity':'Refine technique';
  const rpe=easy?Math.min(4,2+(index%2)):recovery?5:Math.min(8,6+Math.min(index,2));
  const focus=recovery?'Reduce workload, keep technique comfortable, and review progress.':index===0?'Establish controlled technique and a repeatable starting dose.':index%3===1?'Build repeatable volume; increase only when the previous dose feels controlled.':index%3===2?'Use controlled lowering and goal-specific repetitions; hold or reduce load when needed.':'Return to smooth technique at the new dose before building again.';
  return {name,startWeek:index*2+1,endWeek:Math.min(program.weeks,index*2+2),rpe,focus};
 });
}
/** A new editorial preview version; never rewrites an enrolled/published source version. */
export function phasedProgramPreview(source:SharedProgram):SharedProgram{
 if(source.trainingPhases?.length||programCategory(source).domain==='Nutrition')return source;
 const phases=trainingPhases(source),version=source.version+1;
 const {domain}=programCategory(source);
 const strength=domain==='Strength';
 const easy=phases.every(phase=>phase.rpe<=4);
 const baseline=source.activities.filter(activity=>activity.week===1&&activity.kind==='workout');
 const rekey=(id:string)=>id.replace(`:v${source.version}:`,`:v${version}:`);
 return {...source,version,status:'review',trainingPhases:phases,progression:phases.map(phase=>phase.focus),
  activities:source.activities.map(activity=>{
   const phase=phases.find(phase=>activity.week>=phase.startWeek&&activity.week<=phase.endWeek)!;
   if(activity.kind!=='workout')return {...activity,id:rekey(activity.id)};
   const base=baseline.find(item=>item.day===activity.day)||activity;
   const index=phases.indexOf(phase),recovery=phase.name==='Consolidate & recover';
   const exercises=(base.exercises||[]).map(exercise=>{
    const numeric=/^\d+(?:[–-]\d+)?$/.test(exercise.reps);
    const timed=exercise.reps.match(/^(\d+) min/);
    const reps=strength&&numeric&&index>=2&&!recovery?(/powerlift|^strength$/i.test(source.category)?'3–6':/endurance/i.test(source.category)?'15–20':'6–10'):timed&&!easy?exercise.reps.replace(/^\d+/,String(Math.max(5,Number(timed[1])+(recovery?0:Math.min(index,2)*5)))):exercise.reps;
    return {...exercise,sets:strength&&!easy?Math.max(1,Math.min(4,exercise.sets+(recovery?-1:index===0?0:1))):exercise.sets,reps,...(strength&&index>=2&&!recovery?{tempo:'2-second lowering · controlled return'}:{tempo:'Smooth, controlled movement'})};
   });
   if(domain==="Recovery")return {...activity,id:rekey(activity.id),exercises,prescription:phase.focus};
   return {...activity,id:rekey(activity.id),exercises,prescription:`${phase.name} · weeks ${phase.startWeek}–${phase.endWeek} · target RPE ${phase.rpe}/10. ${phase.focus} Warm up before working sets and cool down afterward. Keep repetitions controlled; stop or modify painful movements. Increase load only after completing the prescribed repetitions comfortably; hold or reduce it when needed.`};
  }),rewards:source.rewards.map(reward=>({...reward,id:rekey(reward.id)}))};
}
