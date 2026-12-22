"use client";

import DashboardCalendar from "./DashboardCalendar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import WorkoutHistoryReviewNotice from "@/components/dashboard/WorkoutHistoryReviewNotice";
import { captureWorkoutHistoryRecovery } from "@/lib/planning/workoutHistoryRecovery";
import { ROUTES } from "@/lib/routes";
import { activityTimestamp, validDateOnly } from "@/lib/planning/dates";
import { emptyCalendarReflection, startCalendarWorkout, startCalendarEditorWorkout, calendarDurationLabel, type CalendarReflection } from "@/lib/planning/calendar";
import { reviewWorkoutLaunchEditor } from "@/lib/planning/workoutLaunchEditor";

type CalendarStatus = "Planned" | "Completed" | "Missed" | "Moved" | "Pending Approval";
type WorkoutType =
  | "Strength"
  | "Hypertrophy"
  | "Mobility"
  | "Recovery"
  | "Conditioning"
  | "Testing/PR"
  | "Nutrition"
  | "Check-In";

type CalendarItem = {
  bookingId?: string;
  planId?: string; planDayId?: string; assignmentId?: string;
  bodyFocus: string;
  date: string;
  duration: number;
  id: string;
  linkedPlan: string;
  linkedWorkout: string;
  notes: string;
  phase: string;
  reflection: CalendarReflection;
  reminder: string;
  status: CalendarStatus;
  time: string;
  title: string;
  type: WorkoutType;
};

import { subscribePlanning, planningSnapshot, planningOwner, planningAccountGeneration } from "@/lib/planning/store";
import { inspectCalendarSources, calendarSourcesVersion, exportCalendarSources, plannedCalendarItems, readIndependentCalendar, saveCalendarItems, captureCalendarEditor, type CalendarEditor } from "@/lib/planning/calendar";
const WORKOUT_TYPES: WorkoutType[] = [
  "Strength",
  "Hypertrophy",
  "Mobility",
  "Recovery",
  "Conditioning",
  "Testing/PR",
  "Nutrition",
  "Check-In",
];

const STATUS_OPTIONS: CalendarStatus[] = ["Planned", "Completed", "Missed", "Moved"];
const BODY_FOCUS_OPTIONS = [
  "Full Body",
  "Upper Body",
  "Lower Body",
  "Core",
  "Push",
  "Pull",
  "Glutes / Hips",
  "Recovery",
];

const TYPE_STYLES: Record<
  WorkoutType,
  { bg: string; border: string; chip: string; dot: string; text: string }
> = {
  Strength: {
    bg: "bg-blue-400/10",
    border: "border-blue-300/25",
    chip: "bg-blue-400/15 text-blue-100 border-blue-300/25",
    dot: "bg-blue-300",
    text: "text-blue-100",
  },
  Hypertrophy: {
    bg: "bg-violet-400/10",
    border: "border-violet-300/25",
    chip: "bg-violet-400/15 text-violet-100 border-violet-300/25",
    dot: "bg-violet-300",
    text: "text-violet-100",
  },
  Mobility: {
    bg: "bg-emerald-400/10",
    border: "border-emerald-300/25",
    chip: "bg-emerald-400/15 text-emerald-100 border-emerald-300/25",
    dot: "bg-emerald-300",
    text: "text-emerald-100",
  },
  Recovery: {
    bg: "bg-cyan-400/10",
    border: "border-cyan-300/25",
    chip: "bg-cyan-400/15 text-cyan-100 border-cyan-300/25",
    dot: "bg-cyan-300",
    text: "text-cyan-100",
  },
  Conditioning: {
    bg: "bg-orange-400/10",
    border: "border-orange-300/25",
    chip: "bg-orange-400/15 text-orange-100 border-orange-300/25",
    dot: "bg-orange-300",
    text: "text-orange-100",
  },
  "Testing/PR": {
    bg: "bg-amber-400/10",
    border: "border-amber-300/30",
    chip: "bg-amber-400/15 text-amber-100 border-amber-300/30",
    dot: "bg-amber-300",
    text: "text-amber-100",
  },
  Nutrition: {
    bg: "bg-lime-400/10", border: "border-lime-300/25", chip: "bg-lime-400/15 text-lime-100 border-lime-300/25", dot: "bg-lime-300", text: "text-lime-100",
  },
  "Check-In": {
    bg: "bg-pink-400/10", border: "border-pink-300/25", chip: "bg-pink-400/15 text-pink-100 border-pink-300/25", dot: "bg-pink-300", text: "text-pink-100",
  },
};



const emptyReflection = emptyCalendarReflection();

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const getString = (
  record: Record<string, unknown> | null,
  keys: string[],
  fallback = "",
) => {
  if (!record) return fallback;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return `${value}`;
  }
  return fallback;
};

const getNumber = (
  record: Record<string, unknown> | null,
  keys: string[],
  fallback = 0,
) => {
  if (!record) return fallback;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string") {
      const parsed = Number.parseFloat(value.replace(/,/g, ""));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
};

const getTimestamp = activityTimestamp;

const clampNumber = (value: number, min = 0, max = Number.POSITIVE_INFINITY) =>
  Math.min(Math.max(Number.isFinite(value) ? value : min, min), max);

const toDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const normalizeCalendarItem = (item: unknown, index: number): CalendarItem | null => {
  const record = asRecord(item);
  if (!record) return null;
  const timestamp = getTimestamp(record.date ?? record.scheduledAt ?? record.timestamp);
  if (!Number.isFinite(timestamp)) return null;
  const date = typeof record.date === "string" && validDateOnly(record.date) ? record.date : toDateInput(new Date(timestamp));
  const status = getString(record, ["status"], "Planned");
  const type = getString(record, ["type", "workoutType"], "Strength");

  return {
    bookingId: getString(record, ["bookingId"]) || undefined,
    planId: getString(record, ["planId"]) || undefined, planDayId: getString(record, ["planDayId"]) || undefined, assignmentId: getString(record, ["assignmentId"]) || undefined,
    bodyFocus: getString(record, ["bodyFocus", "focus"], "Full Body"),
    date,
    duration: Math.round(clampNumber(getNumber(record, ["duration", "durationMinutes"], 45), 5, 240)),
    id: getString(record, ["id"], `calendar-${timestamp}-${index}`),
    linkedPlan: getString(record, ["linkedPlan", "plan"]),
    linkedWorkout: getString(record, ["linkedWorkout", "workout"]),
    notes: getString(record, ["notes", "note"]),
    phase: getString(record, ["phase", "phaseName"]),
    reflection: {
      ...emptyReflection,
      ...(asRecord(record.reflection) || {}),
    },
    reminder: getString(record, ["reminder"], "Morning of"),
    status: status === "Pending Approval" || STATUS_OPTIONS.includes(status as CalendarStatus)
      ? (status as CalendarStatus)
      : "Planned",
    time: record.assignmentId && !record.time ? "" : getString(record, ["time"], "07:00"),
    title: getString(record, ["title", "name"], "Training Session"),
    type: WORKOUT_TYPES.includes(type as WorkoutType) ? (type as WorkoutType) : "Strength",
  };
};

const hasTimeConflict = (items: CalendarItem[], target: CalendarItem) =>
  Boolean(
    target.time &&
      items.some(
        (item) =>
          item.id !== target.id &&
          item.date === target.date &&
          item.time === target.time &&
          item.status !== "Completed",
      ),
  );

function Pill({
  children,
  tone = "cyan",
}: {
  children: ReactNode;
  tone?: "cyan" | "amber" | "rose" | "emerald";
}) {
  const classes = {
    amber: "border-amber-300/20 bg-amber-400/10 text-amber-100",
    cyan: "border-cyan-300/20 bg-cyan-400/10 text-cyan-100",
    emerald: "border-emerald-300/20 bg-emerald-400/10 text-emerald-100",
    rose: "border-rose-300/20 bg-rose-400/10 text-rose-100",
  };

  return (
    <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${classes[tone]}`}>
      {children}
    </span>
  );
}

function SessionCard({
  item,
  onComplete,
  onEdit,
}: {
  item: CalendarItem;
  onComplete: (item: CalendarItem) => void;
  onEdit: (item: CalendarItem) => void;
}) {
  const styles = TYPE_STYLES[item.type];
  const router = useRouter();
  const [launchError, setLaunchError] = useState("");
  const [launchEditor, setLaunchEditor] = useState(captureCalendarEditor);
  const [launchReviewMessage, setLaunchReviewMessage] = useState("");
  function reviewCardLaunchControls() {
    try {
      const reviewed = reviewWorkoutLaunchEditor(launchEditor.launch);
      setLaunchEditor({ ...captureCalendarEditor(), launch: reviewed.editor });
      setLaunchError(""); setLaunchReviewMessage(`Current workout: ${reviewed.title}. Controls reviewed; choose Start when ready.`);
    } catch (cause) { setLaunchError(cause instanceof Error ? cause.message : "Workout controls could not be reviewed."); }
  }
  const start = () => {
    try { const destination = startCalendarWorkout(item, launchEditor); setLaunchError(""); router.push(destination); }
    catch (cause) { setLaunchError(cause instanceof Error ? cause.message : "Workout could not be opened. Your active session is preserved."); }
  };
  const statusTone =
    item.status === "Completed"
      ? "emerald"
      : item.status === "Missed"
        ? "rose"
        : item.status === "Moved"
          ? "amber"
          : "cyan";

  return (
    <article className={`rounded-2xl border ${styles.border} ${styles.bg} p-3`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`break-words text-sm font-black ${styles.text}`}>{item.title}</p>
          <p className="mt-1 text-[11px] text-slate-400">
            {item.time || "Time not set"} - {calendarDurationLabel(item)} - {item.bodyFocus}
          </p>
        </div>
        <Pill tone={statusTone}>{item.status}</Pill>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.bookingId ? <Link href={ROUTES.dashboard.sessionBooking} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold">Manage booking</Link> : <>
        {item.assignmentId ? item.status === "Completed" ? <Link href={ROUTES.dashboard.sessionHistory} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-white">View in History</Link> : <button
          onClick={start}
          type="button"
          className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-white transition hover:bg-white/10"
        >Start workout</button> : null}
        {(!item.assignmentId || item.status !== "Completed") && <button
          className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-200 transition hover:bg-white/10"
          onClick={() => onEdit(item)}
          type="button"
        >
          {item.assignmentId ? "Reschedule" : "Edit or reflect"}
        </button>}
        {!item.assignmentId && item.status !== "Completed" && <button
          className="rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-100 transition hover:bg-emerald-300 hover:text-slate-950"
          onClick={()=>onComplete(item)} type="button">Complete</button>}
        {item.assignmentId ? <Link
          className="rounded-xl border border-amber-300/20 bg-amber-400/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-amber-100 transition hover:bg-amber-300 hover:text-slate-950"
          href={ROUTES.dashboard.journal}
        >Reflect in Journal</Link> : null}
        </>}
      </div>
      {launchError && <p role="alert" className="mt-3 text-sm text-rose-300">{launchError}</p>}
      {launchError && item.assignmentId ? <div className="mt-2 flex flex-wrap gap-3 text-sm text-cyan-200">
        <Link href={ROUTES.dashboard.sessionWorkout} target="_blank" rel="noreferrer">Open current workout</Link>
        <button type="button" onClick={reviewCardLaunchControls} className="underline">Review current workout controls</button>
      </div> : null}
      {launchReviewMessage ? <p role="status" className="mt-2 text-sm text-cyan-200">{launchReviewMessage}</p> : null}
    </article>
  );
}

function Field({
  label,
  children,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
        {label}
      </span>
      <div className="mt-2">{children}</div>
    </label>
  );
}

const inputClass =
  "min-h-[44px] w-full rounded-2xl border border-white/10 bg-slate-950/65 px-3 py-2 text-sm font-semibold text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/40 focus:ring-2 focus:ring-cyan-300/10";


export default function MemberCalendarDialog({onDismiss, eventId}: {onDismiss:()=>void; eventId?:string}) {
  const [managedId,setManagedId]=useState(eventId);
  const [loaded,setLoaded]=useState(false);
  const router = useRouter();
  useSyncExternalStore(subscribePlanning, planningSnapshot, () => null);
  const historyRecovery = captureWorkoutHistoryRecovery();
  const calendarRecovery = inspectCalendarSources();
  const sourcesVersion = calendarSourcesVersion();
  const exportOwner = useRef({ account: planningOwner(), generation: planningAccountGeneration() });
  const [exportStatus, setExportStatus] = useState("");
  const [calendarItems, setCalendarItems] = useState<CalendarItem[]>([]);
  const [calendarEditor, setCalendarEditor] = useState(captureCalendarEditor);
  const [openEditor, setOpenEditor] = useState<CalendarEditor | null>(null);
  const [calendarError, setCalendarError] = useState("");
  const [editorItem, setEditorItem] = useState<CalendarItem | null>(null);

  useEffect(() => {
    const loadData = () => {
      if (captureWorkoutHistoryRecovery().issues.length || inspectCalendarSources().issue) return;
      const storedCalendar = [...readIndependentCalendar(), ...plannedCalendarItems()]
        .map((item, index) => normalizeCalendarItem(item, index))
        .filter((item): item is CalendarItem => Boolean(item));

      setCalendarItems(storedCalendar);
      setCalendarEditor(captureCalendarEditor());
      setLoaded(true);
    };

    loadData();
    window.addEventListener("storage", loadData);
    const unsubscribe = subscribePlanning(loadData);
    return () => { window.removeEventListener("storage", loadData); unsubscribe(); };
  }, []);

  const exportOriginals = () => {
    try {
      const json = exportCalendarSources(sourcesVersion, exportOwner.current.account, exportOwner.current.generation);
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      try { const link = document.createElement("a"); link.href = url; link.download = "sound-fitness-calendar-originals.json"; link.click(); }
      finally { URL.revokeObjectURL(url); }
      setCalendarError(""); setExportStatus("Calendar originals exported. Saved plans and events are unchanged.");
    } catch (cause) { setExportStatus(""); setCalendarError(cause instanceof Error ? cause.message : "Could not export calendar originals."); }
  };

  const closeEvent=()=>{
    setCalendarError("");
    setEditorItem(null);
    setManagedId(undefined);
    if(eventId) onDismiss();
  };
  const managed=calendarItems.find(item=>item.id===managedId);
  const recovery = calendarRecovery.issue ? <main className="mx-auto max-w-3xl space-y-4 p-6 text-slate-100">
    <h1 className="text-2xl font-bold">Review saved calendar sources</h1>
    <p role="alert" className="text-amber-200">{calendarRecovery.issue}</p>
    <p>Calendar reporting and editing are paused. Export original plan weeks and personal events before making changes.</p>
    <button type="button" onClick={exportOriginals} className="rounded-xl bg-cyan-300 px-4 py-3 text-slate-950">Export calendar originals</button>
    {calendarError && <p role="alert">{calendarError}</p>}{exportStatus && <p role="status">{exportStatus}</p>}
    <Link href="/dashboard/sessions" className="block text-cyan-200">Review website bookings in Sessions</Link>
  </main> : historyRecovery.issues.length ?
    <WorkoutHistoryReviewNotice area="Training calendar completion reporting and editing" issues={historyRecovery.issues}/> : null;

  const saveItems = (items: CalendarItem[], editor = calendarEditor) => {
    const sorted = [...items].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    try { saveCalendarItems(sorted, editor); setCalendarItems(sorted); setCalendarEditor(captureCalendarEditor()); setCalendarError(""); return true; }
    catch (cause) { setCalendarError(cause instanceof Error ? cause.message : "Calendar changes could not be saved."); return false; }
  };

  const saveEditorItem = () => {
    if (!editorItem) return;
    const nextItems = calendarItems.map(item => item.id === editorItem.id ? editorItem : item);
    if (!saveItems(nextItems, openEditor ?? calendarEditor)) return;
    closeEvent();
  };

  const deleteEditorItem = () => {
    if (!editorItem?.id) {
      setEditorItem(null);
      return;
    }
    if (!saveItems(calendarItems.filter((item) => item.id !== editorItem.id), openEditor ?? calendarEditor)) return;
    closeEvent();
  };

  const updateItemStatus = (item: CalendarItem, status: CalendarStatus) => {
    const nextItems = calendarItems.map((candidate) =>
      candidate.id === item.id ? { ...candidate, status } : candidate,
    );
    if(saveItems(nextItems)) closeEvent();
  };

  const openEventEditor = (item: CalendarItem) => {
    setOpenEditor(calendarEditor);
    setEditorItem({ ...item });
  };
  const logEditorWorkout = () => {
    if (!editorItem) return;
    try {
      const saved = calendarItems.find(item => item.id === editorItem.id);
      const destination = startCalendarEditorWorkout(editorItem, saved, openEditor ?? calendarEditor);
      setCalendarError(""); router.push(destination);
    } catch (cause) { setCalendarError(cause instanceof Error ? cause.message : "Workout could not be opened. Your edits remain here."); }
  };
  function reviewOpenWorkoutControls() {
    try {
      const editor = openEditor ?? calendarEditor;
      const reviewed = reviewWorkoutLaunchEditor(editor.launch);
      setOpenEditor({ ...editor, launch: reviewed.editor });
      setCalendarError(`Current workout: ${reviewed.title}. Launch controls reviewed. Your schedule edits remain open.`);
    } catch (cause) { setCalendarError(cause instanceof Error ? cause.message : "Workout controls could not be reviewed. Your edits remain open."); }
  }

  return <dialog aria-label="Training calendar" ref={node=>{if(node&&!node.open)node.showModal();}}
    onCancel={event=>{
      event.preventDefault();
      if(editorItem) setEditorItem(null);
      else if(managedId) closeEvent();
      else onDismiss();
    }}
    className="m-auto h-[min(92dvh,920px)] w-[min(96vw,1040px)] max-w-none overflow-hidden rounded-[28px] border border-cyan-200/20 bg-slate-950 p-3 text-white shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm sm:p-5">
    <div className="flex h-full flex-col gap-2" inert={Boolean(managedId&&!recovery)}>
      <header className="flex items-center justify-between px-2">
        <h1 className="font-bold text-cyan-100">Calendar</h1>
        <button type="button" onClick={onDismiss} className="rounded-xl bg-white/5 px-4 py-2 text-sm font-bold text-cyan-100">Close</button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        {recovery || (!eventId && <DashboardCalendar onManage={setManagedId}/>)}
      </div>
    </div>
    {managedId && !recovery && <div className="absolute inset-0 z-[110] grid place-items-center overflow-auto bg-slate-950/85 p-3 backdrop-blur-sm">
      <div inert={Boolean(editorItem)} className="w-full max-w-md rounded-3xl border border-white/15 bg-slate-950 p-4">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-cyan-100">{managed?new Date(managed.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"}):"Event details"}</h2>
          <button type="button" onClick={closeEvent} className="rounded-xl bg-white/5 px-4 py-2 text-sm">Close</button>
        </header>
        {calendarError && <p role="alert" className="mb-3 text-rose-200">{calendarError}</p>}
        {managed ? <SessionCard key={managed.id} item={managed} onEdit={openEventEditor} onComplete={item=>updateItemStatus(item,"Completed")}/>
          : <p>{loaded?"This event is no longer scheduled.":"Loading event…"}</p>}
      </div>
      {editorItem ? (
        <ScheduleEditor
          error={calendarError}
          conflict={hasTimeConflict(calendarItems, editorItem)}
          item={editorItem}
          onChange={setEditorItem}
          onClose={() => setEditorItem(null)}
          onDelete={deleteEditorItem}
          onSave={saveEditorItem}
          onLogWorkout={logEditorWorkout}
          onReviewLaunch={reviewOpenWorkoutControls}
        />
      ) : null}

    </div>}
  </dialog>;
}

function DashboardLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      className="rounded-2xl border border-cyan-300/20 bg-cyan-400/10 px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:border-cyan-200/45 hover:bg-cyan-300/15"
      href={href}
    >
      {children}
    </Link>
  );
}

function ScheduleEditor({
  error,
  conflict,
  item,
  onChange,
  onClose,
  onDelete,
  onSave,
  onLogWorkout,
  onReviewLaunch,
}: {
  error: string;
  conflict: boolean;
  item: CalendarItem;
  onChange: (item: CalendarItem) => void;
  onClose: () => void;
  onDelete: () => void;
  onSave: () => void;
  onLogWorkout: () => void;
  onReviewLaunch: () => void;
}) {
  const linked = Boolean(item.assignmentId || item.bookingId);
  const scheduleLocked = Boolean(item.bookingId || item.assignmentId && item.status === "Completed");
  const update = <K extends keyof CalendarItem>(key: K, value: CalendarItem[K]) =>
    onChange({ ...item, [key]: value });
  const updateReflection = <K extends keyof CalendarReflection>(
    key: K,
    value: CalendarReflection[K],
  ) => onChange({ ...item, reflection: { ...item.reflection, [key]: value } });

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950 p-2">
      <section className="max-h-full w-full max-w-4xl overflow-y-auto rounded-[32px] border border-white/10 bg-slate-950/95 p-4 shadow-[0_30px_120px_rgba(0,0,0,0.75)] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-cyan-200">
              Schedule Editor
            </p>
            <h2 className="mt-2 text-3xl font-black text-white">
              {item.title}
            </h2>
            {conflict ? (
              <p className="mt-2 text-sm font-bold text-rose-200">
                Conflict detected at this date and time.
              </p>
            ) : null}
          </div>
          <button
            className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-300"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}
        {error && item.assignmentId ? <div className="mt-2 flex flex-wrap gap-4 text-sm text-cyan-200">
          <Link href={ROUTES.dashboard.sessionWorkout} target="_blank" rel="noreferrer">Open current workout</Link>
          <button type="button" onClick={onReviewLaunch} className="underline">Review current workout controls</button>
        </div> : null}
        {linked && <p className="mt-4 text-sm text-slate-300">{item.bookingId ? "Manage booked sessions through Sessions & booking." : scheduleLocked ? "Completed workout details remain in History." : "Change the date, time or notes for this workout."}</p>}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {!linked && <>
          <Field label="Session Title">
            <input
              disabled={linked}
              className={inputClass}
              onChange={(event) => update("title", event.target.value)}
              value={item.title}
            />
          </Field>
          </>}
          <Field label="Date">
            <input
              disabled={scheduleLocked}
              className={inputClass}
              onChange={(event) => update("date", event.target.value)}
              type="date"
              value={item.date}
            />
          </Field>
          <Field label="Time">
            <input
              disabled={scheduleLocked}
              className={inputClass}
              onChange={(event) => update("time", event.target.value)}
              type="time"
              value={item.time}
            />
          </Field>
          {!linked && <>
          <Field label={item.assignmentId ? "Workout duration" : "Scheduled duration (minutes)"}>
            {item.assignmentId ? <p className="py-3 text-sm text-slate-300">{calendarDurationLabel(item)}</p> : <input
              disabled={linked}
              className={inputClass}
              min={5}
              onChange={(event) => update("duration", Number(event.target.value))}
              type="number"
              value={item.duration}
            />}
          </Field>
          <Field label="Workout Type">
            <select
              disabled={linked}
              className={inputClass}
              onChange={(event) => update("type", event.target.value as WorkoutType)}
              value={item.type}
            >
              {WORKOUT_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="Body Focus">
            <select
              disabled={linked}
              className={inputClass}
              onChange={(event) => update("bodyFocus", event.target.value)}
              value={item.bodyFocus}
            >
              {BODY_FOCUS_OPTIONS.map((focus) => (
                <option key={focus}>{focus}</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              disabled={linked}
              className={inputClass}
              onChange={(event) => update("status", event.target.value as CalendarStatus)}
              value={item.status}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </Field>
          </>}
          <Field label="Notes">
            <textarea
              disabled={scheduleLocked}
              className={`${inputClass} min-h-[96px]`}
              onChange={(event) => update("notes", event.target.value)}
              value={item.notes}
            />
          </Field>
        </div>

        {!linked && <div className="mt-5 rounded-2xl bg-amber-400/5 p-4">
          <h3 className="font-bold text-amber-100">Reflection</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Session Difficulty 1-10">
              <select
                className={inputClass}
                onChange={(event) => updateReflection("difficulty", event.target.value === "" ? null : Number(event.target.value))}
                value={item.reflection.difficulty ?? ""}
              ><option value="">Not reported</option>{Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}/10</option>)}</select>
            </Field>
            <Field label="Energy 1-10">
              <select
                className={inputClass}
                onChange={(event) => updateReflection("energy", event.target.value === "" ? null : Number(event.target.value))}
                value={item.reflection.energy ?? ""}
              ><option value="">Not reported</option>{Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}/10</option>)}</select>
            </Field>
            <Field label="Soreness">
              <input
                className={inputClass}
                onChange={(event) => updateReflection("soreness", event.target.value)}
                value={item.reflection.soreness}
              />
            </Field>
            <Field label="Pain Notes">
              <input
                className={inputClass}
                onChange={(event) => updateReflection("painNotes", event.target.value)}
                value={item.reflection.painNotes}
              />
            </Field>
            <Field label="What Went Well">
              <textarea
                className={`${inputClass} min-h-[96px]`}
                onChange={(event) => updateReflection("wentWell", event.target.value)}
                value={item.reflection.wentWell}
              />
            </Field>
            <Field label="What To Adjust">
              <textarea
                className={`${inputClass} min-h-[96px]`}
                onChange={(event) => updateReflection("adjust", event.target.value)}
                value={item.reflection.adjust}
              />
            </Field>
          </div>
        </div>}

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            className="rounded-2xl bg-cyan-300 px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-950 transition hover:bg-cyan-200"
            onClick={onSave}
            disabled={scheduleLocked}
            type="button"
          >
            Save
          </button>
          {item.bookingId ? <DashboardLink href={ROUTES.dashboard.sessionBooking}>Manage booking</DashboardLink> : item.assignmentId ? item.status === "Completed" ? <DashboardLink href={ROUTES.dashboard.sessionHistory}>View in History</DashboardLink> : <button type="button" onClick={onLogWorkout} className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-emerald-100">Log workout</button> : <button
            className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-emerald-100 transition hover:bg-emerald-300 hover:text-slate-950"
            onClick={() => onChange({ ...item, status: "Completed" })}
            type="button"
          >
            Mark Complete
          </button>}
          <button
            className="rounded-2xl border border-rose-300/20 bg-rose-400/10 px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-rose-100 transition hover:bg-rose-300 hover:text-slate-950"
            onClick={onDelete}
            disabled={scheduleLocked}
            type="button"
          >
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}
