"use client";
import {useEffect,useRef,useState} from "react";
import {CalendarCheck,CalendarDays,CalendarRange,CalendarClock,ChevronLeft,ChevronRight} from "lucide-react";
import {goalCheckInOptions} from "@/lib/planning/goalCheckInDates";
import styles from "@/app/dashboard/goals/goals.module.css";
const icons={weekly:CalendarCheck,fortnightly:CalendarDays,monthly:CalendarRange,twoMonths:CalendarClock};
export default function GoalCheckInChoiceRail({start,end,value,onSelect}:{start:string;end:string;value:string;onSelect:(value:string)=>void}) {
 const options=goalCheckInOptions(start,end),key=options.map(option=>option.value).join("|");
 const [highlight,setHighlight]=useState(()=>Math.max(0,options.findIndex(option=>option.value===value)));
 const rail=useRef<HTMLDivElement>(null);
 useEffect(()=>{setHighlight(Math.max(0,key.split("|").indexOf(value)));},[key,value]);
 useEffect(()=>{const el=rail.current,card=el?.children[highlight] as HTMLElement|undefined;if(!el||!card)return;el.scrollTo({left:el.scrollLeft+card.getBoundingClientRect().left-el.getBoundingClientRect().left-(el.clientWidth-card.offsetWidth)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});},[highlight,key]);
 return <><div ref={rail} className={styles.checkInChoiceRail} aria-label="Check-in frequency options">
  {options.map((option,index)=>{const Icon=icons[option.value];return <button type="button" key={option.value} className={styles.checkInChoiceOption} aria-pressed={value===option.value} data-highlighted={highlight===index} onClick={()=>{setHighlight(index);onSelect(option.value);}}><Icon aria-hidden="true"/><strong>{option.label}</strong></button>;})}
 </div>{options.length>3&&<nav className={styles.checkInFrequencyArrows} aria-label="Highlight check-in frequency"><button type="button" aria-label="Highlight previous check-in frequency" disabled={highlight===0} onClick={()=>setHighlight(index=>Math.max(0,index-1))}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Highlight next check-in frequency" disabled={highlight>=options.length-1} onClick={()=>setHighlight(index=>Math.min(options.length-1,index+1))}><ChevronRight aria-hidden="true"/></button></nav>}</>;
}
