type ProgramSummary={title:string;category?:string;sessionsPerWeek?:number;difficulty?:number};
const article=(name:string)=>`/news/articles/editorial-2026-11-07-${name}.jpg`;
/** Select by program activity first, rather than assigning one photo to a whole category. */
export function programPhoto(program:ProgramSummary){
 const title=program.title.toLowerCase(),category=(program.category || "").toLowerCase();
 if(/off-bike|dryland/.test(title))return {src:article("sports-strength-support"),alt:"Athlete carrying weight plates in a gym"};
 if(/rowing/.test(title))return {src:"/programs/rowing-machines.jpg",alt:"Athletes training on indoor rowing machines"};
 if(/swim|pool/.test(title))return {src:"/news/swimming.jpg",alt:"Swimming training in a pool"};
 if(/bike|cycling/.test(title))return {src:"/news/cycling.jpg",alt:"Bicycle for cycling training"};
 if(/hiking|hike|trail/.test(title))return {src:article("community-group"),alt:"Hiker overlooking a mountain landscape"};
 if(/walk.*jog|run|5k/.test(title))return {src:article("community-restart"),alt:"Two people running outdoors"};
 if(/walk|movement break|sit less|lunch-break/.test(title))return {src:article("community-walking-friend"),alt:"Friends walking on a tree-lined path"};
 if(/tennis|pickleball|racquet/.test(title))return {src:"/news/tennis.jpg",alt:"Tennis racket and ball on a court"};
 if(/basketball/.test(title))return {src:"/news/sports-court.jpg",alt:"Basketball court"};
 if(/band/.test(title))return {src:article("training-bands"),alt:"Woman exercising with a resistance band"};
 if(/dumbbell/.test(title))return {src:article("training-progression"),alt:"Hand holding a dumbbell in a gym"};
 if(/barbell|squat|three-lift|paused lift/.test(title))return {src:article("training-strength-days"),alt:"Athlete performing a barbell squat"};
 if(/mobility|range|thoracic rotation|hip rotation|reach|ankle|desk-break|mat|wind-down|breathing/.test(title)||category==="mobility"||category==="recovery")return {src:article("training-movement-break"),alt:"Woman doing a gentle stretch beside a desk"};
 if(/bodyweight|hotel|home movement/.test(title))return {src:article("training-whole-body"),alt:"Athlete performing a bodyweight exercise"};
 if(/elliptical|indoor cardio/.test(title))return {src:"/onboarding-equipment-cardio.jpg",alt:"Cardio machines including ellipticals and treadmills"};
 if(category==="cardio"||category==="conditioning")return {src:article("training-aerobic-mix"),alt:"Participants in an aerobics class"};
 return {src:"/news/strength-training.jpg",alt:"Resistance training in a gym"};
}
/** An editorial demand estimate, not a personalized or clinically validated score. */
export function programDifficulty(program:ProgramSummary){
 if(Number.isFinite(program.difficulty)&&program.difficulty!>=1&&program.difficulty!<=10)return Math.round(program.difficulty!);
 const category=(program.category || "").toLowerCase(),title=program.title.toLowerCase();
 let score=category==="recovery"?2:category==="mobility"?3:/hypertrophy|build muscle/.test(category)?5:/strength|performance|sports|^pr$/.test(category)?6:4;
 if(/interval|power|acceleration|pr preparation/.test(title))score+=1;
 if(/beginner|foundations|foundation|starter|gentle|easy|orientation/.test(title))score-=1;
 if((program.sessionsPerWeek || 0)>=4)score+=1;
 if(program.sessionsPerWeek===2)score-=1;
 return Math.max(1,Math.min(10,score));
}
export function programTimelineNote(weeks:number,targetDays?:number){
 if(targetDays===undefined)return "";
 const difference=weeks*7-targetDays;
 if(difference===0)return "Matches your goal timeline";
 const amount=Math.abs(difference),units=amount%7===0?amount/7:amount,unit=amount%7===0?"week":"day";
 return `${units} ${unit}${units===1?"":"s"} ${difference>0?"longer":"shorter"} than your goal`;
}
