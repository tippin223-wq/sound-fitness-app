"use client";
import {PersonStanding,Target,X} from "lucide-react";
import GoalScheduleDial from "./GoalScheduleDial";
import {normalizePriorityDistribution,adjustPriorityDistribution,type GoalPriorityDistribution} from "@/lib/planning/goalPriorityDistribution";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function GoalPriorityAllocation({areas,value,onChange,onRemove}:{areas:string[];value?:GoalPriorityDistribution;onChange:(value:GoalPriorityDistribution)=>void;onRemove:(area:string)=>void}) {
 const plan=normalizePriorityDistribution(areas,value);
 return <>{[{key:"wholeBody",label:"Whole body",share:plan.wholeBody},...areas.map(area=>({key:area,label:area,share:plan.areas[area]}))].map(({key,label,share})=><div key={key} className={styles.priorityAllocationDial} data-whole-body={key==="wholeBody"}>
  <GoalScheduleDial openArc inlineUnit arcDegrees={270} label={`${label} training share`} labelContent={<span>{label}</span>} unit="%" value={String(share)} min={0} max={100} step={5} centerIcon={key==="wholeBody"?<PersonStanding/>:<Target/>} onChange={next=>onChange(adjustPriorityDistribution(areas,plan,key,Number(next)))}/>
  {key!=="wholeBody"&&<button type="button" className={styles.removePriorityArea} aria-label={`Remove ${label} priority`} onClick={()=>onRemove(key)}><X aria-hidden="true"/></button>}
 </div>)}</>;
}
