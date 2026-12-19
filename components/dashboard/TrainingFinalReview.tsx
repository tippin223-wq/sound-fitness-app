"use client";

import {useEffect,useState} from "react";
import ProgramExerciseReference from "./ProgramExerciseReference";
import type {ExerciseReference} from "@/lib/programs/exerciseReferences";
import {workoutSections} from "@/lib/programs/workoutSections";
import {bodyweightWarmupLibrary,mobilityLibrary} from "@/lib/training/sessionPreparation";
import {Check, Pencil} from "lucide-react";
import {programScheduleLedger} from "@/lib/planning/programScheduleLedger";
import {scheduleLocations, type WeeklyWorkoutSlot} from "@/lib/planning/weeklyWorkoutSchedule";
import type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
import {planGuardrails} from "@/lib/programs/planGuardrails";
import {programCategory} from "@/lib/programs/programTaxonomy";
import type {SessionExerciseEdits} from "@/lib/programs/sessionExercises";
import type {SharedProgram} from "@/lib/programs/types";
import {workoutVariations} from "@/lib/programs/workoutVariations";
import styles from "./PlanFinalReview.module.css";

type Props = {
  program: SharedProgram;
  title: string;
  goal?: string;
  weekStart: string;
  schedule: WeeklyWorkoutSlot[];
  profile: Record<string,unknown>;
  edits: SessionExerciseEdits;
  choices: Record<string,ProgramExerciseChoice>;
  progression: string;
  canEditRules: boolean;
  reminders?: string[];
  notes: string;
  onNotes: (value:string)=>void;
  edit: (step:"review-plan"|"execution"|"rules")=>void;
  onSave: ()=>void;
  disabled: boolean;
  saving: boolean;
  saved: boolean;
  issue?: string|null;
};

function clock(time:string) {
  const [hour,minute] = time.split(":");
  return `${Number(hour)%12||12}:${minute} ${Number(hour)<12?"AM":"PM"}`;
}

export default function TrainingFinalReview({program,title,goal,weekStart,schedule,profile,edits,choices,progression,canEditRules,reminders,notes,onNotes,edit,onSave,disabled,saving,saved,issue}:Props) {
  const ledger = programScheduleLedger(program,schedule,weekStart);
  const week = ledger.filter(slot=>slot.week===1);
  const sessions=week.map(slot=>{
    const activity=program.activities.find(item=>item.id===slot.workoutId)!;
    const {warmup,main,cooldown,recovery}=workoutSections(program,activity,edits);
    const sections=[
      {label:"Warm-up",rows:warmup,library:bodyweightWarmupLibrary},
      {label:recovery?"Recovery":"Main workout",rows:main,library:[]},
      {label:"Cool-down",rows:cooldown,library:mobilityLibrary},
    ].filter(section=>section.rows.length);
    return {slot,activity,sections};
  });
  const names=sessions.flatMap(({sections})=>sections.flatMap(({rows})=>rows.map(({exercise})=>
    exercise.exerciseChoice?.variationName||choices[exercise.name]?.variationName||exercise.name)));
  const request=JSON.stringify({names:[...new Set(names)]});
  const [references,setReferences]=useState<Record<string,ExerciseReference|null>>({});
  useEffect(()=>{
    if(!names.length)return;
    const controller=new AbortController();
    void fetch("/api/program-exercises",{method:"POST",headers:{"Content-Type":"application/json"},body:request,signal:controller.signal})
      .then(response=>response.ok?response.json():null)
      .then(result=>{if(!controller.signal.aborted)setReferences(result?.references||{});})
      .catch(()=>{}); // Keep exercise names and local photos available offline.
    return ()=>controller.abort();
  },[request,names.length]);
  const minutes = week.reduce((total,slot)=>total+slot.durationMinutes,0);
  const letters = workoutVariations(program);
  const locations = scheduleLocations(profile);
  const rules = planGuardrails.filter(rule=>reminders?.includes(rule.id)).map(rule=>rule.label);
  const date = (value:string)=>new Date(value+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});

  return <section className={styles.review} aria-label="Training plan summary">
    <header>
      <h2>{title||program.title}</h2>
      <p>{program.weeks} {program.weeks===1?"week":"weeks"} · {programCategory(program).label}</p>
      {ledger.length>0&&<small>{date(ledger[0].date)} – {date(ledger[ledger.length-1].date)}</small>}
    </header>
    <dl className={styles.totals}>
      <div><dt>Total sessions</dt><dd>{ledger.length}</dd></div>
      <div><dt>Weekly time</dt><dd>{minutes} min</dd></div>
    </dl>
    <div className={styles.summary}>
      <button type="button" aria-label="Edit weekly schedule" onClick={()=>edit("execution")}>
        Weekly schedule · {week.length} {week.length===1?"session":"sessions"} <Pencil size={16}/>
      </button>
      {sessions.map(({slot,activity,sections})=>{
        const location = locations.find(item=>item.id===slot.location)?.name||slot.location;
        return <details className={styles.session} key={slot.id}>
          <summary>
            {slot.day} · {clock(slot.time)} · {slot.durationMinutes} min
            <span>{letters[activity.id]} · {activity.title}{location&&` · ${location}`}</span>
          </summary>
          {sections.map(({label,rows,library})=><div key={label} className={styles.exerciseGroup}>
            {sections.length>1&&<h4>{label}</h4>}
            <ol>{rows.map(({exercise,key})=>{
              const choice=exercise.exerciseChoice||choices[exercise.name];
              const name=choice?.variationName||exercise.name;
              const starter=library.find(item=>item.name===name);
              return <li key={key}>
                <ProgramExerciseReference previewClassName={styles.exercisePreview} exercise={exercise}
                  choice={choice} reference={references[name]} preparationId={starter?.id}
                  instructions={starter?.instructions} preparationKind={label}/>
              </li>;
            })}</ol>
          </div>)}
        </details>;
      })}
      <button className={styles.editLink} type="button" onClick={()=>edit("review-plan")}>Edit workouts <Pencil size={16}/></button>
    </div>
    {Boolean(program.trainingPhases?.length)&&<details className={styles.session}>
      <summary>Training phases</summary>
      {program.trainingPhases?.map(phase=><p key={phase.startWeek}>Weeks {phase.startWeek}–{phase.endWeek} · {phase.name} · {phase.focus}</p>)}
    </details>}
    <div className={styles.summary}>
      {canEditRules&&<button type="button" onClick={()=>edit("rules")} aria-label="Edit progression rules">Progression rules <Pencil size={16}/></button>}
      <dl className={styles.details}>
        <div><dt>Progression</dt><dd>{progression||"Choose a style"}</dd></div>
        {reminders&&<div><dt>Reminders</dt><dd>{rules.join(", ")||(reminders.includes("none")?"None":"Choose reminders")}</dd></div>}
        {goal&&<div><dt>Linked goal</dt><dd>{goal}</dd></div>}
      </dl>
    </div>
    <label>Notes (optional)
      <textarea rows={2} aria-label="Plan notes" value={notes} onChange={event=>onNotes(event.target.value)} placeholder="Keep Friday sessions short"/>
    </label>
    {issue&&<p role="alert">{issue}</p>}
    <button type="button" className={styles.confirm} disabled={disabled||saved} onClick={onSave}>
      <Check size={20}/>{saving?"Saving…":saved?"Plan saved":"Confirm and save plan"}
    </button>
  </section>;
}
