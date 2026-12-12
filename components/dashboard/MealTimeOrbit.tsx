"use client";
import {useRef,useState,useEffect,type CSSProperties} from 'react';
import styles from './MealTimeOrbit.module.css';
type MealTime={index:number;name:string;time:string};
function minute(time:string){const [hour,minutes]=time.split(':').map(Number);return hour*60+minutes;}
function clock(time:string){const [hour,minutes]=time.split(':').map(Number);return {time:`${hour%12||12}:${String(minutes).padStart(2,'0')}`,period:hour>=12?'PM':'AM'};}
export default function MealTimeOrbit({meals,selected,hasTools}:{meals:MealTime[];selected:number;hasTools:boolean}){
 const ordered=[...meals].sort((a,b)=>minute(a.time)-minute(b.time)||a.index-b.index),current=Math.max(0,ordered.findIndex(meal=>meal.index===selected));
 const scene=useRef<HTMLDivElement>(null),[step,setStep]=useState(80);
 useEffect(()=>{const element=scene.current;if(!element)return;const resize=()=>setStep(Math.max(48,Math.min(96,(element.clientWidth-28)/2)));resize();const observer=new ResizeObserver(resize);observer.observe(element);return()=>observer.disconnect();},[]);
 return <div className={`${styles.scale} ${styles.attachedScale}`} data-tools={hasTools} aria-label="Scheduled time for selected meal"><div ref={scene} className={styles.scene}>{ordered.map((meal,index)=>{let offset=(index-current+ordered.length)%ordered.length;if(offset>ordered.length/2)offset-=ordered.length;const visible=Math.abs(offset)<=1,formatted=clock(meal.time);return <div className={styles.time} key={meal.index} data-active={offset===0} aria-label={offset===0?`${meal.name} scheduled at ${formatted.time} ${formatted.period}`:undefined} aria-hidden={offset!==0} style={{'--offset':offset,'--depth':Math.abs(offset),'--step':`${step}px`,opacity:visible?offset===0?1:.45:0,zIndex:10-Math.abs(offset)} as CSSProperties}><time dateTime={meal.time}>{formatted.time}<small>{formatted.period}</small></time></div>;})}<div className={styles.ticks} aria-hidden="true">{Array.from({length:17},(_,index)=><i key={index} data-major={index%4===0} data-center={index===8}/>)}</div></div></div>;
}
