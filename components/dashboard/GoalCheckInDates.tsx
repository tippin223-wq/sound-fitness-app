"use client";
import {useLayoutEffect,useRef,useState,type CSSProperties} from "react";
import {CalendarDays,CalendarCheck,ChevronLeft,ChevronRight} from "lucide-react";
import {calendarMonthColor} from "@/lib/calendar-themes";
import {goalCheckInDates} from "@/lib/planning/goalCheckInDates";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function GoalCheckInDates({start,end,frequency}:{start:string;end:string;frequency:string}) {
 const dates=goalCheckInDates(start,end,frequency);
 const months = [...new Set(dates.map(date=>date.slice(0,7)))];
 const root=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null);
 const [rows,setRows]=useState(1),[edges,setEdges]=useState({left:false,right:false});
 const updateEdges=()=>{const el=rail.current;if(el)setEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const parent=el.parentElement?.parentElement;
  const measure=()=>{const bottom=parent?.getBoundingClientRect().bottom ?? window.innerHeight;const available=bottom-el.getBoundingClientRect().top-70;setRows(Math.max(1,Math.min(3,Math.floor(available/66))));updateEdges();};
  const observer=new ResizeObserver(measure);observer.observe(el);if(parent)observer.observe(parent);measure();return()=>observer.disconnect();
 },[start,end,frequency]);
 useLayoutEffect(()=>{rail.current?.scrollTo({left:0,behavior:"instant"});updateEdges();},[start,end,frequency,rows]);
 const move=(direction:number)=>{const el=rail.current;if(el)el.scrollBy({left:direction*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
 return <div ref={root} className={styles.checkInDateSchedule}>
 {!frequency?<p>Choose a frequency to see your check-in dates.</p>:!end?<p>Set your target date to see your check-in dates.</p>:dates.length===0?<p>No check-ins fall before your target date with this frequency.</p>:<>
 <div className={styles.checkInDateRail} ref={rail} onScroll={updateEdges} role="list" aria-label="Scheduled goal check-in months">
 {months.map(month=>{const monthDate=new Date(`${month}-01T12:00:00`);return <section role="listitem" key={month} className={styles.checkInMonth} style={{"--check-in-month-color":calendarMonthColor(monthDate.getMonth())} as CSSProperties}>
 <h4><CalendarDays aria-hidden="true"/><span>{monthDate.toLocaleDateString(undefined,{month:"long"})}</span><small>{monthDate.getFullYear()}</small></h4>
 <div role="list" aria-label={`${monthDate.toLocaleDateString(undefined,{month:"long",year:"numeric"})} check-ins`} className={styles.checkInMonthDates} style={{gridTemplateRows:`repeat(${Math.min(rows,dates.filter(date=>date.startsWith(month)).length)},58px)`}}>
 {dates.filter(date=>date.startsWith(month)).map(date=><div role="listitem" className={styles.checkInDateCard} key={date}><CalendarCheck aria-hidden="true"/><span><small>{date === end ? "Final check-in" : `Check-in ${dates.indexOf(date)+1}`}</small><time dateTime={date}>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined,{weekday:"short",day:"numeric"})}</time></span></div>)}
 </div></section>;})}
 </div>
 {(edges.left||edges.right)&&<nav className={styles.goalQuestionArrows} aria-label="Browse check-in dates"><button type="button" disabled={!edges.left} aria-label="Earlier check-in dates" onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" disabled={!edges.right} aria-label="Later check-in dates" onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button></nav>}
 </>}
 </div>;
}
