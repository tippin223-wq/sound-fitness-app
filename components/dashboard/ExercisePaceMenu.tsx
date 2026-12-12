"use client";
import {useId,useRef,useState} from 'react';
import {ArrowRight,Check} from 'lucide-react';
import styles from './ProgramWorkoutReview.module.css';
import {intervalPatterns,intervalPatternName} from '@/lib/training/intervalPatterns';
const paces=intervalPatterns;
export default function ExercisePaceMenu({value,onChange}:{value:string;onChange:(pace:string)=>void}){
 const pattern=intervalPatternName(value);
 const id=useId(),popup=useRef<HTMLSpanElement>(null),[position,setPosition]=useState({left:12,top:12,width:240,maxHeight:280});
 return <span><button type="button" className={styles.paceMenuTrigger} popoverTarget={id} aria-label={`Interval pattern: ${pattern}. Change pattern`} onClick={event=>{const rect=event.currentTarget.getBoundingClientRect(),viewport=window.visualViewport,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||window.innerWidth,height=viewport?.height||window.innerHeight,popupWidth=Math.min(250,width-24),maxHeight=Math.min(280,height-24);setPosition({left:Math.max(left+12,Math.min(rect.left,left+width-popupWidth-12)),top:Math.max(top+12,Math.min(rect.bottom+6,top+height-maxHeight-12)),width:popupWidth,maxHeight});}}><span className={styles.paceMenuValue}>{pattern}</span><ArrowRight aria-hidden="true"/></button><span ref={popup} id={id} popover="auto" className={`${styles.variationDropdownPopup} ${styles.paceMenuPopup}`} style={position}>{paces.map(pace=><button key={pace} type="button" aria-pressed={pattern===pace} onClick={()=>{onChange(pace);popup.current?.hidePopover();}}><span>{pace}</span>{pattern===pace&&<Check aria-hidden="true"/>}</button>)}</span></span>;
}
