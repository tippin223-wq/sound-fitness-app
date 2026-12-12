"use client";
import {Children,isValidElement,useLayoutEffect,useRef,useState,type ReactNode,type CSSProperties} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import styles from './ProgramWorkoutReview.module.css';

export default function ExerciseMetricRail({children,title,selector}:{children:ReactNode;title?:ReactNode;selector?:ReactNode}){
 const items=Children.toArray(children).sort((a,b)=>(isValidElement<{style?:CSSProperties}>(a)?Number(a.props.style?.order)||0:0)-(isValidElement<{style?:CSSProperties}>(b)?Number(b.props.style?.order)||0:0));
 const [highlight,setHighlight]=useState(0);
 const orbit=useRef<HTMLDivElement>(null);
 const [fit,setFit]=useState(.8);
 useLayoutEffect(()=>{const node=orbit.current;if(!node)return;const viewport=window.visualViewport;const measure=()=>setFit(Math.min(1,Math.max(.1,(node.clientWidth-4)/400),Math.max(.2,((viewport?.height||innerHeight)-190)/205)));measure();const observer=new ResizeObserver(measure);observer.observe(node);viewport?.addEventListener('resize',measure);window.addEventListener('resize',measure);return()=>{observer.disconnect();viewport?.removeEventListener('resize',measure);window.removeEventListener('resize',measure);};},[]);
 const center=highlight;
 const move=(direction:number)=>setHighlight(current=>current+direction);
 return <div className={styles.metricRail}><div className={styles.metricRailHeading} data-single={items.length<2}>{items.length>1&&<button type="button" aria-label="Previous exercise metrics" onClick={()=>move(-1)}><ChevronLeft/></button>}<div>{title||'Exercise metrics'}</div>{items.length>1&&<button type="button" aria-label="Next exercise metrics" onClick={()=>move(1)}><ChevronRight/></button>}</div>{selector}<div className={styles.metricOrbitControls}><div ref={orbit} className={styles.metricOrbit} aria-label="Exercise metric carousel" style={{height:Math.ceil(205*fit),'--metric-fit':fit} as CSSProperties}><div className={styles.metricOrbitScene}>{Array.from({length:items.length>1?5:items.length},(_,slot)=>{const position=items.length>1?center+slot-2:center,offset=position-center,index=((position%items.length)+items.length)%items.length,child=items[index];return <div key={position} className={styles.metricOrbitItem} data-centered={offset===0} data-preview={Math.abs(offset)===1} aria-hidden={Math.abs(offset)>1} style={{'--metric-offset':offset,'--metric-depth':Math.abs(offset)} as CSSProperties} tabIndex={Math.abs(offset)===1?0:-1} aria-label={offset===0?undefined:'Bring metric to center'} onClickCapture={event=>{if(offset!==0){event.preventDefault();event.stopPropagation();setHighlight(position);}}} onKeyDown={event=>{if(offset!==0&&(event.key==='Enter'||event.key===' ')){event.preventDefault();setHighlight(position);}}}><div inert={offset!==0}>{child}</div></div>;})}</div></div></div></div>;
}
