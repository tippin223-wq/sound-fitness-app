"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  Dumbbell,
  HeartPulse,
  Activity,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Circle,
  Play,
  Search,
} from "lucide-react";
import DashboardCalendar from "@/components/dashboard/DashboardCalendar";
import SavedPlanDetailsDialog from "@/components/dashboard/SavedPlanDetailsDialog";
import ScheduledWorkoutDialog from "@/components/dashboard/ScheduledWorkoutDialog";
import { exercisePhoto } from "@/lib/training/exercisePhotos";
import { safeUrl } from "@/lib/training/exerciseMedia";
import { usePublishedEntry } from "@/lib/usePublishedContent";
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
import { exerciseLibrarySection } from "@/lib/training/exerciseLibrarySections";
import type { WorkoutArea } from "@/lib/planning/trainingArea";
import { getExerciseCatalogWithLegacyFallback } from "@/lib/training/normalizedExerciseCatalog";
import {
  captureBuilderWorkoutLaunch,
  launchBuilderWorkout,
} from "@/lib/planning/builderWorkoutLaunch";
import {
  inspectCalendarSources,
  plannedCalendarItems,
  previewCalendarWorkout,
} from "@/lib/planning/calendar";
import { planProgramWeeks } from "@/lib/programs/planSessionTotals";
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

function ProgramHeader({
  plans,
  selected,
  onSelect,
  onDetails,
}: {
  plans: ReturnType<typeof inspectWorkoutPlans>["plans"];
  selected: string;
  onSelect: (id: string) => void;
  onDetails: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const plan = plans.find((p) => p.id === selected);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    list.current
      ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus();
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <header className={styles.programHeader}>
      <div
        ref={root}
        className={styles.planPicker}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            close();
            return;
          }
          if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key))
            return;
          event.preventDefault();
          if (!open) {
            setOpen(true);
            return;
          }
          const buttons = Array.from(
            list.current?.querySelectorAll("button") ?? [],
          );
          const index = buttons.findIndex((b) => b === document.activeElement);
          const next =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? buttons.length - 1
                : index + (event.key === "ArrowDown" ? 1 : -1);
          buttons[(next + buttons.length) % buttons.length]?.focus();
        }}
      >
        <h1>
          <button
            ref={trigger}
            className={styles.planTrigger}
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            onClick={() => setOpen(!open)}
          >
            <span>Program Overview</span>
            <strong>{plan?.title}</strong>
            <ChevronDown aria-hidden="true" />
          </button>
        </h1>
        {open && (
          <div
            id={id}
            ref={list}
            role="group"
            aria-label="Active training plans"
            className={styles.planOptions}
          >
            {plans.map((p) => {
              const type = workoutPlanType(p);
              const Icon =
                type === "Strength"
                  ? Dumbbell
                  : type === "Recovery"
                    ? HeartPulse
                    : Activity;
              return (
                <button
                  key={p.id}
                  data-type={type}
                  aria-pressed={selected === p.id}
                  onClick={() => {
                    onSelect(p.id);
                    close();
                  }}
                >
                  <Icon aria-hidden="true" />
                  <span>
                    <small>{type}</small>
                    {p.title}
                  </span>
                  {selected === p.id && <Check aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <button
        className={styles.fullProgram}
        title="Full program"
        aria-label="Full program"
        aria-haspopup="dialog"
        onClick={onDetails}
      >
        <BookOpen aria-hidden="true" />
        <span>Full program</span>
      </button>
    </header>
  );
}

function DifficultyGauge({ value }: { value?: string }) {
  const level = value && /^(?:[1-9]|10)$/.test(value) ? Number(value) : 0;
  return (
    <div
      className={styles.difficulty}
      role="img"
      aria-label={`Difficulty: ${level ? level + " out of 10" : value || "unspecified"}`}
    >
      <svg viewBox="0 0 108 58" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d="M 6 54 A 48 48 0 0 1 7.64 41.58"
            transform={`rotate(${i * 18 + 1.5} 54 54)`}
            fill="none"
            strokeWidth="9"
            stroke={i < level ? `hsl(${174 + i * 4} 90% 65%)` : "#33495e"}
          />
        ))}
        {(!value || level > 0) && (
          <text
            x="54"
            y="51"
            textAnchor="middle"
            fill="#fff"
            fontSize="28"
            fontWeight="850"
          >
            {level || "—"}
            {level > 0 && (
              <tspan fontSize="15" fill="#bae6fd">
                /10
              </tspan>
            )}
          </text>
        )}
      </svg>
      {value && !level && <strong>{value}</strong>}
      Difficulty
    </div>
  );
}

function TitleScroller({
  label,
  index,
  count,
  onChange,
  children,
}: {
  label: string;
  index: number;
  count: number;
  onChange: (index: number) => void;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  if (count < 2) return <div className={styles.singleTitle}>{children}</div>;
  return (
    <div
      className={styles.titleScroller}
      onTouchStart={(e) => {
        const point = e.touches[0];
        start.current =
          e.touches.length === 1
            ? { x: point.clientX, y: point.clientY }
            : null;
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
      onTouchEnd={(e) => {
        const origin = start.current;
        start.current = null;
        if (!origin) return;
        const point = e.changedTouches[0],
          dx = point.clientX - origin.x,
          dy = point.clientY - origin.y;
        if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
        const next = index + (dx < 0 ? 1 : -1);
        if (next >= 0 && next < count) onChange(next);
      }}
    >
      <button
        type="button"
        aria-label={"Previous " + label}
        disabled={index === 0}
        onClick={() => onChange(index - 1)}
      >
        <ChevronLeft />
      </button>
      {children}
      <button
        type="button"
        aria-label={"Next " + label}
        disabled={index === count - 1}
        onClick={() => onChange(index + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}

function programDate(start: string, offset: number) {
  const day = new Date(start + "T12:00:00");
  if (!Number.isFinite(day.getTime())) return "—";
  day.setDate(day.getDate() + offset);
  return day.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ProgramOverview({
  selectedId,
  onSelect,
  area = "Strength",
}: Pick<Props, "selectedId" | "onSelect"> & { area?: WorkoutArea }) {
  const [previewId, setPreviewId] = useState("");
  const [chosen, setChosen] = useState("");
  const [details, setDetails] = useState(false);
  const records = inspectWorkoutPlans();
  if (records.issue || inspectCalendarSources().issue)
    return (
      <>
        {" "}
        <h1 className={styles.programHeader}>Program Overview</h1>
        <Link className={styles.primary} href={ROUTES.dashboard.calendar}>
          Review saved schedule
        </Link>
      </>
    );
  const plans = records.plans.filter(
    (plan) => plan.status === "active" && workoutPlanType(plan) === area,
  );
  const activeId = getActiveWorkoutPlanId();
  const plan =
    plans.find((p) => p.id === selectedId) ??
    plans.find((p) => p.id === activeId) ??
    plans[0];
  if (!plan)
    return (
      <div className={styles.empty}>
        <h1 className={styles.programHeader}>Program Overview</h1>
        <h2>No active {area.toLowerCase()} plan</h2>
        <Link className={styles.primary} href={ROUTES.dashboard.trainingPlans}>
          Choose a {area.toLowerCase()} plan
        </Link>
      </div>
    );
  const planIndex = plans.indexOf(plan);
  function choosePlan(id: string) {
    onSelect(id);
    setChosen("");
    setPreviewId("");
  }
  const sessions = plannedCalendarItems()
    .filter((item) => item.planId === plan.id)
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  const context = getActiveWorkoutSessionContext();
  const pending = sessions.filter((item) => item.status === "Planned");
  const today = localDate();
  const item =
    sessions.find((s) => s.id === chosen) ??
    pending.find(
      (s) => s.date === today && s.assignmentId === context?.assignmentId,
    ) ??
    pending.find((s) => s.date === today) ??
    sessions.find((s) => s.date === today) ??
    pending.find((s) => s.date > today) ??
    sessions.at(-1);
  const index = item ? sessions.indexOf(item) : -1;
  const weeks = planProgramWeeks(plan);
  const completed = sessions.filter((s) => s.status === "Completed").length;
  const weekly = plan.days.reduce(
    (count, day) => count + day.assignments.length,
    0,
  );
  const split = plan.settings?.split?.trim();
  const trainingDays = plan.days.filter((day) => day.assignments.length).length;
  const eyebrow =
    area !== "Strength"
      ? area
      : split && !/^(any split|flexible|not specified)$/i.test(split)
        ? split === "Strength + Mobility"
          ? "Mixed split"
          : split
        : trainingDays > 1
          ? `${trainingDays}-day split`
          : area;
  const focus = plan.settings?.primaryFocus || plan.goal;
  const resume =
    !!context?.assignmentId && item?.assignmentId === context.assignmentId;
  const date =
    item &&
    new Date(item.date + "T12:00:00").toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  const time =
    item?.time &&
    new Date(item.date + "T" + item.time).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  const outcome =
    item?.status === "Completed"
      ? "completed"
      : item?.status === "Planned" && item.date < today && !resume
        ? "missed"
        : undefined;
  const intro = item ? workoutIntro(item) : null;
  const difficulty = plan.settings?.programDifficulty?.trim();
  const caption = !item
    ? ""
    : item.date === today
      ? "Today’s workout"
      : item.date < today
        ? "Past workout"
        : item === pending.find((s) => s.date > today)
          ? "Next scheduled workout"
          : "Upcoming workout";
  return (
    <>
      <ProgramHeader
        plans={plans}
        selected={plan.id}
        onSelect={choosePlan}
        onDetails={() => setDetails(true)}
      />
      <div className={styles.program}>
        {details && (
          <SavedPlanDetailsDialog
            plan={plan}
            onClose={() => setDetails(false)}
          />
        )}
        <section className={styles.summary} aria-label="Program details">
          <div className={styles.planIdentity}>
            <small>
              <span title={eyebrow}>{eyebrow}</span>
              {plans.length > 1 && (
                <span
                  aria-label={`Program ${planIndex + 1} of ${plans.length}`}
                >
                  {planIndex + 1} / {plans.length}
                </span>
              )}
            </small>
            <TitleScroller
              label="program"
              index={planIndex}
              count={plans.length}
              onChange={(i) => choosePlan(plans[i].id)}
            >
              <h2 title={plan.title} aria-live="polite">
                {plan.title}
              </h2>
            </TitleScroller>
          </div>
          <DifficultyGauge value={difficulty} />
          <div className={styles.planDetails}>
            {focus && focus !== plan.title && <p>{focus}</p>}
            <div className={styles.programDates}>
              <span className={styles.factDate}>
                Start date<strong>{programDate(plan.weekStartDate, 0)}</strong>
              </span>
              <span className={styles.factDate}>
                End date
                <strong>
                  {weeks ? programDate(plan.weekStartDate, weeks * 7 - 1) : "—"}
                </strong>
              </span>
            </div>
            <div className={styles.facts}>
              {weeks && (
                <span>
                  <strong>{weeks}</strong>
                  {weeks === 1 ? "week" : "weeks"}
                </span>
              )}
              <span>
                <strong>{weekly}</strong>
                {weekly === 1 ? "session / week" : "sessions / week"}
              </span>
              <span>
                <strong>
                  {completed} / {sessions.length}
                </strong>
                completed
              </span>
            </div>
            {!!sessions.length && (
              <progress
                aria-label="Scheduled workouts completed"
                value={completed}
                max={sessions.length}
              />
            )}
          </div>
        </section>
        <div className={styles.workoutScroll}>
          {item ? (
            <section
              className={styles.intro}
              aria-label="Workout introduction"
              data-outcome={outcome}
            >
              {intro?.candidates.length ? (
                <WorkoutBackdrop key={item.id} exercises={intro.candidates} />
              ) : null}
              {outcome === "completed" && (
                <Check
                  aria-hidden="true"
                  className={styles.outcomeMark}
                  strokeWidth={4}
                />
              )}
              {outcome === "missed" && (
                <Circle
                  aria-hidden="true"
                  className={styles.outcomeMark}
                  strokeWidth={2.2}
                />
              )}
              <div className={styles.workoutDetails} aria-live="polite">
                <div className={styles.workoutCount}>
                  Workout {index + 1} of {sessions.length}
                </div>
                <small>
                  {caption}
                  {outcome === "completed"
                    ? " · Completed"
                    : outcome === "missed"
                      ? " · Missed"
                      : resume
                        ? " · In progress"
                        : ""}
                </small>
                <TitleScroller
                  label="scheduled workout"
                  index={index}
                  count={sessions.length}
                  onChange={(i) => setChosen(sessions[i].id)}
                >
                  <h3>{item.title}</h3>
                </TitleScroller>
                <p>
                  {[
                    date,
                    time,
                    intro?.count &&
                      intro.count +
                        (intro.count === 1 ? " exercise" : " exercises"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {intro?.highlight && (
                  <p className={styles.highlight}>{intro.highlight}</p>
                )}
              </div>
              {item.status === "Planned" ? (
                <>
                  <button
                    className={styles.primary}
                    onClick={() => setPreviewId(item.id)}
                  >
                    Preview workout <ChevronRight size={18} />
                  </button>
                  {previewId === item.id && (
                    <ScheduledWorkoutDialog
                      item={item}
                      resume={resume}
                      onClose={() => setPreviewId("")}
                    />
                  )}
                </>
              ) : (
                <>
                  {!outcome && <p>{item.status}</p>}
                  <Link
                    className={styles.primary}
                    href={ROUTES.dashboard.sessionHistory + "?area=" + area}
                  >
                    View history
                  </Link>
                </>
              )}
            </section>
          ) : (
            <div className={styles.empty}>
              <p>No workouts scheduled for this plan.</p>
              <Link href={ROUTES.dashboard.trainingPlans}>
                Review training plans
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function WorkoutBackdrop({
  exercises,
}: {
  exercises: LocalWorkoutBuilderTemplate["exercises"];
}) {
  const [index, setIndex] = useState(0);
  const first = exercises[0];
  const published = usePublishedEntry(
    "exercises",
    first.id,
    !exercisePhoto(first.id),
  );
  const sources = exercises.map(
    (e) => exercisePhoto(e.semanticVariationId) || exercisePhoto(e.id),
  );
  if (!sources[0]) sources[0] = safeUrl(published?.fields?.["Image URL"]);
  const src = sources.slice(index).find(Boolean);
  if (!src) return null;
  return (
    <img
      key={src}
      src={src}
      className={styles.workoutPhoto}
      alt=""
      onError={() => setIndex(sources.indexOf(src, index) + 1)}
    />
  );
}

function workoutIntro(item: ReturnType<typeof plannedCalendarItems>[number]) {
  try {
    const { exercises } = previewCalendarWorkout(item).template;
    const main = exercises.filter((e) =>
      e.workoutTargets?.notes?.startsWith("Main workout"),
    );
    const candidates = main.length
      ? main
      : exercises.filter(
          (e) => !/^(Warm-up|Cool-down)/.test(e.workoutTargets?.notes || ""),
        );
    const highlights = candidates.slice(0, 2).map((e) => e.name);
    return {
      candidates,
      count: exercises.length,
      highlight: highlights.length
        ? (main.length ? "Main focus · " : "Featuring · ") +
          highlights.join(" and ")
        : "",
    };
  } catch {
    // The full preview explains missing or changed assignments.
    return null;
  }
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
  const catalog = useMemo(
    () =>
      getExerciseCatalogWithLegacyFallback().filter(
        (item) => exerciseLibrarySection(item) === "Strength",
      ),
    [],
  );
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
      target.closest("dialog,input,select,[data-calendar-editor]") ||
      target.closest("header")?.classList.contains(styles.programHeader)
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
      {row === "Program Overview" ? (
        <ProgramOverview {...props} />
      ) : row === "Calendar" ? (
        <DashboardCalendar trainingArea="workout" />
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
