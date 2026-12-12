"use client";
import {useId,useLayoutEffect,useRef,useState} from "react";
import {applyIntervalPattern,intervalPatternName} from "@/lib/training/intervalPatterns";
import {createPortal} from "react-dom";
import RpeOrbitPicker from "./RpeOrbitPicker";
import ExerciseMetricRail from "./ExerciseMetricRail";
import ExerciseWeightDial from "./ExerciseWeightDial";
import ExerciseDistanceDial from "./ExerciseDistanceDial";
import ExerciseIntervalChart from "./ExerciseIntervalChart";
import {defaultExerciseSets,explicitSetRests,resizeSetBlocks,singleSetReps} from "@/lib/training/exerciseSets";
import {defaultExerciseIntervals,explicitIntervalRests,setIntervalBasis,convertIntervalUnits,convertExerciseDistance} from "@/lib/training/exerciseIntervals";
import {Info,ChevronLeft,ChevronRight,Repeat2,Timer,Flame,Activity,Route,Plus,X,Dumbbell} from 'lucide-react';
import GoalScheduleDial from './GoalScheduleDial';
import type {ExerciseDetails,SessionExercise} from '@/lib/programs/sessionExercises';
import styles from './ProgramWorkoutReview.module.css';

function mergeRests<T extends {kind?:string}>(items:T[],merge:(a:T,b:T)=>T):T[]{const result:T[]=[];for(const item of items){const last=result[result.length-1];if(item.kind==='rest'&&last?.kind==='rest')result[result.length-1]=merge(last,item);else result.push(item);}return result;}
const restSeconds=(reps:string)=>(parseFloat(reps)||0)*(/min/i.test(reps)?60:1);
export default function ExercisePrescriptionFields({exercise:sourceExercise,rpe,zone,cardioMode=false,onChange:saveDetails}:{exercise:SessionExercise;rpe?:number;zone?:number;cardioMode?:boolean;onChange:(details:ExerciseDetails)=>void}){
 const commit=(details:ExerciseDetails)=>saveDetails({...details,...(details.intervals?{intervals:mergeRests(details.intervals,(a,b)=>({...a,durationSeconds:a.durationSeconds+b.durationSeconds}))}:{}),...(details.setTargets?{setTargets:mergeRests(details.setTargets,(a,b)=>({...a,reps:`${restSeconds(a.reps)+restSeconds(b.reps)} sec`}))}:{})});
 const [intervalIndex,setIntervalIndex]=useState(0);
 const [editingInterval,setEditingInterval]=useState(false);
 const settingsDialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  if(!editingInterval)return;const node=settingsDialog.current;if(!node)return;
  let frame=0,settledFrame=0;
  const update=()=>{
   const viewport=window.visualViewport,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
   node.style.inset='auto';node.style.margin='0';node.style.transform='none';
   node.style.width=`${Math.max(0,Math.min(500,width-24))}px`;node.style.maxHeight=`${Math.max(0,height-24)}px`;
   const bounds=node.getBoundingClientRect();
   node.style.left=`${left+Math.max(12,(width-bounds.width)/2)}px`;
   node.style.top=`${top+Math.max(12,(height-bounds.height)/2)}px`;
  };
  const schedule=()=>{cancelAnimationFrame(frame);cancelAnimationFrame(settledFrame);frame=requestAnimationFrame(()=>{update();settledFrame=requestAnimationFrame(update);});};
  update();schedule();const viewport=window.visualViewport,observer=new ResizeObserver(schedule);observer.observe(node);observer.observe(document.documentElement);
  viewport?.addEventListener('resize',schedule);viewport?.addEventListener('scroll',schedule);
  window.addEventListener('resize',schedule);window.addEventListener('focus',schedule);window.addEventListener('pageshow',schedule);window.addEventListener('orientationchange',schedule);document.addEventListener('visibilitychange',schedule);
  return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(settledFrame);observer.disconnect();viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);window.removeEventListener('focus',schedule);window.removeEventListener('pageshow',schedule);window.removeEventListener('orientationchange',schedule);document.removeEventListener('visibilitychange',schedule);};
 },[editingInterval]);
 const editInterval=(index:number)=>{setIntervalIndex(index);setEditingInterval(true);};
 const controlledMetricInfo=useId();
 const targetZoneInfo=useId();
 const intervalMode=cardioMode;
 const initialIntervals=explicitIntervalRests(sourceExercise.intervals?.length?sourceExercise.intervals:defaultExerciseIntervals(sourceExercise,rpe,zone));
 const intervals=!sourceExercise.intervals?.length&&!sourceExercise.pace?applyIntervalPattern(initialIntervals,'Continuous'):initialIntervals;
 const pattern=sourceExercise.pace?intervalPatternName(sourceExercise.pace):intervals.filter(item=>item.kind!=='rest').length>1?'Intervals':'Continuous';
 const setTargets=explicitSetRests(sourceExercise.setTargets?.length?sourceExercise.setTargets:defaultExerciseSets(sourceExercise,rpe)).map(item=>item.kind==='rest'||/min|sec/i.test(item.reps)?item:{...item,reps:String(singleSetReps(item.reps))});
 const selected=Math.min(intervalIndex,(intervalMode?intervals:setTargets).length-1),interval=intervals[Math.min(selected,intervals.length-1)],set=setTargets[Math.min(selected,setTargets.length-1)];
 const distanceBasis=intervalMode&&interval.basis==='distance';
 const bothBasis=intervalMode&&interval.basis==='both';
 const isRest=(intervalMode?interval:set).kind==='rest';
 const exercise=intervalMode?{...sourceExercise,reps:interval.kind==='rest'||interval.durationSeconds%60!==0?`${interval.durationSeconds} sec`:`${interval.durationSeconds/60} min`,rpe:interval.rpe,targetZone:interval.targetZone,restSeconds:interval.restSeconds,distance:interval.distance}:{...sourceExercise,reps:set.reps,rpe:set.rpe,restSeconds:set.restSeconds};
 const onChange=(details:ExerciseDetails)=>{
  if(!intervalMode){
   if(details.pace==='Intervals'){commit({...details,setTargets:undefined,intervals:defaultExerciseIntervals(sourceExercise,rpe,zone)});return;}
   if(details.sets!==undefined){commit({setTargets:resizeSetBlocks(setTargets,Math.max(1,Math.min(20,details.sets)))});return;}
   if(details.reps!==undefined||details.rpe!==undefined||details.restSeconds!==undefined){const next={...set,...(details.reps!==undefined?{reps:details.reps}:{}),...(details.rpe!==undefined?{rpe:details.rpe}:{}),...(details.restSeconds!==undefined?{restSeconds:details.restSeconds}:{})};commit({setTargets:setTargets.map((item,index)=>index===selected?next:item)});return;}
   commit(details);return;
  }
  if(details.pace){commit(details);return;}
  if(details.sets!==undefined){const count=Math.max(1,Math.min(20,details.sets));let seen=0;const kept=intervals.filter(item=>item.kind==='rest'?seen<count:++seen<=count);while(kept.at(-1)?.kind==='rest')kept.pop();const sample=intervals.find(item=>item.kind!=='rest')!;for(let i=seen;i<count;i++)kept.push({...sample});commit({intervals:kept});return;}
  if(details.pace){commit(details);return;}
  const next={...interval,...(details.rpe!==undefined?{rpe:details.rpe}:{}),...(details.targetZone!==undefined?{targetZone:details.targetZone}:{}),...(details.restSeconds!==undefined?{restSeconds:details.restSeconds}:{}),...(details.distance!==undefined?{distance:details.distance,distanceUnit:interval.distanceUnit||sourceExercise.distanceUnit||'mi'}:{}),...(details.reps?{durationSeconds:Number(details.reps.match(/\d+(?:\.\d+)?/)?.[0]||1)*(/min/i.test(details.reps)?60:1),...(distanceBasis?{timeGoalSeconds:Number(details.reps.match(/\d+(?:\.\d+)?/)?.[0]||1)*(/min/i.test(details.reps)?60:1)}:{})}:{})};
  commit({intervals:intervals.map((item,index)=>index===selected?next:item)});
 };

 const distance=/walk|run|jog|hik|cycl|bike|row|swim|sprint|elliptical|shuttle|track/i.test(exercise.name)&&!/lunge|barbell|dumbbell|bent.over|upright row/i.test(exercise.name);
 const timed=/\b(?:min(?:ute)?s?|sec(?:ond)?s?)\b/i.test(exercise.reps);
 const seconds=/\bsec(?:ond)?s?\b/i.test(exercise.reps);

 const setSelectedBasis=(basis:'time'|'distance'|'both')=>commit({intervals:intervals.map((item,index)=>index===selected?setIntervalBasis([item],basis,sourceExercise.distanceUnit)[0]:item)});
 const changeDistanceUnit=(unit:'km'|'mi')=>commit({intervals:intervals.map((item,index)=>index===selected?convertIntervalUnits([item],unit,sourceExercise.distanceUnit||'mi')[0]:item)});
 const strengthControl=!intervalMode&&!isRest&&!timed;
 const controlMetric=set.controlMetric||'both';
 const setStrengthMetric=(controlMetric:'weight'|'reps'|'both')=>commit({setTargets:setTargets.map((item,index)=>index===selected?{...item,controlMetric}:item)});
 const supportsDistance=intervalMode&&distance;
 const shownTimeSeconds=distanceBasis&&!isRest?interval.timeGoalSeconds:timed?(parseFloat(exercise.reps)||0)*(seconds?1:60):undefined;
 const shownMinutes=Number(((shownTimeSeconds||0)/60).toFixed(2));
 return <section className={styles.exerciseDetailFields} aria-label="Exercise prescription">
  {intervalMode&&<ExerciseIntervalChart pace={pattern} onPaceChange={pace=>{commit({pace,intervals:applyIntervalPattern(intervals,pace)});setIntervalIndex(0);}} intervals={intervals} selected={selected} onSelect={setIntervalIndex} onEdit={editInterval} onChange={next=>commit({intervals:next})} onAdd={()=>commit({...(pattern==='Continuous'?{pace:'Intervals'}:{}),intervals:[...intervals,{...intervals.find(item=>item.kind!=='rest')!}]})} onAddRest={()=>{if(intervals[selected]?.kind==='rest'||intervals[selected+1]?.kind==='rest')return;commit({intervals:[...intervals.slice(0,selected+1),{kind:'rest',durationSeconds:60,rpe:1,targetZone:1,restSeconds:0},...intervals.slice(selected+1)]});}} onRpeChange={(index,value)=>commit({intervals:intervals.map((item,i)=>i===index?{...item,rpe:value}:item)})}/>}
  {!intervalMode&&<ExerciseIntervalChart kind="set" setReps={setTargets.map(item=>item.reps)} intervals={setTargets.map(item=>({kind:item.kind==='rest'?'rest':'work',durationSeconds:item.kind==='rest'?Number(item.reps.match(/\d+/)?.[0]||60)*(/min/i.test(item.reps)?60:1):60,rpe:item.rpe,targetZone:2,restSeconds:0}))} selected={selected} onSelect={setIntervalIndex} onEdit={editInterval} onChange={()=>{}} onAdd={()=>commit({setTargets:[...setTargets,{...setTargets.find(item=>item.kind!=='rest')!}]})} onRemove={()=>commit({setTargets:setTargets.filter((_,index)=>index!==selected)})} onAddRest={()=>{if(setTargets[selected]?.kind==='rest'||setTargets[selected+1]?.kind==='rest')return;commit({setTargets:[...setTargets.slice(0,selected+1),{kind:'rest',reps:'60 sec',rpe:1,restSeconds:0},...setTargets.slice(selected+1)]});}} onRpeChange={(index,value)=>commit({setTargets:setTargets.map((item,i)=>i===index?{...item,rpe:value}:item)})}/>}
  {editingInterval&&createPortal(<dialog className={styles.intervalSettingsDialog} aria-label={`Edit ${isRest?'rest':intervalMode?'interval':'set'}`} ref={node=>{settingsDialog.current=node;if(node&&!node.open)node.showModal();}} onCancel={()=>setEditingInterval(false)}><button type="button" className={styles.exerciseClose} aria-label="Close interval settings" onClick={()=>setEditingInterval(false)}><X/></button><nav className={styles.intervalDots} aria-label={intervalMode?'Intervals and rests':'Sets and rests'}>{(intervalMode?intervals:setTargets).map((item,index)=><button type="button" key={index} aria-label={item.kind==='rest'?`Rest block ${index+1}`:`${intervalMode?'Interval':'Set'} ${index+1}`} aria-current={selected===index?'step':undefined} data-rest={item.kind==='rest'} onClick={()=>setIntervalIndex(index)}/>)}</nav><div className={styles.intervalSettingsNav}><button type="button" aria-label={`Previous ${intervalMode?'interval':'set'}`} disabled={selected===0} onClick={()=>setIntervalIndex(selected-1)}><ChevronLeft/></button><h3>{isRest?'Rest':`${intervalMode?'Interval':'Set'} ${(intervalMode?intervals:setTargets).slice(0,selected+1).filter(item=>item.kind!=='rest').length}`}</h3><button type="button" aria-label={`Next ${intervalMode?'interval':'set'}`} disabled={selected>=(intervalMode?intervals:setTargets).length-1} onClick={()=>setIntervalIndex(selected+1)}><ChevronRight/></button></div>

  <ExerciseMetricRail title={strengthControl?<><span className={styles.controlledMetricLabel}>Control metric <button type="button" className={styles.controlledMetricInfo} aria-label="About strength control metric" popoverTarget={controlledMetricInfo}><Info/></button></span><div id={controlledMetricInfo} popover="auto" className={styles.controlledMetricPopover}><h3>Control metric</h3><p>Weight holds the load fixed, with reps as a goal. Reps holds the repetition count fixed, with weight as a goal. Both sets a fixed load and repetition target for this set.</p></div></>:!isRest&&supportsDistance?<><span className={styles.controlledMetricLabel}>Control metric <button type="button" className={styles.controlledMetricInfo} aria-label="About control metric" popoverTarget={controlledMetricInfo}><Info aria-hidden="true"/></button></span><div id={controlledMetricInfo} popover="auto" className={styles.controlledMetricPopover}><h3>Control metric</h3><p>Time sets the interval duration, with distance as an optional goal. Distance sets how far to go, with time as an optional goal. Both sets a time target and a distance target for the same interval. Set effort separately with RPE and target zone.</p></div></>:undefined} selector={strengthControl?<div className={styles.measurementBasis} role="group" aria-label="Strength control metric"><div><button type="button" aria-pressed={controlMetric==='weight'} onClick={()=>setStrengthMetric('weight')}><Dumbbell/>Weight</button><button type="button" aria-pressed={controlMetric==='reps'} onClick={()=>setStrengthMetric('reps')}><Repeat2/>Reps</button><button type="button" aria-pressed={controlMetric==='both'} onClick={()=>setStrengthMetric('both')}><Dumbbell/><Repeat2/>Both</button></div></div>:!isRest&&supportsDistance?<div className={styles.measurementBasis} role="group" aria-label="Choose control metric"><div><button type="button" aria-pressed={!distanceBasis&&!bothBasis} onClick={()=>setSelectedBasis('time')}><Timer aria-hidden="true"/>Time</button><button type="button" aria-pressed={distanceBasis} onClick={()=>setSelectedBasis('distance')}><Route aria-hidden="true"/>Distance</button><button type="button" aria-pressed={bothBasis} onClick={()=>setSelectedBasis('both')}><Timer aria-hidden="true"/><Route aria-hidden="true"/>Both</button></div></div>:undefined}>
   {!isRest&&supportsDistance&&<ExerciseDistanceDial label={bothBasis?'Distance target':distanceBasis?'Distance standard':'Distance goal'} standard={distanceBasis||bothBasis} value={interval.distance} unit={interval.distanceUnit||sourceExercise.distanceUnit||'mi'} onChange={distance=>onChange({distance})} onUnitChange={changeDistanceUnit}/>}


   {timed&&(!distanceBasis||isRest||interval.timeGoalSeconds!==undefined)&&<div className={styles.exerciseDial} style={{'--goal-dial-color':distanceBasis&&!isRest?'#a78bfa':'#38bdf8',order:distanceBasis?1:0} as import('react').CSSProperties}><GoalScheduleDial label={isRest?"Rest time":bothBasis?"Time target":distanceBasis?"Time goal":"Time standard"} unit={isRest?"seconds":"minutes"} min={0} max={Math.max(isRest?600:180,isRest?shownTimeSeconds||0:shownMinutes)} step={isRest?10:.5} value={String(isRest?shownTimeSeconds||10:shownMinutes)} onChange={v=>onChange({reps:`${Math.max(isRest?10:.5,Number(v))} ${isRest?'sec':'min'}`})} centerIcon={<Timer/>} segmentSize={isRest?30:10} openArc arcDegrees={180} iconInTitle/></div>}
   {!isRest&&!timed&&!intervalMode&&<div className={styles.exerciseDial} style={{'--goal-dial-color':'#38bdf8',order:0} as import('react').CSSProperties}><GoalScheduleDial label={controlMetric==='weight'?"Reps goal":"Reps target"} unit="repetitions" min={1} max={100} step={1} value={String(singleSetReps(exercise.reps))} onChange={value=>onChange({reps:String(Math.round(Number(value)))})} centerIcon={<Repeat2/>} segmentSize={5} openArc arcDegrees={180} iconInTitle/></div>}
   {!isRest&&!zone&&!intervalMode&&<ExerciseWeightDial label={controlMetric==='reps'?"Weight goal":"Weight target"} exerciseName={sourceExercise.name} value={set.weight} onChange={weight=>commit({setTargets:setTargets.map((item,index)=>index===selected?{...item,weight}:item)})}/>}
   {!isRest&&<div className={styles.exerciseDial} style={{'--goal-dial-color':'#a3e635',order:2} as import('react').CSSProperties}><RpeOrbitPicker value={exercise.rpe??rpe??1} onChange={value=>onChange({rpe:value})}><GoalScheduleDial label="RPE" unit="/ 10" min={1} max={10} step={1} value={exercise.rpe!==undefined||rpe!==undefined?String(Math.round(exercise.rpe??rpe??1)):''} onChange={v=>onChange({rpe:Number(v)})} centerIcon={<Flame/>} segmentSize={1} openArc arcDegrees={180} iconInTitle/></RpeOrbitPicker></div>}
   {!isRest&&(zone||intervalMode)&&<div className={styles.exerciseDial} style={{'--goal-dial-color':'#fb923c',order:3} as import('react').CSSProperties}><GoalScheduleDial label="Target zone" titleAction={<><button type="button" className={styles.controlledMetricInfo} aria-label="About target zones" popoverTarget={targetZoneInfo}><Info aria-hidden="true"/></button><div id={targetZoneInfo} popover="auto" className={styles.controlledMetricPopover}><h3>Target zone</h3><p>Five-zone effort targets: 1 very easy, 2 easy aerobic, 3 moderate, 4 hard, 5 very hard. Use individualized heart-rate zones when available. This is a target, not a heart-rate measurement or an RPE conversion.</p></div></>} unit="/ 5" min={1} max={5} step={1} value={String(exercise.targetZone??zone??2)} onChange={v=>onChange({targetZone:Number(v)})} centerIcon={<Activity/>} segmentSize={1} openArc arcDegrees={180} iconInTitle/></div>}
  </ExerciseMetricRail>
  {!isRest&&distanceBasis&&interval.timeGoalSeconds===undefined&&<button type="button" className={styles.timeGoalToggle} onClick={()=>commit({intervals:intervals.map((item,index)=>index===selected?{...item,timeGoalSeconds:item.durationSeconds}:item)})}><Plus aria-hidden="true"/>Add time goal</button>}



 <button type="button" className={styles.intervalSettingsDone} onClick={()=>setEditingInterval(false)}>Done</button></dialog>,document.body)}
 </section>;
}
