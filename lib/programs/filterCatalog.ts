import {programMatchesTimeline,programTimelineDistance} from "./matchesGoals";

export type CatalogFilters={duration:string;frequency:string;status:string;search:string;sort:string};
type Summary={title:string;weeks:number;sessionsPerWeek?:number;status:string};
export function filterCatalog<T extends Summary>(programs:T[],filters:CatalogFilters,targetDays?:number):T[]{
 const query=filters.search.trim().toLowerCase();
 return programs.filter(program=>{
  const weeks=Number(program.weeks),sessions=program.sessionsPerWeek;
  const duration=filters.duration;
  if(duration==="goal"&&(targetDays===undefined||!programMatchesTimeline(weeks,targetDays)))return false;
  if(duration==="short"&&!(weeks>0&&weeks<=4))return false;
  if(duration==="medium"&&!(weeks>4&&weeks<=8))return false;
  if(duration==="long"&&!(weeks>8&&weeks<=12))return false;
  if(duration==="extended"&&!(weeks>12))return false;
  if(filters.frequency!=="all"&&(sessions===undefined||!Number.isFinite(sessions)||(filters.frequency==="4+"?sessions<4:sessions!==Number(filters.frequency))))return false;
  return (filters.status==="all"||program.status===filters.status)&&(!query||program.title.toLowerCase().includes(query));
 }).sort((a,b)=>{
  const duration=(value:number)=>Number.isFinite(Number(value))&&Number(value)>0?Number(value):Infinity;
  let comparison=0;
  if(filters.sort==="closest")comparison=programTimelineDistance(Number(a.weeks),targetDays)-programTimelineDistance(Number(b.weeks),targetDays);
  if(filters.sort==="shortest")comparison=duration(a.weeks)-duration(b.weeks);
  if(filters.sort==="longest")comparison=duration(b.weeks)-duration(a.weeks);
  if(filters.sort==="fewest")comparison=(a.sessionsPerWeek??Infinity)-(b.sessionsPerWeek??Infinity);
  return comparison||a.title.localeCompare(b.title);
 });
}
