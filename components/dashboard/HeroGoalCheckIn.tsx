"use client";
import {useEffect,useState} from "react";
import {CalendarMonthIcon} from "./CalendarMonthHeading";
import {calendarMonthColor} from "@/lib/calendar-themes";
import {goalCheckInDates} from "@/lib/planning/goalCheckInDates";
import {localDate,validDateOnly} from "@/lib/planning/dates";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function HeroGoalCheckIn({start,end,frequency,effectsActive=true}:{start:string;end:string;frequency:string;effectsActive?:boolean}){
 const [face,setFace]=useState(0),[today,setToday]=useState(()=>localDate());
 useEffect(()=>{if(!effectsActive)return;setFace(0);setToday(localDate());const timer=setInterval(()=>{if(document.visibilityState!=="visible")return;setToday(localDate());setFace(value=>1-value);},4000);return()=>clearInterval(timer);},[effectsActive]);
 if(!validDateOnly(end))return null;
 const next=goalCheckInDates(start,end,frequency).find(date=>date>=today) || end;
 const finalIsNext=next===end,encouragement=end<today?"Time to reflect":end===today?"You've got this":"Almost there";
 const shown=finalIsNext?end:face===0?next:end;
 const date=new Date(`${shown}T12:00:00`),days=Math.round((Date.parse(shown)-Date.parse(today))/86400000);
 const when=days===0?"Today":`${Math.abs(days)} ${Math.abs(days)===1?"day":"days"} ${days>0?"away":"ago"}`;
 return <span className={`${styles.heroMetric} ${styles.heroCheckInMetric}`}>
  <span className="sr-only">Next check-in {next}. Final check-in {end}.</span>
  <span className={styles.heroCheckInFace} key={face} aria-hidden="true">{finalIsNext&&face===1?<><small>Final check-in</small><strong>{encouragement}</strong></>:<><small>{finalIsNext||face===1?"Final check-in":"Next check-in"}</small><strong style={{color:calendarMonthColor(date.getMonth())}}><span><CalendarMonthIcon month={date.getMonth()}/>{date.toLocaleDateString(undefined,{month:"short"})}</span> {date.getDate()}</strong><small>{when}</small></>}</span>
 </span>;
}
