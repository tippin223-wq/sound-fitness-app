"use client";

import {useEffect,useState,type ReactNode,type CSSProperties} from 'react';
import {PersonStanding,ArrowUpDown,Split,StretchHorizontal,LayoutGrid,Info,ChevronLeft,ChevronRight,Sparkles} from 'lucide-react';
import styles from './TrainingSplitOrbit.module.css';

const icons=[PersonStanding,ArrowUpDown,Split,StretchHorizontal,LayoutGrid];

export default function TrainingSplitOrbit({choices,value,recommended,counts,colors,onChange,onInfo,children}:{choices:readonly string[];value:string;recommended:string;counts:Array<number|undefined>;colors:string[];onChange:(value:string)=>void;onInfo:(value:string)=>void;children?:ReactNode}){
 const preferred=Math.max(0,choices.indexOf(value)>=0?choices.indexOf(value):choices.indexOf(recommended));
 const [highlight,setHighlight]=useState(preferred);
 useEffect(()=>setHighlight(preferred),[preferred]);
 const center=Math.min(choices.length-1,Math.max(0,highlight));
 const move=(index:number)=>{const wrapped=(index+choices.length)%choices.length;setHighlight(wrapped);onChange(choices[wrapped]);};
 return <div className={styles.selector} style={{'--split-color':colors[center]} as CSSProperties}>
  <div className={styles.titleRow}><button className={styles.previous} type="button" aria-label="Previous training split" onClick={()=>move(center-1)}><ChevronLeft/></button><button className={styles.next} type="button" aria-label="Next training split" onClick={()=>move(center+1)}><ChevronRight/></button><h3>Training split</h3></div>
  {children}
  <div className={styles.orbit} role="group" aria-label="Training split">
   {choices.map((choice,index)=>{const offset=((index-center+choices.length+Math.floor(choices.length/2))%choices.length)-Math.floor(choices.length/2);if(Math.abs(offset)>2)return null;const Icon=icons[index]||LayoutGrid,selected=value===choice;return <div key={choice} className={styles.card} data-distance={Math.abs(offset)} data-centered={offset===0} style={{'--offset':offset,'--depth':Math.abs(offset),'--split-color':colors[index]} as CSSProperties}>
    <button className={styles.choice} type="button" aria-pressed={selected} aria-label={`${choice}, ${counts[index]??'loading'} programs${choice===recommended?', recommended':''}`} onClick={()=>{setHighlight(index);onChange(selected?'':choice);}}>
     {choice===recommended&&<Sparkles className={styles.recommended} aria-label="Recommended"/>}
     <Icon className={styles.icon} aria-hidden="true"/><strong>{choice}</strong><small>({counts[index]??'…'} programs)</small>
    </button>
    <button type="button" className={styles.info} aria-label={`About ${choice}`} aria-haspopup="dialog" onClick={()=>onInfo(choice)}><Info aria-hidden="true"/></button>
   </div>;})}
  </div>

 </div>;
}
