import {eatingDirections} from '../nutrition/portionLevels';
import type {SharedProgram,ProgramActivity} from "./types";
export type WorkoutChanges={location?:SharedProgram["preferredLocation"];removed:string[];added:ProgramActivity[];weekLayout?:Pick<SharedProgram,"weeks"|"activities"|"trainingPhases"|"nutritionDirection">};
export function parseWorkoutChanges(value?:string):WorkoutChanges {
 try {const data=JSON.parse(value||"{}");const layout=data.weekLayout;const weekLayout=layout&&Number.isInteger(layout.weeks)&&layout.weeks>=1&&layout.weeks<=52&&Array.isArray(layout.activities)&&layout.activities.every((a:ProgramActivity)=>a&&typeof a.id==="string"&&Number.isInteger(a.week)&&a.week>=1&&a.week<=layout.weeks&&Number.isInteger(a.day)&&a.day>=1&&a.day<=7)?{weeks:layout.weeks,activities:layout.activities,...(eatingDirections.includes(layout.nutritionDirection)?{nutritionDirection:layout.nutritionDirection}:{}),trainingPhases:Array.isArray(layout.trainingPhases)?layout.trainingPhases:undefined}:undefined;return {...(["home","gym","outdoors","pool","court","track","travel","flexible"].includes(data.location)?{location:data.location as SharedProgram["preferredLocation"]}:{}),...(weekLayout?{weekLayout}:{}),removed:Array.isArray(data.removed)?data.removed.filter((id:unknown):id is string=>typeof id==="string").slice(0,500):[],added:Array.isArray(data.added)?data.added.filter((a:ProgramActivity)=>a&&typeof a.id==="string"&&a.id.startsWith("user-workout-")&&a.kind==="workout"&&Number.isInteger(a.week)&&a.week>=1&&a.week<=52&&Number.isInteger(a.day)&&a.day>=1&&a.day<=7&&Array.isArray(a.exercises)).slice(0,364):[]};}catch{return {removed:[],added:[]};}
}
export function applyWorkoutChanges(program:SharedProgram,changes:WorkoutChanges):SharedProgram {
 if(changes.location&&(program.id.startsWith("custom-")||changes.location==="flexible"))program={...program,preferredLocation:changes.location};
 if(changes.weekLayout){const layout=changes.weekLayout;return {...program,...layout,sessionsPerWeek:layout.activities.some(a=>a.kind==="meal")&&!layout.activities.some(a=>a.kind==="workout")?0:Math.max(1,...Array.from({length:layout.weeks},(_,i)=>layout.activities.filter(a=>a.kind==="workout"&&a.week===i+1).length))};}
 const ids=new Set(program.activities.map(a=>a.id));
 const activities=[...program.activities.filter(a=>a.kind!=="workout"||!changes.removed.includes(a.id)),...changes.added.filter(a=>!ids.has(a.id)&&a.week<=program.weeks)];
 const frequency=Math.max(1,...Array.from({length:program.weeks},(_,i)=>activities.filter(a=>a.kind==="workout"&&a.week===i+1).length));
 return {...program,activities,sessionsPerWeek:frequency};
}
export function workoutChangesBetween(original:SharedProgram,modified:SharedProgram):WorkoutChanges {
 const originalIds=new Set(original.activities.map(a=>a.id)),modifiedIds=new Set(modified.activities.map(a=>a.id));
 const changedWeeks=original.nutritionDirection!==modified.nutritionDirection||JSON.stringify(original.trainingPhases)!==JSON.stringify(modified.trainingPhases)||original.weeks!==modified.weeks||modified.activities.some(a=>{const before=original.activities.find(b=>b.id===a.id);return before&&(before.week!==a.week||(a.kind!=="workout"&&JSON.stringify(before)!==JSON.stringify(a)));});
 return {...((modified.id.startsWith("custom-")||modified.preferredLocation==="flexible")&&modified.preferredLocation!==original.preferredLocation&&modified.preferredLocation?{location:modified.preferredLocation}:{}),...(changedWeeks?{weekLayout:{weeks:modified.weeks,activities:modified.activities,nutritionDirection:modified.nutritionDirection,trainingPhases:modified.trainingPhases}}:{}),removed:original.activities.filter(a=>a.kind==="workout"&&!modifiedIds.has(a.id)).map(a=>a.id),added:modified.activities.filter(a=>a.kind==="workout"&&!originalIds.has(a.id))};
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

/** Copy a week after the chosen position; append by default. Existing IDs retain edits. */
export function addProgramWeek(program:SharedProgram,sourceWeek:number,id:string,afterWeek=program.weeks):SharedProgram {
 if(program.weeks>=52||sourceWeek<1||sourceWeek>program.weeks)return program;
 const after=Math.max(1,Math.min(program.weeks,afterWeek)),week=after+1;
 const added=program.activities.filter(a=>a.week===sourceWeek).map((a,index)=>({...a,id:`user-workout-week-${id}-${index}`,week,exercises:a.exercises?.map(e=>({...e}))}));
 const activities=[...program.activities.map(a=>a.week>after?{...a,week:a.week+1}:a),...added].sort((a,b)=>a.week-b.week||a.day-b.day);
 const trainingPhases=program.trainingPhases?.map(phase=>phase.startWeek>after?{...phase,startWeek:phase.startWeek+1,endWeek:phase.endWeek+1}:phase.endWeek>=after?{...phase,endWeek:phase.endWeek+1}:phase);
 return {...program,weeks:program.weeks+1,activities,...(trainingPhases?{trainingPhases}:{})};
}
export function removeProgramWeek(program:SharedProgram,week:number):SharedProgram {
 if(program.weeks<=1||week<1||week>program.weeks)return program;
 const trainingPhases=program.trainingPhases?.flatMap(p=>{const startWeek=p.startWeek>week?p.startWeek-1:p.startWeek,endWeek=p.endWeek>=week?p.endWeek-1:p.endWeek;return endWeek>=startWeek?[{...p,startWeek,endWeek}]:[];});
 return {...program,weeks:program.weeks-1,activities:program.activities.filter(a=>a.week!==week).map(a=>a.week>week?{...a,week:a.week-1}:a),...(trainingPhases?{trainingPhases}:{})};
}
/** Add a training day to one week only, without altering recurring workout slots. */
export function addIndividualTrainingDay(program:SharedProgram,week:number,day:number,id:string,sourceId?:string):SharedProgram{
 if(!Number.isInteger(week)||week<1||week>program.weeks||!Number.isInteger(day)||day<1||day>7||program.activities.some(a=>a.kind==='workout'&&a.week===week&&a.day===day))return program;
 const source=program.activities.find(a=>a.id===sourceId&&a.kind==='workout');
 const activity:ProgramActivity=source?{...structuredClone(source),id:`user-workout-day-${id}`,week,day}:{id:`user-workout-day-${id}`,week,day,title:'Your added workout',kind:'workout',points:0,prescription:'Add your exercises',signal:{title:'Your workout',action:'Choose exercises',evidence:'Added by you'},exercises:[]};
 const activities=[...program.activities,activity].sort((a,b)=>a.week-b.week||a.day-b.day);
 return {...program,activities,sessionsPerWeek:Math.max(program.sessionsPerWeek,activities.filter(a=>a.kind==='workout'&&a.week===week).length)};
}
