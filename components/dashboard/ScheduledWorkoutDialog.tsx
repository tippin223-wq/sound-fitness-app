"use client";

import {useState} from "react";
import {createPortal} from "react-dom";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {Dumbbell, Play, X} from "lucide-react";
import {captureCalendarEditor, previewCalendarWorkout, startCalendarWorkout, type LinkedCalendarItem} from "@/lib/planning/calendar";
import type {ScheduledWorkoutPreview} from "@/lib/planning/nextScheduledWorkout";
import {readWorkoutTargets} from "@/lib/planning/workoutTargets";
import {planningKeys, planningRecordVersion} from "@/lib/planning/store";
import {ROUTES} from "@/lib/routes";
import WorkoutExerciseDemo from "./WorkoutExerciseDemo";
import styles from "./ScheduledWorkoutDialog.module.css";

type Item = ScheduledWorkoutPreview & Partial<LinkedCalendarItem>;

function loadPreview(item: Item) {
  if (!item.assignmentId || item.bookingId) return {issue: "This event has no linked workout. Choose a saved workout in Training Plans to start a session."};
  try {
    const saved = {time:"", notes:"", status:"", ...item};
    const editor = captureCalendarEditor();
    const version = planningRecordVersion(planningKeys.templates);
    return {saved, editor, version, ...previewCalendarWorkout(saved)};
  } catch (error) {
    return {issue: error instanceof Error ? error.message : "This saved workout is unavailable."};
  }
}

export default function ScheduledWorkoutDialog({item,onClose,inline=false,resume=false}:{item:Item;onClose?:()=>void;inline?:boolean;resume?:boolean}) {
  const router = useRouter();
  const [preview] = useState(()=>loadPreview(item));
  const [error,setError] = useState("");
  const [starting,setStarting] = useState(false);
  const date = new Date(item.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});
  const time = item.time && new Date(item.date+"T"+item.time).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
  const exercises = "template" in preview ? preview.template.exercises : undefined;
  function start() {
    if (!("saved" in preview) || starting) return;
    try {
      if (preview.version !== planningRecordVersion(planningKeys.templates)) throw new Error("Your workout library changed. Reopen this preview to check the latest exercises.");
      setStarting(true);
      router.push(startCalendarWorkout(preview.saved,preview.editor));
    } catch (cause) {
      setStarting(false);
      setError(cause instanceof Error ? cause.message : "Could not start this workout.");
    }
  }

  const content = <>
      <header>
        {!inline&&<button type="button" aria-label="Close workout preview" onClick={onClose}><X/></button>}
        {!inline&&<small><Dumbbell size={17}/>Workout preview</small>}
        <h2 id={inline?undefined:"scheduled-workout-title"}>{item.title}</h2>
        <p>{[date,time,exercises && exercises.length+(exercises.length===1?" exercise":" exercises")].filter(Boolean).join(" · ")}</p>
      </header>
      <div className={styles.body}>
        {typeof item.notes==="string" && item.notes && <p>{item.notes}</p>}
        {preview.issue && <p>{preview.issue}</p>}
        {exercises?.map((exercise,index)=>{
          const target = readWorkoutTargets(exercise,"sets" in preview ? preview.sets : null);
          const section = target.notes.match(/^(Warm-up|Main workout|Cool-down)(?:\.|$)/)?.[1];
          const previous = exercises[index-1]?.workoutTargets?.notes;
          const notes = section ? target.notes.slice(section.length).replace(/^\.\s*/,"") : target.notes;
          const prescription = [target.sets && (target.sets+(target.sets===1?" set":" sets")),target.reps,target.restSeconds ? target.restSeconds+"s rest" : "",target.issue].filter(Boolean).join(" · ");
          return <div key={index}>
            {section && !previous?.startsWith(section) && <h3>{section}</h3>}
            <div className={styles.exercise}>
              <span>{index+1}</span>
              <div><strong>{exercise.name}</strong>
                {prescription && <p>{prescription}</p>}
                {notes && <details><summary>Instructions</summary>{notes}</details>}
              </div>
              <WorkoutExerciseDemo exercise={exercise}/>
            </div>
          </div>;
        })}
      </div>
      <footer>
        {error && <p role="alert">{error}</p>}
        {resume ? <Link href={ROUTES.dashboard.sessionWorkout}>Resume workout</Link> : exercises ? <button type="button" disabled={starting} onClick={start}><Play size={17}/>{starting?"Starting…":"Start workout"}</button>
          : <Link href={ROUTES.dashboard.trainingPlans}>View training plans</Link>}
      </footer>
  </>;
  if(inline) return <div className={`${styles.dialog} ${styles.inline}`}>{content}</div>;
  return createPortal(
    <dialog className={styles.dialog} aria-labelledby="scheduled-workout-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={onClose}>
      {content}
    </dialog>,document.body
  );
}
