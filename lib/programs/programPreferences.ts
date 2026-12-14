import {programDifficulty} from "./programPresentation";
export type ProgramPreferenceSummary={title:string;weeks?:number;difficulty?:number;category?:string;sessionsPerWeek?:number};
/** Two weeks of duration difference have the same ranking weight as one difficulty point. */
export function programPreferenceDistance(program:ProgramPreferenceSummary,weeks?:string,difficulty?:string,frequency?:string){
 const preferredWeeks=weeks&&!["any","all"].includes(weeks)?Number(weeks):0;
 const preferredDifficulty=difficulty&&!["any","all"].includes(difficulty)?Number(difficulty):0;
 const durationDistance=preferredWeeks>0?(Number.isFinite(program.weeks)&&program.weeks!>0?Math.abs(program.weeks!-Math.min(16,preferredWeeks))/2:1000):0;
 const targetFrequency=frequency&&!["any","all"].includes(frequency)?Number(frequency.replace("+","")):0;
 const frequencyDistance=targetFrequency>0?(Number.isFinite(program.sessionsPerWeek)?frequency?.endsWith("+")?Math.max(0,targetFrequency-program.sessionsPerWeek!):Math.abs(program.sessionsPerWeek!-targetFrequency):1000):0;
 return frequencyDistance+durationDistance+(preferredDifficulty>0?Math.abs(programDifficulty(program)-preferredDifficulty):0);
}
/** Editorial fit to timeline and experience, not a promise of physiological results. */
export function recommendProgramPreferences(programs:ProgramPreferenceSummary[],targetDays:number|undefined,experience:string|undefined,directions:string[]){
 const defaultWeeks=directions.includes("Build Muscle")?12:directions.includes("Strength")?8:directions.some(goal=>["Recovery","Mobility"].includes(goal))?4:6;
 const targetWeeks=targetDays!==undefined&&targetDays>0?Math.max(1,Math.min(16,targetDays/7)):defaultWeeks;
 const base=({Beginner:3,Returning:4,Intermediate:5,Advanced:7,"Competitive Athlete":8} as Record<string,number>)[experience||""]??4;
 const targetDifficulty=Math.min(8,base+(directions.some(goal=>["Strength","Performance"].includes(goal))?1:0));
 const candidates=programs.filter(p=>Number.isInteger(p.weeks)&&p.weeks!>=1&&p.weeks!<=16).slice().sort((a,b)=>Math.abs(a.weeks!-targetWeeks)-Math.abs(b.weeks!-targetWeeks)||Math.abs(programDifficulty(a)-targetDifficulty)-Math.abs(programDifficulty(b)-targetDifficulty)||a.title.localeCompare(b.title));
 return {weeks:candidates[0]?.weeks??Math.round(targetWeeks),difficulty:candidates[0]?Math.round(programDifficulty(candidates[0])):targetDifficulty};
}
