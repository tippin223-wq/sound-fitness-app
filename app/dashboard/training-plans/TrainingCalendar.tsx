"use client";

import {useState,type CSSProperties} from "react";
import {ChevronLeft,ChevronRight,SlidersHorizontal,Check,type LucideIcon} from "lucide-react";
import {calendarPeriod,shiftDate,trainingEvents,type CalendarPlan,type TrainingEvent} from "@/lib/planning/trainingCalendar";
import {localDate} from "@/lib/planning/dates";
import {workoutPlanType} from "@/lib/programs/planType";
import styles from "./TrainingCalendar.module.css";

type Props={
  plans:CalendarPlan[];
  types:{label:string;color:string;icon:LucideIcon}[];
  onOpen:(id:string)=>void;
  onChoose:()=>void;
};

const format=(date:string,options:Intl.DateTimeFormatOptions)=>
  new Date(date+"T12:00:00").toLocaleDateString("en-US",options);
const accent=(color:string)=>({"--accent":color} as CSSProperties);
function clock(time:string){
  if(!time)return "Any time";
  const [h,m]=time.split(":");
  return Number.isInteger(+h)&&m?`${+h%12||12}:${m.slice(0,2)} ${+h<12?"AM":"PM"}`:time;
}

export default function TrainingCalendar({plans,types,onOpen,onChoose}:Props){
  const today=localDate();
  const [month,setMonth]=useState(false);
  const [anchor,setAnchor]=useState<string|null>(null);
  const [selected,setSelected]=useState<string|null>(null);
  const [filters,setFilters]=useState(false);
  const [included,setIncluded]=useState<string[]>([]);
  const allIds=plans.map(({plan})=>plan.id);
  const chosen=included.filter(id=>allIds.includes(id));
  const all=!chosen.length||chosen.length===plans.length;
  const visible=all?allIds:chosen;
  function toggle(ids:string[]){
    const remove=ids.every(id=>visible.includes(id));
    setIncluded(all?ids:remove?visible.filter(id=>!ids.includes(id)):[...new Set([...visible,...ids])]);
    setSelected(null);
  }
  const events=trainingEvents(plans);
  const currentWeek=calendarPeriod(today,false);
  const initial=events.some(e=>currentWeek.includes(e.date))?today:
    events.find(e=>e.date>=today)?.date??events.at(-1)?.date??today;
  const focus=anchor??initial;
  const dates=calendarPeriod(focus,month);
  const start=dates[0],end=dates[dates.length-1];
  const byDate=new Map<string,TrainingEvent[]>();
  for(const event of events){
    if(!visible.includes(event.planId)||event.date<start||event.date>end)continue;
    const rows=byDate.get(event.date)??[];
    rows.push(event);
    byDate.set(event.date,rows);
  }
  const period=month?"month":"week";
  const title=month?format(start,{month:"long",year:"numeric"}):
    format(start,{month:"short",day:"numeric"})+" – "+format(end,{month:"short",day:"numeric",year:"numeric"});
  const move=(date:string)=>{setAnchor(date);setSelected(null);};
  const days=selected?[selected]:dates.filter(date=>byDate.has(date));
  const planName=(id:string)=>plans.find(item=>item.plan.id===id)?.plan.title;
  return <section className={styles.calendar} aria-label="Active plan calendar">
    <div className={styles.top}>
      <div role="group" aria-label="Calendar view">
        {[false,true].map(value=><button type="button" key={String(value)} aria-pressed={month===value}
          onClick={()=>{setMonth(value);move(selected??focus);}}>{value?"Month":"Week"}</button>)}
      </div>
      <button type="button" onClick={()=>move(today)}>Today</button>
      <button type="button" aria-expanded={filters} onClick={()=>setFilters(!filters)}><SlidersHorizontal size={15}/>Plans {visible.length}/{plans.length}</button>
    </div>
    <div className={styles.filters} role="group" aria-label="Filter by plan type">
      <button type="button" aria-pressed={all} onClick={()=>{setIncluded([]);setSelected(null);}}>All</button>
      {types.map(({label,color,icon:Icon})=>{
        const ids=plans.filter(({plan})=>workoutPlanType(plan)===label).map(({plan})=>plan.id);
        const count=ids.filter(id=>visible.includes(id)).length;
        return <button type="button" key={label} style={accent(color)} disabled={!ids.length}
          aria-pressed={!count?false:count===ids.length?true:"mixed"} onClick={()=>toggle(ids)}><Icon size={15}/>{label}</button>;
      })}
    </div>
    {filters&&<div className={styles.plans} role="group" aria-label="Filter individual plans">
      {plans.map(({plan})=>{
        const type=workoutPlanType(plan);
        return <button type="button" key={plan.id} style={accent(types.find(t=>t.label===type)?.color??"#67e8f9")}
          aria-pressed={visible.includes(plan.id)} onClick={()=>toggle([plan.id])}>
          <Check size={15}/><span>{plan.title}<small>{type} · Starts {format(plan.weekStartDate,{month:"short",day:"numeric"})}</small></span>
        </button>;
      })}
    </div>}
    {plans.some(({plan,menu})=>visible.includes(plan.id)&&workoutPlanType(plan)==="Nutrition"&&!menu)&&
      <p role="status" className={styles.notice}>Some saved meal times are unavailable.</p>}
    <div className={styles.dates}>
      <button type="button" aria-label={"Previous "+period} onClick={()=>move(shiftDate(start,-1))}><ChevronLeft/></button>
      <strong aria-live="polite">{title}</strong>
      <button type="button" aria-label={"Next "+period} onClick={()=>move(shiftDate(end,1))}><ChevronRight/></button>
    </div>
    <div className={styles.grid} data-month={month}>
      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=><small key={day}>{day}</small>)}
      {dates.map((date,i)=>{
        const entries=byDate.get(date)??[];
        return <button type="button" key={date} aria-pressed={selected===date} aria-current={date===today?"date":undefined}
          aria-label={format(date,{dateStyle:"full"})+", "+entries.length+" scheduled"}
          style={!i?{gridColumnStart:new Date(date+"T12:00:00").getDay()+1}:undefined}
          onClick={()=>{setAnchor(date);setSelected(selected===date?null:date);}}>
          <b>{Number(date.slice(-2))}</b>
          <span>{types.map(({label,color,icon:Icon})=>{
            const count=entries.filter(e=>e.type===label).length;
            return count?<i key={label} style={accent(color)} title={label+" · "+count}><Icon size={12}/>{count}</i>:null;
          })}</span>
        </button>;
      })}
    </div>
    <div className={styles.agenda}>
      {selected&&<button className={styles.clear} type="button" onClick={()=>setSelected(null)}>Show full {period}</button>}
      {!plans.length?<button className={styles.clear} type="button" onClick={onChoose}>Choose your first program <ChevronRight size={16}/></button>:
       !days.length?<p>No scheduled items this {period} for the selected plans.</p>:
       days.map(date=><section key={date}>
        <h3>{format(date,{weekday:"long",month:"short",day:"numeric"})}</h3>
        {!byDate.has(date)&&<p>No scheduled items for this day.</p>}
        {byDate.get(date)?.map(({time,title,planId,type},index)=>{
          const tab=types.find(t=>t.label===type)??types[0],Icon=tab.icon;
          return <button type="button" key={planId+":"+index} style={accent(tab.color)} aria-haspopup="dialog" onClick={()=>onOpen(planId)}>
            <time>{clock(time)}</time><Icon size={18}/><span><b>{title}</b><small>{type} · {planName(planId)}</small></span><ChevronRight size={16}/>
          </button>;
        })}
       </section>)}
    </div>
  </section>;
}
