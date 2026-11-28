export type ScheduleEvent={id:string;date:string;time:string;title:string;durationMinutes?:number;workout?:boolean};
export function scheduleWarnings(row:ScheduleEvent,others:ScheduleEvent[]) {
 const toMinutes=(time:string)=>{const match=/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(time);if(!match)return null;let h=+match[1];if(match[3])h=h%12+(match[3].toUpperCase()==="PM"?12:0);return h>=0&&h<24&&+match[2]<60?h*60 + +match[2]:null;};
 const start=toMinutes(row.time);if(start===null)return [];
 const end=start+(row.durationMinutes||45);
 return others.flatMap(other=>{if(other.id===row.id||other.date!==row.date)return [];const otherStart=toMinutes(other.time);if(otherStart===null)return [];const otherEnd=otherStart+(other.durationMinutes||45),estimated=!other.durationMinutes?" (duration estimated at 45 min)":"";
 if(start<otherEnd&&otherStart<end)return [`Overlaps ${other.title} at ${other.time}${estimated}.`];
 const gap=start>=otherEnd?start-otherEnd:otherStart-end;
 if(row.workout&&other.workout&&gap<120)return [`Only ${gap} min of rest between this workout and ${other.title} at ${other.time}${estimated}. Allow two hours between workouts when possible.`];
 return [];
 });
}
