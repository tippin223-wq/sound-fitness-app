"use client";
import {useId,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Pencil,Save,X,ChevronLeft,ChevronRight} from "lucide-react";
import {goalCheckInOptions} from "@/lib/planning/goalCheckInDates";
import GoalPriorityAllocation from "./GoalPriorityAllocation";
import {normalizePriorityDistribution} from "@/lib/planning/goalPriorityDistribution";
import GoalWeeklyTimeSplit from "./GoalWeeklyTimeSplit";
import {weeklyTimeIssue,weeklyScheduleBudgetIssue} from "@/lib/planning/goalWeeklyTime";
import GoalIconPicker from "./GoalIconPicker";
import GoalIdentityIcon from "./GoalIdentityIcon";
import {goalIds,validateGoals,type GoalState,type GoalId} from "@/lib/planning/goals";
import {captureRecapEditor,saveGoalRecapEdits} from "@/lib/planning/goalRecapEdits";
import {goalDirectionLimits,sixMonthGoalEnd} from "@/lib/planning/goalDirectionLimits";
import {nutritionTargetLimits} from "@/lib/planning/nutritionTargetLimits";
import {strengthTargetRecords} from "@/lib/planning/strengthTargetLimits";
import {exerciseTargetCatalog} from "@/lib/planning/exerciseTargetCatalog";
import styles from "./GoalRecapQuickEdit.module.css";
const tabs=["Goal & timeline","Direction","Training priorities","Training schedule","Time per goal","Check-ins","Strength targets","Nutrition","Body target recap"];
const areas=["Neck","Shoulders","Back","Glutes","Chest","Arms","Forearms","Core","Thighs","Calves / shins"];
export default function GoalRecapQuickEdit({initial,goalId,section=0,onClose,onSaved,onUpdate}:{initial:GoalState;goalId?:string;section?:number;onClose:()=>void;onSaved:(goal:GoalState)=>void;onUpdate?: (goal:GoalState)=>void}){
 const [draft,setDraft]=useState(()=>structuredClone(initial)),[tab,setTab]=useState(section),[error,setError]=useState(""),[discard,setDiscard]=useState(false);
 const [editor]=useState(captureRecapEditor);
 const iconId=useId();
 const baseline=useRef(JSON.stringify(initial));
 const dialog=useRef<HTMLDialogElement>(null);
 const dirty=JSON.stringify(draft)!==baseline.current;
 const update=(key:keyof GoalState,value:unknown)=>{setDraft(current=>({...current,[key]:value,...(key in nutritionTargetLimits?{nutritionCustomTargets:[...new Set([...(current.nutritionCustomTargets||[]),key])]}:{}),...(["targetWeeklySessions","sessionMinutes"].includes(key)?{trainingScheduleSource:"custom" as const,weeklyTimePlan:{totalMinutes:String(Number(key==="targetWeeklySessions"?value:current.targetWeeklySessions)*Number(key==="sessionMinutes"?value:current.sessionMinutes)),strengthMinutes:current.weeklyTimePlan?.strengthMinutes||"0",goals:current.weeklyTimePlan?.goals||{}}}:{})}));setError("");};
 const updatePriorityAreas=(selected:string[])=>{setDraft(current=>({...current,priorityAreas:selected,wholeBodyPriority:false,priorityDistribution:normalizePriorityDistribution(selected,current.priorityDistribution)}));setError("");};
 const close=()=>{if(dirty)setDiscard(true);else onClose();};
 const limits=goalDirectionLimits(draft.goalStartDate,draft.goalDeadline);
 const number=(key:keyof GoalState,label:string,min:number,max:number,step=1)=><label key={key}>{label}<input type="number" value={String(draft[key]??"")} min={min} max={max} step={step} onChange={event=>update(key,event.target.value)}/></label>;
 function save(){try{
  const directions=draft.planDirections;
  const current=Number(draft.currentWeight), delta=(directions.includes("Build Muscle")?Number(draft.muscleGain)||0:0)-(directions.includes("Lose Fat")?Number(draft.fatLoss)||0:0);
  const next={...draft,primaryGoal:directions[0],secondaryGoal:directions[1]||"",...(current>0&&directions.some(item=>item==="Build Muscle"||item==="Lose Fat")?{goalWeight:String(Number((current+delta).toFixed(1)))}:{})} as GoalState;
  if(!next.goalTitle?.trim())throw new Error("Give your goal a name.");
  const issue=validateGoals(next);if(issue)throw new Error(issue);
  if(goalId){const result=saveGoalRecapEdits(goalId,next,editor);onSaved(result.goal);}
  else if(onUpdate){onUpdate(next);onSaved(next);}
  else throw new Error("This recap is read-only.");
 }catch(cause){setError(cause instanceof Error?cause.message:"Could not save these changes.");}}
 return createPortal(<dialog ref={node=>{dialog.current=node;if(node&&!node.open)node.showModal();}} className={styles.dialog} aria-label="Edit goal in recap" onCancel={event=>{event.preventDefault();close();}} onPointerDown={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}>
  <form inert={discard} onSubmit={event=>{event.preventDefault();save();}}>
   <header><h2><Pencil aria-hidden="true"/>Edit goal</h2><button type="button" aria-label="Close goal editor" onClick={close}><X/></button></header>
   <nav className={styles.tabs} aria-label="Goal fields">{tabs.map((title,index)=><button type="button" key={title} aria-current={tab===index?"page":undefined} onClick={()=>setTab(index)}>{title}</button>)}</nav>
   <section className={styles.fields} aria-label={tabs[tab]}><h3>{tabs[tab]}</h3>
    {tab===0&&<><div className={styles.iconField}><button type="button" popoverTarget={iconId} aria-label="Choose goal icon"><GoalIdentityIcon name={draft.goalIcon}/><Pencil aria-hidden="true"/></button><GoalIconPicker id={iconId} value={draft.goalIcon} onChange={value=>update("goalIcon",value)}/></div><label className={styles.wide}>Goal name<input value={draft.goalTitle||""} maxLength={120} onChange={event=>update("goalTitle",event.target.value)}/></label><label>Start date<input type="date" value={draft.goalStartDate||""} onChange={event=>update("goalStartDate",event.target.value)}/></label><label>Goal date<input type="date" min={draft.goalStartDate} max={sixMonthGoalEnd(draft.goalStartDate||"")} value={draft.goalDeadline||""} onChange={event=>update("goalDeadline",event.target.value)}/></label></>}
    {tab===1&&<><label>Primary direction<select value={draft.planDirections[0]||""} onChange={event=>{const value=event.target.value as GoalId;update("planDirections",[value,...draft.planDirections.slice(1).filter(item=>item!==value)]);}}>{goalIds.map(direction=><option key={direction}>{direction}</option>)}</select></label><label>Secondary direction<select value={draft.planDirections[1]||""} onChange={event=>update("planDirections",[draft.planDirections[0],...(event.target.value?[event.target.value as GoalId]:[])])}><option value="">None</option>{goalIds.filter(direction=>direction!==draft.planDirections[0]).map(direction=><option key={direction}>{direction}</option>)}</select></label>{draft.planDirections.includes("Build Muscle")&&number("muscleGain","Muscle to gain (lb)",0,limits.muscleGain,.5)}{draft.planDirections.includes("Lose Fat")&&number("fatLoss","Fat to lose (lb)",0,limits.fatLoss,.5)}<label className={styles.wide}>Direction notes<textarea value={draft.planDirectionNotes||""} onChange={event=>update("planDirectionNotes",event.target.value)}/></label></>}
    {tab===2&&<><label className={styles.check}><input type="checkbox" checked={Boolean(draft.wholeBodyPriority)} onChange={event=>setDraft(current=>({...current,wholeBodyPriority:event.target.checked,...(event.target.checked?{priorityAreas:[],priorityDistribution:{wholeBody:100,areas:{}}}:{})}))}/>Train my whole body evenly</label><div className={styles.areas}>{areas.map(area=><label className={styles.check} key={area}><input type="checkbox" checked={draft.priorityAreas?.includes(area)||false} onChange={()=>updatePriorityAreas(draft.priorityAreas?.includes(area)?draft.priorityAreas.filter(item=>item!==area):[...(draft.priorityAreas||[]),area])}/>{area}</label>)}</div>{(draft.priorityAreas?.length||draft.wholeBodyPriority)&&<div className={`${styles.wide} ${styles.priorityShares}`}><GoalPriorityAllocation areas={draft.priorityAreas||[]} value={draft.priorityDistribution} onRemove={area=>updatePriorityAreas((draft.priorityAreas||[]).filter(item=>item!==area))} onChange={value=>update("priorityDistribution",value)}/></div>}</>}
    {tab===3&&<>{number("targetWeeklySessions","Sessions per week",1,7)}{number("sessionMinutes","Minutes per session",5,150,5)}{number("targetWeeklySets","Working sets per week",1,500)}<div className={styles.wide}><GoalWeeklyTimeSplit directions={draft.planDirections} totalMinutes={Number(draft.targetWeeklySessions)*Number(draft.sessionMinutes)} recommendationOnly/></div></>}
    {tab===4&&<div className={styles.wide}><GoalWeeklyTimeSplit directions={draft.planDirections} value={draft.weeklyTimePlan} totalMinutes={Number(draft.targetWeeklySessions)*Number(draft.sessionMinutes)} onChange={plan=>update("weeklyTimePlan",plan)}/></div>}
    {tab===5&&<label className={styles.wide}>Check-in frequency<select value={draft.goalCheckInFrequency||""} onChange={event=>update("goalCheckInFrequency",event.target.value)}><option value="">Choose frequency</option>{goalCheckInOptions(draft.goalStartDate||"",draft.goalDeadline).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
    {tab===6&&<>{([['benchTarget','Bench press'],['squatTarget','Squat'],['deadliftTarget','Deadlift']] as const).map(([key,label])=><div key={key} className={styles.lift}>{number(key,`${label} (lb)`,0,strengthTargetRecords[key].max,.5)}{number(`${key}Reps`,"Target reps",1,30)}</div>)}{(draft.additionalTargets||[]).map((target,index)=>{const definition=exerciseTargetCatalog.find(item=>item.id===target.id);return definition?<label key={target.id}>{definition.label} ({definition.unit})<input type="number" min={0} max={definition.max} step={definition.step} value={target.value} onChange={event=>update("additionalTargets",draft.additionalTargets!.map((item,i)=>i===index?{...item,value:event.target.value}:item))}/></label>:null;})}</>}
    {tab===7&&<>{([['targetCalories','Calories (cal/day)'],['targetProtein','Protein (g/day)'],['targetCarbs','Carbs (g/day)'],['targetFat','Fat (g/day)'],['targetFiber','Fiber (g/day)'],['waterGoal','Water (oz/day)']] as const).map(([key,label])=>number(key,label,key==='targetCalories'||key==='targetProtein'||key==='waterGoal'?1:0,nutritionTargetLimits[key]))}</>}
    {tab===8&&<><p className={styles.wide}>Current weight: {draft.currentWeight||"Not set"} lb</p>{draft.planDirections.some(direction=>direction==="Build Muscle"||direction==="Lose Fat")?<div className={styles.wide}><strong>Goal weight: {Number((Number(draft.currentWeight)+(draft.planDirections.includes("Build Muscle")?Number(draft.muscleGain)||0:0)-(draft.planDirections.includes("Lose Fat")?Number(draft.fatLoss)||0:0)).toFixed(1))} lb</strong><p>Adjust muscle gain or fat loss in Direction to change this target.</p></div>:number("goalWeight","Goal weight (lb)",1,1500,.5)}</>}
   </section>
   {weeklyScheduleBudgetIssue(draft)&&<p className={styles.error}>{weeklyScheduleBudgetIssue(draft)}</p>}
   {error&&<p className={styles.error} role="alert">{error}</p>}
   <footer><button type="button" onClick={close}>Cancel</button><span className={styles.pager}><button type="button" aria-label="Previous edit section" disabled={tab===0} onClick={()=>setTab(value=>value-1)}><ChevronLeft/></button>{tab+1} / {tabs.length}<button type="button" aria-label="Next edit section" disabled={tab===tabs.length-1} onClick={()=>setTab(value=>value+1)}><ChevronRight/></button></span><button type="submit" className={styles.save} disabled={!dirty||Boolean(draft.weeklyTimePlan&&(weeklyTimeIssue(draft.weeklyTimePlan,draft.planDirections)||weeklyScheduleBudgetIssue(draft)))}><Save/>{goalId?"Save changes":"Apply changes"}</button></footer>
   {!goalId&&<small className={styles.draftNote}>Applies to your unfinished goal. Save the goal when you’re ready to publish it.</small>}
  </form>
  {discard&&<section className={styles.discard} role="alertdialog" aria-modal="true" aria-label="Discard unsaved recap edits?"><h3>Discard unsaved edits?</h3><p>Your saved goal will stay unchanged.</p><button type="button" autoFocus onClick={()=>setDiscard(false)}>Keep editing</button><button type="button" onClick={onClose}>Discard edits</button></section>}
 </dialog>,document.body);
}
