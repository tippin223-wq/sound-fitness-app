"use client";
import {Flag} from "lucide-react";
import {useRef,type ReactNode} from "react";
import {dialAngle,dialAngleDelta} from "@/lib/profileDial";
import styles from "./GoalWeeklyTimeSplit.module.css";
type SplitGoal={name:string;minutes:number;icon:ReactNode};
export default function GoalTimeSplitDial({first,second,onChange,suggestedFirst,onUseSuggestion}:{first:SplitGoal;second?:SplitGoal;onChange:(firstMinutes:number)=>void;suggestedFirst?:number;onUseSuggestion?:()=>void}) {
 const total=first.minutes+(second?.minutes||0),fraction=total?first.minutes/total:1;
 const sweep=75,firstArc=sweep*fraction;
 const drag=useRef<{id:number;angle:number;delta:number;start:number;x:number;y:number;moved:boolean}|null>(null);
 const commit=(minutes:number)=>{if(second)onChange(Math.max(5,Math.min(total-5,Math.round(minutes/5)*5)));};
 return <div className={styles.sharedDial}>
  <div className={styles.sharedDialRing} role="slider" tabIndex={second?0:undefined} aria-label="Weekly time split between goals" aria-valuemin={second?5:total} aria-valuemax={second?total-5:total} aria-valuenow={first.minutes} aria-valuetext={`${first.name}: ${first.minutes} minutes${second?`, ${second.name}: ${second.minutes} minutes`:""}`} aria-disabled={!second}
   onPointerDown={event=>{if(!second||event.button!==0)return;event.preventDefault();event.stopPropagation();const rect=event.currentTarget.getBoundingClientRect();drag.current={id:event.pointerId,angle:dialAngle(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2),delta:0,start:first.minutes,x:event.clientX,y:event.clientY,moved:false};event.currentTarget.setPointerCapture(event.pointerId);}}
   onPointerMove={event=>{const state=drag.current;if(!state||state.id!==event.pointerId)return;event.preventDefault();event.stopPropagation();if(!state.moved&&Math.hypot(event.clientX-state.x,event.clientY-state.y)<5)return;state.moved=true;const rect=event.currentTarget.getBoundingClientRect(),angle=dialAngle(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2);state.delta=Math.max((5-state.start)/total*270,Math.min((total-5-state.start)/total*270,state.delta+dialAngleDelta(state.angle,angle)));state.angle=angle;commit(state.start+state.delta/270*total);}}
   onPointerUp={event=>{const state=drag.current;if(!state||state.id!==event.pointerId)return;event.stopPropagation();const rect=event.currentTarget.getBoundingClientRect();if(!state.moved&&Math.hypot(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2)>rect.width*.3)commit(Math.min(270,(state.angle+135)%360)/270*total);drag.current=null;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
   onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
   onKeyDown={event=>{if(!second||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key))return;event.preventDefault();event.stopPropagation();commit(event.key==="Home"?5:event.key==="End"?total-5:first.minutes+(["ArrowRight","ArrowUp"].includes(event.key)?5:-5));}}>
   <svg viewBox="0 0 100 100" className={styles.sharedDialArcs} aria-hidden="true">
    <g transform="rotate(135 50 50)">
     <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="#fbbf24" strokeWidth="5" strokeDasharray={`${firstArc} 100`}/>
     {second&&<circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="#fb7185" strokeWidth="5" strokeDasharray={`${sweep-firstArc} 100`} strokeDashoffset={-firstArc}/>}
     {second&&<circle cx={50+45*Math.cos(firstArc/100*2*Math.PI)} cy={50+45*Math.sin(firstArc/100*2*Math.PI)} r="2.3" fill="#fff7e6" stroke="#111827" strokeWidth=".6"/>}
    </g>
   </svg>
   <div className={styles.sharedDialValues} data-single={!second}>
    {[first,...(second?[second]:[])].map((goal,index)=><div key={goal.name} className={styles.sharedDialGoal} data-secondary={index===1}><span className={styles.sharedDialGoalIcon} aria-hidden="true">{goal.icon}</span><small>{index===0?"1st":"2nd"} · {goal.name}</small><strong className={styles.sharedDialDuration}>{goal.minutes>=60&&<span>{Math.floor(goal.minutes/60)}<small>hr</small></span>}{(goal.minutes%60>0||goal.minutes<60)&&<span>{goal.minutes%60}<small>min</small></span>}</strong><span className={styles.sharedDialUnit}>per week</span></div>)}
   </div>
  </div>
  {second&&suggestedFirst!==undefined&&onUseSuggestion&&<button type="button" className={styles.suggestedSplitFlag} aria-label="Use suggested time split" title={`Use suggestion: ${first.name} ${suggestedFirst} min, ${second.name} ${total-suggestedFirst} min`} onClick={onUseSuggestion} style={{left:`${50+45*Math.cos((135+270*suggestedFirst/total)*Math.PI/180)}%`,top:`${50+45*Math.sin((135+270*suggestedFirst/total)*Math.PI/180)}%`}}><span className={styles.suggestedSplitCircle} aria-hidden="true"/><Flag aria-hidden="true"/></button>}
  {second&&<div className={styles.sharedSplitControls}>
   <button type="button" disabled={first.minutes>=total-5} aria-label={`Increase weekly minutes for ${first.name}`} title={`More ${first.name}, less ${second.name}`} onClick={()=>commit(first.minutes+5)}>+</button>
   <button type="button" disabled={first.minutes<=5} aria-label={`Increase weekly minutes for ${second.name}`} title={`More ${second.name}, less ${first.name}`} onClick={()=>commit(first.minutes-5)}>+</button>
  </div>}

 </div>;
}
