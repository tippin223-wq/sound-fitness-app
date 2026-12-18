import {nutritionDifficulty} from '../nutrition/nutritionDifficulty';
import nutritionCovers from './nutritionProgramCovers.json';
type ProgramSummary={nutritionDifficultyScore?:number;dietaryPreferences?:string[];title:string;category?:string;sessionsPerWeek?:number;difficulty?:number;intensity?:number};
const isModality=(program:ProgramSummary)=>["Foam Rolling","Cold Therapy","Compression","Leg Elevation"].includes(program.category||"");
const article=(name:string)=>`/news/articles/editorial-2026-11-07-${name}.jpg`;
/** Select by program activity first, rather than assigning one photo to a whole category. */
export function programPhoto(program:ProgramSummary){
 const title=program.title.toLowerCase(),category=(program.category || "").toLowerCase();
 if(["nutrition","fat loss","sustainable eating","muscle gain"].includes(category)){const cover=(nutritionCovers as Record<string,{src:string;alt:string;plant:{src:string;alt:string}}>)[program.title]||(nutritionCovers as Record<string,{src:string;alt:string;plant:{src:string;alt:string}}>)[program.title==='Everyday Nutrition'?'Nutrition Maintenance':program.title.replace(/ Kitchen$/, ' Sustainable Eating')];const diets=program.dietaryPreferences?.map(value=>value.toLowerCase())||[];return cover?(!diets.includes('omnivore')&&diets.some(value=>['vegan','vegetarian','pescatarian','dairy-free','halal','kosher'].includes(value))?cover.plant:cover):{src:"/images/meals/chickpea-cucumber-quinoa-bowl.webp",alt:"Chickpea cucumber quinoa bowl — illustrative meal planning example"};}
 if(isModality(program))return {src:article("recovery-wind-down"),alt:"Recovery routine"};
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
 if(/barbell|squat|three-lift|paused lift|powerlifting/.test(title))return {src:article("training-strength-days"),alt:"Athlete performing a barbell squat"};
 if(/mobility|range|thoracic rotation|hip rotation|reach|ankle|desk-break|mat|wind-down|breathing/.test(title)||category==="mobility"||category==="flexibility"||category==="recovery")return {src:article("training-movement-break"),alt:"Woman doing a gentle stretch beside a desk"};
 if(/bodyweight|hotel|home movement/.test(title))return {src:article("training-whole-body"),alt:"Athlete performing a bodyweight exercise"};
 if(/elliptical|indoor cardio/.test(title))return {src:"/onboarding-equipment-cardio.jpg",alt:"Cardio machines including ellipticals and treadmills"};
 if(category==="cardio"||category==="conditioning")return {src:article("training-aerobic-mix"),alt:"Participants in an aerobics class"};
 return {src:"/news/strength-training.jpg",alt:"Resistance training in a gym"};
}
/** Per-program editorial ratings: [technical/overall difficulty, intended effort]. Not a fitness assessment. */
export const programRatings:Record<string,readonly [number,number]>={
  "Strength Foundations": [
    3,
    3
  ],
  "Balanced Strength": [
    5,
    5
  ],
  "Muscle Building": [
    6,
    6
  ],
  "Strength Maintenance": [
    4,
    4
  ],
  "Barbell Foundations": [
    4,
    4
  ],
  "Strength PR Preparation": [
    8,
    7
  ],
  "Rep PR Builder": [
    6,
    6
  ],
  "Estimated Strength Progress": [
    7,
    6
  ],
  "Cardio Foundations": [
    2,
    2
  ],
  "Aerobic Base": [
    4,
    4
  ],
  "Run / Walk 5K": [
    4,
    4
  ],
  "Running Endurance": [
    6,
    6
  ],
  "Interval Conditioning": [
    7,
    7
  ],
  "5K Performance": [
    7,
    7
  ],
  "Mobility Foundations": [
    2,
    2
  ],
  "Recovery Rhythm": [
    1,
    1
  ],
  "Nutrition Maintenance": [
    2,
    2
  ],
  "Nutrition for Fat Loss": [
    4,
    4
  ],
  "Nutrition for Muscle Gain": [
    4,
    4
  ],
  "Training Fuel": [
    3,
    3
  ],
  "Dumbbell Full-Body Growth": [
    4,
    5
  ],
  "Upper / Lower Hypertrophy": [
    6,
    6
  ],
  "Glute Building Foundations": [
    4,
    5
  ],
  "Back & Shoulder Development": [
    5,
    5
  ],
  "Chest-Focused Muscle Building": [
    5,
    5
  ],
  "Leg Hypertrophy Fundamentals": [
    6,
    7
  ],
  "Home Band Muscle Builder": [
    3,
    4
  ],
  "Machine-Based Muscle Building": [
    4,
    5
  ],
  "Arms & Upper-Body Balance": [
    5,
    5
  ],
  "Three-Day Full-Body Hypertrophy": [
    6,
    6
  ],
  "Two-Day Beginner Strength": [
    3,
    3
  ],
  "Squat Technique to Strength": [
    5,
    5
  ],
  "Bench Press Foundations": [
    4,
    4
  ],
  "Deadlift Skill Builder": [
    5,
    5
  ],
  "Dumbbell Strength Progression": [
    4,
    4
  ],
  "Barbell Upper / Lower Strength": [
    6,
    6
  ],
  "Pull-Up Strength Foundation": [
    5,
    5
  ],
  "Kettlebell Strength Basics": [
    5,
    5
  ],
  "Paused Lift Strength": [
    6,
    6
  ],
  "Three-Lift Submaximal Progress": [
    7,
    7
  ],
  "Brisk Walking Base": [
    2,
    2
  ],
  "Stationary Bike Aerobic Base": [
    3,
    3
  ],
  "Rowing Technique & Endurance": [
    4,
    3
  ],
  "Elliptical Conditioning": [
    3,
    4
  ],
  "Walk / Jog Starter": [
    3,
    3
  ],
  "Swimming Aerobic Base": [
    4,
    4
  ],
  "Low-Impact Cardio Mix": [
    3,
    3
  ],
  "Bike Interval Introduction": [
    6,
    6
  ],
  "Hiking Endurance Base": [
    5,
    5
  ],
  "Indoor Cardio Rotation": [
    4,
    4
  ],
  "Walking & Strength Start": [
    3,
    3
  ],
  "Dumbbell Training for Fat Loss": [
    4,
    5
  ],
  "Low-Impact Activity Builder": [
    2,
    2
  ],
  "Full-Body Resistance & Walks": [
    5,
    5
  ],
  "Home Movement Consistency": [
    2,
    2
  ],
  "Bike & Resistance Routine": [
    5,
    5
  ],
  "Lunch-Break Activity Plan": [
    2,
    3
  ],
  "Beginner Gym Fat-Loss Routine": [
    4,
    4
  ],
  "Weekend Walking Plus Strength": [
    4,
    4
  ],
  "Sustainable Activity Progression": [
    5,
    5
  ],
  "Balanced Plate Foundations": [
    2,
    2
  ],
  "Protein at Regular Meals": [
    2,
    2
  ],
  "Plant-Forward Meal Practice": [
    3,
    3
  ],
  "Training-Day Fuel Routine": [
    3,
    3
  ],
  "Meal Preparation Basics": [
    3,
    3
  ],
  "Fibre-Rich Food Habits": [
    2,
    2
  ],
  "Hydration Habit Foundations": [
    1,
    1
  ],
  "Budget-Friendly Balanced Meals": [
    2,
    2
  ],
  "Regular Meals for Busy Weeks": [
    2,
    2
  ],
  "Nutrition Maintenance Review": [
    3,
    3
  ],
  "Hip Mobility Foundations": [
    2,
    2
  ],
  "Shoulder Range Practice": [
    2,
    2
  ],
  "Ankle Mobility Routine": [
    2,
    2
  ],
  "Thoracic Rotation Practice": [
    3,
    2
  ],
  "Desk-Break Mobility": [
    1,
    1
  ],
  "Full-Body Active Range": [
    3,
    3
  ],
  "Squat Mobility Preparation": [
    3,
    3
  ],
  "Overhead Reach Mobility": [
    2,
    2
  ],
  "Runner Mobility Basics": [
    3,
    3
  ],
  "Gentle Mat Mobility": [
    1,
    1
  ],
  "Easy Walk Recovery Rhythm": [
    1,
    1
  ],
  "Between-Session Mobility": [
    2,
    2
  ],
  "Training Deload Week": [
    2,
    1
  ],
  "Post-Travel Movement Reset": [
    1,
    1
  ],
  "Rest-Day Movement Habit": [
    1,
    1
  ],
  "Breathing & Gentle Movement": [
    1,
    1
  ],
  "Evening Wind-Down Movement": [
    1,
    1
  ],
  "High-Fatigue Training Reset": [
    2,
    2
  ],
  "Return-to-Routine Bridge": [
    2,
    2
  ],
  "Active Recovery Variety": [
    2,
    2
  ],
  "Running Pace Consistency": [
    5,
    5
  ],
  "Cycling Pace Builder": [
    5,
    5
  ],
  "Rowing Pacing Practice": [
    5,
    5
  ],
  "Landing Mechanics Foundation": [
    4,
    4
  ],
  "Change-of-Direction Basics": [
    6,
    6
  ],
  "Acceleration Technique Basics": [
    6,
    6
  ],
  "Repeat-Effort Bike Capacity": [
    7,
    7
  ],
  "Loaded Carry Capacity": [
    6,
    7
  ],
  "Single-Leg Control": [
    4,
    3
  ],
  "Controlled Power Introduction": [
    6,
    5
  ],
  "Everyday Movement Start": [
    2,
    2
  ],
  "Walk & Lift Foundations": [
    3,
    3
  ],
  "Sit Less Movement Breaks": [
    1,
    1
  ],
  "Balanced Weekly Activity": [
    3,
    3
  ],
  "Home Fitness Essentials": [
    2,
    2
  ],
  "Outdoor Fitness Habit": [
    2,
    2
  ],
  "Gentle Fitness Restart": [
    2,
    2
  ],
  "Functional Daily Strength": [
    3,
    3
  ],
  "Cardio & Balance Basics": [
    3,
    3
  ],
  "Long-Term Activity Foundation": [
    3,
    3
  ],
  "Two-Day Strength Maintenance": [
    3,
    3
  ],
  "Busy-Week Fitness Maintenance": [
    3,
    3
  ],
  "Dumbbell Maintenance Circuit": [
    4,
    4
  ],
  "Barbell Strength Upkeep": [
    5,
    5
  ],
  "Aerobic Base Maintenance": [
    3,
    3
  ],
  "Upper / Lower Maintenance": [
    5,
    5
  ],
  "Travel Band Maintenance": [
    2,
    2
  ],
  "Mixed Fitness Maintenance": [
    4,
    4
  ],
  "Machine Strength Upkeep": [
    4,
    4
  ],
  "In-Season Strength Maintenance": [
    5,
    5
  ],
  "Recreational Tennis Base": [
    5,
    5
  ],
  "Basketball Movement Foundation": [
    6,
    6
  ],
  "Football Field Fitness Base": [
    6,
    6
  ],
  "Golf Movement Foundation": [
    4,
    3
  ],
  "Hiking Strength Preparation": [
    5,
    5
  ],
  "Cycling Off-Bike Strength": [
    6,
    6
  ],
  "Swimming Dryland Foundation": [
    6,
    6
  ],
  "Recreational Volleyball Base": [
    6,
    6
  ],
  "Pickleball Movement Base": [
    5,
    4
  ],
  "Racquet-Sport Endurance": [
    6,
    6
  ],
  "Resistance-Band-Only Training": [
    3,
    3
  ],
  "Kettlebell-Only Foundations": [
    5,
    5
  ],
  "Cable-Machine Fundamentals": [
    4,
    4
  ],
  "Bodyweight Skill Foundations": [
    4,
    4
  ],
  "Hotel-Room Movement Plan": [
    2,
    2
  ],
  "Short-Session Strength Practice": [
    3,
    3
  ],
  "Supported Balance & Strength": [
    2,
    2
  ],
  "Pool-Based Fitness Basics": [
    3,
    3
  ],
  "Outdoor Minimal-Equipment Plan": [
    2,
    2
  ],
  "Technique-First Gym Orientation": [
    3,
    3
  ],
  "Bodyweight Endurance Foundations": [
    3,
    3
  ],
  "Resistance-Band Endurance Circuit": [
    4,
    5
  ],
  "Dumbbell Full-Body Endurance": [
    5,
    6
  ],
  "Machine Endurance Rotation": [
    5,
    5
  ],
  "Upper-Body Endurance Balance": [
    4,
    5
  ],
  "Lower-Body Endurance Builder": [
    4,
    6
  ],
  "Core Endurance & Control": [
    3,
    3
  ],
  "Twenty-Minute Resistance Circuit": [
    2,
    3
  ]
};
export function programDifficulty(program:ProgramSummary){
 if(['nutrition','fat loss','sustainable eating','muscle gain'].includes((program.category||'').toLowerCase()))return Number.isFinite(program.nutritionDifficultyScore)?Math.max(1,Math.min(10,program.nutritionDifficultyScore!)):nutritionDifficulty(program.title).score??4;
 if(Number.isFinite(program.difficulty)&&program.difficulty!>=1&&program.difficulty!<=10)return Math.round(program.difficulty!);
 if((program.category||"").toLowerCase()==="nutrition"){if(/balanced routine/i.test(program.title))return 3;if(/batch-prep kitchen/i.test(program.title))return 4;if(/busy-day meals/i.test(program.title))return 5;}
 if(isModality(program))return 1;
 const assigned=programRatings[program.title]?.[0];if(assigned!==undefined)return assigned;
 const category=(program.category || "").toLowerCase(),title=program.title.toLowerCase();
 let fallback=category==="recovery"?2:category==="mobility"||category==="flexibility"?3:/strength|performance|sports|^pr$/.test(category)?6:4;
 if(/interval|power|acceleration|pr preparation/.test(title))fallback++;
 if(/beginner|foundations|foundation|starter|gentle|easy|orientation/.test(title))fallback--;
 return Math.max(1,Math.min(10,fallback));
}
export function programIntensity(program:ProgramSummary){
 if(Number.isFinite(program.intensity)&&program.intensity!>=1&&program.intensity!<=10)return Math.round(program.intensity!);
 if(isModality(program))return 1;
 if(program.category==="Flexibility")return 2;
 return programRatings[program.title]?.[1] ?? null;
}
/** Profile value 10 means autoregulated, rather than maximum intensity. */
export function profileTrainingIntensity(profile:Record<string,unknown>):number|null {
 const raw=profile.trainingIntensity;
 if(raw!==null&&raw!==undefined&&raw!==''&&Number.isFinite(Number(raw))&&Number(raw)>=1&&Number(raw)<10)return Number(raw);
 if(Number(raw)===10||/autoregulated/i.test(String(profile.workoutIntensityPreference || '')))return null;
 const labels:Record<string,number>={easy:2,moderate:4,'moderate hard':6,hard:8};
 return labels[String(profile.workoutIntensityPreference || '').toLowerCase()] ?? null;
}
export function programTimelineNote(weeks:number,targetDays?:number){
 if(targetDays===undefined)return "";
 const difference=weeks*7-targetDays;
 if(difference===0)return "Matches your goal timeline";
 const amount=Math.abs(difference),units=amount%7===0?amount/7:amount,unit=amount%7===0?"week":"day";
 return `${units} ${unit}${units===1?"":"s"} ${difference>0?"longer":"shorter"} than your goal`;
}

export function programTimelineOffset(weeks:number,targetDays?:number){
 if(targetDays===undefined||!Number.isFinite(targetDays)||!Number.isFinite(weeks)||weeks<=0)return "";
 const difference=weeks*7-targetDays;
 if(difference===0)return "Matches goal timeline";
 const amount=Math.round(Math.abs(difference)/7);
 if(amount===0)return "Same length as goal";
 return `≈${amount} week${amount===1?"":"s"} ${difference>0?"longer":"shorter"} than goal`;
}
