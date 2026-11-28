import {NextResponse} from "next/server";
import {exerciseWorkload} from "@/lib/training/exerciseWorkload";
import {resolveProgramExercise} from "@/lib/programs/exerciseReferences";
export async function POST(request:Request){
 let input:unknown;try{input=await request.json();}catch{return NextResponse.json({error:"Invalid exercise list"},{status:400});}
 const names=(input as {names?:unknown})?.names;
 if(!Array.isArray(names)||names.length>400||names.some(name=>typeof name!=="string"||name.length>200))return NextResponse.json({error:"Invalid exercise list"},{status:400});
 return NextResponse.json({workloads:Object.fromEntries([...new Set(names as string[])].map(name=>[name,exerciseWorkload(name)])),references:Object.fromEntries([...new Set(names as string[])].map(name=>[name,resolveProgramExercise(name)]))});
}
