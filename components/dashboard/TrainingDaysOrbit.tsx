"use client";
import {useEffect,useState,type CSSProperties} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight,Sparkles} from 'lucide-react';
import styles from './TrainingDaysOrbit.module.css';
const colors=['#38bdf8','#2dd4bf','#4ade80','#facc15','#fb923c','#fb7185','#ef4444','#c4b5fd'];
export default function TrainingDaysOrbit({choices,value,recommended,counts,onChange}:{choices:string[];value:string;recommended:number;counts:Array<number|undefined>;onChange:(value:string)=>void}){
 const [highlight,setHighlight]=useState(()=>Math.max(0,choices.indexOf(value)>=0?choices.indexOf(value):recommended-1));
 useEffect(()=>{const index=choices.indexOf(value);if(index>=0)setHighlight(index);else setHighlight(Math.max(0,recommended-1));},[value,choices,recommended]);
 const center=Math.max(0,Math.min(choices.length-1,highlight));
 const choose=(index:number)=>{const bounded=Math.max(0,Math.min(choices.length-1,index));setHighlight(bounded);onChange(choices[bounded]);};
 return <div className={styles.selector} style={{'--day-color':colors[center]||colors[0]} as CSSProperties}>
  <div className={styles.titleRow}><button className={styles.previous} type="button" aria-label="Fewer training days" disabled={center===0} onClick={()=>choose(center-1)}><ChevronLeft/></button><button className={styles.next} type="button" aria-label="More training days" disabled={center===choices.length-1} onClick={()=>choose(center+1)}><ChevronRight/></button><h3>Days per week</h3></div>
  <div className={styles.orbit} aria-label="Training days per week">
   {choices.map((choice,index)=>{const offset=index-center,any=choice==='Any',selected=value===choice;if(Math.abs(offset)>2)return null;return <button type="button" key={choice} data-distance={Math.abs(offset)} data-centered={offset===0} data-recommended-focus={offset===0&&!any&&recommended===index+1} aria-pressed={selected} aria-label={`${any?'Any number of':index+1} training days per week, ${counts[index]??'loading'} programs${!any&&recommended===index+1?', recommended':''}`} onClick={()=>{setHighlight(index);onChange(selected?'':choice);}} style={{'--offset':offset,'--depth':Math.abs(offset),'--day-color':colors[index]||colors[0]} as CSSProperties}>
    {!any&&recommended===index+1&&<Sparkles className={styles.recommended} aria-label="Recommended"/>}
    {offset===0&&!any&&recommended===index+1&&<span className={styles.particles} aria-hidden="true"><i/><i/><i/></span>}<CalendarDays className={styles.calendar} aria-hidden="true"/><strong>{any?'Any':index+1}</strong><span>{any?'days':index===0?'day':'days'}</span><small>({counts[index]??'…'} programs)</small>
   </button>;})}
  </div>

 </div>;
}
