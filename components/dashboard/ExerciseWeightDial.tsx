"use client";
import {useState,type CSSProperties} from 'react';
import {Dumbbell,ChevronLeft,ChevronRight} from 'lucide-react';
import {exerciseWeightLimit} from "@/lib/training/exerciseWeightLimit";
import GoalScheduleDial from './GoalScheduleDial';
import styles from './ProgramWorkoutReview.module.css';

/** Saved set weights remain in pounds; unit changes only convert the display. */
export default function ExerciseWeightDial({value,onChange,exerciseName,label="Target weight"}:{label?:string;exerciseName:string;value?:number;onChange:(pounds:number)=>void}){
 const limit=exerciseWeightLimit(exerciseName);
 const [unit,setUnit]=useState<'lb'|'kg'>('lb');
 const factor=unit==='kg' ? .45359237 : 1;
 const weight=value===undefined?undefined:Number((value*factor).toFixed(2));
 const switchUnit=()=>setUnit(current=>current==='lb'?'kg':'lb');
 return <div className={styles.exerciseDial} style={{'--goal-dial-color':'#c084fc',order:1} as CSSProperties}><GoalScheduleDial label={label} unit={unit==='kg'?'kilograms':'pounds'} min={0} max={limit*factor} step={unit==='kg'?2.5:5} value={weight===undefined?'':String(weight)} onChange={next=>onChange(Math.max(0,Math.min(limit,Number((Number(next)/factor).toFixed(4)))))} centerIcon={<Dumbbell/>} segmentSize={unit==='kg'?(limit>200?25:10):(limit>200?50:25)} openArc arcDegrees={180} iconInTitle unitContent={<span className={styles.distanceUnitArrows}><button type="button" aria-label="Previous weight unit" onClick={switchUnit}><ChevronLeft/></button><span>{unit==='kg'?'Kilograms':'Pounds'}</span><button type="button" aria-label="Next weight unit" onClick={switchUnit}><ChevronRight/></button></span>}/></div>;
}
