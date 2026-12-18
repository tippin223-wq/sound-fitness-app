import {programCategory} from "./programTaxonomy";
import type {SharedProgram,ProgramActivity} from "./types";
import type {SessionExercise} from "./sessionExercises";

const gentle=(name:string,reps:string):SessionExercise=>({name,reps,sets:1,restSeconds:0,exerciseType:"recovery"});
const breathing=gentle("Relaxed breathing","45 sec");
const circles=gentle("Seated ankle circles","20 sec per side");
const rotation=gentle("Seated thoracic rotation","4 slow turns per side");
const shoulder=gentle("Cross-body shoulder stretch","20 sec per side");
const hip=gentle("Seated figure-four stretch","20 sec per side");
const calf=gentle("Wall calf stretch","20 sec per side");
const hamstring=gentle("Supine hamstring stretch","20 sec per side");
const chest=gentle("Wall chest stretch","20 sec per side");

function recoverySequence(program:SharedProgram,rows:SessionExercise[]){
 const result=[...rows];
 const add=(...options:SessionExercise[])=>{
  for(const item of options){
   if(result.length>=5)break;
   if(!result.some(e=>e.name===item.name))result.push(item);
  }
 };
 // Preserve the historical v3 sequence for saved plans only.
 if(program.recoveryAreas?.length)throw new Error("Supported care needs five explicit steps.");
 switch(program.category){
  case "Cold Therapy": case "Leg Elevation":
   add(circles,rotation,shoulder,breathing);
   break;
  case "Compression":
   if(program.id==="recovery-modality-sleeve-mobility"&&result[0]?.name===result[2]?.name){
    result[0]={...result[0],sets:2,restSeconds:20};
    result.splice(2,1);
   }
   add(circles,calf,rotation,breathing);
   break;
  case "Foam Rolling":
   add(calf,hamstring,hip);
   break;
  default:
   if(/shoulder|overhead|upper.body|thoracic|desk.break/i.test(program.title))add(rotation,shoulder,chest,breathing);
   else if(/ankle|runner/i.test(program.title))add(hamstring,hip);
   else add(hip,hamstring,rotation,breathing);
 }
 return result;
}

// These legacy names have no playable exercise record.
const replacements=new Map([
 ["Standing hip extension","Supported side-to-side hip shift"],
 ["Full-body dumbbell practice","Goblet Squat"],
 ["Bent-knee side-lying hip raise","Side plank"],
]);

function mainExercises(program:SharedProgram,activity:ProgramActivity,recovery:boolean){
 const rows=(activity.exercises??[]).map(e=>replacements.has(e.name)?{...e,name:replacements.get(e.name)!}:e);
 if(recovery)return recoverySequence(program,rows);
 if(rows.length>=2)return rows;
 if(!rows.length)throw new Error("Missing workout movements for "+activity.id);
 const name=rows[0]?.name??"";
 const second=/cycling/i.test(name)?"Steady cycling":/row/i.test(name)?"Steady rowing":
   /running|run \/ walk/i.test(name)?"Walking":"Marching in Place";
 return [...rows,{name:second,sets:1,reps:"2 min at easy effort",restSeconds:0,exerciseType:"cardio" as const}];
}

/** Keep saved versions intact. Only issue a new preview when a workout needs more movements. */
export function completeCatalogSessions(program:SharedProgram):SharedProgram{
 const domain=programCategory(program).domain;
 if(domain==="Nutrition"||program.id.startsWith("custom-"))return program;
 const recovery=domain==="Recovery";
 const needsUpdate=(a:ProgramActivity)=>a.kind==="workout"&&((a.exercises?.length??0)<(recovery?5:2)||a.exercises?.some(e=>replacements.has(e.name)));
 if(!program.activities.some(needsUpdate))return program;
 const version=program.version+1;
 const rekey=(id:string)=>id.replace(`:v${program.version}:`,`:v${version}:`);
 const activities=program.activities.map(a=>{
  const id=rekey(a.id);
  if(!needsUpdate(a))return {...a,id};
  const exercises=mainExercises(program,a,recovery);
  const prescription=exercises.map(e=>`${e.name} · ${e.sets>1?e.sets+" × ":""}${e.reps}`).join(" → ");
  return {...a,id,exercises,prescription,signal:{...a.signal,evidence:prescription}};
 });
 const goal=program.id==="recovery-modality-sleeve-mobility"?"Two sets of knee extensions with gentle calf and ankle mobility.":program.goal;
 return {...program,goal,version,status:"review",activities,rewards:program.rewards.map(r=>({...r,id:rekey(r.id)}))};
}
