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
const routines:Routine[]=[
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

export const recoveryModalities:SharedProgram[]=routines.map(({slug,category,title,equipment,guidance,steps,days,source})=>{
  const id="recovery-modality-"+slug;
  const weeks=4;
  const activities=Array.from({length:weeks},(_,i)=>days.map(day=>({
    id:`${id}:v1:w${i+1}:d${day}:workout`,week:i+1,day,title,kind:"workout" as const,points:100,prescription:guidance,
    exercises:steps.map(([name,reps])=>({name,reps,exerciseType:"recovery" as const,sets:1,restSeconds:0})),
    signal:{title,action:"Review routine",evidence:"Record the check or routine once, without increasing pressure or duration."},
  }))).flat();
  return {id,category,title,version:1,status:"review",weeks,sessionsPerWeek:days.length,goal:guidance,
    audience:"Adults looking for a gentle recovery routine.",equipment,activities,progression:[guidance],
    trainingPhases:[{name:"Recovery routine",startWeek:1,endWeek:weeks,rpe:1,focus:guidance}],
    dietaryPreferences:[],exclusions:[],nutritionPolicy:"Use your saved nutrition targets.",sources:[source],
    totalLevels:activities.length,pointsPerLevel:100,
    rewards:activities.map((_,i)=>({id:id+":v1:level:"+(i+1),level:i+1,kind:"currency",asset:"coins",amount:50,name:"coins",fulfillment:"ready"}))};
});
