"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X, Info, Dumbbell, BicepsFlexed, Weight, PersonStanding, Flame, Egg, Wheat, Droplets, Leaf, GlassWater } from "lucide-react";
import {nutritionTargetLimits} from "@/lib/planning/nutritionTargetLimits";
import { strengthTargetRecords } from "@/lib/planning/strengthTargetLimits";
import {createPortal} from "react-dom";
import {strengthBenchmarkValues,strengthTargetExerciseIds,type StrengthBenchmark} from "@/lib/planning/strengthBenchmarkGoals";
import {withProfileBenchmarks,applyBenchmarkEdits,type BenchmarkEdits,recentBenchmarks} from "@/lib/planning/recentBenchmarks";
import {readStatsWorkoutLogs} from "@/lib/planning/statsSource";
import {subscribePlanning} from "@/lib/planning/store";
import type {RecentLift} from "@/lib/planning/recentBenchmarks";
import NutritionCalculation from "./NutritionCalculation";
import type {CalorieCalculation} from "@/lib/planning/goalCalorieSuggestion";
import ProfileNavigationArrow from "../profile/ProfileNavigationArrow";
import GoalTargetPicker, { GoalTargetIcon } from "./GoalTargetPicker";
import { exerciseTargetCatalog, type AddedExerciseTarget } from "@/lib/planning/exerciseTargetCatalog";
import type { LucideIcon } from "lucide-react";
import GoalScheduleDial from "./GoalScheduleDial";
import type { GoalState } from "@/lib/planning/goals";
import styles from "@/app/dashboard/goals/goals.module.css";

const strengthTargets = [
  {key: "benchTarget", label: "Bench press", Icon: Dumbbell, unit: "lb", min: 0, max: strengthTargetRecords.benchTarget.max},
  {key: "squatTarget", label: "Squat", Icon: PersonStanding, unit: "lb", min: 0, max: strengthTargetRecords.squatTarget.max},
  {key: "deadliftTarget", label: "Deadlift", Icon: Weight, unit: "lb", min: 0, max: strengthTargetRecords.deadliftTarget.max},
] as const;
const nutritionTargets = [
  {key: "targetCalories", label: "Calories", Icon: Flame, unit: "cal/day", min: 1, max: nutritionTargetLimits.targetCalories},
  {key: "targetProtein", label: "Protein", Icon: Egg, unit: "g/day", min: 1, max: nutritionTargetLimits.targetProtein},
  {key: "targetCarbs", label: "Carbs", Icon: Wheat, unit: "g/day", min: 0, max: nutritionTargetLimits.targetCarbs},
  {key: "targetFat", label: "Fat", Icon: Droplets, unit: "g/day", min: 0, max: nutritionTargetLimits.targetFat},
  {key: "targetFiber", label: "Fiber", Icon: Leaf, unit: "g/day", min: 0, max: nutritionTargetLimits.targetFiber},
  {key: "waterGoal", label: "Water", Icon: GlassWater, unit: "oz/day", min: 1, max: nutritionTargetLimits.waterGoal},
] as const;

export default function GoalDailyTargetRail({goals, onChange, nutrition = false, profile = {}, onAdditionalChange, nutritionWeightLb, maintenanceCalories, benchmark = false, benchmarkHistory, onBenchmarkEdit, nutritionSuggestions = {}, nutritionCalculation}: {
  goals: Partial<GoalState>;
  onChange: (key: keyof GoalState, value: string) => void;
  nutrition?: boolean;
  nutritionSuggestions?: Partial<GoalState>;
  benchmark?: boolean;
  benchmarkHistory?: Record<string,RecentLift[]>;
  onBenchmarkEdit?: (exerciseId:string,row:RecentLift,edit:{weight:number;reps:number})=>void;
  nutritionWeightLb?: number;
  nutritionCalculation?: CalorieCalculation;
  maintenanceCalories?: number;
  profile?: Record<string, unknown>;
  onAdditionalChange?: (targets:AddedExerciseTarget[]) => void;
}) {
  type Target = {key:string;label:string;unit:string;min:number;max:number;step?:number;Icon?:LucideIcon;addedId?:string};
  const [recentHistory,setRecentHistory]=useState<Record<string,RecentLift[]>>({});
  useEffect(()=>{if(nutrition||benchmark)return;const refresh=()=>{try{setRecentHistory(recentBenchmarks(readStatsWorkoutLogs()));}catch{setRecentHistory({});}};refresh();return subscribePlanning(refresh);},[nutrition,benchmark]);
  const adjustedHistory=applyBenchmarkEdits(withProfileBenchmarks(recentHistory,profile),profile.benchmarkHistoryEdits as BenchmarkEdits || {});
  const benchmarkValues=strengthBenchmarkValues(adjustedHistory,profile);
  const added = goals.additionalTargets || [];
  const customTargets:Target[] = added.flatMap(saved=>{const item=exerciseTargetCatalog.find(item=>item.id===saved.id);return item?[{key:`added:${item.id}`,label:item.label,unit:item.unit,min:0,max:item.max,step:item.step,addedId:item.id}]:[];});
  const targets:Target[] = nutrition ? [...nutritionTargets] : [...strengthTargets,...customTargets];
  const [pickerOpen,setPickerOpen]=useState(false);
  const [nutritionInfo,setNutritionInfo]=useState<Target|null>(null);
  const [historyTarget,setHistoryTarget]=useState<Target|null>(null);
  const [editingBenchmark,setEditingBenchmark]=useState<{exerciseId:string;row:RecentLift}|null>(null);
  const [benchmarkWeight,setBenchmarkWeight]=useState("");
  const [benchmarkReps,setBenchmarkReps]=useState("");
  const [benchmarkError,setBenchmarkError]=useState("");
  const addButton = useRef<HTMLButtonElement>(null);
  const readValue=(target:Target)=>target.addedId ? added.find(item=>item.id===target.addedId)?.value || "0" : String(goals[target.key as keyof GoalState] ?? (nutrition?"":"0"));
  const getBenchmark=(target:Target):StrengthBenchmark|undefined=>!benchmark&&!nutrition&&target.unit.startsWith("lb")?benchmarkValues[target.addedId || strengthTargetExerciseIds[target.key]]:undefined;
  function writeValue(target:Target,value:string) {
    const best=getBenchmark(target),activating=Number(readValue(target))===0&&Number(value)>0;
    const next=best&&Number(value)>0?String(activating?Math.round(best.value*10)/10:Math.max(Number(value),Math.round(best.value*10)/10)):value;
    if(target.addedId)onAdditionalChange?.(added.map(item=>item.id===target.addedId?{...item,value:next,...(activating&&best?{reps:String(best.reps)}:{})}:item));
    else {onChange(target.key as keyof GoalState,next);if(activating&&best)onChange(`${target.key}Reps` as keyof GoalState,String(best.reps));}
  }
  const defaultReps = (goals.planDirections?.[0] || goals.primaryGoal) === "Strength" ? 5 : 10;
  const readReps=(target:Target)=>Number(target.addedId ? added.find(item=>item.id===target.addedId)?.reps ?? defaultReps : goals[`${target.key}Reps` as keyof GoalState] ?? defaultReps);
  function changeReps(target:Target,delta:number) {
    const reps=String(Math.max(1,Math.min(30,readReps(target)+delta)));
    if(target.addedId) onAdditionalChange?.(added.map(item=>item.id===target.addedId?{...item,reps}:item));
    else onChange(`${target.key}Reps` as keyof GoalState,reps);
  }
  const groupLabel = nutrition ? "Nutrition targets" : (benchmark ? "Current benchmarks" : "Strength targets");
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const total = targets.length + (nutrition ? 0 : 1);
  function highlight(index: number) {
    const next = (index + total) % total;
    const node = rail.current;
    const card = node?.children[next] as HTMLElement | undefined;
    setActive(next);
    if (node && card) node.scrollTo({
      left: card.offsetLeft - (node.clientWidth - card.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return <section aria-label={groupLabel} className={styles.dailyTargetSelector} data-target-kind={nutrition ? "nutrition" : "strength"}>
    <div ref={rail} className={styles.dailyTargetRail} data-profile-orbiter-scroll-area="true" data-dashboard-orbiter-local-scroll="true" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onScroll={event => {
      const node = event.currentTarget;
      const center = node.scrollLeft + node.clientWidth / 2;
      let nearest = 0;
      let distance = Infinity;
      Array.from(node.children).forEach((child, index) => {
        const card = child as HTMLElement;
        const delta = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
        if (delta < distance) { nearest = index; distance = delta; }
      });
      setActive(nearest);
    }}>
      {targets.map((target, index) => <div key={target.key} className={styles.dailyTargetItem} data-nutrient={nutrition ? target.key : undefined} data-highlighted={active === index} data-enabled={nutrition || Number(readValue(target)) > 0} onFocus={() => { if (active !== index) highlight(index); }}>
        {benchmark ? <button type="button" className="mx-auto block" aria-label={`View ${target.label} recent lifts`} onPointerDown={event=>event.stopPropagation()} onClick={()=>setHistoryTarget(target)}>{target.Icon ? <target.Icon className={styles.dailyTargetIcon} aria-hidden="true"/> : <GoalTargetIcon id={target.addedId!} className={styles.dailyTargetIcon}/>}</button> : !nutrition ? <>{target.Icon ? <target.Icon className={styles.dailyTargetIcon} aria-hidden="true" /> : <GoalTargetIcon id={target.addedId!} className={styles.dailyTargetIcon}/>}</> : null}
        {nutrition && <button type="button" className={styles.benchmarkInfo} aria-label={`How ${target.label.toLowerCase()} is estimated`} aria-haspopup="dialog" onPointerDown={event=>event.stopPropagation()} onClick={()=>setNutritionInfo(target)}><Info aria-hidden="true"/></button>}
        {!nutrition && <button type="button" className={styles.benchmarkInfo} aria-label={benchmark ? `Recent ${target.label} benchmarks` : `${target.label} benchmark history`} aria-haspopup="dialog" onPointerDown={event=>event.stopPropagation()} onClick={()=>setHistoryTarget(target)}><Info aria-hidden="true"/></button>}
        <GoalScheduleDial openArc centerIcon={nutrition && target.Icon ? <target.Icon aria-hidden="true"/> : undefined} label={target.label} labelContent={nutrition ? <>{target.label}<small className={styles.nutritionAdjustmentHint}>{nutritionSuggestions[target.key as keyof GoalState] != null && Number(readValue(target)) !== Number(nutritionSuggestions[target.key as keyof GoalState]) ? <button type="button" className={styles.useRecommendedLabel} aria-label={`Use recommended ${target.label.toLowerCase()}`} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();writeValue(target,String(nutritionSuggestions[target.key as keyof GoalState]));}}>Use recommended</button> : "(Recommended)"}</small></> : undefined} unit={target.unit} min={Number(readValue(target))>0 && getBenchmark(target) ? Math.round(getBenchmark(target)!.value*10)/10 : target.min} max={Math.max(target.max,getBenchmark(target)?.value || 0)} step={target.step || 1} value={Number(readValue(target))>0 && getBenchmark(target) ? String(Math.max(Number(readValue(target)),Math.round(getBenchmark(target)!.value*10)/10)) : readValue(target)} onChange={value => writeValue(target,value)} valueDetail={!benchmark && !nutrition && getBenchmark(target) && Number(readValue(target)) > 0 && Number(readValue(target)) <= Math.round(getBenchmark(target)!.value*10)/10 ? <small className={styles.currentBenchmarkLabel}>(current benchmark)</small> : nutrition && target.key === "targetCalories" && maintenanceCalories ? <span className={styles.calorieDialDetail}><span>Estimate</span><span>Maintenance ~{maintenanceCalories.toLocaleString()}</span><span style={{color:Number(readValue(target))>maintenanceCalories ? "#fca5a5" : "#7dd3fc"}}>{Number(readValue(target)) === maintenanceCalories ? "At maintenance" : `${Math.abs(Number(readValue(target))-maintenanceCalories).toLocaleString()} ${Number(readValue(target))>maintenanceCalories ? "above" : "below"}`}</span></span> : nutrition ? <small>Estimate</small> : undefined} />

        {nutrition && <small className={styles.nutritionAdjustmentHint} style={{visibility:active === index && nutritionSuggestions[target.key as keyof GoalState] != null && Number(readValue(target)) === Number(nutritionSuggestions[target.key as keyof GoalState]) ? "visible" : "hidden"}}>(Adjust as needed)</small>}
        {!nutrition && target.unit.startsWith("lb") && <div className={styles.targetRepControl}>
          <span>{benchmark ? "Recorded reps" : "Target reps"}</span>
          <button type="button" aria-label={`Decrease ${target.label} target reps`} onClick={()=>changeReps(target,-1)}>−</button>
          <strong aria-live="polite">{readReps(target)}</strong>
          <button type="button" aria-label={`Increase ${target.label} target reps`} onClick={()=>changeReps(target,1)}>+</button>
        </div>}
        {!benchmark&&!nutrition&&!target.addedId&&Number(readValue(target))>0&&getBenchmark(target)&&<button type="button" className={styles.removeExerciseTarget} aria-label={`Clear ${target.label} target`} onClick={()=>onChange(target.key as keyof GoalState,"0")}><X aria-hidden="true"/></button>}
        {target.addedId && <button type="button" className={styles.removeExerciseTarget} aria-label={`Remove ${target.label} target`} onClick={()=>{onAdditionalChange?.(added.filter(item=>item.id!==target.addedId));setActive(0);}}><X aria-hidden="true"/></button>}
      </div>)}
      {!nutrition && <div className={styles.dailyTargetItem} data-highlighted={active===targets.length}><button ref={addButton} type="button" className={styles.addExerciseTarget} aria-label={benchmark ? "Add a benchmark exercise" : "Add an exercise target"} aria-haspopup="dialog" onClick={()=>setPickerOpen(true)}><Plus aria-hidden="true"/><span>{benchmark ? "Add benchmark" : "Add target"}</span></button></div>}
    </div>
    <nav className={styles.goalQuestionArrows} aria-label={`Highlight ${groupLabel.toLowerCase()}`} onPointerDown={event=>{event.preventDefault();event.stopPropagation();}} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}>
      <button type="button" aria-label="Highlight previous target" onClick={() => highlight(active-1)}><ProfileNavigationArrow direction="left"/></button>
      <button type="button" aria-label="Highlight next target" onClick={() => highlight(active+1)}><ProfileNavigationArrow direction="right"/></button>
    </nav>
    {nutritionInfo && createPortal(<dialog className={styles.directionLimitDialog} aria-labelledby="nutrient-info-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setNutritionInfo(null)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}><h2 id="nutrient-info-title">{nutritionInfo.label} estimate</h2><p>{({targetCalories:"Estimated maintenance uses the Mifflin–St Jeor resting-energy equation from your weight, height, age and profile gender, multiplied by 1.4 for assumed low everyday activity. The starting intake adds a limited goal adjustment: up to 250 cal/day for gain or up to 500 cal/day less for loss. The loader shows your editable intake and its difference from maintenance.",targetProtein:"Starting protein estimate: current weight in kilograms × 1.6 grams per day. This is an approximate training target, not a measured individual requirement.",targetFat:"Starting fat estimate: daily calorie intake × 30%, divided by 9 calories per gram of fat.",targetCarbs:"Starting carbohydrate estimate: daily calories minus calories allocated to estimated protein (4 calories per gram) and fat (9 calories per gram), then divide the remaining calories by 4 calories per gram of carbohydrate.",targetFiber:"Starting fiber estimate: 14 grams per 1,000 daily calories, rounded to a whole gram.",waterGoal:"Water starts at 64 US fluid ounces of beverages per day as an editable app default. It is not a personalized hydration calculation and does not include all water in food. Activity, heat and individual needs vary."} as Record<string,string>)[nutritionInfo.key]}</p><NutritionCalculation field={nutritionInfo.key} weightLb={nutritionWeightLb} intake={goals.targetCalories || ""} suggestions={nutritionSuggestions} calculation={nutritionCalculation}/><p>Starting estimates are rounded and kept within the loader’s limits. You can adjust every value; saved manual choices may differ from these starting calculations.</p><button type="button" autoFocus onClick={()=>setNutritionInfo(null)}>Got it</button></dialog>,document.body)}
    {historyTarget && createPortal(<dialog className={styles.exerciseTargetDialog} aria-labelledby="benchmark-history-title" ref={node=>{if(node&&!node.open)node.showModal();}} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()} onCancel={event=>{event.preventDefault();event.stopPropagation();setHistoryTarget(null);setEditingBenchmark(null);}}><header><h2 id="benchmark-history-title">{historyTarget.label} · {benchmark ? "Recent stats" : "Benchmark history"}</h2><button type="button" aria-label="Close benchmark history" onClick={event=>{event.preventDefault();event.stopPropagation();setHistoryTarget(null);setEditingBenchmark(null);}}><X aria-hidden="true"/></button></header>{(()=>{const id=historyTarget.addedId || ({benchTarget:"bench-press",squatTarget:"squat",deadliftTarget:"deadlift"} as Record<string,string>)[historyTarget.key];const all=(benchmark ? benchmarkHistory : adjustedHistory)?.[id] || [];const rows=[...all].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);return editingBenchmark ? <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();event.stopPropagation();const weight=Number(benchmarkWeight),reps=Number(benchmarkReps);if(!benchmarkWeight.trim()||!benchmarkReps.trim()||!Number.isFinite(weight)||weight<0||weight>1500||!Number.isInteger(reps)||reps<1||reps>100){setBenchmarkError("Enter a weight from 0–1,500 lb and 1–100 reps.");return;}try{onBenchmarkEdit?.(editingBenchmark.exerciseId,editingBenchmark.row,{weight,reps});setEditingBenchmark(null);setBenchmarkError("");}catch(error){setBenchmarkError(error instanceof Error?error.message:"Benchmark could not be saved.");}}}><p className="text-sm text-slate-300">Edit benchmark · {new Date(editingBenchmark.row.date).toLocaleDateString()}</p><label className="block text-sm">Weight (lb)<input type="number" min="0" max="1500" step="0.1" value={benchmarkWeight} onChange={event=>setBenchmarkWeight(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/20 bg-slate-900 p-2"/></label><label className="block text-sm">Reps<input type="number" min="1" max="100" value={benchmarkReps} onChange={event=>setBenchmarkReps(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/20 bg-slate-900 p-2"/></label><small className="block text-slate-400">Updates this benchmark only. Your completed workout stays unchanged.</small>{benchmarkError&&<p role="alert" className="text-sm text-rose-300">{benchmarkError}</p>}<div className="flex gap-5"><button type="submit" className="min-h-11 font-bold text-amber-200">Save benchmark</button><button type="button" onClick={()=>{setEditingBenchmark(null);setBenchmarkError("");}}>Back</button></div></form> : rows.length ? <><ol className="space-y-4">{rows.map((row)=><li key={row.sessionId}><button type="button" disabled={!onBenchmarkEdit} className="w-full text-left" aria-label={`Edit ${historyTarget.label} benchmark from ${new Date(row.date).toLocaleDateString()}`} onClick={()=>{setEditingBenchmark({exerciseId:id,row});setBenchmarkWeight(String(Number(row.weight.toFixed(1))));setBenchmarkReps(String(row.reps));setBenchmarkError("");}}><strong>{Number(row.weight.toFixed(1))} lb × {row.reps} reps</strong><span className="ml-3 text-sm text-slate-300">{new Date(row.date).toLocaleDateString()}</span>{row.sessionId===all[0]?.sessionId&&<small className="block text-amber-200">Current benchmark</small>}{onBenchmarkEdit&&<small className="block text-slate-400">Edit benchmark →</small>}</button></li>)}</ol>{all.length>3&&<a href="/dashboard/stats" className="mt-5 inline-block font-bold text-amber-200 underline">See full stats →</a>}</>:<p>{benchmark ? "No completed lifts recorded." : "No record"}</p>;})()}</dialog>,document.body)}
    {pickerOpen && <GoalTargetPicker benchmark={benchmark} selected={added.map(item=>item.id)} onClose={()=>{setPickerOpen(false);addButton.current?.focus();}} onChoose={id=>{
      if(!added.some(item=>item.id===id))onAdditionalChange?.([...added,{id,value:"0"}]);
      setPickerOpen(false);setActive(targets.length);
      requestAnimationFrame(()=>{const node=rail.current,card=node?.children[targets.length] as HTMLElement|undefined;if(node&&card)node.scrollTo({left:card.offsetLeft-(node.clientWidth-card.offsetWidth)/2,behavior:"smooth"});});
    }}/>}
  </section>;
}
