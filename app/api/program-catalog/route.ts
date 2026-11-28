import { NextResponse } from "next/server";
import {programDifficulty,programIntensity} from "@/lib/programs/programPresentation";
import {programFilterMetadata,programSplitMetadata} from "@/lib/programs/programTaxonomy";
import {withCardioProgramming} from "@/lib/programs/cardioProgramming";
import {phasedProgramPreview} from "@/lib/programs/trainingPhases";
import type {SharedProgram} from "@/lib/programs/types";
import original from "@/lib/programs/catalog.v1.json";
import splits from "@/lib/programs/catalog.splits.json";
import endurance from "@/lib/programs/catalog.endurance.json";
import drafts from "@/lib/programs/catalog.expansion.json";

// Public editorial previews only. Enrollment still requires a published database version.
export function GET(request:Request){
 const params=new URL(request.url).searchParams;
 const id=params.get("id"),version=Number(params.get("version"));
 const sources=[...original,...drafts,...endurance,...splits] as SharedProgram[];
 const phased=sources.map(phasedProgramPreview);
 const programs=phased.map(program=>{const next=withCardioProgramming(program);return next===program?program:{...next,version:program.version+1,status:"review" as const,activities:next.activities.map(activity=>({...activity,id:activity.id.replace(`:v${program.version}:`,`:v${program.version+1}:`)})),rewards:next.rewards.map(reward=>({...reward,id:reward.id.replace(`:v${program.version}:`,`:v${program.version+1}:`)}))};});
 if(id){const definition=(version?sources.concat(phased,programs):programs).find(program=>program.id===id&&(!version||program.version===version));return definition?NextResponse.json({definition:withCardioProgramming(definition)}):NextResponse.json({error:"Program preview not found"},{status:404});}
 return NextResponse.json({programs:programs.map(program=>({...programFilterMetadata(program),...programSplitMetadata(program),difficulty:programDifficulty(program),intensity:programIntensity(program),program_id:program.id,version:program.version,title:program.title,category:program.category,goal:program.goal,weeks:program.weeks,sessionsPerWeek:program.sessionsPerWeek,workoutCount:program.activities.filter(activity=>activity.kind==="workout").length,totalLevels:program.totalLevels,status:program.status}))});
}
