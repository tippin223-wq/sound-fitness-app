export function sessionClockSegments(time:string,minutes:number,pm:boolean){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(minutes)||minutes<=0)return [];
 const [hour,minute]=time.split(":").map(Number),start=hour*60+minute,end=start+Math.min(minutes,1440),base=pm?720:0;
 const segments:{start:number;minutes:number}[]=[];
 for(const offset of [0,1440]){const low=Math.max(start,base+offset),high=Math.min(end,base+offset+720);if(high>low)segments.push({start:low-base-offset,minutes:high-low});}
 return segments;
}

/** Merge adjacent available hours so their clock highlight has no internal breaks. */
export function continuousAvailabilitySegments(hours:number[]){
 const sorted=[...new Set(hours.filter(hour=>Number.isInteger(hour)&&hour>=0&&hour<24))].sort((a,b)=>a-b);
 const ranges:{start:number;minutes:number}[]=[];
 for(const hour of sorted){const last=ranges.at(-1);if(last&&last.start+last.minutes===hour*60)last.minutes+=60;else ranges.push({start:hour*60,minutes:60});}
 return ranges;
}
