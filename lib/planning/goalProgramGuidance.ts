import type {GoalState} from "./goals";
import {profileTrainingIntensity} from "../programs/programPresentation";
/** Product planning heuristics, not a biological guarantee or clinical minimum. */
export function goalProgramGuidance(goal:Partial<GoalState>,profile:Record<string,unknown>){
 const directions=goal.planDirections || [];
 const start=new Date(`${goal.goalStartDate || ""}T12:00:00`),end=new Date(`${goal.goalDeadline || ""}T12:00:00`);
 const weeks=Number.isFinite(start.getTime())&&Number.isFinite(end.getTime())&&end>start?(end.getTime()-start.getTime())/604800000:null;
 const weight=Number(goal.currentWeight),muscle=directions.includes("Build Muscle")?Math.max(0,Number(goal.muscleGain)||0):0,fat=directions.includes("Lose Fat")?Math.max(0,Number(goal.fatLoss)||0):0;
 const muscleRate=weeks&&weight>0?muscle/weight/weeks*100:0,fatRate=weeks&&weight>0?fat/weight/weeks*100:0;
 const demand=Math.max(muscleRate>.125?2:muscleRate>.0625?1:0,fatRate>.75?2:fatRate>.25?1:0);
 const resistance=directions.some(value=>["Build Muscle","Strength","Lose Fat","Maintain","General Health","Performance"].includes(value));
 const sessions=resistance?(demand===2?4:demand===1?3:2):directions.includes("Conditioning")?3:2;
 const minutes=demand===2?60:demand===1?50:40;
 const preference=profileTrainingIntensity(profile);
 const experience=String(profile.experienceLevel || "").toLowerCase();
 const cap=/advanced/.test(experience)?8:/intermediate|experienced/.test(experience)?6:4;
 const regressions=profile.trainingRegressions as {areas?:string[];noAreasOfConcern?:boolean}|undefined;
 const concerns=Boolean(regressions?.areas?.length&&!regressions.noAreasOfConcern);
 const base=Math.min(cap,preference ?? 3),difficulty=Math.min(cap,base+(!concerns&&demand>0?1:0));
 return {weeks,muscle,fat,demand,sessions,minutes,weeklyMinutes:sessions*minutes,resistanceDays:resistance?2:0,aerobicMinutes:fat>0?150+demand*75:150,difficultyMin:Math.max(1,difficulty-1),difficultyMax:difficulty,concerns,preference,experienceKnown:Boolean(experience),muscleRate,fatRate};
}
