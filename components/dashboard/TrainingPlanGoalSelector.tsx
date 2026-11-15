"use client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Activity,BicepsFlexed,ChevronDown,Check,Dumbbell,Flag,Flame,HeartHandshake,HeartPulse,PersonStanding,Scale,Target,TrendingUp} from "lucide-react";
import type {GoalBankEntry} from "@/lib/planning/goalBank";
import styles from "./TrainingPlanGoalSelector.module.css";
const icons:Record<string,typeof Target>={"Build Muscle":BicepsFlexed,"Lose Fat":Flame,Strength:Dumbbell,Maintain:Scale,"General Health":HeartPulse,Mobility:PersonStanding,Conditioning:Activity,Recovery:HeartHandshake,Performance:TrendingUp};
function GoalIcons({goal}:{goal?:GoalBankEntry}){
 const directions=goal?.snapshot?.planDirections || [];
 return <span className={styles.icons} aria-hidden="true">{directions.length?directions.slice(0,2).map((direction,index)=>{const Icon=icons[direction] || Target;return <Icon key={direction} data-secondary={index===1}/>;}):<Target/>}</span>;
}
function timeline(goal:GoalBankEntry){const start=goal.snapshot?.goalStartDate || goal.createdAt?.slice(0,10),end=goal.reviewDate || goal.snapshot?.goalDeadline;const format=(date:string)=>new Date(`${date}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"});return start&&end?`${format(start)} – ${format(end)}`:"";}
export default function TrainingPlanGoalSelector({goals,value,activeGoalId,onChange}:{goals:GoalBankEntry[];value:string;activeGoalId?:string;onChange:(value:string)=>void}){
 const [open,setOpen]=useState(false),[top,setTop]=useState(0);
 const trigger=useRef<HTMLButtonElement>(null),popup=useRef<HTMLDivElement>(null);
 const selected=goals.find(goal=>goal.id===value);
 const available=goals.filter(goal=>goal.savedAt&&!goal.completedAt);
 useLayoutEffect(()=>{if(!open)return;const position=()=>setTop(trigger.current?.getBoundingClientRect().bottom || 0);position();window.addEventListener("resize",position);document.addEventListener("scroll",position,true);return()=>{window.removeEventListener("resize",position);document.removeEventListener("scroll",position,true);};},[open]);
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{const target=event.target as Node;if(!popup.current?.contains(target)&&!trigger.current?.contains(target))setOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setOpen(false);trigger.current?.focus();}};document.addEventListener("pointerdown",outside,true);document.addEventListener("keydown",escape,true);return()=>{document.removeEventListener("pointerdown",outside,true);document.removeEventListener("keydown",escape,true);};},[open]);
 const choose=(id:string)=>{onChange(id);setOpen(false);trigger.current?.focus();};
 return <div className={styles.root}><span className={styles.label}>Goal</span><button ref={trigger} type="button" className={styles.trigger} aria-label="Goal to link to this plan" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><span className={styles.selectedGoalContent}><GoalIcons goal={selected}/><strong>{selected?.title || "No linked goal"}</strong></span><ChevronDown/></button>
 {open&&createPortal(<div ref={popup} className={styles.popup} style={{top,maxHeight:`calc(100dvh - ${top}px - 8px)`}} role="dialog" aria-label="Choose a goal to link"><div className={styles.heading}><Target aria-hidden="true"/>Link a saved goal</div><button type="button" className={styles.option} aria-pressed={!value} onClick={()=>choose("")}><GoalIcons/><span><strong>No linked goal</strong><small>Explore programs independently</small></span>{!value&&<Check className={styles.check}/>}</button>{available.map(goal=><button type="button" key={goal.id} className={styles.option} aria-pressed={value===goal.id} onClick={()=>choose(goal.id)}><GoalIcons goal={goal}/><span><strong>{goal.title}</strong><small>{timeline(goal)}</small></span>{goal.id===activeGoalId&&<span className={styles.active}><Flag aria-hidden="true"/>Active</span>}{goal.id===value&&<Check className={styles.check}/>}</button>)}</div>,trigger.current?.closest("dialog") || document.body)}</div>;
}
