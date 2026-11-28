import type {SharedProgram,ProgramActivity} from "./types";
export type WorkoutChanges={removed:string[];added:ProgramActivity[];weekLayout?:Pick<SharedProgram,"weeks"|"activities"|"trainingPhases">};
export function parseWorkoutChanges(value?:string):WorkoutChanges {
 try {const data=JSON.parse(value||"{}");const layout=data.weekLayout;const weekLayout=layout&&Number.isInteger(layout.weeks)&&layout.weeks>=1&&layout.weeks<=52&&Array.isArray(layout.activities)&&layout.activities.every((a:ProgramActivity)=>a&&typeof a.id==="string"&&Number.isInteger(a.week)&&a.week>=1&&a.week<=layout.weeks&&Number.isInteger(a.day)&&a.day>=1&&a.day<=7)?{weeks:layout.weeks,activities:layout.activities,trainingPhases:Array.isArray(layout.trainingPhases)?layout.trainingPhases:undefined}:undefined;return {...(weekLayout?{weekLayout}:{}),removed:Array.isArray(data.removed)?data.removed.filter((id:unknown):id is string=>typeof id==="string").slice(0,500):[],added:Array.isArray(data.added)?data.added.filter((a:ProgramActivity)=>a&&typeof a.id==="string"&&a.id.startsWith("user-workout-")&&a.kind==="workout"&&Number.isInteger(a.week)&&a.week>=1&&a.week<=52&&Number.isInteger(a.day)&&a.day>=1&&a.day<=7&&Array.isArray(a.exercises)).slice(0,364):[]};}catch{return {removed:[],added:[]};}
}
export function applyWorkoutChanges(program:SharedProgram,changes:WorkoutChanges):SharedProgram {
 if(changes.weekLayout){const layout=changes.weekLayout;return {...program,...layout,sessionsPerWeek:Math.max(1,...Array.from({length:layout.weeks},(_,i)=>layout.activities.filter(a=>a.kind==="workout"&&a.week===i+1).length))};}
 const ids=new Set(program.activities.map(a=>a.id));
 const activities=[...program.activities.filter(a=>a.kind!=="workout"||!changes.removed.includes(a.id)),...changes.added.filter(a=>!ids.has(a.id)&&a.week<=program.weeks)];
 const frequency=Math.max(1,...Array.from({length:program.weeks},(_,i)=>activities.filter(a=>a.kind==="workout"&&a.week===i+1).length));
 return {...program,activities,sessionsPerWeek:frequency};
}
export function workoutChangesBetween(original:SharedProgram,modified:SharedProgram):WorkoutChanges {
 const originalIds=new Set(original.activities.map(a=>a.id)),modifiedIds=new Set(modified.activities.map(a=>a.id));
 const changedWeeks=original.weeks!==modified.weeks||modified.activities.some(a=>{const before=original.activities.find(b=>b.id===a.id);return before&&before.week!==a.week;});
 return {...(changedWeeks?{weekLayout:{weeks:modified.weeks,activities:modified.activities,trainingPhases:modified.trainingPhases}}:{}),removed:original.activities.filter(a=>a.kind==="workout"&&!modifiedIds.has(a.id)).map(a=>a.id),added:modified.activities.filter(a=>a.kind==="workout"&&!originalIds.has(a.id))};
}
const weekWorkouts=(program:SharedProgram,week:number)=>program.activities.filter(a=>a.kind==="workout"&&a.week===week).sort((a,b)=>a.day-b.day);
export function canAddWorkoutSlot(program:SharedProgram){return Array.from({length:program.weeks},(_,i)=>weekWorkouts(program,i+1).length).every(count=>count<7);}
/** Edit the recurring weekly slot, retaining the original catalog's prescriptions. */
export function addWorkoutSlot(program:SharedProgram,id:string):SharedProgram {
 if(!canAddWorkoutSlot(program))return program;
 const added=Array.from({length:program.weeks},(_,index):ProgramActivity=>{const week=index+1,workouts=weekWorkouts(program,week),used=new Set(workouts.map(a=>a.day)),available=Array.from({length:7},(_,i)=>i+1).filter(day=>!used.has(day));const day=available.at(-1)||7;return {id:`user-workout-${id}-w${week}`,week,day,title:"Your added workout",kind:"workout",points:0,prescription:"Add your exercises",signal:{title:"Your workout",action:"Choose exercises",evidence:"Added by you"},exercises:[]};});
 return {...program,activities:[...program.activities,...added],sessionsPerWeek:program.sessionsPerWeek+1};
}
export function removeWorkoutSlot(program:SharedProgram,activityId:string):SharedProgram {
 const selected=program.activities.find(a=>a.id===activityId);if(!selected)return program;
 const slot=weekWorkouts(program,selected.week).findIndex(a=>a.id===activityId);if(slot<0)return program;
 const removed=new Set(Array.from({length:program.weeks},(_,i)=>{const workouts=weekWorkouts(program,i+1);return workouts.length>1?workouts[slot]?.id:undefined;}).filter(Boolean));
 const activities=program.activities.filter(a=>!removed.has(a.id));
 return {...program,activities,sessionsPerWeek:Math.max(1,...Array.from({length:program.weeks},(_,i)=>activities.filter(a=>a.kind==="workout"&&a.week===i+1).length))};
}

/** Append a copy of the selected week; preserve existing activity IDs and edits. */
export function addProgramWeek(program:SharedProgram,sourceWeek:number,id:string):SharedProgram {
 if(program.weeks>=52)return program;
 const week=program.weeks+1;
 const activities=program.activities.filter(a=>a.week===sourceWeek).map((a,index)=>({...a,id:`user-workout-week-${id}-${index}`,week,exercises:a.exercises?.map(e=>({...e}))}));
 const phase=program.trainingPhases?.find(p=>sourceWeek>=p.startWeek&&sourceWeek<=p.endWeek);
 return {...program,weeks:week,activities:[...program.activities,...activities],...(phase?{trainingPhases:[...(program.trainingPhases||[]),{...phase,startWeek:week,endWeek:week}]}:{})};
}
export function removeProgramWeek(program:SharedProgram,week:number):SharedProgram {
 if(program.weeks<=1||week<1||week>program.weeks)return program;
 const trainingPhases=program.trainingPhases?.flatMap(p=>{const startWeek=p.startWeek>week?p.startWeek-1:p.startWeek,endWeek=p.endWeek>=week?p.endWeek-1:p.endWeek;return endWeek>=startWeek?[{...p,startWeek,endWeek}]:[];});
 return {...program,weeks:program.weeks-1,activities:program.activities.filter(a=>a.week!==week).map(a=>a.week>week?{...a,week:a.week-1}:a),...(trainingPhases?{trainingPhases}:{})};
}
