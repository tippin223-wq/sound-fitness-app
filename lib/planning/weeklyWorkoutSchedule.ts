import {resolveTrainingLocationAppearance,trainingLocationColors,type TrainingLocationAppearance} from "../trainingLocationAppearance";
import type {SharedProgram} from "../programs/types";
export const trainingWeekDays=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export type WeeklyWorkoutSlot={id?:string;day:string;workoutId:string;time:string;location:string;durationMinutes:number};
export function parseWeeklyWorkoutSchedule(value?:string):WeeklyWorkoutSlot[]{
 try {const rows=JSON.parse(value||"[]");if(!Array.isArray(rows))return [];const ids=new Set<string>();return rows.flatMap((slot:WeeklyWorkoutSlot,index:number)=>{if(!slot||!trainingWeekDays.includes(slot.day)||typeof slot.workoutId!=="string"||!slot.workoutId||typeof slot.location!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time)||!Number.isFinite(slot.durationMinutes)||slot.durationMinutes<5||slot.durationMinutes>150)return [];const id=typeof slot.id==="string"&&slot.id?slot.id:`legacy-${slot.workoutId}-${slot.day}-${slot.time}-${index}`;if(ids.has(id))return [];ids.add(id);return [{...slot,id}];});}catch{return [];}
}
/** Editing a booking may keep its workout, but cannot take another booking's letter. */
export function workoutAlreadyBooked(schedule:WeeklyWorkoutSlot[],workoutId:string,editingId?:string){
 return schedule.some(item=>item.workoutId===workoutId&&(!editingId||item.id!==editingId));
}
export function hasDuplicateWorkouts(schedule:WeeklyWorkoutSlot[]){
 return new Set(schedule.map(slot=>slot.workoutId)).size!==schedule.length;
}
export function assignWeeklyWorkout(schedule:WeeklyWorkoutSlot[],slot:WeeklyWorkoutSlot){
 const normalized=parseWeeklyWorkoutSchedule(JSON.stringify(schedule));
 if(workoutAlreadyBooked(normalized,slot.workoutId,slot.id))return normalized;
 const id=slot.id||`booking-${crypto.randomUUID()}`;
 return [...normalized.filter(item=>item.id!==id),{...slot,id}].sort((a,b)=>trainingWeekDays.indexOf(a.day)-trainingWeekDays.indexOf(b.day)||a.time.localeCompare(b.time));
}
export function trainingAvailability(profile:Record<string,unknown>,day:string,location?:string):number[]{
 const hours=profile.trainingLocationAvailability;if(!hours||typeof hours!=="object")return [];
 const selected=[...(Array.isArray(profile.trainingLocations)?profile.trainingLocations:[]),...(Array.isArray(profile.additionalTrainingLocations)?profile.additionalTrainingLocations.map((item:{id:string})=>item?.id):[])].filter(key=>typeof key==="string");
 return [...new Set(Object.entries(hours).flatMap(([key,values])=>{if(location&&key!==location||selected.length&&!selected.includes(key)||!Array.isArray(values))return [];return values.flatMap(value=>{if(typeof value!=="string")return [];const match=value.match(/^([A-Za-z]+) (\d{1,2}):00 (AM|PM)$/);if(!match||match[1]!==day||Number(match[2])<1||Number(match[2])>12)return [];return [Number(match[2])%12+(match[3]==="PM"?12:0)];});}))].sort((a,b)=>a-b);
}
export function withinTrainingHours(hours:number[],time:string,duration:number){
 const [hour,minute]=time.split(":").map(Number);
 for(let offset=0;offset<minute+duration;offset+=60){
  if(!hours.includes(hour+offset/60))return false;
 }
 return true;
}

// Prefer a full window, then the earliest free start. Saved order breaks ties.
export function recommendTrainingSlot(profile:Record<string,unknown>,day:string,duration:number,bookings:WeeklyWorkoutSlot[],locations:{id:string}[]){
 const busy=bookings.filter(slot=>slot.day===day).map(slot=>{
  const [hour,minute]=slot.time.split(":").map(Number);
  const start=hour*60+minute;
  return {start,end:start+slot.durationMinutes};
 });
 const options=locations.flatMap(({id})=>{
  if(!id)return [];
  const hours=trainingAvailability(profile,day,id);
  return hours.flatMap(hour=>{
   const start=hour*60;
   if(start+duration>1440||busy.some(slot=>start<slot.end&&start+duration>slot.start))return [];
   const time=String(hour).padStart(2,"0")+":00";
   return [{location:id,time,start,fits:withinTrainingHours(hours,time,duration)}];
  });
 });
 const best=options.sort((a,b)=>Number(b.fits)-Number(a.fits)||a.start-b.start)[0];
 return best?{location:best.location,time:best.time}:undefined;
}

export function weeklyWorkoutScheduleReady(schedule:WeeklyWorkoutSlot[],program:SharedProgram|null){
 if(!program)return false;const workouts=program.activities.filter(a=>a.kind==="workout"&&a.week===1);
 return workouts.length>0&&schedule.length===workouts.length&&!hasDuplicateWorkouts(schedule)&&workouts.every(a=>schedule.some(slot=>slot.workoutId===a.id))&&schedule.every(s=>{const [h,m]=s.time.split(":").map(Number);return h*60+m+s.durationMinutes<=1440;});
}

// Empty location is the existing saved value for a booking without a venue.
export const anywhereLocation = {id:"", name:"Anywhere", color:"#67e8f9", icon:"globe"} as const;
export function scheduleLocations(profile:Record<string,unknown>){
 return [...trainingLocationLegend(profile).filter(item=>item.id),anywhereLocation];
}

export function trainingLocationLegend(profile:Record<string,unknown>){
 const extra=Array.isArray(profile.additionalTrainingLocations)?profile.additionalTrainingLocations as Array<{id:string;type?:string;name?:string}>:[];
 const selected=[...(Array.isArray(profile.trainingLocations)?profile.trainingLocations:[]),...extra.map(item=>item.id)].filter((id):id is string=>typeof id==="string");
 const hours=profile.trainingLocationAvailability&&typeof profile.trainingLocationAvailability==="object"?Object.keys(profile.trainingLocationAvailability):[];
 const ids=[...new Set(selected.length?selected:hours)];
 const names=(profile.trainingLocationNames||{}) as Record<string,string>,appearances=(profile.trainingLocationAppearance||{}) as Record<string,TrainingLocationAppearance>;
 const used=new Set<string>();
 return ids.map((id,index)=>{const additional=extra.find(item=>item.id===id),appearance=resolveTrainingLocationAppearance(appearances[id],additional?.type||id);let color=appearance.color;if(!appearances[id]?.color&&used.has(color))color=trainingLocationColors.find(item=>!used.has(item.color))?.color||trainingLocationColors[index%trainingLocationColors.length].color;used.add(color);const locationType=additional?.type||id,commercial=/gym|commercial/i.test(locationType)&&!/apt|apartment/i.test(locationType);return {id,name:names[id]||additional?.name||id,color,icon:commercial&&appearance.icon==="home"?"building":appearance.icon||(/home/i.test(additional?.type||id)?"home":/outdoor/i.test(additional?.type||id)?"trees":/sport|club/i.test(additional?.type||id)?"trophy":"building")};});
}

/** No default remains once every workout is scheduled. */
export function nextWorkoutToSchedule<T extends {id:string}>(workouts:T[],schedule:WeeklyWorkoutSlot[]):T|undefined {
 const booked=new Set(schedule.map(slot=>slot.workoutId));
 return workouts.find(workout=>!booked.has(workout.id));
}
