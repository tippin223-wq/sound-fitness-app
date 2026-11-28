"use client";
import {useRef,type CSSProperties} from "react";
import {Activity,CalendarDays,Sparkles} from "lucide-react";
import {dialAngle,dialAngleDelta,dialDragValue,dialPointValue} from "@/lib/profileDial";
import styles from "./ProgramDurationFilters.module.css";
export default function ProgramDurationFilters({weeks,difficulty,recommendation,goal,onWeeks,onDifficulty}:{weeks:string;difficulty:string;recommendation:{weeks:number;difficulty:number};goal:string;onWeeks:(value:string)=>void;onDifficulty:(value:string)=>void}){
 const value=Number(difficulty)||0,duration=Math.min(16,Number(weeks)||recommendation.weeks);
 const weekColors=["#38bdf8","#22d3ee","#2dd4bf","#34d399","#4ade80","#84cc16","#a3e635","#d9e441","#facc15","#fbbf24","#fb923c","#f97316","#fb7185","#f43f5e","#ef4444","#dc2626"];
 const difficultyColors=["#38bdf8","#22d3ee","#2dd4bf","#4ade80","#a3e635","#facc15","#fb923c","#fb7185","#ef4444","#dc2626"];
 const color=difficultyColors[Math.max(0,value-1)];
 const drag=useRef<{id:number;x:number;y:number;angle:number;delta:number;start:number;moved:boolean}|null>(null);
 return <div className={styles.filters}>
  <div className={styles.recommendation}><span className={styles.goalTitle}>{goal}</span><strong><Sparkles aria-hidden="true"/>Goal-based recommendation</strong><b>{recommendation.weeks} weeks · {recommendation.difficulty}/10 difficulty</b><small>Closest schedules, durations and difficulties appear first.</small></div>
  <section className={styles.duration}><h3><CalendarDays aria-hidden="true"/>Duration</h3><output>{duration}<small>{duration===1?"week":"weeks"}</small></output><div className={styles.weekSlider} style={{"--week-color":weekColors[duration-1]} as CSSProperties}><input type="range" aria-label="Program duration in weeks" min={1} max={16} step={1} value={duration} onChange={event=>onWeeks(event.target.value)}/><span className={styles.weekSegments} aria-hidden="true">{Array.from({length:16},(_,index)=><i key={index} data-active={index<duration} data-current={index===duration-1} style={{"--segment-color":weekColors[index]} as CSSProperties}/>)}</span></div><div className={styles.rangeEnds}><span>1 week</span><span>16 weeks</span></div></section>
  <section className={styles.difficulty}><h3>Difficulty</h3><div className={styles.dial} style={{"--difficulty-color":color} as CSSProperties}>
   <svg viewBox="0 0 120 120" role="slider" tabIndex={0} aria-label="Program difficulty" aria-valuemin={1} aria-valuemax={10} aria-valuenow={value||1} aria-valuetext={value?`${value} out of 10`:"Any difficulty"}
    onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();const r=event.currentTarget.getBoundingClientRect();drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,angle:dialAngle(event.clientX-r.left-r.width/2,event.clientY-r.top-r.height/2),delta:0,start:value||1,moved:false};event.currentTarget.setPointerCapture(event.pointerId);}}
    onPointerMove={event=>{const state=drag.current;if(!state||state.id!==event.pointerId)return;event.stopPropagation();if(!state.moved&&Math.hypot(event.clientX-state.x,event.clientY-state.y)<5)return;state.moved=true;const r=event.currentTarget.getBoundingClientRect(),angle=dialAngle(event.clientX-r.left-r.width/2,event.clientY-r.top-r.height/2);state.delta+=dialAngleDelta(state.angle,angle);state.angle=angle;onDifficulty(String(dialDragValue(state.start,state.delta,1,10)));}}
    onPointerUp={event=>{const state=drag.current;if(!state||state.id!==event.pointerId)return;event.stopPropagation();if(!state.moved){const next=dialPointValue(state.angle,1,10);onDifficulty(value===next?"":String(next));}drag.current=null;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
    onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
    onKeyDown={event=>{if(["Delete","Backspace","Escape"].includes(event.key)){event.preventDefault();event.stopPropagation();onDifficulty("");}else if(["ArrowUp","ArrowRight","ArrowDown","ArrowLeft","Home","End"].includes(event.key)){event.preventDefault();event.stopPropagation();onDifficulty(String(event.key==="Home"?1:event.key==="End"?10:Math.max(1,Math.min(10,(value||1)+(["ArrowUp","ArrowRight"].includes(event.key)?1:-1)))));}}}>
    {Array.from({length:10},(_,index)=><circle key={index} cx="60" cy="60" r="49" pathLength="100" fill="none" stroke={index<value?difficultyColors[index]:`${difficultyColors[index]}30`} strokeWidth="8" strokeDasharray="7.5 92.5" strokeDashoffset={-index*10} transform="rotate(-90 60 60)"/>)}
   </svg><button type="button" className={styles.dialCenter} aria-label={value?"Clear difficulty preference":"Use recommended difficulty"} onClick={()=>onDifficulty(value?"":String(recommendation.difficulty))}><Activity aria-hidden="true"/><b>{value||"Any"}{value>0&&<small>/10</small>}</b></button></div><small>{value?"Click the number to use any difficulty":"Any difficulty"}</small>
  </section>
 </div>;
}
