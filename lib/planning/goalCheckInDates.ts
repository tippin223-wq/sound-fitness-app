export type GoalCheckInFrequency="weekly"|"fortnightly"|"monthly"|"twoMonths";
function parseDate(value:string):Date|null {
 try{return /^\d{4}-\d{2}-\d{2}$/.test(value)&&new Date(`${value}T12:00:00Z`).toISOString().slice(0,10)===value?new Date(`${value}T12:00:00Z`):null;}catch{return null;}
}
function calendarMonthAfter(first:Date,months:number):Date {
 const date=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+months+1,0,12));date.setUTCDate(Math.min(first.getUTCDate(),date.getUTCDate()));return date;
}
export function allowsTwoMonthCheckIns(start:string,end:string):boolean {
 const first=parseDate(start),last=parseDate(end);return Boolean(first&&last&&last>=calendarMonthAfter(first,4));
}
export function goalCheckInOptions(start:string,end:string):{value:GoalCheckInFrequency;label:string}[]{
 const first=parseDate(start),last=parseDate(end);
 return [{value:"weekly",label:"Every week"},{value:"fortnightly",label:"Every two weeks"},...(!first||!last||last>=calendarMonthAfter(first,1)?[{value:"monthly" as const,label:"Every month"}]:[]),...(allowsTwoMonthCheckIns(start,end)?[{value:"twoMonths" as const,label:"Every two months"}]:[])] as {value:GoalCheckInFrequency;label:string}[];
}
/** Schedule regular reviews plus one final check-in on the target date. */
export function goalCheckInDates(start: string, end: string, frequency: string): string[] {
  const parse = (value:string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T12:00:00Z`).toISOString().slice(0,10) === value ? new Date(`${value}T12:00:00Z`) : null;
  let first: Date | null, last: Date | null;
  try {first=parse(start);last=parse(end);} catch {return [];}
  if (!first || !last || last < first || !["weekly","fortnightly","monthly","twoMonths"].includes(frequency)) return [];
  if(frequency==="twoMonths"&&!allowsTwoMonthCheckIns(start,end))return [];
  const dates:string[]=[];
  for(let index=1;index<=366;index++) {
    let next:Date;
    if(frequency === "monthly"||frequency === "twoMonths") {
      next=calendarMonthAfter(first,index*(frequency==="twoMonths"?2:1));
    } else {next=new Date(first);next.setUTCDate(first.getUTCDate()+index*(frequency === "weekly"?7:14));}
    if(next>=last) break;
    dates.push(next.toISOString().slice(0,10));
  }
  dates.push(end);
  return dates;
}
