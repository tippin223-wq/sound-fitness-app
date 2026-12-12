"use client";
import {useRef,type ReactNode,type CSSProperties} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import styles from './ProgramWorkoutReview.module.css';

export default function RpeOrbitPicker({value,onChange,children}:{value:number;onChange:(value:number)=>void;children:ReactNode}){
 const anchor=useRef<HTMLDivElement>(null),popup=useRef<HTMLDivElement>(null);
 const selected=Math.max(1,Math.min(10,Math.round(value)));
 const show=()=>{const node=popup.current;if(!node)return;if(node.matches(':popover-open'))node.hidePopover();else node.showPopover();};
 return <div ref={anchor} className={styles.rpePickerAnchor} onPointerDownCapture={event=>{if(popup.current?.contains(event.target as Node))return;if(!(event.target as Element).closest('button'))event.stopPropagation();}} onClickCapture={event=>{const target=event.target as Element;if(popup.current?.contains(target)||target.closest('button:not([data-rpe-picker-trigger])'))return;event.preventDefault();event.stopPropagation();show();}} onKeyDown={event=>{if((event.key==='Enter'||event.key===' ')&&!popup.current?.contains(event.target as Node)&&!(event.target as Element).closest('button')){event.preventDefault();show();}}}>
  {children}
  <div ref={popup} popover="auto" className={styles.rpeOrbitPopover} role="group" aria-label="Choose RPE from 1 to 10" onToggle={event=>{const node=event.currentTarget;if(!node.matches(':popover-open'))return;const rect=(anchor.current?.querySelector('[role="slider"],[data-rpe-picker-trigger]')||anchor.current)?.getBoundingClientRect();if(!rect)return;const viewport=window.visualViewport,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight,w=Math.min(260,width-24);node.style.width=`${w}px`;node.style.left=`${Math.max(left+12,Math.min(left+width-w-12,rect.left+rect.width/2-w/2))}px`;node.style.top=`${Math.max(top+12,Math.min(top+height-node.offsetHeight-12,rect.top-node.offsetHeight-6))}px`;}}>
   <button type="button" aria-label="Lower RPE" disabled={selected===1} onClick={()=>onChange(selected-1)}><ChevronLeft/></button>
   <div className={styles.rpeNumberOrbit}>{Array.from({length:10},(_,index)=>index+1).map(number=>{const offset=number-selected;return <button type="button" key={number} aria-pressed={offset===0} aria-label={`RPE ${number}`} tabIndex={Math.abs(offset)<=1?0:-1} aria-hidden={Math.abs(offset)>1} style={{'--rpe-offset':offset,'--rpe-depth':Math.min(2,Math.abs(offset)),'--rpe-color':`hsl(${195-(number-1)*195/9} 85% 65%)`} as CSSProperties} onClick={()=>onChange(number)}>{number}</button>;})}</div>
   <button type="button" aria-label="Higher RPE" disabled={selected===10} onClick={()=>onChange(selected+1)}><ChevronRight/></button>
  </div>
 </div>;
}
