"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronRight, X } from "lucide-react";
import { programMeals } from "@/lib/nutrition/programMeals";
import type { ProgramActivity, SharedProgram } from "@/lib/programs/types";
import styles from "./PlanCalendar.module.css";

type Props = {
  program: SharedProgram;
  startDate?: string;
  activeDay: number;
  reviewDays: number[];
  onSelect: (day: number) => void;
};

export default function PlanCalendar(props: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={styles.trigger} aria-label="View full plan calendar"
      title="View full plan calendar" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <CalendarDays aria-hidden="true" size={21} />
    </button>
    {open && createPortal(<CalendarDialog {...props} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

function CalendarDialog({ program, startDate, activeDay, reviewDays, onSelect, onClose }: Props & { onClose: () => void }) {
  const [selected, setSelected] = useState(activeDay);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = new Date(startDate + "T12:00:00");
  const byDay = new Map<number, ProgramActivity[]>();
  for (const activity of program.activities) {
    const day = (activity.week - 1) * 7 + activity.day;
    const items = byDay.get(day) ?? [];
    items.push(activity);
    byDay.set(day, items);
  }
  const dates = Array.from({ length: program.weeks * 7 }, (_, index) => {
    if (!Number.isFinite(start.getTime())) return null;
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return date;
  });
  const selectedDate = dates[selected - 1];
  const activities = byDay.get(selected) ?? [];
  const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const full = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });

  return <dialog className={styles.dialog} aria-label="Full plan calendar"
    ref={node => {
      dialog.current = node;
      if (node && !node.open) {
        node.showModal();
        node.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
      }
    }}
    onClose={event => { event.stopPropagation(); onClose(); }}
    onCancel={event => event.stopPropagation()}
    onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
    onClick={event => event.stopPropagation()}>
    <header>
      <div><small>Plan calendar · {program.weeks} {program.weeks === 1 ? "week" : "weeks"}</small>
        <h2>{program.title}</h2></div>
      <button type="button" aria-label="Close calendar" onClick={() => dialog.current?.close()}><X /></button>
    </header>
    <div className={styles.grid}>
      <div className={styles.labels}>
        {dates.slice(0, 7).map((date, i) => <span key={i}>{date ? date.toLocaleDateString("en-US", { weekday: "short" }) : "Day " + (i + 1)}</span>)}
      </div>
      {Array.from({ length: program.weeks }, (_, week) => <section key={week}>
        <h3>Week {week + 1}</h3>
        <div className={styles.row}>
          {dates.slice(week * 7, week * 7 + 7).map((date, index) => {
            const day = week * 7 + index + 1;
            const items = byDay.get(day) ?? [];
            const first = items.find(a => a.kind === "workout" || a.kind === "meal") ?? items[0];
            return <button key={day} type="button" aria-pressed={selected === day}
              aria-label={["Day " + day, date && full.format(date), ...items.map(a => a.title), !first && "Rest"].filter(Boolean).join(", ")}
              onClick={() => setSelected(day)}>
              <strong>{date ? short.format(date) : day}</strong>
              <span data-rest={!first}>{first?.kind ?? "Rest"}</span>
            </button>;
          })}
        </div>
      </section>)}
    </div>
    <footer>
      <div className={styles.details} key={selected} aria-live="polite">
        <strong>Day {selected}{selectedDate && " · " + full.format(selectedDate)}</strong>
        {!activities.length && <p>Rest day</p>}
        {activities.map(activity => <div key={activity.id}>
          <p>{activity.title}</p>
          {activity.kind === "meal" && programMeals(activity).map(meal => <div key={meal.index}>{meal.text}</div>)}
        </div>)}
      </div>
      {reviewDays.includes(selected) && <button type="button" onClick={() => {
        dialog.current?.close();
        onSelect(selected);
      }}>View day {selected} <ChevronRight size={16} /></button>}
    </footer>
  </dialog>;
}
