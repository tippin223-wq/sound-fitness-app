"use client";
import {useEffect,useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {sessionClockSegments} from "@/lib/planning/sessionClockSegments";
import styles from "./StrengthPlanBuilder.module.css";
export default function TrainingSessionWatch({time,minutes,sessions}:{time?:string;minutes:number;sessions?:{time:string;minutes:number}[]}) {
 const firstPm=Boolean(time&&Number(time.split(":")[0])>=12);
 const [pm,setPm]=useState(firstPm);
 useEffect(()=>setPm(firstPm),[firstPm]);
 const all=sessions?.length?sessions:time?[{time,minutes}]:[];
 const visible=all.flatMap((session,index)=>sessionClockSegments(session.time,session.minutes,pm).map(segment=>({...segment,index})));
 const point=(angle:number)=>({x:50+46*Math.sin(angle*Math.PI/180),y:50-46*Math.cos(angle*Math.PI/180)});
 const accent=pm?"#fb7185":"#67e8f9";
 return <div className={styles.sessionWatch} data-period={pm?"pm":"am"} role="group" aria-label={`${pm?"PM":"AM"} training session clock`}>
 <svg viewBox="0 0 100 100" role="img" aria-label={`${pm?"Noon to midnight":"Midnight to noon"}: ${visible.length ? visible.map(segment=>`${segment.minutes} minutes scheduled`).join(", "):"No sessions"}`}><circle cx="50" cy="50" r="46" fill="#071321" stroke={pm?"#9f3455":"#475569"} strokeWidth="2"/>
 {Array.from({length:12},(_,index)=><line key={index} x1="50" y1={index%3===0?8:10} x2="50" y2={index%3===0?14:13} stroke={index%3===0?"#cbd5e1":"#64748b"} strokeWidth={index%3===0?1.6:1} transform={`rotate(${index*30} 50 50)`}/>)}
 {visible.map((segment,key)=>{const angle=segment.start/720*360,sweep=segment.minutes/720*360,a=point(angle),b=point(angle+sweep),color=(pm?["#fb7185","#fb923c","#fda4af","#fbbf24","#f472b6"]:["#67e8f9","#c084fc","#4ade80","#fbbf24","#93c5fd"])[segment.index%5];return <g key={key}><path d={`M50 50 L${a.x} ${a.y} A46 46 0 ${sweep>180?1:0} 1 ${b.x} ${b.y} Z`} fill={color} fillOpacity=".2"/><circle cx="50" cy="50" r="46" pathLength="100" fill="none" stroke={color} strokeWidth="4" strokeDasharray={`${segment.minutes/720*100} 100`} transform="rotate(-90 50 50)" strokeDashoffset={-angle/360*100}/><path d={`M${a.x} ${a.y} L50 50 L${b.x} ${b.y}`} stroke={color} strokeWidth="1.4" fill="none"/></g>;})}
 <g fill="#94a3b8" fontSize="7" fontWeight="700" textAnchor="middle"><text x="50" y="23">12</text><text x="78" y="53">3</text><text x="22" y="53">9</text><text x="50" y="85">6</text></g>
 </svg><span className={styles.watchPeriodControls}>{pm&&<button type="button" className={styles.watchToAm} aria-label="Show AM sessions" style={{color:"#67e8f9"}} onClick={()=>setPm(false)}><ChevronLeft aria-hidden="true"/></button>}<strong style={{color:accent}}>{pm?"PM":"AM"}</strong>{!pm&&<button type="button" className={styles.watchToPm} aria-label="Show PM sessions" style={{color:"#fb7185"}} onClick={()=>setPm(true)}><ChevronRight aria-hidden="true"/></button>}</span><small className={styles.watchDuration}>{visible.length?`${visible.length} ${visible.length===1?"session":"sessions"} · ${visible.reduce((sum,slot)=>sum+slot.minutes,0)} min`:"No sessions"}</small></div>;
}
