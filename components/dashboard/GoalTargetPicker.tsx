"use client";
import {useState} from "react";
import {createPortal} from "react-dom";
import {Plus,X,Check,Dumbbell,BicepsFlexed,Activity,Bike,Footprints,Waves,Timer,PersonStanding,MoveHorizontal} from "lucide-react";
import {exerciseTargetCatalog,exerciseTargetCategories,type ExerciseTargetCategory} from "@/lib/planning/exerciseTargetCatalog";
import styles from "@/app/dashboard/goals/goals.module.css";
export function GoalTargetIcon({id,className}:{id:string;className?:string}) {
 if(id === "pull-ups")return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h18M6 3v5l4 3m8-8v5l-4 3M10 11v5l-2 5m6-10v5l2 5M10 13h4"/><circle cx="12" cy="8" r="2"/></svg>;
 const Icon=id.includes("cycling")?Bike:id.includes("walking")?Footprints:id.includes("swimming")?Waves:id.includes("plank")||id.includes("wall-sit")?Timer:id.includes("shuttle")||id.includes("t-test")?MoveHorizontal:id.includes("run")||id.includes("burpees")?Activity:id.includes("dips")||id.includes("push-ups")?BicepsFlexed:id.includes("squat")?PersonStanding:Dumbbell;
 return <Icon aria-hidden="true" className={className}/>;
}
export default function GoalTargetPicker({selected,onChoose,onClose,benchmark=false}:{benchmark?:boolean;selected:string[];onChoose:(id:string)=>void;onClose:()=>void}) {
 const [category,setCategory]=useState<ExerciseTargetCategory>("Strength");
 return createPortal(<dialog aria-labelledby="exercise-target-picker-title" className={styles.exerciseTargetDialog} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={onClose}>
 <header><h2 id="exercise-target-picker-title"><Plus aria-hidden="true"/>{benchmark ? "Add a benchmark exercise" : "Add an exercise target"}</h2><button type="button" aria-label="Close exercise target picker" onClick={onClose}><X aria-hidden="true"/></button></header>
 <nav role="tablist" aria-label="Target categories">{exerciseTargetCategories.map(item=><button key={item} type="button" role="tab" aria-selected={category===item} onClick={()=>setCategory(item)}>{item}</button>)}</nav>
 <div role="tabpanel" aria-label={`${category} exercises`} className={styles.exerciseTargetGrid}>{exerciseTargetCatalog.filter(item=>item.category===category).map(item=><button key={item.id} type="button" disabled={selected.includes(item.id)} onClick={()=>onChoose(item.id)}><GoalTargetIcon id={item.id}/><strong>{item.label}</strong><small>{item.unit}</small>{selected.includes(item.id)&&<Check aria-hidden="true"/>}</button>)}</div>
 </dialog>,document.body);
}
