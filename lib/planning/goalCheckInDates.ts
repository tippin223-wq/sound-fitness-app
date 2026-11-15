/** Schedule regular reviews plus one final check-in on the target date. */
export function goalCheckInDates(start: string, end: string, frequency: string): string[] {
  const parse = (value:string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T12:00:00Z`).toISOString().slice(0,10) === value ? new Date(`${value}T12:00:00Z`) : null;
  let first: Date | null, last: Date | null;
  try {first=parse(start);last=parse(end);} catch {return [];}
  if (!first || !last || last < first || !["weekly","fortnightly","monthly"].includes(frequency)) return [];
  const dates:string[]=[];
  for(let index=1;index<=366;index++) {
    let next:Date;
    if(frequency === "monthly") {
      next=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+index+1,0,12));
      next.setUTCDate(Math.min(first.getUTCDate(),next.getUTCDate()));
    } else {next=new Date(first);next.setUTCDate(first.getUTCDate()+index*(frequency === "weekly"?7:14));}
    if(next>=last) break;
    dates.push(next.toISOString().slice(0,10));
  }
  dates.push(end);
  return dates;
}
