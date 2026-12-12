"use client";
import RpeOrbitPicker from "./RpeOrbitPicker";
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Plus} from 'lucide-react';
import {MAX_EXERCISE_INTERVALS,convertExerciseDistance,type ExerciseInterval} from '@/lib/training/exerciseIntervals';
import styles from './ProgramWorkoutReview.module.css';
function intervalBarHeights(intervals:ExerciseInterval[],kind:'interval'|'set',setReps?:string[]){
 const metrics=intervals.map((item,index)=>{
  if(item.kind==='rest')return {group:'rest',amount:item.durationSeconds};
  if(kind==='set'){const text=setReps?.[index]||'0',numbers=text.match(/\d+(?:\.\d+)?/g)?.map(Number)||[0];return /min|sec/i.test(text)?{group:'time',amount:numbers[0]*(/min/i.test(text)?60:1)}:{group:'reps',amount:numbers.reduce((a,b)=>a+b,0)/numbers.length};}
  return item.basis==='distance'?{group:'distance',amount:(item.distance||0)*({m:1,km:1000,mi:1609.344}[item.distanceUnit||'mi'])}:{group:'time',amount:item.durationSeconds};
 });
 return metrics.map(metric=>28+90*metric.amount/Math.max(1,...metrics.filter(other=>other.group===metric.group).map(other=>other.amount)));
}
function intervalMetricLabel(item:ExerciseInterval,kind:'interval'|'set',reps?:string){
 const quantity=(value:number,singular:string)=>`${Number(value.toFixed(2))} ${singular}${value===1?'':'s'}`;
 if(kind==='set'&&item.kind!=='rest'){const text=reps||'';return /min|sec/i.test(text)?text.replace(/\bmins?\b/gi,'minutes').replace(/\bsecs?\b/gi,'seconds'):`${text} repetitions`;}
 if(item.kind!=='rest'&&(item.basis==='distance'||item.basis==='both')){const unit=item.distanceUnit==='mi'?'mi':'km',distance=quantity(convertExerciseDistance(item.distance||0,item.distanceUnit||'mi',unit),unit==='mi'?'mile':'kilometer');return item.basis==='both'?`${quantity(item.durationSeconds/60,'minute')} · ${distance}`:distance;}
 return item.durationSeconds>=60?quantity(item.durationSeconds/60,'minute'):quantity(item.durationSeconds,'second');
}
export default function ExerciseIntervalChart({intervals,selected,onSelect,onChange,kind="interval",setReps,onAdd,onRemove,onAddRest,onRpeChange,pace,onPaceChange,onEdit}:{onEdit?:(index:number)=>void;intervals:ExerciseInterval[];selected:number;onSelect:(index:number)=>void;onChange:(intervals:ExerciseInterval[])=>void;pace?:string;onPaceChange?:(pace:string)=>void;kind?:"interval"|"set";setReps?:string[];onAdd?:()=>void;onRemove?:()=>void;onAddRest?:()=>void;onRpeChange?:(index:number,rpe:number)=>void}){
 const label=kind==='set'?'Set':'Interval',plural=kind==='set'?'Sets':'Intervals',workCount=intervals.filter(item=>item.kind!=='rest').length;
 const active=intervals[selected];
 const barHeights=intervalBarHeights(intervals,kind,setReps);
 const rail=useRef<HTMLDivElement>(null);
 const actionColumn=useRef<HTMLDivElement>(null);
 const [deleteIndex,setDeleteIndex]=useState<number|null>(null);
 useEffect(()=>{if(deleteIndex===null)return;const dismiss=(event:PointerEvent)=>{if(!actionColumn.current?.contains(event.target as Node))setDeleteIndex(null);};document.addEventListener('pointerdown',dismiss,true);return()=>document.removeEventListener('pointerdown',dismiss,true);},[deleteIndex]);
 useEffect(()=>setDeleteIndex(current=>current===selected?current:null),[selected]);
 useEffect(()=>setDeleteIndex(null),[intervals.length]);
 useEffect(()=>{const node=rail.current,item=node?.children[selected] as HTMLElement|undefined;if(!node||!item)return;const bounds=node.getBoundingClientRect(),rect=item.getBoundingClientRect();node.scrollTo({left:node.scrollLeft+rect.left-bounds.left-(node.clientWidth-rect.width)/2,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});},[selected,intervals.length]);
 const controls=<header><h3><span className={styles.intervalTitle}>{plural}</span><span className={styles.intervalCounts}><span>Work<strong>{workCount}</strong></span><span>Rest<strong>{intervals.length-workCount}</strong></span></span></h3><div>

 <button type="button" aria-label={`Add ${label.toLowerCase()}`} disabled={workCount>=MAX_EXERCISE_INTERVALS||intervals.length>=40} onClick={()=>{if(onAdd)onAdd();else onChange([...intervals,{...intervals.find(item=>item.kind!=='rest')!}]);onSelect(intervals.length);}}><Plus/><span>Add {label.toLowerCase()}</span></button>
 {onAddRest&&<button type="button" className={styles.addRestBlock} aria-label="Add rest after selected block" disabled={intervals.length>=40&&active.kind!=='rest'&&intervals[selected+1]?.kind!=='rest'} onClick={()=>{if(active.kind==='rest'){onSelect(selected);return;}if(intervals[selected+1]?.kind==='rest'){onSelect(selected+1);return;}onAddRest();onSelect(selected+1);}}><Plus/><span>Add rest</span></button>}

 </div></header>;
 return <section className={`${styles.intervalChart} ${styles.inlineIntervalChart}`} aria-label={`${label} chart`}>{controls}<div className={styles.intervalChartRail}><button type="button" className={styles.intervalEdgeArrow} aria-label="Previous block" disabled={selected<=0} onClick={()=>onSelect(selected-1)}><ChevronLeft/></button><div className={styles.intervalColumns} ref={rail} style={{'--interval-count':Math.max(1,intervals.length)} as import('react').CSSProperties}>{intervals.map((item,index)=>{
 const rest=item.kind==='rest',number=intervals.slice(0,index+1).filter(item=>item.kind!=='rest').length,color=rest?'#34d399':item.rpe>=8?'#f87171':item.rpe>=6?'#fb923c':item.rpe>=4?'#a3e635':'#38bdf8';
 return <div ref={deleteIndex===index?actionColumn:undefined} className={styles.workBlockColumn} key={index} style={{'--interval-color':color} as import('react').CSSProperties}>
 {!rest?<RpeOrbitPicker value={item.rpe} onChange={value=>{onSelect(index);onRpeChange?.(index,value);}}><div className={styles.columnRpeDial}><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={`${item.rpe*10} 100`}/></svg><button type="button" data-rpe-picker-trigger aria-label={`${label} ${number} target RPE`}>{Math.round(item.rpe)}</button><small>RPE</small></div></RpeOrbitPicker>:<div className={styles.restDialSpacer}/>}
 <button type="button" aria-pressed={index===selected} aria-label={rest?`Rest ${item.durationSeconds} seconds`:`${label} ${number}, ${kind==='set'?setReps?.[index]:item.basis==='distance'?`${item.distance} ${item.distanceUnit||'mi'}`:`${item.durationSeconds} seconds`}, RPE ${item.rpe}`} onClick={()=>{onSelect(index);setDeleteIndex(index);}}><span className={styles.intervalBar} style={{height:`calc((100% - 48px) * ${barHeights[index]/118})`}}></span><strong>{rest?'Rest':`${label} ${number}`}</strong><small>{intervalMetricLabel(item,kind,setReps?.[index])}</small></button>{index===selected&&deleteIndex===index&&(<div className={styles.intervalBlockActions}>{onEdit&&<button type="button" aria-label={`Edit ${rest?'rest':label.toLowerCase()} ${number}`} onClick={()=>onEdit(index)}>Edit</button>}<button type="button" aria-label={`Remove ${rest?'rest':label.toLowerCase()} ${number}`} disabled={active.kind!=='rest'&&workCount<=1} onClick={()=>{if(onRemove)onRemove();else onChange(intervals.filter((_,index)=>index!==selected));onSelect(Math.min(selected,intervals.length-2));}}>Remove</button></div>)}</div>;
 })}</div><button type="button" className={styles.intervalEdgeArrow} aria-label="Next block" disabled={selected>=intervals.length-1} onClick={()=>onSelect(selected+1)}><ChevronRight/></button></div></section>;
}
