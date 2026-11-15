"use client";
import { useState, useSyncExternalStore } from "react";
import {recommendLocationSchedule,type LocationTrainingSlot} from "@/lib/planning/locationTrainingSchedule";
import {inspectWorkoutPlans} from "@/lib/localData/workoutPlanData";
import { usePlanningDay } from "@/lib/planning/usePlanningDay";
import Link from "next/link";
import {createPortal} from "react-dom";
import {Trash2,Pencil,Info,X,Plus,Check} from "lucide-react";
import {availabilitySummary} from "@/lib/planning/availabilitySummary";
import TrainingSessionWatch from "./TrainingSessionWatch";
import styles from "./StrengthPlanBuilder.module.css";
import { normalizeGoalId, readGoals, requireSavedGoals } from "@/lib/planning/goals";
import { recommendPlan, type RecommendationProfile } from "@/lib/planning/recommendation";
import { readSoundFitnessProfileRecord } from "@/lib/profile-storage";
import { ROUTES } from "@/lib/routes";
import { readWorkoutBuilderTemplates } from "@/lib/localData/workoutBuilderData";
import { ambiguousWorkoutTemplateIds, rankWorkoutTemplates, workoutTemplateRecommendationIssue } from "@/lib/planning/templateRecommendations";
import { planningSnapshot, subscribePlanning } from "@/lib/planning/store";
export default function PlanRecommendationCard({planId,selectedDays,onDaysChange,currentPlan,onUseRecommended,schedule,onScheduleChange}:{planId?:string|null;selectedDays?:string[];onDaysChange?:(days:string[])=>void;currentPlan?:{goal:string;split:string;phase:string;primaryFocus:string;secondaryFocus:string;progression:string;weeklyTarget:string};onUseRecommended?:()=>void;schedule?:LocationTrainingSlot[];onScheduleChange?:(slots:LocationTrainingSlot[])=>void}) {
  const [infoOpen,setInfoOpen]=useState(false);
  const [editDay,setEditDay]=useState<string|null>(null);
  const [sessionDraft,setSessionDraft]=useState<LocationTrainingSlot[]>([]);
  const [sessionIndex,setSessionIndex]=useState(0);
  const updateSession=(patch:Partial<LocationTrainingSlot>)=>setSessionDraft(current=>current.map((slot,index)=>index===sessionIndex?{...slot,...patch}:slot));
  const [addDaysOpen,setAddDaysOpen]=useState(false);
  const [pendingDays,setPendingDays]=useState<string[]>([]);
  usePlanningDay();
  useSyncExternalStore(subscribePlanning, planningSnapshot, planningSnapshot);
  const goals = readGoals();
  const scheduledPlan=planId ? inspectWorkoutPlans().plans.find(plan=>plan.id===planId) : undefined;
  const formatTime=(time:string)=>{const [hours,minutes]=time.split(":").map(Number);return `${hours%12 || 12}:${String(minutes).padStart(2,"0")} ${hours<12?"AM":"PM"}`;};
  let saved = false; let goalError = "";
  try { requireSavedGoals(); saved = true; }
  catch (cause) { goalError = cause instanceof Error ? cause.message : "Review your Goals before creating a plan."; }
  const profile = readSoundFitnessProfileRecord() as RecommendationProfile;
  const recommendation = recommendPlan(profile, {...goals,...(currentPlan?.goal ? {primaryGoal:normalizeGoalId(currentPlan.goal) || goals.primaryGoal} : {})});
  const locationNames=((profile as Record<string,unknown>).trainingLocationNames || {}) as Record<string,string>;
  const availableLocations=Object.keys(((profile as Record<string,unknown>).trainingLocationAvailability || {}) as object);
  const recommendedTimes=recommendLocationSchedule(profile as Record<string,unknown>,recommendation.sessions,Number(goals.sessionMinutes)||45);
  const recommendedDays=recommendedTimes.length?recommendedTimes.map(slot=>slot.day):recommendation.days.filter(day=>day.training).map(day=>day.day);
  const differs = currentPlan ? Boolean(schedule && JSON.stringify(schedule.slice().sort((a,b)=>a.day.localeCompare(b.day))) !== JSON.stringify(recommendedTimes.slice().sort((a,b)=>a.day.localeCompare(b.day)))) || currentPlan.split !== recommendation.split || currentPlan.phase !== recommendation.phase || currentPlan.primaryFocus !== recommendation.primaryFocus || currentPlan.secondaryFocus !== recommendation.secondaryFocus || currentPlan.progression !== recommendation.progression || Number(currentPlan.weeklyTarget.split(" ")[0]) !== (recommendedTimes.length || recommendation.sessions) || Boolean(selectedDays && selectedDays.slice().sort().join() !== recommendedDays.slice().sort().join()) : false;
  const templates = saved ? readWorkoutBuilderTemplates() : [];
  const ambiguousIds = ambiguousWorkoutTemplateIds(templates);
  const unavailableTemplates = templates.filter(template => workoutTemplateRecommendationIssue(template));
  const matches = saved ? rankWorkoutTemplates(templates, profile, recommendation.primaryFocus).slice(0, 3) : [];
  const coverage = saved ? recommendation.days.filter(day => day.training).map(day => ({
    ...day,
    matches: rankWorkoutTemplates(templates, profile, day.focus).filter(match => match.focusSupported && match.equipmentConfirmed),
  })) : [];
  const coveredDays = coverage.filter(day => day.matches.length > 0).length;
  return <section aria-label="Recommended plan" className="space-y-3 py-2 text-white">
    <h2 className="flex items-center gap-2 text-xl font-bold">{saved ? "Recommended starting plan" : goals.updatedAt ? "Review your saved goals" : "Set your goals first"}{saved && <button type="button" aria-label="About the recommended starting plan" aria-haspopup="dialog" className="text-cyan-200" onClick={()=>setInfoOpen(true)}><Info size={18}/></button>}</h2>
    {saved && <div className={styles.locationReference} aria-label="Location availability used for this recommendation">{[...new Set(recommendedTimes.map(slot=>slot.location))].map(location=>{const values=((profile as Record<string,unknown>).trainingLocationAvailability as Record<string,string[]>|undefined)?.[location] || [];const summary=availabilitySummary(values);return <div key={location}><strong>{locationNames[location] || location}</strong><span title={summary}>{summary}</span></div>;})}</div>}
    {saved && differs && onUseRecommended && <button type="button" className="text-xs font-bold text-cyan-200 underline" onClick={onUseRecommended}>Use recommended plan</button>}
    {saved && recommendedTimes.length > 0 && recommendedTimes.length < recommendation.sessions && <p className="text-xs text-amber-200">Only {recommendedTimes.length} days have availability long enough for your session. Add location hours to reach {recommendation.sessions} days/week.</p>}
    {!saved && goalError && <p role="status" className="text-sm text-amber-200">{goalError}</p>}
    {saved ? <><div className={styles.weekDayLoaders} aria-label="Weekly 24-hour training overview">{recommendation.days.filter(day=>selectedDays ? selectedDays.includes(day.day) : day.training).map(day=>{const minutes=Number(goals.sessionMinutes)||0;const daySlots=schedule?.filter(slot=>slot.day===day.day) || [];const slot=daySlots[0];const times=daySlots.length ? daySlots.map(slot=>slot.time) : scheduledPlan?.days.find(item=>item.dayOfWeek===day.day)?.assignments.map(item=>item.time).filter((time):time is string=>Boolean(time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time))) || [];return <div key={day.day} className={styles.weekDayLoader}><div className={styles.weekDayHeading}><strong>{day.day.slice(0,3)}</strong>{onScheduleChange && <button type="button" className={styles.editTrainingTime} aria-label={`Edit ${day.day} training time`} onClick={()=>{setEditDay(day.day);setSessionIndex(0);setSessionDraft(daySlots.length?daySlots:[{day:day.day,time:times[0] || "",location:availableLocations[0] || "",kind:currentPlan?.primaryFocus || "Strength",durationMinutes:minutes || 45}]);}}><Pencil size={13}/></button>}</div><small className={styles.trainingStartTime}>{times.length ? times.map(formatTime).join(" · ") : "Choose time"}</small><TrainingSessionWatch time={times[0]} minutes={slot?.durationMinutes || minutes} sessions={daySlots.length ? daySlots.map(item=>({time:item.time,minutes:item.durationMinutes || minutes})) : undefined}/>{slot && <small>{locationNames[slot.location] || slot.location}</small>}</div>;})}{onDaysChange && <button type="button" className={styles.addTrainingDay} aria-label="Add training day" aria-haspopup="dialog" onClick={()=>{setPendingDays(selectedDays || recommendation.days.filter(day=>day.training).map(day=>day.day));setAddDaysOpen(true);}}><Plus aria-hidden="true"/><small>Add day</small></button>}</div><p className="text-xs text-slate-400">A starting structure to review and customize. You choose and assign workouts before training.</p></> : <><p>Save a primary goal and weekly targets to get a recommendation based on your age and training context.</p><Link className="inline-block text-cyan-200" href={ROUTES.dashboard.goals}>Set goals</Link></>}
    {recommendation.age === null && <Link className="block text-sm text-cyan-200" href={ROUTES.dashboard.profile}>Add age in Profile</Link>}

    {editDay && sessionDraft[sessionIndex] && createPortal(<dialog className={styles.recommendationInfo} aria-label={`Edit ${editDay} sessions`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setEditDay(null)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><h2>{editDay} sessions</h2><nav className={styles.daySessionTabs} aria-label="Daily sessions">{sessionDraft.map((slot,index)=><button key={index} type="button" aria-pressed={index===sessionIndex} onClick={()=>setSessionIndex(index)}>Session {index+1}</button>)}<button type="button" aria-label="Add session" disabled={sessionDraft.length>=5} onClick={()=>{setSessionDraft(current=>[...current,{day:editDay,time:"",location:availableLocations[0] || "",kind:"Recovery",durationMinutes:30}]);setSessionIndex(sessionDraft.length);}}><Plus size={18}/></button></nav><div className="grid grid-cols-2 gap-3"><label className="mt-3 block text-sm">Session type<select className="mt-1 block w-full bg-slate-900 p-2" value={sessionDraft[sessionIndex].kind || "Strength"} onChange={event=>updateSession({kind:event.target.value})}>{[...new Set(["Strength","Conditioning","Cardio","Mobility","Recovery",sessionDraft[sessionIndex].kind || "Strength"])].map(kind=><option key={kind}>{kind}</option>)}</select></label><label className="mt-3 block text-sm">Location<select className="mt-1 block w-full bg-slate-900 p-2" value={sessionDraft[sessionIndex].location} onChange={event=>updateSession({location:event.target.value})}><option value="">No location</option>{availableLocations.map(location=><option key={location} value={location}>{locationNames[location] || location}</option>)}</select></label><label className="mt-3 block text-sm">Start time<input className="mt-1 block w-full bg-slate-900 p-2" type="time" value={sessionDraft[sessionIndex].time} onChange={event=>updateSession({time:event.target.value})}/></label><label className="mt-3 block text-sm">Minutes<input className="mt-1 block w-full bg-slate-900 p-2" type="number" min={5} max={150} step={5} value={sessionDraft[sessionIndex].durationMinutes || 45} onChange={event=>updateSession({durationMinutes:Math.max(5,Math.min(150,Number(event.target.value)||5))})}/></label></div><div className="mt-4 flex items-center justify-between gap-4">{sessionDraft.length>1&&<button type="button" aria-label="Remove this session" className="text-rose-300" onClick={()=>{setSessionDraft(current=>current.filter((_,index)=>index!==sessionIndex));setSessionIndex(0);}}><Trash2 size={18}/></button>}<div className="ml-auto flex gap-4"><button type="button" onClick={()=>setEditDay(null)}>Cancel</button><button type="button" disabled={sessionDraft.some(slot=>!slot.time)} onClick={()=>{onScheduleChange?.([...(schedule || []).filter(slot=>slot.day!==editDay),...sessionDraft]);setEditDay(null);}}>Done</button></div></div></dialog>,document.body)}
    {addDaysOpen && createPortal(<dialog className={styles.recommendationInfo} aria-label="Add training days" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setAddDaysOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.infoClose} aria-label="Close training day selection" onClick={()=>setAddDaysOpen(false)}><X/></button><h2>Add training days</h2><div className={styles.trainingDayChoices}>{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(day=><button type="button" key={day} aria-pressed={pendingDays.includes(day)} onClick={()=>setPendingDays(current=>current.includes(day)?current.filter(item=>item!==day):[...current,day])}>{day.slice(0,3)}{pendingDays.includes(day)&&<Check size={14}/>}</button>)}</div><button type="button" className={styles.doneTrainingDays} disabled={!pendingDays.length} onClick={()=>{onDaysChange?.(["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].filter(day=>pendingDays.includes(day)));setAddDaysOpen(false);}}>Done<Check size={16}/></button></dialog>,document.body)}
    {infoOpen && createPortal(<dialog className={styles.recommendationInfo} aria-label="Recommended starting plan details" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setInfoOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><button type="button" className={styles.infoClose} aria-label="Close recommendation details" onClick={()=>setInfoOpen(false)}><X/></button><h2>Recommended starting plan</h2><div className={styles.recommendationInfoRail}><section><h3>Why this plan</h3>{recommendation.reasons.map(reason=><p key={reason}>{reason}</p>)}</section><section>    {saved && <div className="space-y-3 border-t border-white/10 pt-3">
      {ambiguousIds.size > 0 && <p role="status" className="text-sm text-amber-200">{ambiguousIds.size} saved workout ID(s) have multiple originals. These workouts are excluded from coverage and suggestions. Review the workout library before assigning recommendations; the originals have not changed.</p>}
      {unavailableTemplates.length > 0 && <p role="status" className="text-sm text-amber-200">{unavailableTemplates.length} saved workout(s) need data or sync-conflict review and are excluded from suggestions and coverage. Original workouts are preserved. <Link className="underline" href={ROUTES.workoutBuilder.home}>Review saved workouts</Link></p>}
      <h3 className="font-bold">Saved workout coverage · {coveredDays}/{coverage.length} training days</h3>
      <p className="text-xs text-slate-400">Coverage requires exercise evidence for each day’s complete focus and confirmed equipment. It previews the recommended structure; saving assignments is a separate action.</p>
      <ul className="space-y-2">
        {coverage.map(day => <li key={day.day} className="rounded-xl border border-white/10 p-3 text-sm">
          <p className="font-bold">{day.day} · {day.focus}</p>
          {day.matches.length ? <p className="text-cyan-200">{day.matches[0].template.title} · {day.matches.length} eligible saved {day.matches.length === 1 ? "workout" : "workouts"}</p>
            : <p className="text-amber-200">Needs a saved workout with this focus and confirmed equipment. Choose one manually in My Plan or build one.</p>}
        </li>)}
      </ul>
    </div>}
</section></div></dialog>,document.body)}
  </section>;
}
