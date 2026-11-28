import {programPreferenceDistance} from "./programPreferences";
import {programIntensity} from "./programPresentation";
import {programMatchesTimeline,programTimelineDistance} from "./matchesGoals";

export type CatalogFilters={duration:string;frequency:string;search:string;sort:string;weeks?:string;difficulty?:string};
type Summary={title:string;weeks:number;sessionsPerWeek?:number;status:string;difficulty?:number;intensity?:number;bodyFocus?:string[]};
export function filterCatalog<T extends Summary>(programs:T[],filters:CatalogFilters,targetDays?:number,preferredIntensity?:number|null,priorityAreas:string[]=[],preferredWeeklySessions?:number):T[]{
 const query=filters.search.trim().toLowerCase();
 return programs.filter(program=>{
  const weeks=Number(program.weeks),sessions=program.sessionsPerWeek;
  const duration=filters.duration;
  if(duration==="goal"&&(targetDays===undefined||!programMatchesTimeline(weeks,targetDays)))return false;
  if(duration==="short"&&!(weeks>0&&weeks<=4))return false;
  if(duration==="medium"&&!(weeks>4&&weeks<=8))return false;
  if(duration==="long"&&!(weeks>8&&weeks<=12))return false;
  if(duration==="extended"&&!(weeks>12))return false;
  return (!query||program.title.toLowerCase().includes(query));
 }).sort((a,b)=>{
  const duration=(value:number)=>Number.isFinite(Number(value))&&Number(value)>0?Number(value):Infinity;
  let comparison=0;
  if(filters.sort==="preferences"){
   const preference=programPreferenceDistance(a,filters.weeks,filters.difficulty,filters.frequency)-programPreferenceDistance(b,filters.weeks,filters.difficulty,filters.frequency);
   if(preference)return preference;
  }
  if(filters.sort==="recommended"||filters.sort==="preferences"){
   const normalize=(value:string)=>value.toLowerCase().replace(/left|right|bilateral|both/g,"").replace(/[^a-z]/g,"");
   const aliases:Record<string,string>={glute:"glutes",buttocks:"glutes",biceps:"arms",triceps:"arms",upperarms:"arms",abdominals:"core",abs:"core",quadriceps:"legs",quads:"legs",hamstrings:"legs",calves:"legs",pectorals:"chest",deltoids:"shoulders",lats:"back"};
   const canonical=(value:string)=>aliases[normalize(value)] || normalize(value);
   const priorities=[...new Set(priorityAreas.map(canonical))];
   const focusScore=(program:T)=>priorities.reduce((score,area)=>{
    const focus=(program.bodyFocus || []).map(canonical),title=normalize(program.title);
    const direct=focus.includes(area)||title.includes(area)||area==="glutes"&&/glute/.test(title);
    const regional=["glutes","legs"].includes(area)&&focus.includes("lowerbody")||["chest","back","shoulders","arms"].includes(area)&&focus.includes("upperbody");
    return score+(direct?3:regional?1:0);
   },0);
   const focus=focusScore(b)-focusScore(a);

   const distance=(program:T)=>{const intensity=programIntensity(program);return preferredIntensity==null?0:intensity==null?Infinity:Math.abs(intensity-preferredIntensity);};
   const match=distance(a)-distance(b);
   const frequencyDistance=(program:T)=>preferredWeeklySessions===undefined?0:program.sessionsPerWeek===undefined?Infinity:Math.abs(program.sessionsPerWeek-preferredWeeklySessions);
   const frequency=frequencyDistance(a)-frequencyDistance(b);
   comparison=focus||(Number.isNaN(match)?0:match)||(Number.isNaN(frequency)?0:frequency)||programTimelineDistance(Number(a.weeks),targetDays)-programTimelineDistance(Number(b.weeks),targetDays);
  }
  if(filters.sort==="closest")comparison=programTimelineDistance(Number(a.weeks),targetDays)-programTimelineDistance(Number(b.weeks),targetDays);
  if(filters.sort==="shortest")comparison=duration(a.weeks)-duration(b.weeks);
  if(filters.sort==="longest")comparison=duration(b.weeks)-duration(a.weeks);
  if(filters.sort==="fewest")comparison=(a.sessionsPerWeek??Infinity)-(b.sessionsPerWeek??Infinity);
  return comparison||a.title.localeCompare(b.title);
 });
}
