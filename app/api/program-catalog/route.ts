import { NextResponse } from "next/server";
import {programDifficulty,programIntensity} from "@/lib/programs/programPresentation";
import {programFilterMetadata,programSplitMetadata} from "@/lib/programs/programTaxonomy";
import original from "@/lib/programs/catalog.v1.json";
import endurance from "@/lib/programs/catalog.endurance.json";
import drafts from "@/lib/programs/catalog.expansion.json";

// Public editorial previews only. Enrollment still requires a published database version.
export function GET(request:Request){
 const id=new URL(request.url).searchParams.get("id");
 if(id){const definition=[...original,...drafts,...endurance].find(program=>program.id===id);return definition?NextResponse.json({definition}):NextResponse.json({error:"Program preview not found"},{status:404});}
 return NextResponse.json({programs:[...original,...drafts,...endurance].map(program=>({...programFilterMetadata(program),...programSplitMetadata(program),difficulty:programDifficulty(program),intensity:programIntensity(program),program_id:program.id,version:program.version,title:program.title,category:program.category,goal:program.goal,weeks:program.weeks,sessionsPerWeek:program.sessionsPerWeek,workoutCount:program.activities.filter(activity=>activity.kind==="workout").length,totalLevels:program.totalLevels,status:program.status}))});
}
