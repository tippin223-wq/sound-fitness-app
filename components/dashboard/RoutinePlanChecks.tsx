"use client";
import {useEffect,useMemo,useState,useSyncExternalStore} from "react";
import {createPortal} from "react-dom";
import {Check,Info} from "lucide-react";
import type {GoalState} from "@/lib/planning/goals";
import type {SharedProgram} from "@/lib/programs/types";
import {inspectWorkoutPlans} from "@/lib/localData/workoutPlanData";
import {planningRecordVersion,planningKeys,subscribePlanning} from "@/lib/planning/store";
import {usePlanningDay} from "@/lib/planning/usePlanningDay";
import {linkedPlans,routineTrainingCoverage,routineNutritionCoverage,type Coverage} from "@/lib/planning/routineCoverage";
import styles from "./RoutinePlanChecks.module.css";

const checking={checked:false,detail:"Checking scheduled meals…"};
const unavailable={checked:false,detail:"Saved plans need review before coverage can be verified."};
const getVersion=()=>planningRecordVersion(planningKeys.plans);

export default function RoutinePlanChecks({goals,kind}:{goals:Partial<GoalState>;kind:"physical"|"nutrition"}){
 const version=useSyncExternalStore(subscribePlanning,getVersion,()=>"");
 const today=usePlanningDay();
 const [open,setOpen]=useState(false);
 const inspected=useMemo(()=>version?inspectWorkoutPlans():{plans:[],issue:null},[version]);
 const physical=kind==="physical";
 const {activeGoalId,targetCalories}=goals;
 const request=useMemo(()=>({activeGoalId,targetCalories,inspected,today}),[activeGoalId,targetCalories,inspected,today]);
 const [result,setResult]=useState<{request:typeof request;coverage:Coverage}>();
 useEffect(()=>{
  if(physical||!today||inspected.issue||!activeGoalId)return;
  const controller=new AbortController();
  const {signal}=controller;
  async function checkMeals(){
   const plans=linkedPlans(inspected.plans,activeGoalId).filter(plan=>plan.settings?.programType==="Nutrition");
   if(!plans.length)return routineNutritionCoverage(request,[],today,()=>null);
   const [{savedMenu},{nutritionMenuCalories}]=await Promise.all([import("@/lib/nutrition/savedMenu"),import("@/lib/nutrition/nutritionProgramDirection")]);
   const menus=new Map<string,SharedProgram>();
   await Promise.all(plans.map(async plan=>{
    let menu=savedMenu(plan);
    const id=plan.settings?.catalogProgramId;
    if(!menu&&id){
     const params=new URLSearchParams({id,version:plan.settings?.catalogProgramVersion||"1"});
     const response=await fetch("/api/program-catalog?"+params,{signal});
     if(response.ok)menu=savedMenu(plan,(await response.json()).definition);
    }
    if(menu)menus.set(plan.id,menu);
   }));
   return routineNutritionCoverage(request,plans,today,(plan,day)=>{
    const menu=menus.get(plan.id);
    return menu?day>menu.weeks*7?0:nutritionMenuCalories(menu,day):null;
   });
  }
  void checkMeals().then(coverage=>{if(!signal.aborted)setResult({request,coverage});})
   .catch(()=>{if(!signal.aborted)setResult({request,coverage:unavailable});});
  return ()=>controller.abort();
 },[physical,request,inspected,activeGoalId,today]);
 const coverage=inspected.issue?unavailable:physical?routineTrainingCoverage(goals,inspected.plans,today):result?.request===request?result.coverage:checking;
 const label=physical?"Physical training plan":"Nutrition plan";
 return <span className={styles.root}>
  {physical&&<span className={styles.heading}>Scheduled</span>}
  <span className={styles.check} role="checkbox" aria-label={`${label} scheduled for your goal`} aria-checked={coverage.checked} aria-readonly="true">{coverage.checked&&<Check aria-hidden="true"/>}</span>
  <button type="button" className={styles.info} aria-label={`${label} scheduling requirements`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Info aria-hidden="true"/></button>
  {open&&createPortal(<dialog className={styles.dialog} aria-label={`${label} scheduling requirements`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}>
   <button type="button" aria-label="Close plan requirements" onClick={()=>setOpen(false)}>×</button>
   <h3>{label}</h3><p>{coverage.detail}</p>
   <p>{physical?"Each distinct workout time counts once, Monday through Sunday.":"Calories come from the portions in today’s planned meals."} Only active plans linked to this goal count. You don’t need to log completion.</p>
  </dialog>,document.body)}
 </span>;
}
