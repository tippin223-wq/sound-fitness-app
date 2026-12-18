export type ProgramDomain="Strength"|"Cardio"|"Recovery"|"Nutrition";
export function nutritionDirection(label:string):string|null{
 if(label==='Hydration')return null;
 if(domainCategories.Nutrition.includes(label))return label;
 return ['Nutrition Foundations','Weight Maintenance','Training Fuel & Performance','Meal Planning & Preparation'].includes(label)?'Sustainable Eating':null;
}
export function initialNutritionDirection(categories:string[]=[]):string {
 for(const category of categories){
  const direction=nutritionDirection(category);
  if(direction)return direction;
 }
 return 'Sustainable Eating';
}
export type CatalogProgram={title:string;category?:string;goal?:string;audience?:string;equipment?:string[];sessionMinutes?:number;split?:string;emphasis?:string[];experience?:string;bodyFocus?:string[];specializedNeeds?:string[];effort?:string;setting?:string;sessionUse?:string;movementIntensity?:string;supportedDietaryPreferences?:string[];dietaryPreferences?:string[];prep?:string;budget?:string;tracking?:string};
export const domainCategories:Record<ProgramDomain,string[]>={
 Strength:["Build Muscle","Build Strength","General Fitness","Muscular Endurance","Powerlifting"],
 Cardio:["Walking & Hiking","Running","Cycling","Swimming","Rowing","Mixed Cardio","Sprinting","Track","Speed & Agility","Jump Higher","Explosive Power","Tennis","Basketball","Football","Golf","Volleyball","Pickleball","Racquet Endurance"],
 Recovery:["Mobility","Flexibility","Foam Rolling","Cold Therapy","Leg Elevation","Compression"],
 Nutrition:["Fat Loss","Gentle Loss","Sustainable Eating","Gentle Gain","Muscle Gain"],
};
export const cardioCategoryGroups=[
 {title:'Cardio & Endurance',color:'#4ade80',labels:['Walking & Hiking','Mixed Cardio','Cycling','Running','Swimming','Rowing']},
 {title:'Speed, Agility & Power',color:'#facc15',labels:['Sprinting','Speed & Agility','Jump Higher','Explosive Power']},
 {title:'Sport-Specific Training',color:'#fb923c',labels:['Track','Tennis','Pickleball','Golf','Basketball','Football','Volleyball','Racquet Endurance']},
];
/** Presentation taxonomy only: immutable program definitions and saved IDs are unchanged. */
export function programCategory(p:CatalogProgram):{domain:ProgramDomain;label:string}{
 const t=p.title.toLowerCase(),c=(p.category || "").toLowerCase();
 if(['nutrition','nutrition foundations','sustainable eating','fat loss','muscle gain','weight maintenance','training fuel & performance','meal planning & preparation','hydration'].includes(c)){const text=`${t} ${c}`;return {domain:'Nutrition',label:/hydration/.test(text)?'Hydration':/fat loss|weight loss/.test(text)?'Fat Loss':/muscle gain|weight gain/.test(text)?'Muscle Gain':'Sustainable Eating'};}
 if(/powerlifting|three-lift/.test(t+" "+c))return {domain:"Strength",label:"Powerlifting"};
 for(const domain of Object.keys(domainCategories) as ProgramDomain[]){const label=domainCategories[domain].find(label=>label.toLowerCase()===c);if(label)return {domain,label};}
 if(c==="nutrition")return {domain:"Nutrition",label:/sustainable eating/.test(t)?"Sustainable Eating":/hydration/.test(t)?"Hydration":/fat loss/.test(t)?"Fat Loss":/muscle gain/.test(t)?"Muscle Gain":/maintenance/.test(t)?"Weight Maintenance":/fuel/.test(t)?"Training Fuel & Performance":/meal prep|budget|busy week/.test(t)?"Meal Planning & Preparation":"Nutrition Foundations"};
 if(/mobility|recovery/.test(c))return {domain:"Recovery",label:/breathing/.test(t)?"Relaxation & Breathing":/wind.down|rest|deload|fatigue/.test(t)?"Sleep & Rest":/warm.up|cool.down/.test(t)?"Warm-ups & Cooldowns":/flexibility|stretch/.test(t)?"Flexibility":/mobility|range|reach|rotation/.test(t)?"Mobility":"Active Recovery"};
 if(/single-leg control|supported balance|landing mechanics/.test(t))return {domain:"Recovery",label:"Balance & Stability"};
 // Sports preparation belongs with athletic conditioning, while dedicated resistance support stays in Strength.
 const athletic=/^(sports|athletic|athletic training)$/.test(c)||/controlled power introduction|athletic training|sports.performance/.test(t);
 if(athletic&&!/strength|resistance|off.bike|dryland|powerlifting/.test(t))return {domain:"Cardio",label:athleticSportFromTitle(t)||(/controlled power/.test(t)?"Explosive Power":"Speed & Agility")};
 if(/acceleration|sprint/.test(t)&&/performance|athletic|cardio/.test(c))return {domain:"Cardio",label:"Sprinting"};
 const resistance=/off-bike|dryland|strength|resistance|lift|loaded carry|controlled power|dumbbell|barbell/.test(t);
 const cardio=/cardio|conditioning/.test(c)||(/performance|sports|pr|general health|lose fat|maintain|specialty/.test(c)&&!resistance&&/walk|hiking|run|5k|cycling|bike|rowing|swim|pool|aerobic|activity|movement break|outdoor fitness|endurance|agility|acceleration|change.of.direction|field fitness|racquet/.test(t));
 if(cardio)return {domain:"Cardio",label:/walk.*jog|run|5k/.test(t)?"Running":/walk|hiking|hike/.test(t)?"Walking & Hiking":/cycl|bike/.test(t)?"Cycling":/swim|pool/.test(t)?"Swimming":/row/.test(t)?"Rowing":/agility|acceleration|change.of.direction|field fitness|racquet/.test(t)?"Speed & Agility":"Mixed Cardio"};
 return {domain:"Strength",label:/hypertrophy|build muscle/.test(c)||/muscle|hypertrophy|glute building/.test(t)?"Build Muscle":/circuit|carry capacity/.test(t)?"Muscular Endurance":/strength|^pr$/.test(c)||/strength|bench press|deadlift|squat technique|three-lift/.test(t)?"Build Strength":"General Fitness"};
}
export const athleticSportCategories=['Tennis','Basketball','Football','Golf','Volleyball','Pickleball','Racquet Endurance'] as const;
function athleticSportFromTitle(title:string):string|null {for(const [term,label] of [['tennis','Tennis'],['basketball','Basketball'],['football','Football'],['golf','Golf'],['volleyball','Volleyball'],['pickleball','Pickleball'],['racquet','Racquet Endurance']])if(title.includes(term))return label;return null;}
export function programAthleticSport(p:CatalogProgram):string|null {const label=programCategory(p).label;return (athleticSportCategories as readonly string[]).includes(label)?label:null;}
export function isAthleticProgram(p:CatalogProgram){const result=programCategory(p);return result.domain==='Cardio'&&['Sprinting','Track','Speed & Agility','Jump Higher','Explosive Power',...athleticSportCategories].includes(result.label);}
// Keep the original classifications for saved plans, but retire unrelated routines from browsing.
export function isBrowsableProgram(p:CatalogProgram){
 const {domain,label}=programCategory(p);
 return domain!=="Recovery"||domainCategories.Recovery.includes(label);
}
export function matchesProgramCategory(p:CatalogProgram,domain:ProgramDomain,labels:string[]){const result=programCategory(p);return result.domain===domain&&(domain==='Nutrition'&&result.label!=='Hydration'||!labels.length||labels.includes(result.label)||labels.includes('Sustainable Eating')&&result.domain==='Nutrition'&&['Nutrition Foundations','Weight Maintenance'].includes(result.label)||labels.includes('Athletic Training')&&isAthleticProgram(p)||labels.includes('Power & Movement')&&result.label==='Explosive Power');}
export function recommendedProgramCategories(domain:ProgramDomain,directions:string[]){
 const mappings:Record<string,Partial<Record<ProgramDomain,string[]>>>={
 "Build Muscle":{Strength:["Build Muscle"],Nutrition:["Muscle Gain"]},
 Strength:{Strength:["Build Strength"],Nutrition:["Sustainable Eating"]},
 "Lose Fat":{Strength:["General Fitness","Build Muscle"],Cardio:["Walking & Hiking","Mixed Cardio"],Nutrition:["Fat Loss"]},
 Maintain:{Strength:["General Fitness"],Nutrition:["Sustainable Eating"]},
 "General Health":{Strength:["General Fitness"],Cardio:["Walking & Hiking","Mixed Cardio"],Recovery:["Mobility"],Nutrition:["Sustainable Eating"]},
 Conditioning:{Strength:["Muscular Endurance"],Cardio:["Mixed Cardio","Running","Cycling","Rowing","Swimming"],Nutrition:["Sustainable Eating"]},
 Performance:{Strength:["Build Strength"],Cardio:["Speed & Agility","Sprinting","Jump Higher","Explosive Power"],Nutrition:["Sustainable Eating"]},
 Mobility:{Recovery:["Mobility","Flexibility"]},Recovery:{Recovery:["Mobility","Flexibility"]},Flexibility:{Recovery:["Flexibility"]},
 };
 return [...new Set(directions.flatMap(goal=>mappings[goal]?.[domain] || []))];
}
/** Optional filters exclude unknown metadata rather than making suitability claims. */
export function matchesProgramDetails(p:CatalogProgram,filters:{body?:string;experience?:string;equipment?:string;sessionLength?:string;specialized?:string;split?:string;effort?:string;setting?:string;sessionUse?:string;intensity?:string;dietary?:string;prep?:string;budget?:string;tracking?:string}){
 const text=`${p.title} ${p.audience || ""}`.toLowerCase();
 if(filters.split&&filters.split!=="all"&&p.split!==filters.split)return false;
 for(const key of ["effort","setting","sessionUse","prep","budget","tracking"] as const)if(filters[key]&&filters[key]!=="all"&&p[key]!==filters[key])return false;
 if(filters.intensity&&filters.intensity!=="all"&&p.movementIntensity!==filters.intensity)return false;
 if(filters.dietary&&filters.dietary!=="all"&&!([...(p.dietaryPreferences||[]),...(p.supportedDietaryPreferences||[])]).some(value=>value.toLowerCase().includes(filters.dietary!.toLowerCase())))return false;
 if(filters.body&&filters.body!=="all"&&!p.bodyFocus?.includes(filters.body))return false;
 if(filters.experience&&filters.experience!=="all"&&p.experience!==filters.experience)return false;
 if(filters.equipment&&filters.equipment!=="all"&&!p.equipment?.some(item=>item.toLowerCase().includes(filters.equipment!)))return false;
 if(filters.sessionLength&&filters.sessionLength!=="all"){
  const minutes=p.sessionMinutes;if(!minutes)return false;
  if(filters.sessionLength==="short"&&minutes>=30||filters.sessionLength==="medium"&&(minutes<30||minutes>45)||filters.sessionLength==="long"&&(minutes<=45||minutes>60)||filters.sessionLength==="extended"&&minutes<=60)return false;
 }
 if(filters.specialized&&filters.specialized!=="all"){
  const terms:Record<string,RegExp>={prenatal:/prenatal/,postnatal:/postnatal/,older:/older adults|older-adult/,adaptive:/adaptive training|adaptive exercise/};
  if(!p.specializedNeeds?.includes(filters.specialized)&&!terms[filters.specialized]?.test(text))return false;
 }
 return true;
}

/** Only expose metadata supported by the authored definition; unknown stays unknown. */
export function programFilterMetadata(p:CatalogProgram & {activities?:Array<{kind:string;prescription?:string}>;dietaryPreferences?:string[]}){
 const t=p.title.toLowerCase(),audience=(p.audience || "").toLowerCase();
 const standalone=domainCategories.Recovery.includes(p.category||"")&&p.category!=="Mobility";
 const bodyFocus=p.bodyFocus || [
  [/full.body|whole.body/,"Whole body"],[/upper.body|upper \/ lower/,"Upper body"],[/lower.body|upper \/ lower/,"Lower body"],
  [/chest|bench press/,"Chest"],[/back|pull.up/,"Back"],[/shoulder|overhead/,"Shoulders"],[/arms|biceps|triceps/,"Arms"],[/glute/,"Glutes"],[/leg|squat/,"Legs"],[/core|abdominal/,"Core"],
 ].filter(([pattern])=>(pattern as RegExp).test(t)).map(([,label])=>label as string);
 const experience=p.experience || (/beginner|foundations|foundation|starter|orientation/.test(t+" "+audience)?"Beginner":/advanced/.test(audience)?"Advanced":/intermediate/.test(audience)?"Intermediate":undefined);
 const minutes=(p.activities || []).filter(a=>a.kind==="workout").flatMap(a=>{const match=(a.prescription || "").match(/(?:^|\s)(\d+)\s*minutes?\b/i);return match?[Number(match[1])]:[];});
 return {bodyFocus,experience,sessionMinutes:p.sessionMinutes ?? (minutes.length?Math.round(minutes.reduce((a,b)=>a+b,0)/minutes.length):undefined),equipment:p.equipment || [],audience:p.audience,effort:/interval|repeat.effort/.test(t)?"Intervals":/aerobic|base|steady|pace consistency/.test(t)?"Steady effort":undefined,setting:/indoor|stationary|machine|treadmill/.test(t)?"Indoor":/outdoor|hiking|trail/.test(t)?"Outdoor":undefined,dietaryPreferences:p.dietaryPreferences || [],supportedDietaryPreferences:p.supportedDietaryPreferences || [],sessionUse:p.sessionUse || (standalone?"Standalone":/warm.up|cool.down/.test(t)?"Session add-on":undefined),movementIntensity:p.movementIntensity || (standalone?"Gentle":/gentle|easy|rest.day/.test(t)?"Gentle":undefined),prep:p.prep || (/meal prep/.test(t)?"Batch preparation":/busy week/.test(t)?"Quick meals":undefined),budget:p.budget || (/budget/.test(t)?"Budget-friendly":undefined),tracking:p.tracking};
}

export const categoryDescriptions:Record<string,string>={
 Powerlifting:"Squat, bench press and deadlift practice, with supporting exercises. Foundation programs can use moderate repetitions before heavier, lower-repetition work; this category does not imply competition preparation. Typical rep ranges describe an emphasis, not a limit on results. Follow each program's actual prescription.",
 "Build Muscle":"Emphasizes muscle growth through repeatable resistance training and gradually increasing work. Choose Build Strength instead when improving how much you lift is the main priority.",
 "Build Strength":"Emphasizes improving force and performance on key lifts. Compared with Build Muscle, the main goal is lifting more rather than primarily increasing muscle size.",
 "General Fitness":"Balanced resistance training for everyday capability, consistency and maintaining fitness. It is less specialized than a muscle-growth or maximum-strength program.",
 "Muscular Endurance":"Emphasizes sustaining muscular effort through repeated movements or longer work periods. It focuses on resisting fatigue rather than maximizing a single lift.",
 "Walking & Hiking":"Walking and hiking programs that build comfortable time on your feet and prepare for longer routes or inclines.",
 Running:"Walk-to-run, continuous running and running-distance programs. Choose this for a running-focused routine rather than mixed cardio.",
 Cycling:"Indoor and outdoor cycling programs focused on bike-based endurance, pacing or intervals. Off-bike strength support remains in Strength.",
 Swimming:"Pool-based swimming programs focused on aerobic work, pacing and intervals. Dryland resistance training remains in Strength.",
 Rowing:"Rowing-machine and rowing-focused programs for pacing, technique and endurance.",
 "Mixed Cardio":"Programs combining cardio methods, or general conditioning that is not centered on one sport or machine.",
 Sprinting:"Short acceleration and fast-running practice with full recovery. Choose Running for sustained endurance or Track for lap- and race-distance sessions.",
 Track:"Track-specific lap and distance sessions, including 200 m and 400 m repetitions. Choose Sprinting for short speed and acceleration work.",
 "Jump Higher":"Vertical-jump practice, landing control and supporting lower-body strength. Progress through controlled repetitions rather than chasing fatigue.",
 "Explosive Power":"Controlled rapid force production, including medicine-ball and low-impact power practice, with full recovery between quality efforts.",
 Tennis:"Court movement, lateral footwork and conditioning for recreational tennis, with supporting strength work.",
 Basketball:"Landing, court movement and conditioning for basketball, with supporting lower-body strength.",
 Football:"Field movement, direction changes and repeat-effort conditioning for football.",
 Golf:"Rotational movement, mobility, carries and supporting strength for golf.",
 Volleyball:"Landing control, lower-body preparation and shoulder support for volleyball.",
 Pickleball:"Court footwork, lateral movement and conditioning for pickleball.",
 "Racquet Endurance":"Repeat-effort footwork and conditioning shared across racquet sports.",
 "Athletic Training":"Sport-oriented preparation combining movement skills, controlled power and conditioning. Sessions may also include supporting resistance and mobility work; dedicated strength programs remain in Strength.",
 "Speed & Agility":"Programs focused on acceleration, direction changes and repeated athletic efforts, rather than primarily longer steady sessions.",
 Mobility:"Controlled movement through a usable range of motion. Mobility emphasizes moving through the range, while Flexibility emphasizes stretching.",
 "Foam Rolling":"Use a roller for gentle self-massage on muscle. Avoid joints and injured areas.",
 "Cold Therapy":"An optional safety check for a wrapped ice pack. Skip cold if you have reduced sensation or poor circulation.",
 "Leg Elevation":"Rest with your legs comfortably supported on pillows.",
 Compression:"Check the fit of a sleeve before exercise or review an existing injury care plan with your clinician’s instructions.",
 Flexibility:"Stretching routines aimed at flexibility. Choose Mobility for more active control through a range of motion.",
 "Active Recovery":"Gentle movement between harder training days. The purpose is an easier recovery routine, rather than adding another demanding workout.",
 "Warm-ups & Cooldowns":"Short routines to use before or after another session, rather than as a complete training program.",
 "Balance & Stability":"Practice for balance, coordination and controlled positioning. These programs are not a substitute for injury rehabilitation.",
 "Relaxation & Breathing":"Breathing exercises and relaxation practices that support winding down and managing training-related tension.",
 "Sleep & Rest":"Routines centered on rest, sleep habits and planned reductions in training workload.",
 "Sustainable Eating":"Balanced everyday eating, weight maintenance, and repeatable meal-planning and preparation habits. Training-day fueling can support this direction or a weight-change goal.",
 "Nutrition Foundations":"General eating habits, portions and meal consistency. Start here when you want practical foundations without a specialized weight-change focus.",
 "Gentle Loss":"Uses 95% of the core menu portions for a smaller reduction than Fat Loss.",
 "Gentle Gain":"Uses 105% of the core menu portions for a smaller increase than Muscle Gain.",
 "Fat Loss":"Nutrition habits and targets organized around a fat-loss goal. Strength training that supports the goal stays in the Strength section.",
 "Muscle Gain":"Nutrition habits organized around supporting muscle growth, including regular meals and protein. Muscle-building workouts stay in Strength.",
 "Weight Maintenance":"Sustainable eating habits organized around maintaining body weight rather than deliberately gaining or losing it.",
 "Training Fuel & Performance":"Eating and drinking around training to support session demands, performance and recovery.",
 "Meal Planning & Preparation":"Practical shopping, meal preparation and repeatable food routines, including options for busy schedules and budgets.",
 Hydration:"Daily drinking habits and hydration around exercise, rather than a full eating plan.",
};

/** Browsing cues, not replacements for a program's exercise prescription.
 * References: ACSM 2026 resistance-training position stand; IPF disciplines.
 * https://doi.org/10.1249/MSS.0000000000003897
 * https://www.powerlifting.sport/about-ipf/disciplines
 */
export const categoryTrainingSummaries:Record<string,{focus:string;reps:string;exercises:string}>={
 "Build Muscle":{focus:"Grow muscle",reps:"typically 6–12 reps",exercises:"Compound + isolation lifts"},
 "Build Strength":{focus:"Lift heavier",reps:"typically 3–6 reps",exercises:"Squat · hinge · press · row"},
 "General Fitness":{focus:"Balanced full-body training",reps:"typically 8–12 reps",exercises:"Full-body lifts · carries · core"},
 "Muscular Endurance":{focus:"Sustain muscular effort",reps:"typically 12–20+ reps",exercises:"Circuits · bands · carries"},
 Powerlifting:{focus:"Practice the three competition lifts",reps:"typically 1–5 reps; foundations vary",exercises:"Squat · bench · deadlift"},
};

export function programCategoryColor(program:CatalogProgram){
 const colors:Record<string,string>={"Build Muscle":"#c084fc","Build Strength":"#38bdf8","General Fitness":"#6ee7b7","Muscular Endurance":"#fb923c","Walking & Hiking":"#4ade80",Running:"#fb7185",Cycling:"#fb923c",Swimming:"#38bdf8",Rowing:"#2dd4bf","Mixed Cardio":"#fbbf24","Speed & Agility":"#a78bfa","Athletic Training":"#f97316",Sprinting:"#f87171",Track:"#60a5fa","Jump Higher":"#facc15","Explosive Power":"#fb923c",Tennis:"#a3e635",Basketball:"#fb923c",Football:"#38bdf8",Golf:"#4ade80",Volleyball:"#c4b5fd",Pickleball:"#2dd4bf","Racquet Endurance":"#f9a8d4",Mobility:"#2dd4bf",Flexibility:"#a78bfa","Foam Rolling":"#fb923c","Cold Therapy":"#7dd3fc","Leg Elevation":"#6ee7b7",Compression:"#f9a8d4","Active Recovery":"#6ee7b7","Warm-ups & Cooldowns":"#fb923c","Balance & Stability":"#fbbf24","Relaxation & Breathing":"#93c5fd","Sleep & Rest":"#c084fc","Nutrition Foundations":"#4ade80","Sustainable Eating":"#6ee7b7","Fat Loss":"#fb7185","Gentle Loss":"#fdba74","Gentle Gain":"#fde68a","Muscle Gain":"#fbbf24","Weight Maintenance":"#93c5fd","Training Fuel & Performance":"#fbbf24","Meal Planning & Preparation":"#fb923c",Hydration:"#38bdf8"};
 return programCategory(program).label === "Powerlifting" ? "#f87171" : colors[programCategory(program).label] || "#e879f9";
}

/** Distinguish session organization from the muscles emphasized by the program. */
export function programSplitMetadata(p:CatalogProgram & {activities?:Array<{kind:string;exercises?:Array<{name:string}>}>}){
 const focus=programFilterMetadata(p).bodyFocus.filter(area=>!["Whole body","Upper body","Lower body"].includes(area));
 if(programCategory(p).domain!=="Strength")return {split:undefined,emphasis:focus};
 const workouts=(p.activities || []).filter(activity=>activity.kind==="workout"&&activity.exercises?.length);
 if(!workouts.length)return {split:p.split || "Not specified",emphasis:focus};
 const patterns=workouts.map(activity=>{
  const names=activity.exercises!.map(exercise=>exercise.name.toLowerCase());
  const lower=names.some(name=>/squat|lunge|step.up|deadlift|leg press|leg curl|hamstring|calf|glute|hip thrust|hip abduction|sit.to.stand/.test(name));
  const push=names.some(name=>/press|push.up|triceps|lateral raise/.test(name)&&!/leg press|pallof/.test(name));
  const pull=names.some(name=>/row|pull|biceps|curl/.test(name)&&!/leg curl|hamstring|rowing/.test(name));
  const core=names.some(name=>/plank|dead bug|bird dog|pallof|heel tap|abdominal/.test(name));
  return {lower,upper:push||pull,push,pull,core};
 });
 let split="Mixed split";
 if(patterns.every(day=>day.upper&&day.lower))split="Full body";
 else if(patterns.some(day=>day.lower&&!day.upper)&&patterns.some(day=>day.push&&!day.pull&&!day.lower)&&patterns.some(day=>day.pull&&!day.push&&!day.lower))split="Push / Pull / Legs";
 else if(patterns.some(day=>day.upper&&day.lower)&&patterns.some(day=>day.upper&&!day.lower)&&patterns.some(day=>day.lower&&!day.upper))split="Mixed split";
 else if(patterns.some(day=>day.upper&&!day.lower)&&patterns.some(day=>day.lower&&!day.upper))split="Upper / Lower";
 else if(patterns.every(day=>day.upper&&!day.lower))split="Upper body";
 else if(patterns.every(day=>day.lower&&!day.upper))split="Lower body";
 else if(patterns.every(day=>day.core&&!day.lower&&!day.upper))split="Core";
 return {split,emphasis:focus};
}
