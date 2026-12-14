"use client";
import {useEffect,useRef,useState,type ReactNode,type CSSProperties} from 'react';
import {ChevronLeft,ChevronRight,Sunrise,Sun,Apple,Moon,UtensilsCrossed} from 'lucide-react';
import MealTimeDrum from './MealTimeDrum';
import styles from './MealOrbitCarousel.module.css';
function clock(time:string){const [hour,minutes]=time.split(':').map(Number);return `${hour%12||12}:${String(minutes).padStart(2,'0')} ${hour>=12?'PM':'AM'}`;}
const icons={Breakfast:Sunrise,Lunch:Sun,Dinner:Moon,Snack:Apple};
export default function MealOrbitCarousel({items,selected,onSelect,tools}:{items:{id:number;name:string;time:string}[];selected:number;onSelect:(index:number)=>void;tools?:ReactNode}){
 const Icon=icons[items[selected]?.name as keyof typeof icons]||UtensilsCrossed;
 const travelDirection=useRef(0),previousMeal=useRef(items[selected]?.id);
 const drumDirection=previousMeal.current===items[selected]?.id?0:travelDirection.current;
 useEffect(()=>{previousMeal.current=items[selected]?.id;},[selected,items]);
 const scene=useRef<HTMLDivElement>(null),gesture=useRef<{x:number;y:number}|null>(null),dragged=useRef(false),wheelAt=useRef(0),[step,setStep]=useState(88);
 // Keep consecutive positions across midnight so wrapping previews never cross the center.
 const [position,setPosition]=useState(0);
 const move=(direction:number)=>{if(items.length>1){travelDirection.current=direction;setPosition(value=>value+direction);onSelect((selected+direction+items.length)%items.length);}};
 useEffect(()=>{const el=scene.current;if(!el)return;const resize=()=>setStep(Math.max(54,Math.min(94,(el.clientWidth-28)/2)));resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect();},[]);
 return <div className={styles.row}><nav className={styles.orbit} aria-label="Meals for the selected day" onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}}}><button className={styles.arrow} type="button" aria-label="Previous meal" disabled={items.length<2} onClick={()=>move(-1)}><ChevronLeft/></button><div ref={scene} className={styles.scene} onPointerDown={event=>{gesture.current={x:event.clientX,y:event.clientY};dragged.current=false;}} onPointerMove={event=>{if(gesture.current&&Math.abs(event.clientX-gesture.current.x)>12)dragged.current=true;}} onPointerUp={event=>{const start=gesture.current;gesture.current=null;if(start&&Math.abs(event.clientX-start.x)>28&&Math.abs(event.clientX-start.x)>Math.abs(event.clientY-start.y))move(event.clientX<start.x?1:-1);}} onPointerCancel={()=>{gesture.current=null;}} onWheel={event=>{if(Math.abs(event.deltaX)<8||Date.now()-wheelAt.current<180)return;wheelAt.current=Date.now();move(event.deltaX>0?1:-1);}}><Icon className={styles.mealBackdrop} aria-hidden="true"/><MealTimeDrum time={items[selected]?.time||"00:00"} direction={drumDirection}/>
 { (items.length>1?[-2,-1,0,1,2]:[0]).map(offset=>{
   const index=(selected+offset+items.length)%items.length,item=items[index];
   if(!item)return null;
   const visible=Math.abs(offset)<=1;
   return <button type="button" key={position+offset} className={styles.card}
    data-active={offset===0} aria-current={offset===0?'step':undefined}
    aria-label={`Show ${item.name}, meal ${index+1} of ${items.length}`}
    aria-hidden={!visible} tabIndex={visible?0:-1}
    style={{'--angle':`${offset*64}deg`,'--radius':`${step*1.18}px`,
      opacity:visible?offset===0?1:.65:0,zIndex:10-Math.abs(offset),pointerEvents:visible?'auto':'none'} as CSSProperties}
    onClick={()=>{if(dragged.current){dragged.current=false;return;}if(offset)move(offset);}}>
    <span className={styles.attachedTime}><time dateTime={item.time}>{clock(item.time)}</time></span>
   </button>;
 })}
 {items[selected]&&<strong className={styles.mealLabel} aria-live="polite"><small>Meal {selected+1} of {items.length}</small> {items[selected].name}</strong>}
 </div><button className={styles.arrow} type="button" aria-label="Next meal" disabled={items.length<2} onClick={()=>move(1)}><ChevronRight/></button></nav>{tools&&<div className={styles.tools}>{tools}</div>}</div>;
}
