import type {SharedProgram} from './types';
import {programCategory} from './programTaxonomy';
export function programRuleRecommendations(program:SharedProgram){
 const domain=programCategory(program).domain,text=`${program.title} ${program.goal} ${program.category}`;
 if(domain==='Recovery')return {progression:'Add Reps First',guardrails:['range','care'],reason:'Build repeatable, comfortable movement before adding resistance.'};
 if(domain==='Cardio')return {progression:'Add Reps First',guardrails:['technique','range'],reason:'Prioritize repeatable work and comfortable technique before increasing resistance.'};
 if(/powerlift|maximal|build strength|barbell strength/i.test(text))return {progression:'Add Weight First',guardrails:['technique','range'],reason:'This strength-focused program prioritizes gradual load increases with controlled technique.'};
 return {progression:'Double Progression',guardrails:['technique','range'],reason:'Build reps at a controlled load, then increase weight when the prescribed range is repeatable.'};
}
