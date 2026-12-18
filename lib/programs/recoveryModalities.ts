import {supportedSteps as stepsById} from "../training/exerciseAnatomy";
import type {SharedProgram} from "./types";

type Routine={
  slug:string;
  category:"Foam Rolling"|"Cold Therapy"|"Leg Elevation"|"Compression";
  title:string;
  equipment:string[];
  guidance:string;
  steps:[name:string,dose:string][];
  days:number[];
  source:string;
};

const sprains="https://www.nhs.uk/conditions/sprains-and-strains/";
const originalRoutines:Routine[]=[
  {
    slug:"foam-rolling",category:"Foam Rolling",title:"Full-Body Foam Rolling",equipment:["Foam roller"],days:[1,4],
    guidance:"Roll slowly over muscle with light pressure. Avoid bones, joints and injured areas. Stop if you feel pain or tingling.",
    steps:[["Calf foam rolling","30 sec per side"],["Quadriceps foam rolling","30 sec per side"],["Glute foam rolling","30 sec per side"],["Upper-back foam rolling","30 sec"]],
    source:"https://health.clevelandclinic.org/foam-rolling",
  },
  {
    slug:"cold-pack",category:"Cold Therapy",title:"Ice Pack Safety Check",equipment:["Cold pack","Towel"],days:[1],
    guidance:"Optional check only. Wrap the cold pack in a towel. Avoid areas with reduced sensation or poor circulation. Check skin often and stop for pain, numbness or color changes.",
    steps:[["Wrapped ice pack check","1 safety check"]],source:sprains,
  },
  {
    slug:"leg-elevation",category:"Leg Elevation",title:"Supported Leg Elevation",equipment:["Pillows"],days:[1,4],
    guidance:"Rest with your calves supported on pillows. Keep your knees comfortable and avoid pressure behind them. Stop if you feel discomfort or tingling.",
    steps:[["Supported leg elevation","Up to 5 min"]],source:sprains,
  },
  {
    slug:"compression-exercise",category:"Compression",title:"Exercise Sleeve Fit Check",equipment:["Compression sleeve"],days:[1,4],
    guidance:"Before exercise, check that your sleeve fits smoothly and allows comfortable movement. Remove it for pain, numbness or color changes. A sleeve cannot stabilize an injured joint.",
    steps:[["Compression sleeve fit check","1 check before exercise"]],source:"https://orthoinfo.aaos.org/en/treatment/knee-braces/",
  },
  {
    slug:"compression-care",category:"Compression",title:"Injury Compression Care Review",equipment:["Prescribed support"],days:[1],
    guidance:"Only for an existing clinician-directed care plan. Review the prescribed fit and wear time. Remove the support and seek advice for increased pain, numbness, coldness or discoloration.",
    steps:[["Injury compression care check","1 care plan review"]],source:sprains,
  },
];

const coldPack="Towel-wrapped ice pack";
const sleeve="Compression sleeve knee extensions";
const coldEquipment=["Cold pack","Towel"];
const sleeveSource="https://orthoinfo.aaos.org/en/treatment/knee-braces/";
const routines:Routine[]=[
  {...originalRoutines[0],guidance:"Roll the calves, thighs, glutes and upper back in one pass."},
  {
    slug:"lower-body-roll",category:"Foam Rolling",title:"Lower-Body Foam Roll",equipment:["Foam roller"],days:[1,4],
    guidance:"Two minutes of rolling for the calves and thighs.",
    steps:[["Calf foam rolling","30 sec per side"],["Quadriceps foam rolling","30 sec per side"]],
    source:originalRoutines[0].source,
  },
  {
    slug:"knee-ice",category:"Cold Therapy",title:"Seated Knee Ice Pack",equipment:[...coldEquipment,"Chair"],days:[1],
    guidance:"One five-minute cold pack session with the knee supported.",
    steps:[[coldPack,"5 min on one knee"]],source:sprains,
  },
  {
    slug:"thigh-ice",category:"Cold Therapy",title:"Thigh Ice Pack & Rest",equipment:coldEquipment,days:[1],
    guidance:"Five minutes on one thigh followed by two minutes of rest without the pack.",
    steps:[[coldPack,"5 min on one thigh"],["Relaxed breathing","2 min without pack"]],source:sprains,
  },
  {
    slug:"ice-elevation",category:"Cold Therapy",title:"Knee Ice Pack & Elevation",equipment:[...coldEquipment,"Pillows"],days:[1],
    guidance:"Five minutes of cooling followed by five minutes with the legs elevated.",
    steps:[[coldPack,"5 min on one knee"],["Supported leg elevation","5 min without pack"]],source:sprains,
  },
  {...originalRoutines[2],guidance:"Five minutes of supported rest with the legs raised."},
  {
    slug:"elevation-ankles",category:"Leg Elevation",title:"Ankle Circles & Leg Elevation",equipment:["Pillows"],days:[1,4],
    guidance:"Gentle ankle circles followed by a supported five-minute rest.",
    steps:[["Seated ankle circles","30 sec per side"],["Supported leg elevation","5 min"]],source:sprains,
  },
  {
    slug:"sleeve-mobility",category:"Compression",title:"Knee Sleeve Mobility",equipment:["Compression sleeve","Chair"],days:[1,4],
    guidance:"Two rounds of seated knee extensions with ankle circles between rounds.",
    steps:[[sleeve,"8 slow reps"],["Seated ankle circles","30 sec per side"],[sleeve,"8 slow reps"]],source:sleeveSource,
  },
  {
    slug:"sleeve-walk",category:"Compression",title:"Knee Sleeve Walking Routine",equipment:["Compression sleeve","Chair"],days:[1,4],
    guidance:"Seated knee extensions followed by a short, easy walk in the sleeve.",
    steps:[[sleeve,"8 slow reps"],["Walking","5 min at easy pace"]],source:sleeveSource,
  },
];

function buildRoutine({slug,category,title,equipment,guidance,steps,days,source}:Routine,legacy=false,version=legacy?1:2):SharedProgram{
  const id="recovery-modality-"+slug;
  const weeks=4;

  const sequence=steps.map(([name,dose])=>name+" · "+dose).join(" → ");
  const activities=Array.from({length:weeks},(_,i)=>days.map(day=>({
    id:`${id}:v${version}:w${i+1}:d${day}:workout`,week:i+1,day,title,kind:"workout" as const,points:100,prescription:legacy?guidance:sequence,
    exercises:steps.map(([name,reps])=>({name,reps,exerciseType:"recovery" as const,sets:1,restSeconds:0})),
    signal:legacy?{title,action:"Review routine",evidence:"Record the check or routine once, without increasing pressure or duration."}:{title,action:"Start routine",evidence:sequence},
  }))).flat();
  return {id,category,title,version,status:"review",weeks,sessionsPerWeek:days.length,goal:guidance,
    audience:"Adults looking for a gentle recovery routine.",equipment,activities,progression:[guidance],
    trainingPhases:[{name:"Recovery routine",startWeek:1,endWeek:weeks,rpe:1,focus:guidance}],
    dietaryPreferences:[],exclusions:[],nutritionPolicy:"Use your saved nutrition targets.",sources:[source],
    totalLevels:activities.length,pointsPerLevel:100,
    rewards:activities.map((_,i)=>({id:id+":v"+version+":level:"+(i+1),level:i+1,kind:"currency",asset:"coins",amount:50,name:"coins",fulfillment:"ready"}))};
}

// Older saved plans still request their exact version by ID.
export const legacyRecoveryModalities=originalRoutines.map(routine=>buildRoutine(routine,true));
export const priorRecoveryModalities=routines.map(routine=>buildRoutine(routine));

const careAreas:Record<string,NonNullable<SharedProgram["recoveryAreas"]>>={
 "knee-ice":["Knee"],"thigh-ice":["Thigh"],"ice-elevation":["Knee"],
 "leg-elevation":["Knee","Ankle"],"elevation-ankles":["Ankle"],
};
function supportedRoutine(routine:Routine):SharedProgram{
 const recoveryAreas=careAreas[routine.slug];
 if(!recoveryAreas)return buildRoutine(routine);
 const ankle=routine.slug==="elevation-ankles";
 const title=ankle?"Supported Ankle Elevation":routine.title;
 const steps:Routine["steps"]=[
  [stepsById["recovery-body-scan"],"30 sec"],
  ...routine.steps.filter(([name])=>name!=="Seated ankle circles"),
 ];
 for(const name of [stepsById["recovery-breathing"],stepsById["recovery-jaw-release"],stepsById["recovery-hand-release"]]){
  if(steps.length<5&&!steps.some(([step])=>step===name))steps.push([name,"30 sec"]);
 }
 const guidance="Care area · "+recoveryAreas.join(" and ")+". Rest with the leg supported. Avoid standing, kneeling or pressing on the area. "+(ankle?"Rest the calves on pillows with the ankles clear.":routine.guidance);
 return {...buildRoutine({...routine,title,guidance,steps},false,4),recoveryAreas};
}
export const recoveryModalities=routines.map(supportedRoutine);
