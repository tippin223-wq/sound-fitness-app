"use client";
import {useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {ChevronDown,ChevronLeft,ChevronRight} from "lucide-react";
import {usePlanningDay} from "@/lib/planning/usePlanningDay";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function GoalBankSummaryRow({title,flag,expanded,onToggle,controls,children,titleIcons,startDate,startDateISO,leadingIcon}:{title:string;flag:ReactNode;expanded:boolean;onToggle:()=>void;controls:string;children?:ReactNode;titleIcons?:ReactNode;startDate?:string;startDateISO?:string;leadingIcon?:ReactNode}) {
 const today=usePlanningDay();
 const startLabel=startDateISO&&today?(startDateISO<today?"Started":startDateISO===today?"Starts today":"Starts"):"Starts";
 const rail=useRef<HTMLButtonElement>(null);
 const [edges,setEdges]=useState({left:false,right:false});
 const measure=()=>{const el=rail.current;if(el)setEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
 useLayoutEffect(()=>{const el=rail.current;if(!el)return;const observer=new ResizeObserver(measure);observer.observe(el);if(el.firstElementChild)observer.observe(el.firstElementChild);measure();return()=>observer.disconnect();},[children]);
 const move=(direction:number)=>{const el=rail.current;if(el)el.scrollBy({left:direction*Math.max(120,el.clientWidth*.8),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
 return <div className={styles.bankSummaryLayout}>
 <div className={styles.bankSummaryIdentity}>{flag}<button type="button" className={styles.bankWrappedName} aria-expanded={expanded} aria-controls={controls} onClick={onToggle}><span className={styles.bankGoalTitleArtwork}>{titleIcons}{leadingIcon && <span className={styles.bankIdentityIcon}>{leadingIcon}</span>}{title}</span>{startDate && <small className={styles.bankGoalStartDate}>{startLabel}{startLabel!=="Starts today"?` ${startDate}`:""}</small>}</button></div>
 <div className={styles.bankSummaryContent}><button ref={rail} type="button" className={styles.goalBankSummary} aria-haspopup="dialog" aria-label={`Show details for ${title}`} aria-expanded={expanded} aria-controls={controls} onClick={onToggle} onScroll={measure}>{children}<ChevronDown aria-hidden="true" style={{transform:expanded?"rotate(180deg)":undefined}}/></button>
 {(edges.left||edges.right)&&<nav className={styles.goalQuestionArrows} aria-label={`Browse ${title} summary`}><button type="button" disabled={!edges.left} aria-label={`Previous details for ${title}`} onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" disabled={!edges.right} aria-label={`More details for ${title}`} onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button></nav>}
 </div></div>;
}
