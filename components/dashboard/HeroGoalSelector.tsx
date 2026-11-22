"use client";
import {useState,useSyncExternalStore} from "react";
import {ChevronLeft,ChevronRight,Check,Flag} from "lucide-react";
import Link from "@/components/IntentLink";
import {ROUTES} from "@/lib/routes";
import {planningKeys,planningRecordVersion,subscribePlanning,readPlanning,planningOwner,planningAccountGeneration} from "@/lib/planning/store";
import {activateBankGoal,validGoalBank} from "@/lib/planning/goalBank";
import {saveGoalsRecord,type GoalState} from "@/lib/planning/goals";
import GoalIdentityIcon from "./GoalIdentityIcon";
import styles from "./HeroGoalSelector.module.css";
export default function HeroGoalSelector({className}:{className?:string}){
 const version=useSyncExternalStore(subscribePlanning,()=>planningRecordVersion(planningKeys.goals),()=>"");
 const record=version?readPlanning<Partial<GoalState>>(planningKeys.goals,{}):{};
 const bank=validGoalBank(record.goalBank)?record.goalBank.filter(goal=>goal.savedAt&&!goal.completedAt&&goal.snapshot):[];
 const [browsedId,setBrowsedId]=useState<string|null>(null),[error,setError]=useState("");
 const selected=bank.find(goal=>goal.id===browsedId)||bank.find(goal=>goal.id===record.activeGoalId)||bank[0];
 const index=selected?bank.findIndex(goal=>goal.id===selected.id):0,active=selected?.id===record.activeGoalId;
 const move=(direction:number)=>{const next=bank[index+direction];if(next){setBrowsedId(next.id);setError("");}};
 const activate=()=>{if(!selected)return;try{saveGoalsRecord(activateBankGoal({goalBank:record.goalBank,activeGoalId:record.activeGoalId},selected.id) as GoalState,undefined,{account:planningOwner(),generation:planningAccountGeneration(),version});setError("");}catch(cause){setError(cause instanceof Error?cause.message:"Could not change your active goal.");}};
 return <div className={`${styles.root} ${className || ""}`} data-hero-profile-tone="gold" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
  <span className={styles.icon}><GoalIdentityIcon name={selected?.snapshot?.goalIcon}/></span>
  <div className={styles.copy}><div className={styles.top}><span>{selected?active?"Active goal":"Saved goal":"Your goals"}</span>{bank.length>1&&<span>{index+1} / {bank.length}</span>}</div>
  <div className={styles.goalRow}>{bank.length>1&&<button type="button" aria-label="Previous saved goal" disabled={index===0} onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button>}<Link href={ROUTES.dashboard.goals} title={selected?.title} className={styles.name}>{selected?.title || "Choose a goal"}</Link>{bank.length>1&&<button type="button" aria-label="Next saved goal" disabled={index>=bank.length-1} onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button>}</div>
  <div className={styles.bottom}>{selected?<><span className={styles.directions}>{selected.snapshot?.planDirections?.join(" + ") || "Saved goal"}</span>{active?<span className={styles.active}><Check aria-hidden="true"/>Selected</span>:<button type="button" onClick={activate}><Flag aria-hidden="true"/>Make active</button>}</>:<Link href={ROUTES.dashboard.goals}>Create or select a saved goal</Link>}</div>
  {error&&<span role="alert" className={styles.error}>{error}</span>}</div>
 </div>;
}
