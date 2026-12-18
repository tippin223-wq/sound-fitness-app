import {mobilityLibrary,preparationGuidance} from "../training/sessionPreparation";
import type {ProgramActivity,SharedProgram} from "./types";

const routines=[
  {area:"Upper",weeks:4,targets:"chest, shoulders and sides",moves:["chest","shoulder","lat"]},
  {area:"Lower",weeks:6,targets:"hips, thighs and calves",moves:["hip-flexor","quad","hamstring","figure-four","calf"]},
  {area:"Full",weeks:8,targets:"shoulders, chest, hips and legs",moves:["shoulder","chest","lat","hip-flexor","quad","hamstring","calf"]},
];

export const flexibilityPrograms:SharedProgram[]=routines.map(({area,weeks,targets,moves})=>{
  const id="flexibility-"+area.toLowerCase()+"-body";
  const title=area+"-Body Flexibility";
  const progression=["Ease into each stretch until you feel mild tension. Breathe normally and stop if it hurts.",
    "When the first round feels comfortable, repeat each hold once. Keep the range gentle."];
  const activities:ProgramActivity[]=[];
  for(let week=1;week<=weeks;week++){
    const phase=week<=weeks/2?0:1;
    for(const day of [1,3,5]){
      const exercises=moves.map(move=>{
        const stretch=mobilityLibrary.find(item=>item.id==="mobility-"+move)!;
        return {name:stretch.name,sets:phase+1,reps:stretch.reps,restSeconds:stretch.restSeconds};
      });
      const session=title+" · Session "+((day+1)/2);
      activities.push({id:id+`:v1:w${week}:d${day}:workout`,week,day,kind:"workout",title:session,points:100,
        prescription:"Warm up with easy movement first. "+progression[phase],exercises,
        signal:{title:session,action:"Open session",evidence:"A saved record linked to this scheduled activity"}});
    }
  }
  return {id,version:1,title,category:"Flexibility",weeks,sessionsPerWeek:3,status:"review",
    goal:"Build a gentle stretching routine for your "+targets+".",
    audience:"Beginner-friendly stretching for adults.",equipment:["Bodyweight"],progression,activities,
    trainingPhases:progression.map((focus,i)=>({name:i?"Repeat comfortable holds":"Gentle holds",focus,rpe:2,startWeek:i*weeks/2+1,endWeek:(i+1)*weeks/2})),
    dietaryPreferences:[],exclusions:[],nutritionPolicy:"Use your saved nutrition targets.",sources:preparationGuidance.sources,
    totalLevels:activities.length,pointsPerLevel:100,
    rewards:activities.map((_,i)=>({id:id+":v1:level:"+(i+1),level:i+1,kind:"currency",asset:"coins",amount:50,name:"coins",fulfillment:"ready"}))};
});
