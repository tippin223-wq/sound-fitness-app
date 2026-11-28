import type {SharedProgram} from "../programs/types";
import type {WeeklyWorkoutSlot} from "./weeklyWorkoutSchedule";
const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
/** Project the recurring weekly choices; this does not create calendar bookings. */
export function programScheduleLedger(program:SharedProgram,slots:WeeklyWorkoutSlot[],weekStart:string,now=new Date()) {
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(weekStart);
 const anchor=match?new Date(+match[1],+match[2]-1,+match[3],12):new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
 anchor.setDate(anchor.getDate()-((anchor.getDay()+6)%7));
 const first=program.activities.filter(a=>a.kind==="workout"&&a.week===1).sort((a,b)=>a.day-b.day);
 return Array.from({length:program.weeks},(_,index)=>slots.flatMap(slot=>{
  const position=first.findIndex(a=>a.id===slot.workoutId),day=days.indexOf(slot.day);
  const activity=program.activities.filter(a=>a.kind==="workout"&&a.week===index+1).sort((a,b)=>a.day-b.day)[position];
  if(position<0||day<0||!activity)return [];
  const date=new Date(anchor);date.setDate(anchor.getDate()+index*7+day);
  const iso=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  return [{...slot,date:iso,week:index+1,activityId:activity.id}];
 })).flat().sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
}
