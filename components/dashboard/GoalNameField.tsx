"use client";
import {useId,useRef,useState,useLayoutEffect,type CSSProperties} from "react";
import {ChevronDown,Flag,BicepsFlexed,Flame,Dumbbell,Activity,PersonStanding,HeartHandshake,TrendingUp,HeartPulse} from "lucide-react";
import styles from "@/app/dashboard/goals/goals.module.css";
import GoalIdentityIcon,{suggestedGoalIcon} from "./GoalIdentityIcon";
import GoalIconPicker from "./GoalIconPicker";
import GoalChoiceInfo from "./GoalChoiceInfo";
import GoalPromptEffect from "./GoalPromptEffect";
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
const categories:Record<string,{Icon:typeof Flag;color:string}>={
 "Build Muscle":{Icon:BicepsFlexed,color:"#d8b4fe"},"Lose Fat":{Icon:Flame,color:"#fda4af"},Strength:{Icon:Dumbbell,color:"#fde68a"},Conditioning:{Icon:Activity,color:"#7dd3fc"},Mobility:{Icon:PersonStanding,color:"#5eead4"},Recovery:{Icon:HeartHandshake,color:"#c4b5fd"},Performance:{Icon:TrendingUp,color:"#f0abfc"},"General Health":{Icon:HeartPulse,color:"#86efac"},
};
export default function GoalNameField({value,onChange,directions,icon,onIconChange,attention}:{value:string;onChange:(value:string)=>void;directions:string[];icon?:string;onIconChange:(icon:string)=>void;attention?:boolean}) {
 const id=useId(), input=useRef<HTMLTextAreaElement>(null),field=useRef<HTMLDivElement>(null),popup=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false);
 useLayoutEffect(()=>{const node=input.current;if(!node)return;const fit=()=>{node.style.height="auto";node.style.height=`${node.scrollHeight}px`;};fit();const observer=new ResizeObserver(()=>{if(node.clientWidth!==width){width=node.clientWidth;fit();}});let width=node.clientWidth;observer.observe(node);return()=>observer.disconnect();},[value]);
 const seen=new Set<string>();
 const groups=[...new Set([...directions.filter(direction=>direction in names),...Object.keys(names)])].map(category=>({category,items:names[category].filter(name=>{if(seen.has(name))return false;seen.add(name);return true;})})).filter(group=>group.items.length);
 function toggle(){const node=popup.current,rect=field.current?.getBoundingClientRect();if(!node||!rect)return;
 if(node.matches(":popover-open")){node.hidePopover();return;}
 node.style.left=`${Math.max(12,Math.min(rect.left,window.innerWidth-Math.min(rect.width,480)-12))}px`;
 node.style.top=`${rect.bottom+5}px`;node.style.width=`${Math.min(rect.width,480,window.innerWidth-24)}px`;node.style.maxHeight=`${Math.max(120,Math.min(320,window.innerHeight-rect.bottom-17))}px`;
 node.showPopover();
 }
 return <div className={styles.goalNameField}>
 <label htmlFor={id} className={styles.goalNameHeading}><Flag aria-hidden="true"/><GoalPromptEffect active={attention}>Give your goal a name</GoalPromptEffect></label>
 <div className={styles.goalNameInfoAnchor}><GoalChoiceInfo title="Muscle-group training distribution">
  <div className={styles.trainingDistributionHelp}>
   <p>One goal can combine whole-body training with extra attention to a specific area.</p>
   <dl>
    <div><dt>Keep whole-body coverage</dt><dd>Aim to train all major muscle groups at least twice a week.</dd></div>
    <div><dt>Apply emphasis within each goal</dt><dd>Mobility priorities guide movement practice; conditioning priorities guide activity choices; strength and muscle-building priorities guide exercise and set emphasis.</dd></div>
    <div><dt>For muscle-building goals</dt><dd>For muscle growth, around 10 challenging sets per muscle group per week is a useful reference—not a starting requirement for everyone. Build up gradually to work you can recover from.</dd></div>
    <div><dt>Keep the rest of your body in the plan</dt><dd>There is no single ideal percentage for every muscle group. Choose priority areas, then balance the relevant work with your experience, recovery and available training time. Percentages express planning preferences, not measured muscle involvement.</dd></div>
   </dl>
   <p><strong>Example:</strong> “Build stronger glutes” can still be a whole-body goal with extra glute work. Choose the emphasis in Training Priorities.</p>
   <a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noreferrer">ACSM 2026 training guidance ↗</a>
  </div>
 </GoalChoiceInfo></div>
 <div ref={field} className={styles.goalNameInputRow}><button type="button" className={styles.goalIconTrigger} popoverTarget={`${id}-icons`} aria-label="Choose goal icon"><GoalIdentityIcon name={icon}/></button><textarea id={id} ref={input} rows={1} value={value} placeholder="My next strength milestone" maxLength={160} onChange={event=>onChange(event.target.value.replace(/[\r\n]+/g," "))} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();event.currentTarget.blur();}}}/><button type="button" aria-label="Suggested goal names" aria-haspopup="true" aria-expanded={open} aria-controls={`${id}-suggestions`} onClick={toggle}><ChevronDown aria-hidden="true"/></button></div>
 <GoalIconPicker id={`${id}-icons`} value={icon} onChange={onIconChange}/>
 <div ref={popup} id={`${id}-suggestions`} popover="auto" className={styles.goalNameSuggestions} onToggle={event=>setOpen(event.newState === "open")}>
 <p>Suggested goal names</p>{groups.map(({category,items})=>{const {Icon,color}=categories[category];return <section key={category} className={styles.goalNameSuggestionGroup} aria-label={category} style={{"--name-category-color":color} as CSSProperties}>
  <h3><Icon aria-hidden="true"/>{category}</h3>
  {items.map(name=><button key={name} className={styles.goalNameSuggestion} type="button" onClick={()=>{onIconChange(suggestedGoalIcon(name));onChange(name);popup.current?.hidePopover();input.current?.focus();}}><GoalIdentityIcon name={suggestedGoalIcon(name)}/><span>{name}</span></button>)}
 </section>;})}

 </div></div>;
}
