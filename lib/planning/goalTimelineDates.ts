import {localDate} from "./dates";
export function timelineDateAfter(start:string,days:number){const date=new Date(`${start}T12:00:00`);date.setDate(date.getDate()+days);return localDate(date);}
/** Complete calendar weeks, including selectable adjacent-month days. */
export function timelineMonthDays(month:Date){
 const first=new Date(month.getFullYear(),month.getMonth(),1);
 const count=Math.ceil((first.getDay()+new Date(month.getFullYear(),month.getMonth()+1,0).getDate())/7)*7;
 return Array.from({length:count},(_,index)=>new Date(month.getFullYear(),month.getMonth(),1-first.getDay()+index));
}
export function timelineMonthAfter(start:string,months:number){const date=new Date(`${start}T12:00:00`),day=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+months);date.setDate(Math.min(day,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()));return localDate(date);}
