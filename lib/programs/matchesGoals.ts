/** Explicit catalog categories take precedence over descriptive goal text. */
export function programMatchesGoals(program:{title:string;category?:string;goal?:string},directions:string[]){
 if(!directions.length)return true;
 const normalize=(value:string)=>value.toLowerCase().replace(/[^a-z]/g,"");
 const aliases:Record<string,string>={hypertrophy:"buildmuscle",cardio:"conditioning",fatloss:"losefat",maintenance:"maintain",generalspecialty:"specialty"};
 const canonical=(value:string)=>aliases[normalize(value)] || normalize(value);
 const known=new Set(["buildmuscle","strength","conditioning","losefat","nutrition","mobility","recovery","performance","generalhealth","maintain","sports","specialty","prenatal","postnatal","prenatalpostnatal","olderadults","adaptivetraining"]);
 let category=canonical(program.category || "");
 // The original PR catalog mixed lifting and running records.
 if(category==="pr")category=/5k|running/i.test(program.title)?"performance":"strength";
 if(known.has(category))return directions.some(direction=>canonical(direction)===category||(canonical(direction)==="prenatalpostnatal"&&["prenatal","postnatal"].includes(category)));
 const text=`${program.title} ${program.goal || ""}`.toLowerCase();
 const terms:Record<string,string[]>={Sports:["sport","athletic","agility","speed"],Specialty:["specialty","specialist","adaptive","balance"],Nutrition:["nutrition","meal","diet","food","fuel"],"Build Muscle":["muscle","hypertrophy","bodybuilding"],Strength:["strength","lifting","powerlifting"],Conditioning:["conditioning","endurance","cardio","aerobic"],"Lose Fat":["fat loss","lose fat","weight loss"],Mobility:["mobility","flexibility"],Recovery:["recovery"],Performance:["performance","athletic","power"],"General Health":["general health","general fitness"],Maintain:["maintenance","maintain"]};
 return directions.some(direction=>(terms[direction] || [direction.toLowerCase()]).some(term=>text.includes(term)));
}

export function programMatchesTimeline(weeks:number,targetDays?:number){return targetDays === undefined || Number.isFinite(weeks) && weeks>0 && Math.abs(weeks*7-targetDays)<=14;}

export function programTimelineDistance(weeks:number,targetDays?:number){return targetDays === undefined?0:Number.isFinite(weeks)&&weeks>0?Math.abs(weeks*7-targetDays):Number.POSITIVE_INFINITY;}
