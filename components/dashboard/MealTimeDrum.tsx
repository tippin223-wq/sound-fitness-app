"use client";
import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {advanceMealClock,mealClockMinutes} from '@/lib/nutrition/mealTimeDrum';
import styles from './MealOrbitCarousel.module.css';
export default function MealTimeDrum({time,direction}:{time:string;direction:number}){
 const previous=useRef(time),[rotation,setRotation]=useState((mealClockMinutes(time)||0)/4);
 useLayoutEffect(()=>{if(previous.current===time)return;const from=previous.current;previous.current=time;setRotation(current=>advanceMealClock(current,from,time,direction));},[time,direction]);
 return <div className={styles.timeDrum} aria-hidden="true"><div className={styles.timeCylinder} style={{transform:`translate(-50%,-50%) translateZ(-96px) rotateY(${-rotation}deg)`}}>{Array.from({length:96},(_,index)=><i key={index} className={styles.drumTick} data-hour={index%4===0} style={{'--tick-angle':`${index*3.75}deg`} as CSSProperties}/>)}</div><span className={styles.drumNeedle}/></div>;
}
