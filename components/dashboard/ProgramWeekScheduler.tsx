"use client";
import { ROUTES } from "@/lib/routes";
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from "react";
import Link from "next/link";
import {createPortal} from "react-dom";
import {Globe2,Info,ChevronLeft,ChevronRight,Building2,House,Trees,Trophy,Clock3,Timer,Minus,Plus,ArrowRight,ChevronDown,MapPin,CalendarDays,Check,Dumbbell,Pencil,Trash2,X} from "lucide-react";
import {workoutSections} from "@/lib/programs/workoutSections";
import type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
import type {ProgramActivity,SharedProgram} from "@/lib/programs/types";
import {estimateSessionMinutes} from "@/lib/programs/sessionDuration";
import type {SessionExerciseEdits} from "@/lib/programs/sessionExercises";
import {workoutVariations} from "@/lib/programs/workoutVariations";
import {recommendTrainingSlot,withinTrainingHours,assignWeeklyWorkout,workoutAlreadyBooked,hasDuplicateWorkouts,nextWorkoutToSchedule,trainingAvailability,scheduleLocations,trainingWeekDays,weeklyWorkoutScheduleReady,type WeeklyWorkoutSlot} from "@/lib/planning/weeklyWorkoutSchedule";
import {programScheduleLedger} from "@/lib/planning/programScheduleLedger";
import {useDashboardCalendarEntries} from "./useDashboardCalendarEntries";
import {plannedCalendarItems,readIndependentCalendar} from "@/lib/planning/calendar";
import {scheduleWarnings,type ScheduleEvent} from "@/lib/planning/scheduleWarnings";
import ScheduleTimePicker from "./ScheduleTimePicker";
import TrainingSessionWatch from "./TrainingSessionWatch";
import styles from "./ProgramWeekScheduler.module.css";
const roundSessionMinutes=(value:number)=>Math.max(5,Math.min(150,Math.round((Number.isFinite(value)?value:45)/5)*5));
function OverflowCards({children,label,className}:{children:ReactNode;label:string;className:string}){
 const rail=useRef<HTMLDivElement>(null);
 const [edges,setEdges]=useState({overflow:false,left:false,right:false});
 useLayoutEffect(()=>{
  const element=rail.current,container=element?.parentElement;
  if(!element||!container)return;
  const measure=()=>{
   // Compare against the full row so the arrows cannot create their own overflow.
   const overflow=element.scrollWidth>container.clientWidth;
   const left=element.scrollLeft>0.5;
   const right=element.scrollLeft+element.clientWidth<element.scrollWidth-0.5;
   setEdges(current=>current.overflow===overflow&&current.left===left&&current.right===right?current:{overflow,left,right});
  };
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(container);
  observer.observe(element);
  for(const child of element.children)observer.observe(child);
  element.addEventListener("scroll",measure,{passive:true});
  return ()=>{observer.disconnect();element.removeEventListener("scroll",measure);};
 },[children]);
 const move=(direction:number)=>{
  const element=rail.current;
  if(!element)return;
  const start=element.getBoundingClientRect().left+parseFloat(getComputedStyle(element).paddingLeft);
  const offsets=Array.from(element.children,child=>child.getBoundingClientRect().left-start);
  const delta=direction>0?offsets.find(x=>x>1):offsets.reverse().find(x=>x< -1);
  element.scrollBy({left:delta??direction*element.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 };
 return <div className={styles.overflowCards} data-overflow={edges.overflow}>
  {edges.overflow&&<button type="button" className={styles.cardArrow} disabled={!edges.left} aria-label={`Previous ${label}`} onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button>}
  <div ref={rail} className={`${className} ${styles.overflowRail}`} role="group" aria-label={label}>{children}</div>
  {edges.overflow&&<button type="button" className={styles.cardArrow} disabled={!edges.right} aria-label={`Next ${label}`} onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button>}
 </div>;
}
function WorkoutChoiceInfo({program,activity,letter,color,edits,choices}:{program:SharedProgram;activity:ProgramActivity;letter:string;color:string;edits:SessionExerciseEdits;choices:Record<string,ProgramExerciseChoice>}){
 const [open,setOpen]=useState(false);
 const {main,warmup,cooldown,recovery}=workoutSections(program,activity,edits);
 const sections=recovery?[{title:"Recovery",rows:main}]:[{title:"Warm-up",rows:warmup},{title:"Main workout",rows:main},{title:"Cool-down",rows:cooldown}];
 return <><button type="button" className={styles.workoutInfo} aria-label={`View Workout ${letter} exercises`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Info aria-hidden="true"/></button>{open&&createPortal(<dialog className={styles.workoutRecap} style={{"--recap-color":color} as CSSProperties} aria-label={`Workout ${letter} exercises`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" className={styles.close} aria-label="Close workout exercise recap" onClick={()=>setOpen(false)}><X/></button><h2><Dumbbell aria-hidden="true"/>Workout {letter}</h2><div className={styles.recapExercises}>{sections.map(section=><section key={section.title}><h3>{section.title}</h3>{section.rows.length?<ol>{section.rows.map(row=><li key={row.key}><strong>{(row.exercise.exerciseChoice||choices[row.exercise.name])?.variationName||row.exercise.name}</strong><small>{row.exercise.sets} × {row.exercise.reps} · {row.exercise.restSeconds}s rest</small></li>)}</ol>:<p>No exercises added.</p>}</section>)}</div></dialog>,document.body)}</>;
}
function LocationChoiceInfo({location,profile}:{location:ReturnType<typeof scheduleLocations>[number];profile:Record<string,unknown>}){
 const [open,setOpen]=useState(false);
 const detailsDialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{if(!open)return;const node=detailsDialog.current;if(!node)return;const update=()=>{const viewport=window.visualViewport,height=viewport?.height||window.innerHeight,width=viewport?.width||window.innerWidth;node.style.top=`${(viewport?.offsetTop||0)+height/2}px`;node.style.left=`${(viewport?.offsetLeft||0)+width/2}px`;node.style.maxHeight=`${Math.max(0,height-24)}px`;node.style.width=`${Math.min(390,width-24)}px`;};update();const viewport=window.visualViewport;viewport?.addEventListener("resize",update);viewport?.addEventListener("scroll",update);window.addEventListener("resize",update);return()=>{viewport?.removeEventListener("resize",update);viewport?.removeEventListener("scroll",update);window.removeEventListener("resize",update);};},[open]);
 const field=(key:string)=>{const map=profile[key];return map&&typeof map==="object"?(map as Record<string,unknown>)[location.id]:undefined;};
 const commute=field("trainingLocationCommuteMinutes"),equipment=field("trainingLocationEquipment");
 const extra=Array.isArray(profile.additionalTrainingLocations)?profile.additionalTrainingLocations.find(item=>item?.id===location.id):undefined;
 const type=extra?.type||location.id;
 const clock=(hour:number)=>`${hour%12||12} ${hour>=12&&hour<24?"PM":"AM"}`;
 const availability=trainingWeekDays.map(day=>{const hours=trainingAvailability(profile,day,location.id),ranges:Array<{start:number;end:number}>=[];for(const hour of hours){const last=ranges[ranges.length-1];if(last&&last.end===hour)last.end=hour+1;else ranges.push({start:hour,end:hour+1});}return {day,text:ranges.map(range=>`${clock(range.start)}–${clock(range.end)}`).join(", ")};});
 return <><button type="button" className={styles.locationInfo} aria-label={`View ${location.name} details and availability`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Info aria-hidden="true"/></button>{open&&createPortal(<dialog className={`${styles.workoutRecap} ${styles.locationDetailsDialog}`} style={{"--recap-color":location.color} as CSSProperties} aria-label={`${location.name} details`} ref={node=>{detailsDialog.current=node;if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)} onClick={event=>{if(event.target===event.currentTarget)setOpen(false);}}><button className={styles.close} type="button" aria-label="Close location details" onClick={()=>setOpen(false)}><X/></button><h2><MapPin aria-hidden="true"/>{location.name}</h2><div className={styles.locationDetails}><small>{String(type)}</small>{typeof commute==="number"&&<p><Clock3 aria-hidden="true"/>{commute} min one way</p>}{Array.isArray(equipment)&&equipment.length>0&&<section><h3>Equipment</h3><p>{equipment.filter(item=>typeof item==="string").join(" · ")}</p></section>}<section><h3>My availability</h3>{availability.some(row=>row.text)?<dl>{availability.filter(row=>row.text).map(row=><div key={row.day}><dt>{row.day}</dt><dd>{row.text}</dd></div>)}</dl>:<p>No availability saved for this location.</p>}</section><Link href="/dashboard/profile#training-locations"><Pencil aria-hidden="true"/>Edit location in Profile</Link></div></dialog>,document.body)}</>;
}
function AvailableStartTimes({hours,time,onSelect,formatTime}:{hours:number[];time:string;onSelect:(time:string)=>void;formatTime:(time:string)=>string}) {
 const [highlight,setHighlight]=useState(0);
 const selected=time?hours.indexOf(Number(time.split(":" )[0])):-1;
 const hoursKey=hours.join(",");
 useEffect(()=>{setHighlight(selected>=0?selected:0);},[selected,hoursKey]);
 const center=Math.min(Math.max(0,hours.length-1),highlight);
 const choose=(index:number)=>{const bounded=Math.max(0,Math.min(hours.length-1,index));if(hours[bounded]===undefined)return;setHighlight(bounded);onSelect(`${String(hours[bounded]).padStart(2,"0")}:00`);};
 return <div className={styles.availableTimePages}>
  <strong className={styles.availableTimeHeading}>My availability</strong>
  <div className={styles.availableTimeRow}>
   <button type="button" aria-label="Previous availability time" disabled={!hours.length||center===0} onClick={()=>choose(center-1)}><ChevronLeft aria-hidden="true"/></button>
   <div className={styles.availabilityOrbit} role="group" aria-label="Available start times" onKeyDown={event=>{if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();choose(center+(event.key==="ArrowLeft"?-1:1));}}}>{hours.map((hour,index)=>{const offset=index-center;if(Math.abs(offset)>2)return null;return <button key={hour} type="button" data-centered={offset===0} data-distance={Math.abs(offset)} style={{"--time-offset":offset,"--time-depth":Math.abs(offset)} as CSSProperties} aria-pressed={selected===index} onClick={()=>choose(index)}><Clock3 aria-hidden="true"/><span>{formatTime(`${hour}:00`)}</span></button>;})}</div>
   <button type="button" aria-label="Next availability time" disabled={!hours.length||center===hours.length-1} onClick={()=>choose(center+1)}><ChevronRight aria-hidden="true"/></button>
  </div>
 </div>;
}
function ScheduleWarningDot({warnings}:{warnings:string[]}) {
 const [open,setOpen]=useState(false);
 if(!warnings.length)return null;
 return <><button type="button" className={styles.scheduleWarningDot} aria-label={`Schedule warning: ${warnings.join(" ")}`} title={warnings.join("\n")} onClick={()=>setOpen(true)}><span/></button>{open&&createPortal(<dialog className={styles.workoutRecap} aria-label="Schedule warnings" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" className={styles.close} aria-label="Close schedule warnings" onClick={()=>setOpen(false)}><X/></button><h2>Schedule warning</h2><ul>{warnings.map(warning=><li key={warning}>{warning}</li>)}</ul><Link href={ROUTES.dashboard.calendar}>Review Calendar</Link></dialog>,document.body)}</>;
}
function ProgramDatePages({rows,color,letters,locations,formatTime,events}:{events:ScheduleEvent[];rows:ReturnType<typeof programScheduleLedger>;color:(id:string)=>string;letters:Record<string,string>;locations:ReturnType<typeof scheduleLocations>;formatTime:(time:string)=>string}) {
 const rail=useRef<HTMLDivElement>(null);
 const [page,setPage]=useState(0),[pageSize,setPageSize]=useState(3);
 useLayoutEffect(()=>{const element=rail.current;if(!element)return;const measure=()=>setPageSize(Math.max(1,Math.min(3,Math.floor(element.clientHeight/44))));measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();},[]);
 const pages=Math.max(1,Math.ceil(rows.length/pageSize)),current=Math.min(page,pages-1);
 useEffect(()=>setPage(0),[rows.map(row=>`${row.date}:${row.id||row.workoutId}`).join("|"),pageSize]);
 return <div className={styles.ledgerContent}><div className={styles.ledgerPageRail} ref={rail}><div className={styles.ledgerPageTrack} style={{transform:`translateX(-${current*100}%)`}}>{Array.from({length:pages},(_,index)=><div className={styles.ledgerDatePage} key={index} aria-hidden={index!==current}><div className={styles.ledgerRows}>{rows.slice(index*pageSize,(index+1)*pageSize).map(row=><div key={`${row.date}-${row.id||row.workoutId}`} style={{"--workout-color":color(row.workoutId)} as CSSProperties}><span>Week {row.week}</span><time dateTime={row.date}>{new Date(`${row.date}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</time><strong>Workout {letters[row.workoutId]}<ScheduleWarningDot warnings={scheduleWarnings({id:`program:${row.date}:${row.id||row.workoutId}`,date:row.date,time:row.time,title:`Workout ${letters[row.workoutId]}`,durationMinutes:row.durationMinutes,workout:true},events)}/></strong><span>{formatTime(row.time)} · {row.durationMinutes} min</span><small>{locations.find(location=>location.id===row.location)?.name||row.location||"Anywhere"}</small></div>)}</div></div>)}</div></div><nav style={{visibility:pages>1?"visible":"hidden"}} className={styles.ledgerPagination} aria-label="Program date pages"><button type="button" aria-label="Previous program dates" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft aria-hidden="true"/></button><small>{current+1} / {pages}</small><button type="button" aria-label="Next program dates" disabled={current===pages-1} onClick={()=>setPage(current+1)}><ChevronRight aria-hidden="true"/></button></nav></div>;
}
export default function ProgramWeekScheduler({program,profile,schedule,onChange,defaultMinutes=45,onProceed,sessionExercises={},exerciseChoices={},weekStart="",savedPlanId}:{savedPlanId?:string|null;weekStart?:string;exerciseChoices?:Record<string,ProgramExerciseChoice>;sessionExercises?:SessionExerciseEdits;program:SharedProgram;profile:Record<string,unknown>;schedule:WeeklyWorkoutSlot[];onProceed?:()=>void;onChange:(slots:WeeklyWorkoutSlot[])=>void;defaultMinutes?:number}){
 useDashboardCalendarEntries();
 const calendarEvents=[...plannedCalendarItems().filter(event=>event.planId!==savedPlanId),...readIndependentCalendar<{id:string;date:string;time:string;title:string;duration?:number;type?:string;status?:string}>()].filter(event=>! /cancelled|canceled/i.test(event.status||""));
 const workouts=program.activities.filter(a=>a.kind==="workout"&&a.week===1).sort((a,b)=>a.day-b.day),letters=workoutVariations(program);
 const workoutColor=(id:string)=>["#c084fc","#38bdf8","#fbbf24","#34d399","#fb7185","#fb923c","#a3e635"][(letters[id]?.charCodeAt(0)-65||0)%7];
 const [draft,setDraft]=useState<WeeklyWorkoutSlot|null>(null);
 const dayDialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{if(!draft)return;const node=dayDialog.current;if(!node)return;const update=()=>{const viewport=window.visualViewport,height=viewport?.height||window.innerHeight,width=viewport?.width||window.innerWidth;node.style.setProperty('--scheduler-top',`${(viewport?.offsetTop||0)+12}px`);node.style.setProperty('--scheduler-height',`${Math.min(680,height-24)}px`);node.style.setProperty('--scheduler-left',`${(viewport?.offsetLeft||0)+width/2}px`);node.style.setProperty('--scheduler-width',`${Math.min(440,width-24)}px`);node.dataset.compact=height<660?'true':'false';};update();const viewport=window.visualViewport;viewport?.addEventListener('resize',update);viewport?.addEventListener('scroll',update);window.addEventListener('resize',update);return()=>{viewport?.removeEventListener('resize',update);viewport?.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[Boolean(draft)]);

 useEffect(()=>{if(draft&&draft.durationMinutes%5!==0)setDraft(current=>current?{...current,durationMinutes:roundSessionMinutes(current.durationMinutes)}:current);},[draft?.durationMinutes]);
 const locationIcon=(icon?:string)=>({globe:Globe2,building:Building2,dumbbell:Dumbbell,home:House,trees:Trees,kettlebell:Dumbbell,trophy:Trophy}[icon||""]||MapPin);
 const locationLegend=scheduleLocations(profile);
 const [legendLocation,setLegendLocation]=useState<string>();
 const [legendOpen,setLegendOpen]=useState(false);
 const legendRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!legendOpen)return;const close=(event:PointerEvent)=>{if(!legendRef.current?.contains(event.target as Node))setLegendOpen(false);};document.addEventListener("pointerdown",close,true);return()=>document.removeEventListener("pointerdown",close,true);},[legendOpen]);
 const activeLegend=locationLegend.find(item=>item.id===legendLocation)||locationLegend[0];
 const valid=schedule.filter(slot=>workouts.some(a=>a.id===slot.workoutId)).map((slot,index)=>({...slot,id:slot.id||`legacy-${slot.workoutId}-${slot.day}-${slot.time}-${index}`}));
 const locationSummary=(id:string)=>{
  const count=valid.filter(slot=>slot.location===id).length;
  const sessions=count===1?"session":"sessions";
  return id?`${count} ${sessions} scheduled here per week`:`${count} weekly ${sessions} with no fixed location`;
 };
 const assigned=new Set(valid.map(slot=>slot.workoutId));
 const formatTime=(time:string)=>{if(!time)return "Choose time";const [h,m]=time.split(":").map(Number);return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`;};
 const nextUnbookedWorkout=nextWorkoutToSchedule(workouts,valid);
 const estimates=new Map(workouts.map(workout=>[workout.id,estimateSessionMinutes(workout,sessionExercises,program)]));
 const recommendedMinutes=(id:string)=>roundSessionMinutes(estimates.get(id)??defaultMinutes);
 const nextMinutes=recommendedMinutes(nextUnbookedWorkout?.id??"");
 const duplicate=hasDuplicateWorkouts(valid);
 const conflict=draft&&workoutAlreadyBooked(valid,draft.workoutId,draft.id);
 const suggest=(day:string,duration:number,locations:{id:string}[]=locationLegend)=>
  recommendTrainingSlot(profile,day,duration,valid.filter(slot=>!draft?.id||slot.id!==draft.id),locations);
 const openDay=(day:string,bookingId?:string)=>{const existing=bookingId?valid.find(slot=>slot.id===bookingId):!nextUnbookedWorkout?valid.find(slot=>slot.day===day):undefined;
  if(!existing&&!nextUnbookedWorkout)return;
  const durationMinutes=nextMinutes;
  setDraft(existing?{...existing,durationMinutes:roundSessionMinutes(existing.durationMinutes)}:{day,workoutId:nextUnbookedWorkout?.id||"",time:"",location:activeLegend.id,durationMinutes,...suggest(day,durationMinutes)});};
 const chooseWorkout=(workoutId:string)=>{
  if(!draft||draft.workoutId===workoutId)return;
  const durationMinutes=recommendedMinutes(workoutId);
  const previous=suggest(draft.day,draft.durationMinutes);
  const automatic=!draft.id&&previous?.time===draft.time&&previous.location===draft.location;
  setDraft({...draft,workoutId,durationMinutes,...(automatic?suggest(draft.day,durationMinutes):undefined)});
 };
 const draftHours=draft?.location?trainingAvailability(profile,draft.day,draft.location):[];
 const selectStartTime=(time:string)=>setDraft(current=>current?{...current,time,workoutId:current.workoutId||nextUnbookedWorkout?.id||""}:current);
 const fits=Boolean(draft?.time&&/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)&&draft.time.split(":").map(Number).reduce((sum,n,i)=>sum+n*(i===0?60:1),0)+draft.durationMinutes<=1440);
 const fullLedger=programScheduleLedger(program,valid,weekStart);
 const warningEvents:ScheduleEvent[]=[...fullLedger.map(row=>({id:`program:${row.date}:${row.id||row.workoutId}`,date:row.date,time:row.time,title:`Workout ${letters[row.workoutId]}`,durationMinutes:row.durationMinutes,workout:true})),...calendarEvents.map(event=>({id:event.id,date:event.date,time:event.time,title:event.title,durationMinutes:"assignmentId" in event?undefined:event.duration,workout:/strength|workout|training|cardio|condition|mobility|recovery/i.test(event.type||"")}))];
 const ledger=fullLedger.filter(row=>row.day===draft?.day);
 return <div className={styles.scheduler}><div className={styles.locationLegend} ref={legendRef}><button type="button" aria-label={`Training location, ${activeLegend.name}, ${locationSummary(activeLegend.id)}`} aria-expanded={legendOpen} onClick={()=>setLegendOpen(open=>!open)}>{legendOpen?<ChevronDown aria-hidden="true"/>:<ChevronRight aria-hidden="true"/>}<MapPin aria-hidden="true" style={{color:activeLegend?.color||"#94a3b8"}}/><span>{activeLegend.name} {activeLegend&&<small>({locationSummary(activeLegend.id)})</small>}</span></button>{legendOpen&&<div className={styles.locationMenu} role="region" aria-label="Weekly sessions by location">{locationLegend.map(location=><button type="button" key={location.id} aria-pressed={activeLegend?.id===location.id} onClick={()=>{setLegendLocation(location.id);setLegendOpen(false);}}>{location.id?<MapPin aria-hidden="true" style={{color:location.color}}/>:<Globe2 aria-hidden="true" style={{color:location.color}}/>}<span>{location.name} <small>({locationSummary(location.id)})</small></span></button>)}</div>}</div><div className={styles.days} aria-label="Schedule workouts across seven days">{trainingWeekDays.map(day=>{const daySlots=valid.filter(item=>item.day===day),slot=daySlots[0],hours=trainingAvailability(profile,day);return <section key={day} className={styles.day} style={{"--workout-color":slot?workoutColor(slot.workoutId):"#94a3b8"} as CSSProperties} data-assigned={Boolean(slot)}><button type="button" className={styles.dayHeading} disabled={!slot&&!nextUnbookedWorkout} onClick={()=>openDay(day)} aria-label={`Schedule ${day}`}><b>{day.slice(0,3)}</b>{(slot||nextUnbookedWorkout)&&<Pencil aria-hidden="true"/>}</button><small className={styles.dayTime}>{slot?formatTime(slot.time):nextUnbookedWorkout?"Choose workout":"Rest"}</small><TrainingSessionWatch showDuration={false} sessionLocation={slot?.location} sessionColor={slot?workoutColor(slot.workoutId):undefined} twentyFourHour sessions={daySlots.map(slot=>({time:slot.time,minutes:slot.durationMinutes,color:workoutColor(slot.workoutId),location:slot.location}))} time={slot?.time} minutes={slot?.durationMinutes||nextMinutes} availability={hours} availabilityLayers={locationLegend.filter(location=>location.id).map(location=>({id:location.id,color:location.color,hours:trainingAvailability(profile,day,location.id),highlighted:!activeLegend.id||location.id===activeLegend.id}))} onSelect={slot||nextUnbookedWorkout?()=>openDay(day):undefined}/>{daySlots.length?<details className={styles.daySessionDropdown}><summary>{daySlots.length} {daySlots.length===1?"session":"sessions"} · {daySlots.reduce((total,item)=>total+item.durationMinutes,0)} min<ChevronDown aria-hidden="true"/></summary><div>{daySlots.map(item=><button type="button" key={item.id} style={{"--session-color":workoutColor(item.workoutId)} as CSSProperties} onClick={event=>{event.currentTarget.closest("details")?.removeAttribute("open");openDay(day,item.id);}}><Dumbbell aria-hidden="true"/><strong>Workout {letters[item.workoutId]}</strong><small>{formatTime(item.time)} · {item.durationMinutes} min</small></button>)}{nextUnbookedWorkout&&<button type="button" onClick={event=>{event.currentTarget.closest("details")?.removeAttribute("open");openDay(day);}}><Plus aria-hidden="true"/>Add workout</button>}</div></details>:nextUnbookedWorkout?<button type="button" className={styles.dayWorkout} onClick={()=>openDay(day)}>+ Assign</button>:null}</section>;})}</div><div className={styles.remaining} aria-label="Workouts to schedule">{workouts.map(workout=><span key={workout.id} style={{"--workout-color":workoutColor(workout.id)} as CSSProperties} data-assigned={assigned.has(workout.id)}><Dumbbell aria-hidden="true"/>{letters[workout.id]}{assigned.has(workout.id)&&<Check aria-hidden="true"/>}</span>)}</div><div className={styles.scheduleFooter}><small role="status">{duplicate?"A workout is scheduled more than once. Edit or remove the extra booking.":`${assigned.size}/${workouts.length} workouts scheduled · Each workout once per week`}</small>{onProceed&&weeklyWorkoutScheduleReady(valid,program)&&<button type="button" onClick={onProceed}>Proceed<ArrowRight aria-hidden="true"/></button>}</div>
 {draft&&createPortal(<dialog className={styles.dialog} style={{"--location-color":locationLegend.find(location=>location.id===draft.location)?.color||"#c4b5fd"} as CSSProperties} aria-label={`Schedule ${draft.day}`} ref={node=>{dayDialog.current=node;if(node&&!node.open)node.showModal();}} onCancel={()=>setDraft(null)}><button className={styles.close} type="button" aria-label="Close day scheduler" onClick={()=>setDraft(null)}><X/></button><h2><CalendarDays aria-hidden="true"/>Schedule {draft.id?<select className={styles.bookingDay} aria-label="Workout day" value={draft.day} onChange={event=>{const day=event.target.value;setDraft({...draft,day,...suggest(day,draft.durationMinutes)});}}>{trainingWeekDays.map(day=><option key={day}>{day}</option>)}</select>:draft.day}</h2><div className={styles.schedulerControls}><OverflowCards className={styles.workoutChoices} label="Workout letters">{workouts.map(workout=>{const minutes=estimates.get(workout.id),booking=valid.find(slot=>slot.workoutId===workout.id&&slot.id!==draft.id);return <div className={styles.workoutChoiceWrap} key={workout.id}><button type="button" style={{"--workout-color":workoutColor(workout.id)} as CSSProperties} disabled={Boolean(booking)} aria-pressed={draft.workoutId===workout.id} onClick={()=>chooseWorkout(workout.id)}><span className={styles.workoutLetterHeading}><Dumbbell aria-hidden="true"/><b>{letters[workout.id]}</b></span><small>{minutes?`≈${recommendedMinutes(workout.id)} min`:"Add exercises"}</small><small className={styles.workoutScheduledCount} data-scheduled={Boolean(booking)}>{booking?`On ${booking.day.slice(0,3)}`:draft.id&&draft.workoutId===workout.id?"Editing":"Available"}</small></button><WorkoutChoiceInfo program={program} activity={workout} letter={letters[workout.id]} color={workoutColor(workout.id)} edits={sessionExercises} choices={exerciseChoices}/></div>;})}</OverflowCards><section className={styles.locationSection}><h3><MapPin aria-hidden="true"/>Training location<Link className={styles.editLocations} href="/dashboard/profile#training-locations" aria-label="Edit training locations in Profile"><Pencil aria-hidden="true"/></Link></h3><OverflowCards className={styles.locationCards} label="Training locations">{locationLegend.map(location=>{const Icon=locationIcon(location.icon);return <div className={styles.locationCardWrap} key={location.id} style={{"--card-color":location.color} as CSSProperties}><button type="button" key={location.id} style={{"--card-color":location.color} as CSSProperties} aria-pressed={draft.location===location.id} onClick={()=>{if(location.id!==draft.location)setDraft({...draft,location:location.id,...suggest(draft.day,draft.durationMinutes,[location])});}}><Icon aria-hidden="true"/><span>{location.name}</span></button>{location.id&&<LocationChoiceInfo location={location} profile={profile}/>}</div>;})}</OverflowCards></section>{draft.location&&draftHours.length>0&&<div className={styles.available}><AvailableStartTimes hours={draftHours} time={draft.time} onSelect={selectStartTime} formatTime={formatTime}/></div>}<small className={styles.timeInstruction}>{conflict?"This workout is already scheduled. Choose another or remove this booking.":draft.id?"Tap the check to update this weekly booking.":"Schedule each workout once per week. Tap the check to confirm."}</small><div className={styles.fields}><div className={styles.timeField} data-needs-time={Boolean(draft.workoutId&&!draft.time&&!draft.id)}><span><Clock3 aria-hidden="true"/>Start time</span><ScheduleTimePicker value={draft.time} color={locationLegend.find(location=>location.id===draft.location)?.color||"#c4b5fd"} onChange={selectStartTime}/></div><div className={styles.durationField}><label htmlFor="program-session-duration"><Timer aria-hidden="true"/>Duration</label><div className={styles.minuteControl}><button type="button" aria-label="Decrease session minutes" disabled={draft.durationMinutes<=5} onClick={()=>setDraft({...draft,durationMinutes:Math.max(5,draft.durationMinutes-5)})}><Minus aria-hidden="true"/></button><div><input id="program-session-duration" aria-label="Session minutes" type="number" min={5} max={150} step={5} value={draft.durationMinutes} onChange={event=>setDraft({...draft,durationMinutes:roundSessionMinutes(Number(event.target.value)||5)})}/><small>min</small></div><button type="button" aria-label="Increase session minutes" disabled={draft.durationMinutes>=150} onClick={()=>setDraft({...draft,durationMinutes:Math.min(150,draft.durationMinutes+5)})}><Plus aria-hidden="true"/></button></div></div><button type="button" className={styles.confirmTime} aria-label="Confirm workout time and duration" title="Confirm schedule" disabled={!draft.workoutId||!fits||Boolean(conflict)} onClick={()=>{onChange(assignWeeklyWorkout(valid,draft));setDraft(null);}}><Check aria-hidden="true"/></button></div></div><section className={styles.appointmentLedger} aria-label={`${draft.day} program schedule preview`}><h3><CalendarDays aria-hidden="true"/>{draft.day} · Program dates <small>{ledger.length} sessions · {program.weeks} weeks</small>{ledger.length>0&&(!draft.id||valid.some(slot=>slot.id===draft.id&&slot.day===draft.day))&&<button type="button" className={styles.clearDates} onClick={()=>{onChange(valid.filter(slot=>slot.day!==draft.day));setDraft(null);}}><X aria-hidden="true"/>Clear dates</button>}</h3>{draft.location&&!draftHours.length&&<small className={styles.availabilityNotice}>No saved availability for this location on this day—choose a time.</small>}{ledger.length===0?<table className={styles.emptyDates} aria-label={`${draft.day} program dates`}>
 <thead><tr><th>Week</th><th>Date</th><th>Workout</th><th>Time</th><th>Location</th></tr></thead>
 <tbody><tr><td colSpan={5}>No dates scheduled yet. Tap the checkmark to add this workout.</td></tr></tbody>
</table>:<ProgramDatePages events={warningEvents} rows={ledger} color={workoutColor} letters={letters} locations={locationLegend} formatTime={formatTime}/>}<small className={styles.ledgerNote}>Save your plan to confirm. You can edit individual scheduled sessions in Calendar afterward.</small></section>{draft.time&&draftHours.length>0&&!withinTrainingHours(draftHours,draft.time,draft.durationMinutes)&&<small className={styles.warning}>Outside your saved availability.</small>}<footer>{draft.id&&<button type="button" aria-label="Remove selected workout from this day" disabled={!draft.id||!valid.some(slot=>slot.id===draft.id)} onClick={()=>{onChange(valid.filter(slot=>slot.id!==draft.id));setDraft(null);}}><Trash2/></button>}<button type="button" onClick={()=>setDraft(null)}>Close</button></footer></dialog>,document.body)}
 </div>;
}
