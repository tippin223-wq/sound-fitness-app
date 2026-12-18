import {exerciseAnatomy,supportedSteps,type Area} from "../training/exerciseAnatomy";
import type {SessionExercise} from "./sessionExercises";

// An unknown setup must never be inferred to unload a protected area.
export function supportedForCare(areas:Area[],name:string,id?:string){
 const expected=Object.entries(supportedSteps).find(([,step])=>step===name)?.[0];
 if(!expected||(id!==undefined&&id!==expected))return false;
 const anatomy=exerciseAnatomy(name);
 return areas.every(area=>anatomy[area]?.compression==="Minimal"&&anatomy[area]?.tension==="Minimal");
}
export function careIssue(areas:Area[]|undefined,exercises:SessionExercise[]){
 if(!areas?.length)return "";
 for(const e of exercises){
  const id="libraryId" in e?String(e.libraryId):undefined;
  if(!supportedForCare(areas,e.name,id)||e.exerciseChoice||e.modifier||e.semanticModifierIds?.length)
   return `Remove or reset ${e.name}. This plan keeps the ${areas.join(" and ").toLowerCase()} supported.`;
 }
 const packs=exercises.filter(e=>e.name===supportedSteps["recovery-cold-pack"]);
 if(packs.length>1||packs.some(e=>e.sets!==1||e.intervals?.length||e.setTargets?.length||!/^5 min on one (knee|thigh)$/.test(e.reps)))
  return "Use only the programmed cold pack application.";
 return "";
}
