"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { calendarMenu, DayMeals, MealHighlight } from "./CalendarMeals";
import { calorieText, proteinText } from "@/lib/nutrition/mealNutrition";
import type { ProgramActivity, SharedProgram } from "@/lib/programs/types";
import { programCategory } from "@/lib/programs/programTaxonomy";
import { calendarWorkout, type CalendarWorkoutData } from "@/lib/programs/calendarWorkout";
import styles from "./PlanCalendar.module.css";

type Props = {
  program: SharedProgram;
  workoutData: CalendarWorkoutData;
  startDate?: string;
  waterGoal?: number;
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

function CalendarDialog({ program, workoutData, waterGoal, startDate, activeDay, reviewDays, onSelect, onClose }: Props & { onClose: () => void }) {
  const [selected, setSelected] = useState(activeDay);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = new Date(startDate + "T12:00:00");
  const dated = Number.isFinite(start.getTime());
  const [view, setView] = useState<"month" | "week">(dated ? "month" : "week");
  const [mealsOpen, setMealsOpen] = useState(false);
  const training = programCategory(program).domain !== "Nutrition";
  const offDay = training ? "Recovery" : "Rest";
  const byDay = useMemo(() => {
    const grouped = new Map<number, ProgramActivity[]>();
    for (const activity of program.activities) {
      // Training calendars show workouts only. All remaining dates are recovery days.
      if (training && activity.kind !== "workout") continue;
      const day = (activity.week - 1) * 7 + activity.day;
      const items = grouped.get(day) ?? [];
      items.push(activity);
      grouped.set(day, items);
    }
    return new Map([...grouped].map(([day, items]) => [day, { items, menu: calendarMenu(items) }]));
  }, [program.activities, training]);
  const dates = Array.from({ length: program.weeks * 7 }, (_, index) => {
    if (!dated) return null;
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return date;
  });
  const selectedDate = dates[selected - 1];
  const activities = byDay.get(selected)?.items ?? [];
  const selectedMenu = byDay.get(selected)?.menu;
  const selectedWorkout = calendarWorkout(activities, workoutData);
  const canView = reviewDays.includes(selected);
  const viewDay = () => {
    dialog.current?.close();
    onSelect(selected);
  };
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
      <div><small>Plan calendar · {program.weeks} {program.weeks === 1 ? "week" : "weeks"}{monthView&&selectedMenu?" · P = protein":""}</small>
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
          const items = byDay.get(day)?.items ?? [];
          const menu = byDay.get(day)?.menu;
          const workout = menu ? undefined : calendarWorkout(items, workoutData);
          const photo = menu?.highlight.image?.src ?? workout?.src;
          const daily = menu?.total == null ? "—" : Math.round(menu.total).toLocaleString("en-US");
          const first = items.find(a => a.kind === "workout" || a.kind === "meal") ?? items[0];
          const programWeek = Math.ceil(day / 7);
          const showWeek = (day - 1) % 7 === 0 || day === monthStart;
          return <button key={day} type="button" data-day={day} data-band={(programWeek - 1) % 4}
            aria-pressed={selected === day}
            aria-label={["Day " + day, date && full.format(date), "Program week " + programWeek, ...(menu ? [menu.highlight.title, calorieText(menu.total), proteinText(menu.protein)] : items.map(a => a.title)), workout?.name, !first && offDay + " day"].filter(Boolean).join(", ")}
            title={menu ? "Highlight · " + menu.highlight.title : workout?.name}
            aria-haspopup={menu ? "dialog" : undefined}
            onClick={() => { setSelected(day); setMealsOpen(Boolean(menu)); }}>
            {monthView ? <>
              {photo && <Image unoptimized src={photo}
                alt="" width={100} height={80} className={styles.cellPhoto} />}
              <strong>{date?.getDate()}</strong>
              {showWeek && <small>W{programWeek}</small>}
              {menu ? <span className={styles.daily}>{daily} <em>kcal</em><b className={styles.cellProtein}>{menu.protein==null?"—":Math.round(menu.protein)+"g P"}</b></span> : <span data-rest={!first}>{first?.kind ?? offDay}</span>}
            </> : <>
              <strong>{date ? date.toLocaleDateString("en-US", {weekday:"short"}) : "Day " + (index + 1)}</strong>
              {date && <span>{short.format(date)}</span>}
              {menu ? <>
                <MealHighlight menu={menu} />
                <div className={styles.weekTotal}>{daily} kcal<small>{proteinText(menu.protein)}</small><small>Day total</small></div>
              </> : workout ? <div className={styles.workout}>
                <Image unoptimized src={workout.src} alt="" width={72} height={54} className={styles.photo} />
                <div><strong>{workout.name}</strong>
                  {items.filter(item => item.title !== workout.name).map(item => <small key={item.id}>{item.title}</small>)}
                </div>
              </div> : <span data-rest={!first}>{items.map(item => item.title).join(" · ") || offDay + " day"}</span>}
            </>}
          </button>;
        })}
      </div>
    </div>
    {selectedMenu && !monthView ? null : selectedMenu ? <footer className={styles.summary}>
      <button type="button" aria-haspopup="dialog" onClick={() => setMealsOpen(true)}>
        <MealHighlight menu={selectedMenu} />
        <div className={styles.dayTotal}>
          <small>Week {week} · {selectedDate ? short.format(selectedDate) : "Day " + selected}</small>
          <strong>{calorieText(selectedMenu.total)}</strong><strong>{proteinText(selectedMenu.protein)}</strong>
          <div>All meals <ChevronRight size={14} /></div>
        </div>
      </button>
    </footer> : <footer>
      <div className={styles.details} key={selected} aria-live="polite">
        <strong>Week {week} · Day {selected}{selectedDate && " · " + full.format(selectedDate)}</strong>
        {selectedWorkout && !activities.some(item => item.title === selectedWorkout.name) && <p>{selectedWorkout.name}</p>}
        {!activities.length && <p>{offDay} day</p>}
        {activities.map(activity => <p key={activity.id}>{activity.title}</p>)}
      </div>
      {canView && <button type="button" onClick={viewDay}>View day {selected} <ChevronRight size={16} /></button>}
    </footer>}
    {selectedMenu && mealsOpen && <DayMeals menu={selectedMenu} waterGoal={waterGoal}
      label={`Week ${week} · Day ${selected}${selectedDate ? " · " + full.format(selectedDate) : ""}`}
      other={activities.filter(a => a.kind !== "meal")}
      onClose={() => setMealsOpen(false)} onView={canView ? viewDay : undefined} />}
  </dialog>;
}
