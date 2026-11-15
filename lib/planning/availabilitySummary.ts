const days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export function availabilitySummary(values:string[]){
 const clock=(hour:number)=>`${hour%12 || 12}${hour<12?"AM":"PM"}`;
 return days.flatMap(day=>{const hours=[...new Set(values.flatMap(value=>{const match=value.match(new RegExp(`^${day} ([0-9]{1,2}):00 (AM|PM)$`));return match?[Number(match[1])%12+(match[2]==="PM"?12:0)]:[];}))].sort((a,b)=>a-b);if(!hours.length)return [];const ranges:string[]=[];let start=hours[0],end=start+1;for(const hour of hours.slice(1)){if(hour===end)end++;else{ranges.push(`${clock(start)}–${clock(end%24)}`);start=hour;end=hour+1;}}ranges.push(`${clock(start)}–${clock(end%24)}`);return [`${day.slice(0,3)} ${ranges.join(", ")}`];}).join(" · ");
}
