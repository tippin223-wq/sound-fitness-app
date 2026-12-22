"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Play,
  Search,
} from "lucide-react";
import DashboardCalendar from "@/components/dashboard/DashboardCalendar";
import SavedPlanDetailsDialog from "@/components/dashboard/SavedPlanDetailsDialog";
import ScheduledWorkoutDialog from "@/components/dashboard/ScheduledWorkoutDialog";
import WorkoutExerciseDemo from "@/components/dashboard/WorkoutExerciseDemo";
import {
  getActiveWorkoutPlanId,
  getActiveWorkoutSessionContext,
  inspectWorkoutPlans,
} from "@/lib/localData/workoutPlanData";
import {
  toWorkoutBuilderSelectedExercise,
  type LocalWorkoutBuilderTemplate,
} from "@/lib/localData/workoutBuilderData";
import { getExerciseCatalogWithLegacyFallback } from "@/lib/training/normalizedExerciseCatalog";
import {
  captureBuilderWorkoutLaunch,
  launchBuilderWorkout,
} from "@/lib/planning/builderWorkoutLaunch";
import {
  inspectCalendarSources,
  plannedCalendarItems,
} from "@/lib/planning/calendar";
import { workoutPlanType } from "@/lib/programs/planType";
import { localDate } from "@/lib/planning/dates";
import { ROUTES } from "@/lib/routes";
import type { ExerciseCatalogItem } from "@/types";
import styles from "./SessionsOrbitLayout.module.css";

type Props = {
  row: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  templates: LocalWorkoutBuilderTemplate[];
  startTemplate: (template: LocalWorkoutBuilderTemplate) => void;
  message: string;
  review: ReactNode;
  onNavigate: (direction: "up" | "down") => void;
};

function CurrentWorkout({
  selectedId,
  onSelect,
}: Pick<Props, "selectedId" | "onSelect">) {
  const [chosen, setChosen] = useState("");
  const [details, setDetails] = useState(false);
  const records = inspectWorkoutPlans();
  if (records.issue || inspectCalendarSources().issue)
    return (
      <Link className={styles.primary} href={ROUTES.dashboard.calendar}>
        Review saved schedule
      </Link>
    );
  const plans = records.plans.filter(
    (plan) => plan.status === "active" && workoutPlanType(plan) !== "Nutrition",
  );
  const activeId = getActiveWorkoutPlanId();
  const strength = plans.filter((plan) => workoutPlanType(plan) === "Strength");
  const plan =
    plans.find((p) => p.id === selectedId) ??
    strength.find((p) => p.id === activeId) ??
    strength[0] ??
    plans.find((p) => p.id === activeId) ??
    plans[0];
  if (!plan)
    return (
      <div className={styles.empty}>
        <h2>No active training plan</h2>
        <Link className={styles.primary} href={ROUTES.dashboard.trainingPlans}>
          Choose a training plan
        </Link>
      </div>
    );
  const sessions = plannedCalendarItems()
    .filter((item) => item.planId === plan.id)
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  const context = getActiveWorkoutSessionContext();
  const pending = sessions.filter((item) => item.status === "Planned");
  const item =
    sessions.find((s) => s.id === chosen) ??
    pending.find(
      (s) => context?.assignmentId && s.assignmentId === context.assignmentId,
    ) ??
    pending.find((s) => s.date >= localDate()) ??
    pending.at(-1) ??
    sessions.at(-1);
  const index = item ? sessions.indexOf(item) : -1;
  return (
    <>
      <div className={styles.controls}>
        <select
          aria-label="Active training plan"
          value={plan.id}
          onChange={(e) => {
            onSelect(e.target.value);
            setChosen("");
          }}
        >
          {plans.map((p) => (
            <option value={p.id} key={p.id}>
              {p.title} · {workoutPlanType(p)}
            </option>
          ))}
        </select>
        <button onClick={() => setDetails(true)}>Plan details</button>
      </div>
      {details && (
        <SavedPlanDetailsDialog plan={plan} onClose={() => setDetails(false)} />
      )}
      {item ? (
        <>
          <div className={styles.pager}>
            <button
              disabled={index === 0}
              aria-label="Previous scheduled workout"
              onClick={() => setChosen(sessions[index - 1].id)}
            >
              <ChevronLeft />
            </button>
            <span>
              Workout {index + 1} of {sessions.length}
            </span>
            <button
              disabled={index === sessions.length - 1}
              aria-label="Next scheduled workout"
              onClick={() => setChosen(sessions[index + 1].id)}
            >
              <ChevronRight />
            </button>
          </div>
          {item.status === "Planned" ? (
            <ScheduledWorkoutDialog
              key={item.id + item.date + item.time}
              inline
              item={item}
              resume={
                !!context?.assignmentId &&
                item.assignmentId === context.assignmentId
              }
            />
          ) : (
            <div className={styles.empty}>
              <h2>{item.title}</h2>
              <p>
                {item.date} · {item.status}
              </p>
              <Link
                className={styles.primary}
                href={ROUTES.dashboard.sessionHistory}
              >
                View history
              </Link>
            </div>
          )}
        </>
      ) : (
        <div className={styles.empty}>
          <p>No workouts scheduled for this plan.</p>
          <Link href={ROUTES.dashboard.trainingPlans}>
            Review training plans
          </Link>
        </div>
      )}
    </>
  );
}

function ExercisePicker({
  builder,
  picks,
  setPicks,
  templates,
  startTemplate,
  message,
  review,
  launch,
}: Pick<Props, "templates" | "startTemplate" | "message" | "review"> & {
  builder: boolean;
  picks: ExerciseCatalogItem[];
  setPicks: (items: ExerciseCatalogItem[]) => void;
  launch: ReturnType<typeof captureBuilderWorkoutLaunch>;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [limit, setLimit] = useState(16);
  const catalog = useMemo(() => getExerciseCatalogWithLegacyFallback(), []);
  const matches = catalog.filter((e) =>
    [e.name, e.body, e.equipment, e.pattern]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  function start() {
    if (starting || !picks.length) return;
    try {
      const now = new Date().toISOString();
      const { session } = launchBuilderWorkout(
        {
          id: crypto.randomUUID(),
          title: "Custom workout",
          createdAt: now,
          updatedAt: now,
          exercises: picks.map(toWorkoutBuilderSelectedExercise),
        },
        launch,
      );
      setStarting(true);
      router.push(
        ROUTES.dashboard.sessionWorkout +
          "?template=" +
          encodeURIComponent(session.id),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not start this workout.",
      );
    }
  }
  return (
    <>
      <div className={styles.controls}>
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Search exercises"
            placeholder="Exercise, muscle or equipment"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(16);
            }}
          />
        </label>
        <Link
          href={
            builder
              ? ROUTES.workoutBuilder.home
              : ROUTES.dashboard.exerciseLibrary
          }
        >
          {builder ? "Full builder" : "Full library"}
        </Link>
      </div>
      {builder && (
        <p className={styles.hint}>
          Choose exercises in order for a single workout.
        </p>
      )}
      {builder && picks.length > 0 && (
        <div className={styles.picks}>
          {picks.map((e, i) => (
            <button
              key={e.id}
              aria-label={"Remove " + e.name}
              onClick={() => setPicks(picks.filter((x) => x.id !== e.id))}
            >
              {i + 1}. {e.name} ×
            </button>
          ))}
        </div>
      )}
      <div className={styles.results}>
        {builder && templates.length > 0 && !search && (
          <details>
            <summary>Saved workouts ({templates.length})</summary>
            {templates.map((t) => (
              <button
                className={styles.saved}
                key={t.id}
                onClick={() => startTemplate(t)}
              >
                {t.title}
                <Play size={15} />
              </button>
            ))}
          </details>
        )}
        {matches.slice(0, limit).map((exercise, i) => {
          const added = picks.some((e) => e.id === exercise.id);
          return (
            <div key={exercise.id + ":" + i} className={styles.movement}>
              <WorkoutExerciseDemo exercise={exercise} />
              <div>
                <strong>{exercise.name}</strong>
                <p>
                  {[exercise.body, exercise.equipment]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {!builder && exercise.cue && <p>{exercise.cue}</p>}
              </div>
              <button
                aria-label={
                  (added ? "Remove from" : "Add to") +
                  " workout builder " +
                  exercise.name
                }
                aria-pressed={added}
                onClick={() =>
                  setPicks(
                    added
                      ? picks.filter((e) => e.id !== exercise.id)
                      : [...picks, exercise],
                  )
                }
              >
                {added ? <Check /> : <Plus />}
              </button>
            </div>
          );
        })}
        {!matches.length && <p>No exercises match your search.</p>}
        {matches.length > limit && (
          <button className={styles.saved} onClick={() => setLimit(limit + 16)}>
            Show more exercises
          </button>
        )}
      </div>
      {builder && (
        <>
          {(error || message) && <p role="status">{error || message}</p>}
          {review}
          <button
            className={styles.primary}
            disabled={starting || !picks.length}
            onClick={start}
          >
            <Play size={16} />
            Start workout · {picks.length}{" "}
            {picks.length === 1 ? "exercise" : "exercises"}
          </button>
        </>
      )}
      {!builder && (
        <p className={styles.hint}>
          Use + to add exercises to Workout Builder · {picks.length} selected
        </p>
      )}
    </>
  );
}

export default function SessionWorkspace(props: Props) {
  const { row, onNavigate } = props;
  const [picks, setPicks] = useState<ExerciseCatalogItem[]>([]);
  const [launch] = useState(() => captureBuilderWorkoutLaunch());
  const wheel = useRef(0);
  const touch = useRef<{
    x: number;
    y: number;
    up: boolean;
    down: boolean;
  } | null>(null);
  if (!row) return null;

  function canLeave(target: EventTarget, root: HTMLElement, down: boolean) {
    if (
      !(target instanceof Element) ||
      !root.contains(target) ||
      target.closest("dialog,input,select,[data-calendar-editor]")
    )
      return false;
    for (
      let el: Element | null = target;
      el && el !== root;
      el = el.parentElement
    ) {
      if (
        el.scrollHeight <= el.clientHeight + 1 ||
        !/auto|scroll/.test(getComputedStyle(el).overflowY)
      )
        continue;
      if (
        down
          ? el.scrollTop + el.clientHeight < el.scrollHeight - 1
          : el.scrollTop > 0
      )
        return false;
    }
    return true;
  }
  return (
    <section
      className={styles.workspace}
      aria-label={row}
      key={row}
      onWheel={(e) => {
        if (
          Math.abs(e.deltaY) < 45 ||
          performance.now() - wheel.current < 550 ||
          !canLeave(e.target, e.currentTarget, e.deltaY > 0)
        )
          return;
        wheel.current = performance.now();
        onNavigate(e.deltaY > 0 ? "down" : "up");
      }}
      onTouchStart={(e) => {
        const point = e.touches[0];
        touch.current =
          e.touches.length === 1
            ? {
                x: point.clientX,
                y: point.clientY,
                up: canLeave(e.target, e.currentTarget, false),
                down: canLeave(e.target, e.currentTarget, true),
              }
            : null;
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const point = e.changedTouches[0],
          dy = point.clientY - start.y;
        if (Math.abs(dy) <= Math.max(65, Math.abs(point.clientX - start.x)))
          return;
        const direction = dy < 0 ? "down" : "up";
        if (start[direction]) onNavigate(direction);
      }}
    >
      {row === "Current Workout" ? (
        <CurrentWorkout {...props} />
      ) : row === "Calendar" ? (
        <DashboardCalendar />
      ) : (
        <ExercisePicker
          {...props}
          builder={row === "Workout Builder"}
          picks={picks}
          setPicks={setPicks}
          launch={launch}
        />
      )}
    </section>
  );
}
