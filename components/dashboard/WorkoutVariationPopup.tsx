"use client";
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ChevronDown,ChevronLeft,ChevronRight,Plus,Trash2,X} from 'lucide-react';
import type {SharedProgram} from '@/lib/programs/types';
import type {SessionExerciseEdits,SessionExerciseEdit} from '@/lib/programs/sessionExercises';
import type {ExerciseReference} from '@/lib/programs/exerciseReferences';
import type {ProgramExerciseChoice} from '@/lib/programs/exerciseChoices';
import {addWorkoutSlot,removeWorkoutSlot,canAddWorkoutSlot} from "@/lib/programs/workoutSlots";
import {applyWorkoutEditDelta} from '@/lib/programs/workoutEditScope';
import {workoutVariations} from '@/lib/programs/workoutVariations';
import {weekProgression} from '@/lib/programs/weekProgression';
import {isAthleticProgram,programCategory,programCategoryColor} from '@/lib/programs/programTaxonomy';
import SessionExerciseEditor from './SessionExerciseEditor';
import styles from './ProgramWorkoutReview.module.css';
export default function WorkoutVariationPopup({program,activityId,references,choices,edits,onChoice,onEdit,onClose,onProgramChange,embedded=false,headerAction}:{headerAction?:ReactNode;embedded?:boolean;onProgramChange?:(program:SharedProgram)=>void;program:SharedProgram;activityId:string;references:Record<string,ExerciseReference|null>;choices:Record<string,ProgramExerciseChoice>;edits:SessionExerciseEdits;onChoice?:(name:string,choice?:ProgramExerciseChoice)=>void;onEdit?:(id:string,edit:SessionExerciseEdit)=>void;onClose:()=>void}){
 const selected=program.activities.find(activity=>activity.id===activityId);
 const [week]=useState(selected?.week||1);
 const [pickerOpen,setPickerOpen]=useState(false);
 const picker=useRef<HTMLDivElement>(null);
 const pickerTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!pickerOpen)return;const close=(event:PointerEvent)=>{if(!picker.current?.contains(event.target as Node)&&!pickerTrigger.current?.contains(event.target as Node))setPickerOpen(false);};document.addEventListener("pointerdown",close,true);return()=>document.removeEventListener("pointerdown",close,true);},[pickerOpen]);
 const activities=program.activities.filter(activity=>activity.kind==='workout'&&activity.week===week).sort((a,b)=>a.day-b.day);
 const [index,setIndex]=useState(Math.max(0,activities.findIndex(activity=>activity.id===activityId)));
 const safeIndex=Math.min(index,activities.length-1);
 const activity=activities[safeIndex],letters=workoutVariations(program);
 if(!activity)return null;
 const letter=letters[activity.id],color=['#c084fc','#38bdf8','#fbbf24','#34d399','#fb7185','#fb923c'][(letter.charCodeAt(0)-65)%6];
 const updateLetter=(suffix:string,edit:SessionExerciseEdit)=>{
  const sourceId=activity.id+suffix;
  for(const item of program.activities.filter(item=>item.kind==='workout'&&letters[item.id]===letter)){
   const targetId=item.id+suffix;
   onEdit?.(targetId,targetId===sourceId?edit:applyWorkoutEditDelta(edits[sourceId],edit,edits[targetId]));
  }
 };
 const rpe=weekProgression(program,week).rpe??(/technique reset/i.test(program.title)?5:programCategory(program).domain==='Recovery'?4:programCategory(program).domain==='Cardio'?6:7);
 const content=<>{headerAction&&<div className={styles.programHeaderAction}>{headerAction}</div>}<p className={styles.workoutPopupProgram}>{program.title}</p><nav className={styles.workoutPopupNavigation} aria-label="Workout variations"><button type="button" className={styles.browseArrow} aria-label="Previous workout variation" disabled={safeIndex===0} onClick={()=>setIndex(Math.max(0,safeIndex-1))}><ChevronLeft/></button><div className={styles.workoutTitlePicker}><h2 aria-live="polite">Workout <b style={{color}}>{letter}</b><button ref={pickerTrigger} type="button" aria-label="Choose or manage workouts" aria-expanded={pickerOpen} onClick={()=>setPickerOpen(open=>!open)}><ChevronDown aria-hidden="true"/></button></h2>{pickerOpen&&<div className={styles.workoutLetterMenu} ref={picker} role="region" aria-label="Available workouts"><small>Weekly workouts</small>{activities.map((item,itemIndex)=><div className={styles.workoutLetterRow} key={item.id}><button type="button" aria-current={itemIndex===safeIndex?"true":undefined} onClick={()=>{setIndex(itemIndex);setPickerOpen(false);}}>Workout <b style={{color:['#c084fc','#38bdf8','#fbbf24','#34d399','#fb7185','#fb923c'][itemIndex%6]}}>{letters[item.id]}</b></button>{onProgramChange&&<button type="button" aria-label={`Remove Workout ${letters[item.id]}`} disabled={activities.length<=1} onClick={()=>{onProgramChange(removeWorkoutSlot(program,item.id));setIndex(Math.min(safeIndex,activities.length-2));}}><Trash2 aria-hidden="true"/></button>}</div>)}{onProgramChange&&<button type="button" className={styles.addWorkoutLetter} disabled={!canAddWorkoutSlot(program)} onClick={()=>{const updated=addWorkoutSlot(program,crypto.randomUUID());onProgramChange(updated);const added=updated.activities.filter(a=>a.week===week&&a.kind==='workout').sort((a,b)=>a.day-b.day);setIndex(added.findIndex(a=>!program.activities.some(original=>original.id===a.id)));setPickerOpen(false);}}><Plus aria-hidden="true"/>Add workout</button>}</div>}</div><button type="button" className={styles.browseArrow} aria-label="Next workout variation" disabled={safeIndex>=activities.length-1} onClick={()=>setIndex(Math.min(activities.length-1,safeIndex+1))}><ChevronRight/></button></nav><SessionExerciseEditor programId={program.id} recoveryAreas={program.recoveryAreas} scope={isAthleticProgram(program)?"Athletic":programCategory(program).domain==="Cardio"?"Cardio":programCategory(program).domain==="Recovery"?"Recovery":"Strength"} key={activity.id} exercises={activity.exercises||[]} edit={edits[activity.id]} warmupEdit={edits[`${activity.id}:warmup`]} cooldownEdit={edits[`${activity.id}:cooldown`]} references={references} choices={choices} onChoice={onChoice} onChange={onEdit?edit=>updateLetter("",edit):undefined} onPreparationChange={onEdit?(phase,edit)=>updateLetter(`:${phase}`,edit):undefined} workingRpe={rpe}/></>;
 if(embedded)return <section className={styles.embeddedWorkoutView} style={{'--review-color':programCategoryColor(program)} as React.CSSProperties} aria-label="Workout details">{content}</section>;
 return createPortal(<dialog className={`${styles.exerciseDialog} ${styles.workoutPopup}`} style={{'--review-color':programCategoryColor(program)} as React.CSSProperties} aria-label="Browse workout variations" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={onClose}><button type="button" className={styles.exerciseClose} aria-label="Close workout variations" onClick={onClose}><X/></button>{content}</dialog>,document.body);
}
