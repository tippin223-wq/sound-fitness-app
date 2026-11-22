"use client";
import {useRef,useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {goalIconPages} from "./GoalIdentityIcon";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function GoalIconPicker({id,value,onChange}:{id:string;value?:string;onChange:(value:string)=>void}){
 const popup=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null);
 const [page,setPage]=useState(0);
 const move=(index:number,instant=false)=>{const next=Math.max(0,Math.min(goalIconPages.length-1,index));setPage(next);const el=rail.current;if(el)el.scrollTo({left:next*el.clientWidth,behavior:instant||window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
 return <div ref={popup} id={id} popover="auto" className={`${styles.goalIconBank} ${styles.pagedGoalIconBank}`} onToggle={event=>{if(event.newState==="open"){const selected=goalIconPages.findIndex(group=>group.items.some(item=>item.id===value));requestAnimationFrame(()=>move(Math.max(0,selected),true));}}}>
  <h3>Choose your goal icon</h3>
  <div ref={rail} className={styles.goalIconPages} onScroll={event=>{const el=event.currentTarget;if(el.clientWidth)setPage(Math.max(0,Math.min(goalIconPages.length-1,Math.round(el.scrollLeft/el.clientWidth))));}}>
   {goalIconPages.map((group,index)=><section key={group.title} aria-label={`${group.title}, page ${index+1}`} className={styles.goalIconPage} style={{color:group.color}}><h4>{group.title}</h4><div className={styles.goalIconPageGrid}>{group.items.map(item=><button type="button" key={item.id} aria-label={item.label} aria-pressed={(value||"flag")===item.id} style={{color:item.color}} onClick={()=>{onChange(item.id);popup.current?.hidePopover();}}><item.Icon aria-hidden="true"/><span>{item.label}</span></button>)}</div></section>)}
  </div>
  <nav className={styles.goalIconPageNav} aria-label="Goal icon pages"><button type="button" aria-label="Previous icon page" disabled={page===0} onClick={()=>move(page-1)}><ChevronLeft aria-hidden="true"/></button><span aria-live="polite">Page {page+1} of {goalIconPages.length}</span><button type="button" aria-label="Next icon page" disabled={page===goalIconPages.length-1} onClick={()=>move(page+1)}><ChevronRight aria-hidden="true"/></button></nav>
 </div>;
}
