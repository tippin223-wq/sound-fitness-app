"use client";

import {useRef,useLayoutEffect,useState,type ReactNode} from "react";
import {Archive, ChevronLeft, ChevronRight, Pause, Play, Plus} from "lucide-react";
import type {LocalWeeklyPlan} from "@/lib/localData/workoutPlanData";
import {MAX_ACTIVE_PLANS_PER_TYPE} from "@/lib/programs/planType";
import styles from "./training-plans.module.css";

type Props={
  type:string;
  plans:LocalWeeklyPlan[];
  renderPlan:(plan:LocalWeeklyPlan)=>ReactNode;
  add:()=>void;
  changeStatus:(plan:LocalWeeklyPlan,status:"active"|"paused"|"draft")=>void;
};

export default function PlanRail({type,plans,renderPlan,add,changeStatus}:Props){
  const rail=useRef<HTMLDivElement>(null);
  const [index,setIndex]=useState(0);
  const position=useRef(0);
  const current=plans[index];
  const full=plans.length>=MAX_ACTIVE_PLANS_PER_TYPE;
  const move=(next:number)=>{
    const el=rail.current;
    if(el)el.scrollTo({left:((next+plans.length)%plans.length)*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  useLayoutEffect(()=>{
    const el=rail.current;
    if(!el)return;
    const observer=new ResizeObserver(()=>{
      if(el.clientWidth)el.scrollLeft=position.current*el.clientWidth;
    });
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  return <div className={styles.planGroup}>
    {plans.length>0&&<div className={styles.planFrame}>
      <div className={styles.planTabs} role="group" aria-label={type+" plans"}>
        {plans.map((plan,i)=><button type="button" key={plan.id} aria-pressed={i===index} title={plan.title} onClick={()=>move(i)}>Plan {i+1}{plan.status==="paused"&&<small className={styles.pausedLabel}>Paused</small>}</button>)}
      </div>
      <div className={styles.planBody}>
        {plans.length>1&&<button className={styles.planArrow} type="button" aria-label={"Previous "+type+" plan"} onClick={()=>move(index-1)}><ChevronLeft/></button>}
        <div className={styles.heroPlanRail} ref={rail} onScroll={event=>{
          event.stopPropagation();
          const el=event.currentTarget;
          if(el.clientWidth){
            position.current=Math.max(0,Math.min(plans.length-1,Math.round(el.scrollLeft/el.clientWidth)));
            setIndex(position.current);
          }
        }}>
          {plans.map((plan,i)=><div key={plan.id} inert={i!==index} className={styles.heroPlanSlide}>{renderPlan(plan)}</div>)}
        </div>
        {plans.length>1&&<button className={styles.planArrow} type="button" aria-label={"Next "+type+" plan"} onClick={()=>move(index+1)}><ChevronRight/></button>}
      </div>
    </div>}
    <div className={styles.slotActions}>
      {!full&&<button type="button" aria-haspopup="dialog" onClick={add}><Plus aria-hidden="true"/>{plans.length?"Add":"Build"} {type.toLowerCase()} plan</button>}
      {current?.status==="paused"?<>
        <button type="button" onClick={()=>changeStatus(current,"active")}><Play aria-hidden="true"/>Resume plan</button>
        <button type="button" onClick={()=>changeStatus(current,"draft")}><Archive aria-hidden="true"/>Move to past plans</button>
      </>:current&&<button type="button" onClick={()=>changeStatus(current,"paused")}><Pause aria-hidden="true"/>Pause plan</button>}
    </div>
  </div>;
}
