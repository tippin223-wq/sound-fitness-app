import type {SharedProgram} from './types';
import {programCategory} from './programTaxonomy';
export function programRuleRecommendations(program:SharedProgram){
 const {domain,label}=programCategory(program),text=`${program.title} ${program.goal} ${program.category}`;
 if(domain==='Recovery'){
  const guardrails:string[]=[];
  if(program.recoveryAreas?.length||["Cold Therapy","Leg Elevation","Compression","Foam Rolling"].includes(label)){
   return {progression:"Maintain",guardrails,recoveryOptions:["Maintain"],reason:"Follow each step’s timing and repetitions. Keep the routine consistent from session to session."};
  }
  const exercises=program.activities.find(activity=>activity.kind==="workout")?.exercises??[];
  const timed=exercises.filter(exercise=>/\b(sec(?:ond)?s?|min(?:ute)?s?)\b/i.test(exercise.reps)).length;
  const holds=!exercises.length||timed*2>=exercises.length;
  return {
   progression:holds?"Add Hold Time":"Add Reps",guardrails,
   recoveryOptions:["Add Hold Time","Add Reps","Maintain"],
   reason:holds?"This routine emphasizes timed holds. Build up gradually within each stretch’s range.":"This routine emphasizes repeated movements. Add a rep when each movement feels smooth and comfortable.",
  };
 }
 if(domain==='Cardio')return {progression:'Add Reps First',guardrails:['technique','range'],reason:'Prioritize repeatable work and comfortable technique before increasing resistance.'};
 if(/powerlift|maximal|build strength|barbell strength/i.test(text))return {progression:'Add Weight First',guardrails:['technique','range'],reason:'This strength-focused program prioritizes gradual load increases with controlled technique.'};
 return {progression:'Double Progression',guardrails:['technique','range'],reason:'Build reps at a controlled load, then increase weight when the prescribed range is repeatable.'};
}
