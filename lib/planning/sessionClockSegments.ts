export function sessionClockSegments(time:string,minutes:number,pm:boolean){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(minutes)||minutes<=0)return [];
 const [hour,minute]=time.split(":").map(Number),start=hour*60+minute,end=start+Math.min(minutes,1440),base=pm?720:0;
 const segments:{start:number;minutes:number}[]=[];
 for(const offset of [0,1440]){const low=Math.max(start,base+offset),high=Math.min(end,base+offset+720);if(high>low)segments.push({start:low-base-offset,minutes:high-low});}
 return segments;
}
