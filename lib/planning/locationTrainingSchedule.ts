export type LocationTrainingSlot={day:string;time:string;location:string;kind?:string;durationMinutes?:number};
const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export function recommendLocationSchedule(profile:Record<string,unknown>,sessions:number,minutes:number):LocationTrainingSlot[]{
 const hours=profile.trainingLocationAvailability;
 if(!hours||typeof hours!=="object"||!Number.isFinite(minutes)||minutes<=0)return [];
 const keys=[...(Array.isArray(profile.trainingLocations)?profile.trainingLocations:[]),...(Array.isArray(profile.additionalTrainingLocations)?profile.additionalTrainingLocations.map(item=>(item as {id:string}).id):[])].filter((key):key is string=>typeof key==="string");
 const candidates:LocationTrainingSlot[]=[];
 for(const day of days)for(const location of keys){
  const values=(hours as Record<string,unknown>)[location];if(!Array.isArray(values))continue;
  const available=new Set(values.flatMap(value=>{if(typeof value!=="string")return [];const match=value.match(new RegExp(`^${day} ([0-9]{1,2}):00 (AM|PM)$`));if(!match)return [];const hour=Number(match[1]);if(hour<1||hour>12)return [];return [hour%12+(match[2]==="PM"?12:0)];}));
  const starts=[...available].sort((a,b)=>a-b);
  const start=starts.find(hour=>hour*60+minutes<=1440&&Array.from({length:Math.ceil(minutes/60)},(_,offset)=>hour+offset).every(value=>available.has(value)));
  if(start!==undefined){candidates.push({day,time:`${String(start).padStart(2,"0")}:00`,location});break;}
 }
 const result:LocationTrainingSlot[]=[];
 // Spread sessions across available days rather than simply taking consecutive days.
 while(result.length<Math.min(Math.max(0,Math.floor(sessions)),candidates.length)){
  const next=candidates.filter(slot=>!result.includes(slot)).sort((a,b)=>{const distance=(slot:LocationTrainingSlot)=>result.length?Math.min(...result.map(chosen=>{const diff=Math.abs(days.indexOf(slot.day)-days.indexOf(chosen.day));return Math.min(diff,7-diff);})):0;return distance(b)-distance(a)||days.indexOf(a.day)-days.indexOf(b.day);})[0];result.push(next);
 }
 return result.sort((a,b)=>days.indexOf(a.day)-days.indexOf(b.day));
}
export function parseLocationSchedule(value?:string):LocationTrainingSlot[]{try{const parsed=JSON.parse(value||"[]");return Array.isArray(parsed)?parsed.filter(slot=>slot&&days.includes(slot.day)&&typeof slot.location==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time)):[];}catch{return [];}}
