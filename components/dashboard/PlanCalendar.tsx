"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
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
  const dated = Number.isFinite(start.getTime());
  const [view, setView] = useState<"month" | "week">(dated ? "month" : "week");
  const byDay = new Map<number, ProgramActivity[]>();
  for (const activity of program.activities) {
    const day = (activity.week - 1) * 7 + activity.day;
    const items = byDay.get(day) ?? [];
    items.push(activity);
    byDay.set(day, items);
  }
  const dates = Array.from({ length: program.weeks * 7 }, (_, index) => {
    if (!dated) return null;
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return date;
  });
  const selectedDate = dates[selected - 1];
  const activities = byDay.get(selected) ?? [];
  const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const full = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });

  const monthView = view === "month" && selectedDate !== null;
  const week = Math.ceil(selected / 7);
  const weekStart = (week - 1) * 7 + 1;
  // Offset from plan day 1, using local calendar days even across DST changes.
  const monthStart = selected - (selectedDate?.getDate() ?? 1) + 1;
  const firstWeekday = selectedDate ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getDay() : 0;
  const monthLength = selectedDate ? new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate() : 0;
  const firstDay = monthView ? monthStart : weekStart;
  const lastDay = firstDay + (monthView ? monthLength : 7) - 1;
  const cellCount = monthView ? Math.ceil((firstWeekday + monthLength) / 7) * 7 : 7;
  const heading = monthView
    ? selectedDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : `Program week ${week} of ${program.weeks}`;
  const period = monthView ? "month" : "program week";
  const move = (direction: number) => {
    const next = monthView ? (direction < 0 ? firstDay - 1 : lastDay + 1) : selected + direction * 7;
    setSelected(Math.max(1, Math.min(dates.length, next)));
  };

  useLayoutEffect(() => {
    dialog.current?.querySelector('[data-day][aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }, [heading, selected]);

  return <dialog className={styles.dialog} aria-label="Full plan calendar"
    ref={node => {
      dialog.current = node;
      if (node && !node.open) {
        node.showModal();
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
    <div className={styles.toolbar}>
      <div className={styles.switcher} role="group" aria-label="Calendar view">
        <button type="button" disabled={!dated} aria-pressed={monthView} onClick={() => setView("month")}>Month</button>
        <button type="button" aria-pressed={!monthView} onClick={() => setView("week")}>Program week</button>
      </div>
      <div className={styles.navigation}>
        <button type="button" aria-label={`Previous ${period}`} disabled={firstDay <= 1} onClick={() => move(-1)}><ChevronLeft size={18}/></button>
        <h3 aria-live="polite">{heading}</h3>
        <button type="button" aria-label={`Next ${period}`} disabled={lastDay >= dates.length} onClick={() => move(1)}><ChevronRight size={18}/></button>
      </div>
    </div>
    <div className={styles.grid} key={heading}>
      {monthView && <div className={styles.labels}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(label => <span key={label}>{label}</span>)}
      </div>}
      <div className={monthView ? styles.month : styles.week}>
        {Array.from({ length: cellCount }, (_, index) => {
          const day = firstDay + index - (monthView ? firstWeekday : 0);
          const date = dates[day - 1];
          if (day < firstDay || day > lastDay) return <div key={day} aria-hidden="true" />;
          if (day < 1 || day > dates.length) return <div key={day}>{day - monthStart + 1}</div>;
          const items = byDay.get(day) ?? [];
          const first = items.find(a => a.kind === "workout" || a.kind === "meal") ?? items[0];
          const programWeek = Math.ceil(day / 7);
          const showWeek = (day - 1) % 7 === 0 || day === monthStart;
          return <button key={day} type="button" data-day={day} data-band={(programWeek - 1) % 4}
            aria-pressed={selected === day}
            aria-label={["Day " + day, date && full.format(date), "Program week " + programWeek, ...items.map(a => a.title), !first && "Rest"].filter(Boolean).join(", ")}
            onClick={() => setSelected(day)}>
            {monthView ? <>
              <strong>{date?.getDate()}</strong>
              {showWeek && <small>W{programWeek}</small>}
              <span data-rest={!first}>{first?.kind ?? "Rest"}</span>
            </> : <>
              <strong>{date ? date.toLocaleDateString("en-US", {weekday:"short"}) : "Day " + (index + 1)}</strong>
              {date && <span>{short.format(date)}</span>}
              <span data-rest={!first}>{items.map(item => item.title).join(" · ") || "Rest day"}</span>
            </>}
          </button>;
        })}
      </div>
    </div>
    <footer>
      <div className={styles.details} key={selected} aria-live="polite">
        <strong>Week {week} · Day {selected}{selectedDate && " · " + full.format(selectedDate)}</strong>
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
