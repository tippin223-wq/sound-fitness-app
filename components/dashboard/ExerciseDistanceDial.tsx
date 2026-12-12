"use client";
import {Route,ChevronLeft,ChevronRight} from 'lucide-react';
import {useState} from 'react';
import GoalScheduleDial from './GoalScheduleDial';
import {convertExerciseDistance} from '@/lib/training/exerciseIntervals';
import styles from './ProgramWorkoutReview.module.css';

type Unit='m'|'km'|'mi';
export default function ExerciseDistanceDial({value,unit,label,standard,onChange,onUnitChange}:{value?:number;unit:Unit;label:string;standard:boolean;onChange:(distance:number)=>void;onUnitChange:(unit:'km'|'mi')=>void}){
 const [displayUnit,setDisplayUnit]=useState<'km'|'mi'>(unit==='mi'?'mi':'km');
 const distance=value===undefined?undefined:convertExerciseDistance(value,unit,displayUnit);
 const switchUnit=()=>{const next=displayUnit==='km'?'mi':'km';setDisplayUnit(next);onUnitChange(next);};
 const max=Math.max(displayUnit==='km'?20:12.5,distance||0);
 return <div className={styles.exerciseDial} style={{'--goal-dial-color':standard?'#38bdf8':'#a78bfa',order:standard?0:1} as import('react').CSSProperties}><GoalScheduleDial label={label} unit={displayUnit==='km'?'kilometers':'miles'} min={0} max={max} step={.1} value={distance===undefined?'':String(Number(distance.toFixed(2)))} onChange={next=>onChange(convertExerciseDistance(Math.max(standard ? .01 : 0,Number(Number(next).toFixed(2))),displayUnit,unit))} centerIcon={<Route/>} segmentSize={1} openArc arcDegrees={180} iconInTitle unitContent={<span className={styles.distanceUnitArrows}><button type="button" aria-label="Previous distance unit" onClick={switchUnit}><ChevronLeft/></button><span>{displayUnit==='km'?'Kilometers':'Miles'}</span><button type="button" aria-label="Next distance unit" onClick={switchUnit}><ChevronRight/></button></span>}/></div>;
}
