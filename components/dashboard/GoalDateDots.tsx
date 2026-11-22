"use client";

import { useId, useRef, useState, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { X, ChevronDown, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { calendarMonthColor } from "@/lib/calendar-themes";
import { localDate } from "@/lib/planning/dates";
import { sixMonthGoalEnd } from "@/lib/planning/goalDirectionLimits";
import { goalDateMilestones } from "@/lib/planning/goalDateMilestones";
import styles from "@/app/dashboard/goals/goals.module.css";

import GoalPromptEffect from "./GoalPromptEffect";

export default function GoalDateDots({value, onChange, today, mode = "target", startDate,attention,compact=false}: {value: string; onChange: (date: string) => void; today: Date; mode?: "start" | "target"; startDate?: string;attention?:boolean;compact?:boolean}) {
  const latestTarget = mode === "target" ? sixMonthGoalEnd(startDate || localDate(today)) : "";
  const dateLabel = mode === "start" ? "start" : "target";
  const milestoneBase = startDate ? new Date(`${startDate}T12:00:00`) : today;
  const rail = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendarId = useId();
  const [open, setOpen] = useState(false);
  const startYear = today.getFullYear();
  const selected = value ? new Date(`${value}T12:00:00`) : null;
  const firstYear = Math.min(startYear, selected && Number.isFinite(selected.getTime()) ? selected.getFullYear() : startYear);
  const lastYear = Math.max(startYear + 1, selected && Number.isFinite(selected.getTime()) ? selected.getFullYear() : startYear);
  const months = Array.from({length: (lastYear - firstYear + 1) * 12}, (_, index) => new Date(firstYear, index, 1));
  const todayMonthIndex = (startYear - firstYear) * 12 + today.getMonth();
  const [monthIndex, setMonthIndex] = useState(todayMonthIndex);
  useLayoutEffect(() => {
    if (!open) return;
    const node = rail.current;
    const month = node?.children[monthIndex] as HTMLElement | undefined;
    if (node && month) node.scrollTo({left: month.offsetLeft - node.offsetLeft, behavior: "instant"});
  }, [open, monthIndex]);
  const milestones = goalDateMilestones(milestoneBase, (lastYear - startYear + 1) * 12);
  const target = selected && Number.isFinite(selected.getTime()) ? selected : null;
  const daysAway = target
    ? (Date.parse(localDate(target)) - Date.parse(localDate(today))) / 86400000
    : 0;
  const dayUnit = Math.abs(daysAway) === 1 ? "day" : "days";
  const distanceLabel = daysAway === 0 ? "days away · today" : `${dayUnit} ${daysAway > 0 ? "away" : "ago"}`;

  function showMonth(index: number) {
    const next = Math.max(0, Math.min(months.length - 1, index));
    setMonthIndex(next);
    const node = rail.current;
    const month = node?.children[next] as HTMLElement | undefined;
    if (node && month) node.scrollTo({left: month.offsetLeft - node.offsetLeft, behavior: "instant"});
  }
  function browseMonth(direction: number) {
    const node = rail.current;
    if (!node) return;
    const children = Array.from(node.children) as HTMLElement[];
    const current = children.reduce((nearest,child,index) => Math.abs(child.offsetLeft - node.offsetLeft - node.scrollLeft) < Math.abs(children[nearest].offsetLeft - node.offsetLeft - node.scrollLeft) ? index : nearest, 0);
    showMonth(current + direction);
  }
  function chooseDate(date: string) {
    onChange(date);
    setOpen(false);
    trigger.current?.focus();
  }

  return <section className={`${styles.goalDatePicker} ${compact?styles.compactGoalDate:""}`} aria-label={`Goal ${dateLabel} date`} onKeyDown={event => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  }}>
    {!compact && <h3><CalendarDays aria-hidden="true" /><GoalPromptEffect active={attention}>{mode === "start" ? "Set your start date" : "Set your target date"}</GoalPromptEffect></h3>}
    <button ref={trigger} type="button" className={styles.goalDateTrigger} aria-expanded={open} aria-controls={calendarId} aria-haspopup="dialog" onClick={() => { setMonthIndex(todayMonthIndex); setOpen(true); }}>
      {compact ? <span className={styles.compactDateReadout} aria-live="polite"><small>{mode==="start"?"Start date":"Target date"}</small><strong>{target?target.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"Choose date"}</strong><span>{target?daysAway===0?"Today":`${Math.abs(daysAway)} ${dayUnit} ${daysAway>0?"away":"ago"}`:"Please choose"}</span></span> : <>
      <span className={styles.goalDateReadout} aria-live="polite">
        <span className={styles.goalDateReadoutItem}>
          <small>{mode === "start" ? "Start date" : "Target date"}</small>
          <strong>{target ? target.toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"}) : `Please choose a ${dateLabel} date`}</strong>
        </span>
        <span className={styles.goalDateReadoutItem}>
          <small>{target && daysAway === 0 ? "When" : target ? distanceLabel : "Days away"}</small>
          <strong>{target ? daysAway === 0 ? "Today" : Math.abs(daysAway) : "—"}</strong>
        </span>
      </span>
      </>}
      <ChevronDown aria-hidden="true" />
    </button>
    {open && createPortal(<dialog id={calendarId} aria-labelledby={`${calendarId}-title`} className={styles.goalDateDialog}
      ref={node => { if (node && !node.open) node.showModal(); }}
      onCancel={() => { setOpen(false); trigger.current?.focus(); }}>
    <header className={styles.goalDateDialogHeader}><h3 id={`${calendarId}-title`}><CalendarDays aria-hidden="true" />Choose your {dateLabel} date</h3><button type="button" aria-label={`Close ${dateLabel} date picker`} onClick={() => { setOpen(false); trigger.current?.focus(); }}><X aria-hidden="true" /></button></header>
    <nav className={styles.goalDateDialogNavigation} aria-label="Browse target months">
      <button type="button" aria-label="Earlier month" disabled={monthIndex === 0} onClick={() => browseMonth(-1)}><ChevronLeft aria-hidden="true" /></button>
      <button type="button" className={styles.goalDateTodayLink} onClick={() => showMonth(todayMonthIndex)}>Today · {today.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</button>
      <button type="button" aria-label="Later month" disabled={monthIndex === months.length-1} onClick={() => browseMonth(1)}><ChevronRight aria-hidden="true" /></button>
    </nav>
    <p className={styles.goalDateHint}>Select a numbered day. {startDate ? "Milestones count from your start date." : "Milestones count from today."}</p>
    <div ref={rail} className={styles.goalMonthRail} role="group" aria-label="Choose a review date by month">
      {months.map(month => <section key={localDate(month)} className={styles.goalDotMonth} style={{"--month-accent": calendarMonthColor(month.getMonth())} as React.CSSProperties}>
        <h4>{month.toLocaleDateString("en-US", {month: "long"})} <span>{month.getFullYear()}</span></h4>
        <div className={styles.goalDotGrid}>
          {["S","M","T","W","T","F","S"].map((day,index) => <span key={index} aria-hidden="true">{day}</span>)}
          {Array.from({length:month.getDay()},(_,index)=><span key={`blank-${index}`} />)}
          {Array.from({length:new Date(month.getFullYear(),month.getMonth()+1,0).getDate()},(_,index)=>{
            const date = new Date(month.getFullYear(),month.getMonth(),index+1);
            const iso = localDate(date);
            const milestone = milestones.find(item => item.date === iso);
            return <button type="button" key={iso} data-milestone={milestone ? "true" : undefined} title={milestone ? `${milestone.label} from ${startDate ? "your start date" : "today"}` : undefined} aria-label={`${iso === localDate(today) ? "Today — " : ""}${date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}${milestone ? ` — ${milestone.label} from ${startDate ? "your start date" : "today"}` : ""}`} disabled={mode === "target" && Boolean(startDate && iso < startDate || latestTarget && iso > latestTarget)} aria-pressed={value===iso} aria-current={iso===localDate(today)?"date":undefined} onClick={()=>chooseDate(iso)}>{index+1}{iso === localDate(today) && <span className={styles.goalTodayBadge}>Today</span>}{milestone && <span className={styles.goalDotBadge} aria-hidden="true">{milestone.short}</span>}</button>;
          })}
        </div>
        <div className={styles.goalMonthMilestones}>{milestones.filter(item => item.date.startsWith(localDate(month).slice(0,7))).map(item => <button type="button" key={item.date} disabled={mode === "target" && Boolean(latestTarget && item.date > latestTarget)} onClick={()=>chooseDate(item.date)}><strong>{item.label}</strong><span>{new Date(`${item.date}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric"})}</span></button>)}</div>
      </section>)}
    </div>
    <p className={styles.goalDateHint}>Scroll sideways or use the arrows to browse months.</p>
    </dialog>, document.body)}
  </section>;
}
