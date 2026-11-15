"use client";
import {useId,useRef,useState} from "react";
import {ChevronDown,Flag} from "lucide-react";
import styles from "@/app/dashboard/goals/goals.module.css";
const names:Record<string,string[]>={
 "Build Muscle":["Build lean muscle","Build stronger glutes","Build my legs","Build my chest","Build my back","Build my shoulders","Build my arms","Build my calves","Strengthen my core","My next muscle-building chapter"],
 "Lose Fat":["Lose fat, keep my strength","Feel stronger and leaner"],
 Strength:["My next strength milestone","Build stronger legs","Strengthen my upper body","Build a stronger back","Improve my chest strength","Build stronger shoulders","Improve my grip strength","Build strength with consistency"],
 Conditioning:["Build my endurance","Go farther with confidence"],
 Mobility:["Move with more freedom","Improve my shoulder mobility","Improve my hip mobility","Improve my ankle mobility","Improve my upper-back mobility","Improve my everyday mobility"],
 Recovery:["Return to training confidently","Build a comfortable training routine"],
 Performance:["Prepare for my next challenge","Take my performance further"],
 "General Health":["Build a healthier routine","Make movement a habit"]
};
export default function GoalNameField({value,onChange,directions}:{value:string;onChange:(value:string)=>void;directions:string[]}) {
 const id=useId(), input=useRef<HTMLInputElement>(null),field=useRef<HTMLDivElement>(null),popup=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false);
 const suggestions=[...new Set([...directions.flatMap(direction=>names[direction]||[]),...Object.values(names).flat()])];
 function toggle(){const node=popup.current,rect=field.current?.getBoundingClientRect();if(!node||!rect)return;
 if(node.matches(":popover-open")){node.hidePopover();return;}
 node.style.left=`${Math.max(12,Math.min(rect.left,window.innerWidth-Math.min(rect.width,480)-12))}px`;
 node.style.top=`${rect.bottom+5}px`;node.style.width=`${Math.min(rect.width,480,window.innerWidth-24)}px`;node.style.maxHeight=`${Math.max(120,Math.min(320,window.innerHeight-rect.bottom-17))}px`;
 node.showPopover();
 }
 return <div className={styles.goalNameField}>
 <label htmlFor={id} className={styles.goalNameHeading}><Flag aria-hidden="true"/>Give your goal a name</label>
 <div ref={field} className={styles.goalNameInputRow}><input id={id} ref={input} value={value} placeholder="e.g. My next strength milestone" maxLength={160} onChange={event=>onChange(event.target.value)}/><button type="button" aria-label="Suggested goal names" aria-haspopup="true" aria-expanded={open} aria-controls={`${id}-suggestions`} onClick={toggle}><ChevronDown aria-hidden="true"/></button></div>
 <div ref={popup} id={`${id}-suggestions`} popover="auto" className={styles.goalNameSuggestions} onToggle={event=>setOpen(event.newState === "open")}>
 <p>Suggested goal names</p>{suggestions.map(name=><button key={name} type="button" onClick={()=>{onChange(name);popup.current?.hidePopover();input.current?.focus();}}><Flag aria-hidden="true"/><span>{name}</span></button>)}
 </div></div>;
}
