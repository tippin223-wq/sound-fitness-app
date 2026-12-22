"use client";

import {useMemo,useEffect,useRef,useState,type CSSProperties} from "react";
import {CalendarDays,CalendarRange,List,X,ChevronLeft,ChevronRight,SlidersHorizontal,ChevronDown,RotateCcw,Minus,Check,type LucideIcon} from "lucide-react";
import {plannedDayCalories,calendarPeriod,shiftDate,trainingEvents,type CalendarPlan,type TrainingEvent} from "@/lib/planning/trainingCalendar";
import {localDate} from "@/lib/planning/dates";
import {workoutPlanType} from "@/lib/programs/planType";
import styles from "./TrainingCalendar.module.css";

const views=[
  {label:"Month",Icon:CalendarDays},
  {label:"Week",Icon:CalendarRange},
  {label:"List",Icon:List},
] as const;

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
  const [view,setView]=useState<typeof views[number]["label"]>("Month");
  const month=view==="Month",list=view==="List";
  const todayEntry=useRef<HTMLHeadingElement>(null);
  const [anchor,setAnchor]=useState<string|null>(null);
  const [selected,setSelected]=useState<string|null>(null);
  const [filters,setFilters]=useState(false);
  const filterBox=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!filters)return;
    const outside=(event:Event)=>{
      if(!filterBox.current?.contains(event.target as Node))setFilters(false);
    };
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){setFilters(false);trigger.current?.focus();}
    };
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
      document.removeEventListener("keydown",escape);
    };
  },[filters]);
  // null follows all active plans, while an empty selection intentionally hides every plan.
  const [included,setIncluded]=useState<string[]|null>(null);
  const allIds=plans.map(({plan})=>plan.id);
  const visible=included===null?allIds:allIds.filter(id=>included.includes(id));
  const all=visible.length===allIds.length;
  const categories=types.map(type=>{
    const ids=plans.filter(({plan})=>workoutPlanType(plan)===type.label).map(({plan})=>plan.id);
    return {...type,ids,count:ids.filter(id=>visible.includes(id)).length};
  });
  const labels=categories.filter(type=>type.count).map(type=>type.label);
  const summary=all?"All":!visible.length?"None":labels[0]+(labels.length>1?" +"+(labels.length-1):"");
  function toggle(ids:string[]){
    const remove=ids.every(id=>visible.includes(id));
    const next=remove?visible.filter(id=>!ids.includes(id)):[...new Set([...visible,...ids])];
    setIncluded(next.length===allIds.length?null:next);
  }
  const events=useMemo(()=>trainingEvents(plans),[plans]);
  const currentWeek=calendarPeriod(today,false);
  const initial=events.some(e=>currentWeek.includes(e.date))?today:
    events.find(e=>e.date>=today)?.date??events.at(-1)?.date??today;
  const focus=anchor??initial;
  const dates=calendarPeriod(focus,month);
  const start=dates[0],end=dates[dates.length-1];
  const byDate=new Map<string,TrainingEvent[]>();
  for(const event of events){
    if(!visible.includes(event.planId)||(!list&&(event.date<start||event.date>end)))continue;
    const rows=byDate.get(event.date)??[];
    rows.push(event);
    byDate.set(event.date,rows);
  }
  const period=month?"month":"week";
  const title=month?format(start,{month:"long",year:"numeric"}):
    format(start,{month:"short",day:"numeric"})+" – "+format(end,{month:"short",day:"numeric",year:"numeric"});
  const shortTitle=month?format(start,{month:"short",year:"numeric"}):
    format(start,{month:"short",day:"numeric"})+"–"+format(end,start.slice(0,7)===end.slice(0,7)?{day:"numeric"}:{month:"short",day:"numeric"});
  const move=(date:string)=>{setAnchor(date);setSelected(null);};
  const days=Array.from(byDate.keys());
  const nearest=days.find(date=>date>=today)??days.at(-1);
  const [inView,setInView]=useState<string|null>(null);
  useEffect(()=>{
    const entry=todayEntry.current;
    if(!list||!entry||!nearest)return;
    const observer=new IntersectionObserver(([item])=>setInView(item.isIntersecting?nearest:null),{root:entry.closest('[role="region"]')});
    observer.observe(entry);
    return ()=>observer.disconnect();
  },[list,nearest]);
  const showToday=list?Boolean(nearest&&inView!==nearest):!dates.includes(today);
  const leading=month?new Date(start+"T12:00:00").getDay():0;
  const trailing=(7-(leading+dates.length)%7)%7;
  const nutrition=types.find(type=>type.label==="Nutrition");
  const planName=(id:string)=>plans.find(item=>item.plan.id===id)?.plan.title;
  function dayItems(date:string){
    const items=byDate.get(date);
    if(!items)return <p>No scheduled items for this day.</p>;
    return items.map(({time,title,planId,type},index)=>{
      const tab=types.find(t=>t.label===type)??types[0],Icon=tab.icon;
      return <button type="button" key={planId+":"+index} style={accent(tab.color)} aria-haspopup="dialog"
        onClick={()=>{setSelected(null);onOpen(planId);}}>
        <time>{clock(time)}</time><Icon size={18}/><span><b>{title}</b><small>{type} · {planName(planId)}</small></span><ChevronRight size={16}/>
      </button>;
    });
  }
  return <section className={styles.calendar} aria-label="Active plan calendar">
    <div className={styles.top}>
      <div className={styles.views} role="group" aria-label="Calendar view">
        {views.map(({label,Icon})=><button type="button" key={label} aria-pressed={view===label}
          title={label+" view"} aria-label={label+" view"} onClick={()=>setView(label)}><Icon size={19} aria-hidden="true"/></button>)}
      </div>
      <div className={styles.dates}>
        {list?<strong>Scheduled items</strong>:<>
          <button type="button" aria-label={"Previous "+period} onClick={()=>move(shiftDate(start,-1))}><ChevronLeft/></button>
          <strong aria-live="polite" title={title}><span>{title}</span><span className={styles.shortDate}>{shortTitle}</span></strong>
          <button type="button" aria-label={"Next "+period} onClick={()=>move(shiftDate(end,1))}><ChevronRight/></button>
        </>}
        {showToday&&<button className={styles.today} type="button" title="Today" aria-label="Today" onClick={()=>{
          move(today);
          if(list)todayEntry.current?.scrollIntoView({block:"nearest"});
        }}><RotateCcw size={15}/>Today</button>}
      </div>
      <div className={styles.filterBox} ref={filterBox}>
        <button type="button" className={styles.trigger} ref={trigger} aria-expanded={filters}
          aria-label={`Filter plans, ${all?"All":labels.join(", ")||"None"}`} onClick={()=>setFilters(!filters)}>
          <SlidersHorizontal size={16}/><span>{summary}</span><span className={styles.shortFilter}>{all?"All":visible.length||"None"}</span><ChevronDown size={15}/>
        </button>
        {filters&&<div className={styles.menu} role="group" aria-label="Filter by plan type">
          <button type="button" disabled={!plans.length} aria-pressed={all?true:visible.length?"mixed":false}
            onClick={()=>setIncluded(all?[]:null)}>
            {all||!visible.length?<Check/>:<Minus/>}All
          </button>
          {categories.map(({label,color,icon:Icon,ids,count})=>
            <button type="button" key={label} style={accent(color)} disabled={!ids.length}
              aria-pressed={!count?false:count===ids.length?true:"mixed"} onClick={()=>toggle(ids)}>
              {count&&count<ids.length?<Minus/>:<Check/>}<Icon/>{label}
            </button>)}
          {plans.length>0&&<details>
            <summary>Individual plans · {visible.length}/{plans.length}</summary>
            {plans.map(({plan})=>{
              const type=workoutPlanType(plan);
              return <button type="button" key={plan.id} style={accent(types.find(t=>t.label===type)?.color??"#67e8f9")}
                aria-pressed={visible.includes(plan.id)} onClick={()=>toggle([plan.id])}>
                <Check/><span>{plan.title}<small>{type} · Starts {format(plan.weekStartDate,{month:"short",day:"numeric"})}</small></span>
              </button>;
            })}
          </details>}
        </div>}
      </div>
    </div>
    {!visible.length&&plans.length>0&&<p role="status" className={styles.notice}>Select plans in the filter to see your schedule.</p>}
    {plans.some(({plan,menu})=>visible.includes(plan.id)&&workoutPlanType(plan)==="Nutrition"&&!menu)&&
      <p role="status" className={styles.notice}>Some saved meal times are unavailable.</p>}
    {list?<div className={styles.agenda} aria-label="Scheduled items" role="region">
      {visible.length>0&&!days.length&&<p>No scheduled items for the selected plans.</p>}
      {days.map(date=><section key={date}>
        <h3 ref={date===nearest?todayEntry:undefined} aria-current={date===today?"date":undefined}>{date===today&&"Today · "}{format(date,{dateStyle:"full"})}</h3>
        {dayItems(date)}
      </section>)}
    </div>:<>
    <div className={styles.grid} data-month={month}>
      {month&&["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=><small key={day}>{day}</small>)}
      {Array.from({length:leading},(_,i)=><div key={"before"+i} aria-hidden="true"/>)}
      {dates.map(date=>{
        const entries=byDate.get(date)??[];
        const calories=plannedDayCalories(entries);
        const calorieLabel=calories===undefined?"":calories===null?"Planned calories unavailable":calories+" planned calories";
        const training=types.filter(type=>type.label!=="Nutrition").map(type=>({...type,count:entries.filter(e=>e.type===type.label).length})).filter(type=>type.count);
        return <button type="button" key={date} aria-haspopup="dialog" aria-expanded={selected===date} aria-current={date===today?"date":undefined}
          aria-label={[format(date,{dateStyle:"full"}),entries.length+" scheduled",calorieLabel,...training.map(type=>type.label+" "+type.count)].filter(Boolean).join(", ")}
          onClick={()=>{setAnchor(date);setSelected(date);}}>
          {!month&&<small>{format(date,{weekday:"short"})}</small>}
          <span className={styles.dayHeader}>
            <b>{Number(date.slice(-2))}</b>
            {nutrition&&calories!==undefined&&<i className={styles.dayCalories} style={accent(nutrition.color)} title={calorieLabel}>
              <nutrition.icon aria-hidden="true"/>
              <span className={styles.calorieValue}>{calories??"—"}{calories!=null&&<span>kcal</span>}</span>
            </i>}
          </span>
          <span className={styles.sessionIcons}>{training.map(({label,color,icon:Icon,count})=>
            <i key={label} style={accent(color)} title={label+" · "+count}>
              <Icon aria-hidden="true"/>
              <span className={styles.sessionDots} aria-hidden="true">
                {Array.from({length:count},(_,index)=><span key={index}/>)}
              </span>
            </i>
          )}</span>
        </button>;
      })}
      {Array.from({length:trailing},(_,i)=><div key={"after"+i} aria-hidden="true"/>)}
    </div>
    </>}
    {selected&&<dialog className={styles.dayDialog} aria-label={format(selected,{dateStyle:"full"})}
      ref={node=>{if(node&&!node.open)node.showModal();}}
      onClose={()=>setSelected(null)} onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close();}}>
      <div>
        <header><h2>{format(selected,{dateStyle:"full"})}</h2>
          <button type="button" aria-label="Close daily schedule" onClick={event=>event.currentTarget.closest("dialog")?.close()}><X size={20}/></button>
        </header>
        <div className={styles.agenda}><section>{dayItems(selected)}</section></div>
      </div>
    </dialog>}
    {!plans.length&&<button className={styles.clear} type="button" onClick={onChoose}>Choose your first program <ChevronRight size={16}/></button>}
  </section>;
}
