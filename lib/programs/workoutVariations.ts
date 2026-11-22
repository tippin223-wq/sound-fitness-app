import type {SharedProgram} from "./types";
const letter=(index:number):string=>{let label="",number=index+1;while(number>0){number--;label=String.fromCharCode(65+number%26)+label;number=Math.floor(number/26);}return label;};
/** Recurring weekly session slots: A/B/C repeats each week, independently of progression. */
export function workoutVariations(program:SharedProgram):Record<string,string>{
 const positions=new Map<number,number>(),labels:Record<string,string>={};
 for(const workout of program.activities.filter(activity=>activity.kind==="workout").sort((a,b)=>a.week-b.week||a.day-b.day)){
  const position=positions.get(workout.week) || 0;
  labels[workout.id]=letter(position);
  positions.set(workout.week,position+1);
 }
 return labels;
}
