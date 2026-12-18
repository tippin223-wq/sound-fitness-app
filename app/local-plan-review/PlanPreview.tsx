"use client";
import {recoveryModalities} from "@/lib/programs/recoveryModalities";
import {withCardioProgramming} from "@/lib/programs/cardioProgramming";
import { useState } from "react";
import ProgramWorkoutReview from "@/components/dashboard/ProgramWorkoutReview";
import { withNutritionMealPlans } from "@/lib/programs/nutritionMealPlans";
import type { SharedProgram } from "@/lib/programs/types";
import {highProteinPrograms} from "@/lib/programs/highProteinPrograms";
import catalog from "@/lib/programs/catalog.v1.json";

const plans = (catalog as unknown as SharedProgram[]).filter(p => ["nutrition","strength","recovery","mobility","cardio"].includes(p.category)).concat(highProteinPrograms,recoveryModalities).map(plan=>withCardioProgramming(plan));
export default function PlanPreview() {
  const [original, setOriginal] = useState(() => withNutritionMealPlans(plans.find(p => p.category==="nutrition")!));
  const [program, setProgram] = useState(original);
  return <main style={{maxWidth:1000,width:"100%",margin:"0 auto",padding:"10px",color:"white",background:"#020713",height:"100dvh",display:"flex",flexDirection:"column"}}>
    <div style={{display:"flex",gap:10,alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
      <span style={{color:"#a5f3fc",fontSize:13,fontWeight:700}}>Sound Fitness · Plan preview</span>
      <select aria-label="Preview plan" style={{background:"#101d30",padding:6,borderRadius:8,maxWidth:"51%",fontSize:13}} value={program.id} onChange={e=>{const next=withNutritionMealPlans(plans.find(p=>p.id===e.target.value)!);setOriginal(next);setProgram(next);}}>
        {plans.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
    </div>
    <ProgramWorkoutReview key={program.id} initialProgram={program} programId={program.id} version={program.version} onLoad={setProgram} onProgramChange={setProgram} hasProgramChanges={program!==original} onResetProgram={()=>setProgram(original)} planStartDate="2026-12-17" />
  </main>
}
