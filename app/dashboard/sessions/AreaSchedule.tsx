"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Activity,
  CalendarDays,
  HeartPulse,
  History,
  ListChecks,
} from "lucide-react";
import Link from "next/link";
import DashboardCalendar from "@/components/dashboard/DashboardCalendar";
import {
  planningSnapshot,
  subscribePlanning,
  planningAccountGeneration,
} from "@/lib/planning/store";
import { ROUTES } from "@/lib/routes";
import { ProgramOverview } from "./SessionWorkspace";
import styles from "./SessionsOrbitLayout.module.css";

const ready = () => true;
const pending = () => false;

export default function AreaSchedule({
  area,
}: {
  area: "Cardio" | "Recovery";
}) {
  const mounted = useSyncExternalStore(subscribePlanning, ready, pending);
  useSyncExternalStore(subscribePlanning, planningSnapshot, planningSnapshot);
  const [calendar, setCalendar] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const Icon = area === "Cardio" ? Activity : HeartPulse;
  return (
    <section aria-label={area + " dashboard"} className={styles.areaSchedule}>
      <div className="flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Icon
            className={
              area === "Cardio" ? "text-orange-300" : "text-purple-300"
            }
          />
          {area}
        </h1>
        <Link
          className="text-sm font-bold text-cyan-200"
          href={ROUTES.dashboard.trainingPlans}
        >
          Training plans
        </Link>
      </div>
      <nav aria-label={area + " views"}>
        <button aria-pressed={!calendar} onClick={() => setCalendar(false)}>
          <ListChecks />
          Program
        </button>
        <button aria-pressed={calendar} onClick={() => setCalendar(true)}>
          <CalendarDays />
          Calendar
        </button>
        <Link href={ROUTES.dashboard.sessionHistory + "?area=" + area}>
          <History />
          History
        </Link>
      </nav>
      {mounted && (
        <div key={planningAccountGeneration()} className={styles.workspace}>
          {calendar ? (
            <DashboardCalendar
              trainingArea={area === "Cardio" ? "cardio" : "recovery"}
            />
          ) : (
            <ProgramOverview
              selectedId={selected}
              onSelect={setSelected}
              area={area}
            />
          )}
        </div>
      )}
    </section>
  );
}
