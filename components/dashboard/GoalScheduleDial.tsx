"use client";

import { useRef, type ReactNode } from "react";
import { dialAngle, dialAngleDelta, dialDragValue, dialPointValue } from "@/lib/profileDial";
import styles from "@/app/dashboard/goals/goals.module.css";

export default function GoalScheduleDial({label, unit, value, min, max, step, onChange, baseline, weeklySegments = false, centerIcon, openArc = false, arcDegrees = 300, valueDetail, inlineUnit = false, labelContent}: {
  label: string; unit: string; value: string; min: number; max: number; step: number; onChange: (value: string) => void; baseline?: number; weeklySegments?: boolean; centerIcon?: ReactNode; openArc?: boolean; arcDegrees?: number; valueDetail?: ReactNode; inlineUnit?: boolean; labelContent?: ReactNode;
}) {
  const count = Math.ceil((max - min) / step);
  const numeric = Math.max(min, Math.min(max, Number(value) || min));
  const index = Math.round((numeric - min) / step);
  const drag = useRef<{id: number; angle: number; delta: number; start: number; moved: boolean; x: number; y: number} | null>(null);
  const commit = (next: number) => onChange(String(Math.min(max, min + Math.max(0, Math.min(count, Math.round(next))) * step)));
  const differenceColor = baseline !== undefined && numeric < baseline ? "#c084fc" : "#fbbf24";
  const weightPosition = (weight: number) => {
    if (baseline === undefined) return 0;
    const span = weight < baseline ? baseline - min : max - baseline;
    return span > 0 ? Math.max(-150, Math.min(150, (weight - baseline) / span * 150)) : 0;
  };
  const commitWeightPosition = (position: number) => {
    if (baseline === undefined) return;
    const bounded = Math.max(-150, Math.min(150, position));
    const span = bounded < 0 ? baseline - min : max - baseline;
    onChange(String(Math.max(min, Math.min(max, Math.round((baseline + bounded / 150 * span) / step) * step))));
  };
  const weeklyHeat = ["#38bdf8", "#22d3ee", "#34d399", "#facc15", "#fb923c", "#f97316", "#ef4444"][Math.max(0, Math.min(6, Math.round(numeric) - 1))];
  const weeklyBackground = `conic-gradient(${Array.from({length: 7}, (_, day) => {
    const start = day * 360 / 7;
    const end = (day + 1) * 360 / 7;
    return `${value && day < numeric ? weeklyHeat : "#33415570"} ${start}deg ${end - 3}deg, #111622 ${end - 3}deg ${end}deg`;
  }).join(", ")})`;
  const arcStart=(90+(360-arcDegrees)/2)*Math.PI/180,arcEnd=arcStart+arcDegrees*Math.PI/180;
  const openArcPath=`M ${50+47*Math.cos(arcStart)} ${50+47*Math.sin(arcStart)} A 47 47 0 ${arcDegrees>180?1:0} 1 ${50+47*Math.cos(arcEnd)} ${50+47*Math.sin(arcEnd)}`;
  const targetArc = (weightPosition(numeric) + 150) / 360 * 100;
  return <div className={styles.scheduleDialControl}>
    {baseline === undefined && <span>{labelContent ?? label}</span>}
    <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={numeric} aria-valuetext={value ? `${numeric} ${unit}` : "Not set"} className={styles.scheduleDial}
      style={{position: "relative", background: openArc ? "transparent" : weeklySegments ? weeklyBackground : baseline === undefined ? `conic-gradient(var(--goal-dial-color, #fbbf24) ${value ? Math.max(0, (numeric - min) / (max - min)) * 100 : 0}%, #33415570 0)` : "transparent"}}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.stopPropagation();
        const rect = event.currentTarget.getBoundingClientRect();
        const angle = dialAngle(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
        drag.current = {id: event.pointerId, angle, delta: 0, start: baseline === undefined ? index : weightPosition(numeric), moved: false, x: event.clientX, y: event.clientY};
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const state = drag.current;
        if (!state || event.pointerId !== state.id) return;
        event.preventDefault(); event.stopPropagation();
        if (!state.moved && Math.hypot(event.clientX-state.x,event.clientY-state.y) < 5) return;
        state.moved = true;
        const rect = event.currentTarget.getBoundingClientRect();
        const angle = dialAngle(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2);
        if (baseline !== undefined) {
          state.delta = Math.max(-150 - state.start, Math.min(150 - state.start, state.delta + dialAngleDelta(state.angle, angle)));
          state.angle = angle;
          commitWeightPosition(state.start + state.delta);
          return;
        }
        const degrees = openArc ? arcDegrees / count : 360 / (count + 1);
        state.delta = Math.max(-state.start * degrees, Math.min((count-state.start)*degrees,state.delta+dialAngleDelta(state.angle,angle)));
        state.angle = angle;
        commit(openArc ? state.start + state.delta / degrees : dialDragValue(state.start,state.delta,0,count));
      }}
      onPointerUp={event => {
        const state = drag.current;
        if (!state || state.id !== event.pointerId) return;
        event.stopPropagation();
        if (!state.moved) {
          if (baseline === undefined) commit(openArc ? Math.min(arcDegrees,(state.angle+arcDegrees/2)%360) / arcDegrees * count : dialPointValue(state.angle,0,count));
          else commitWeightPosition(state.angle > 180 ? state.angle - 360 : state.angle);
        }
        drag.current = null;
        if(event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={()=>{drag.current=null;}}
      onLostPointerCapture={()=>{drag.current=null;}}
      onKeyDown={event=>{
        if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        commit(event.key==="Home"?0:event.key==="End"?count:index+(["ArrowRight","ArrowUp"].includes(event.key)?1:-1));
      }}>
      {openArc && <svg className={styles.weightDialRings} style={{transform:"none",overflow:"hidden",zIndex:2,pointerEvents:"none"}} viewBox="0 0 100 100" aria-hidden="true">
        <path d={openArcPath} pathLength="100" fill="none" stroke="#33415599" strokeWidth="4"/>
        <path d={openArcPath} visibility={numeric>min?"visible":"hidden"} pathLength="100" fill="none" stroke="var(--goal-dial-color,#fbbf24)" strokeWidth="4" strokeDasharray={`${Math.max(0,(numeric-min)/(max-min))*100} 100`}/>
      </svg>}
      {baseline !== undefined && <svg className={styles.weightDialRings} style={{transform: "rotate(120deg)"}} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="#33415570" strokeWidth="6" strokeDasharray="83.3333 100" />
        <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="#67e8f9" strokeWidth="6" strokeDasharray="41.6667 100" opacity=".25" />
        <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="#67e8f9" strokeWidth="6" strokeDasharray={`${Math.min(targetArc, 100 * 150 / 360)} 100`} />
        <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke={differenceColor} strokeWidth="6" strokeDasharray={`${Math.abs(targetArc - 100 * 150 / 360)} 100`} strokeDashoffset={-Math.min(targetArc,100 * 150 / 360)} opacity={numeric < baseline ? .55 : 1} />
        <circle cx="50" cy="50" r="41" pathLength="100" fill="none" stroke="#67e8f9" strokeWidth="2" strokeDasharray="1 99" strokeDashoffset={-100 * 150 / 360} />
        <circle cx="50" cy="50" r="45" pathLength="100" fill="none" stroke="white" strokeWidth="7" strokeDasharray="1 99" strokeDashoffset={-targetArc} />
      </svg>}
      <div>{centerIcon && <span className={styles.dialCenterIcon} aria-hidden="true">{centerIcon}</span>}{baseline !== undefined && <small>Goal weight</small>}<strong>{value ? Number(numeric.toFixed(2)) : "—"}{inlineUnit && <small>{unit}</small>}</strong>{!inlineUnit && <small>{unit}</small>}{valueDetail}</div>
      {(baseline !== undefined || openArc) && <span className={styles.weightDialGapControls} onPointerDown={event => event.stopPropagation()}>
        <button type="button" aria-label={`Decrease ${label}`} onClick={() => commit(index-1)}>−</button>
        <button type="button" aria-label={`Increase ${label}`} onClick={() => commit(index+1)}>+</button>
      </span>}
    </div>
    {baseline !== undefined && <div className={styles.weightDialTarget}><strong>Current {baseline} {unit}</strong></div>}
    {baseline === undefined && !openArc && <div className={styles.scheduleDialButtons}>
      <button type="button" aria-label={`Decrease ${label}`} onClick={()=>commit(index-1)}>−</button>
      <button type="button" aria-label={`Increase ${label}`} onClick={()=>commit(index+1)}>+</button>
    </div>}
  </div>;
}
