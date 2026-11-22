"use client";
import {useSyncExternalStore,useState} from "react";
import {createPortal} from "react-dom";
import {Check,Info} from "lucide-react";
import type {GoalState} from "@/lib/planning/goals";
import {inspectWorkoutPlans} from "@/lib/localData/workoutPlanData";
import {planningRecordVersion,planningKeys,subscribePlanning} from "@/lib/planning/store";
import {routineTrainingCoverage} from "@/lib/planning/routineCoverage";
import styles from "./RoutinePlanChecks.module.css";
export default function RoutinePlanChecks({goals,kind}:{goals:Partial<GoalState>;kind:"physical"|"nutrition"}){
 const version=useSyncExternalStore(subscribePlanning,()=>planningRecordVersion(planningKeys.plans),()=>"");
 const [open,setOpen]=useState(false);
 const inspected=version?inspectWorkoutPlans():{plans:[],issue:null};
 const training=inspected.issue?{checked:false,detail:"Saved plans need review before coverage can be verified."}:routineTrainingCoverage(goals,inspected.plans);
 const physical=kind==="physical", checked=physical&&training.checked;
 const label=physical?"Physical training plan":"Nutrition plan";
 return <span className={styles.root}>
  <span className={styles.check} role="checkbox" aria-label={`${label} scheduled for your goal`} aria-checked={checked} aria-readonly="true">{checked&&<Check aria-hidden="true"/>}</span>
  <button type="button" className={styles.info} aria-label={`${label} scheduling requirements`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Info aria-hidden="true"/></button>
  {open&&createPortal(<dialog className={styles.dialog} aria-label={`${label} scheduling requirements`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" aria-label="Close plan requirements" onClick={()=>setOpen(false)}>×</button><h3>{label}</h3><p>{physical?"This checks whether you have scheduled enough workouts, for long enough, throughout your goal timeline to meet the sessions, minutes and weekly sets in your saved routine.":"This checks whether a nutrition plan is scheduled throughout your goal timeline and matches your saved calorie and nutrient targets."}</p><p>{physical?training.detail:"Not yet verified. Saved nutrition library items are drafts. Nutrition scheduling and target verification are not available yet, so this stays unchecked."}</p><p>The check is automatic. It means your routine is scheduled, not that you have completed it.</p></dialog>,document.body)}
 </span>;
}
