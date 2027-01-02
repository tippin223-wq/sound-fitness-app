"use client";
import {useProfile} from "@/components/profile/ProfileProvider";
import {goalCalorieSuggestion} from "@/lib/planning/goalCalorieSuggestion";
import {profileAge,type RecommendationProfile} from "@/lib/planning/recommendation";
import PlanCalendar from "./PlanCalendar";
import NutritionDirectionDial from "./NutritionDirectionDial";
import NutritionProgramDifficulty from "./NutritionProgramDifficulty";
import {calorieText,proteinText} from "@/lib/nutrition/mealNutrition";
import {weeklyProteinComparison,nutritionMenuTotals,nutritionMenuCalories,coreNutritionTitle} from "@/lib/nutrition/nutritionProgramDirection";
import {withNutritionMealPlans} from "@/lib/programs/nutritionMealPlans";
import type {NutritionDayTargets} from "./NutritionDayInfo";
import MealScheduleTimeline from "./MealScheduleTimeline";
import NutritionProgramReview from "./NutritionProgramReview";
import ProgramPhaseEditor from "./ProgramPhaseEditor";
import ProgramLocationBadge from "./ProgramLocationBadge";
import {createPortal} from "react-dom";
import {useEffect,useState,useRef,useLayoutEffect,useId,type ReactNode} from "react";
import {HeartPulse,Star,Info,X,Plus,Trash2,RotateCcw,CalendarDays,Dumbbell,TrendingUp,ChevronLeft,ChevronRight,ChevronDown,Pencil,Check,Repeat2,Layers,UtensilsCrossed,Droplets,ClipboardList} from "lucide-react";
import {addMuscleBuildingE,canAddMuscleBuildingE} from "@/lib/programs/muscleBuildingFifth";
import {suggestedCycleLength,addProgramWeek,removeProgramWeek,addIndividualTrainingDay} from "@/lib/programs/workoutSlots";
import WorkoutVariationPopup from "./WorkoutVariationPopup";
import ProgramAssessment from "./ProgramAssessment";
import SessionExerciseEditor from "./SessionExerciseEditor";
import type {SessionExerciseEdits,SessionExerciseEdit} from "@/lib/programs/sessionExercises";
import {type ProgramExerciseChoice} from "./ProgramExerciseReference";
import type {ExerciseReference} from "@/lib/programs/exerciseReferences";
import {sessionWorkload} from "@/lib/programs/sessionDuration";
import {programIntensityTimeline} from "@/lib/programs/programAssessment";
import {programPhoto} from "@/lib/programs/programPresentation";
import {workoutVariations} from "@/lib/programs/workoutVariations";
import {phaseColor} from "@/lib/programs/phaseColor";
import {weekProgression} from "@/lib/programs/weekProgression";
import {isAthleticProgram,programCategory,programCategoryColor,programSplitMetadata} from "@/lib/programs/programTaxonomy";
import {supabase} from "@/lib/supabaseClient";
import type {SharedProgram} from "@/lib/programs/types";
import styles from "./ProgramWorkoutReview.module.css";
function ProgramCareAreas({areas}:{areas:string[]}){
 const rail=useRef<HTMLDivElement>(null);
 const [edges,setEdges]=useState({overflow:false,start:true,end:true});
 useLayoutEffect(()=>{
  const list=rail.current;
  if(!list)return;
  const measure=()=>{
   const width=list.parentElement!.clientWidth;
   const overflow=list.firstElementChild!.scrollWidth>width+1;
   setEdges({overflow,start:list.scrollLeft<=1,end:list.scrollLeft+list.clientWidth>=list.scrollWidth-1});
  };
  const observer=new ResizeObserver(measure);
  observer.observe(list.parentElement!);
  observer.observe(list);
  observer.observe(list.firstElementChild!);
  list.addEventListener("scroll",measure);
  measure();
  return ()=>{observer.disconnect();list.removeEventListener("scroll",measure);};
 },[]);
 const move=(direction:number)=>{
  const list=rail.current;
  if(list)list.scrollBy({left:direction*list.clientWidth*.8,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 };
 return <div className={styles.careAreas} role="group" aria-label="Care areas">
  {edges.overflow&&<button type="button" aria-label="Previous care areas" disabled={edges.start} onClick={()=>move(-1)}><ChevronLeft/></button>}
  <div ref={rail}><span><HeartPulse aria-hidden="true"/><strong>{areas.length===1?"Care area":"Care areas"}</strong> {areas.join(" · ")}</span></div>
  {edges.overflow&&<button type="button" aria-label="Next care areas" disabled={edges.end} onClick={()=>move(1)}><ChevronRight/></button>}
 </div>;
}

export default function ProgramWorkoutReview({initialProgram,programId,version,planStartDate,nutritionTargets,onLoad,onBack,exerciseChoices={},onExerciseChoice,sessionExercises={},onSessionExercises,onProceed,proceedDisabled=false,onProgramChange,onResetProgram,hasProgramChanges=false,onRename,onWorkoutOpen,headerAction}:{nutritionTargets?:NutritionDayTargets;dailyCalories?:number;planStartDate?:string;headerAction?:ReactNode;onWorkoutOpen?:(id:string,references:Record<string,ExerciseReference|null>)=>void;onRename?:(name:string)=>void;onResetProgram?:()=>void;hasProgramChanges?:boolean;onProgramChange?:(program:SharedProgram)=>void;onProceed?:()=>void;proceedDisabled?:boolean;sessionExercises?:SessionExerciseEdits;onSessionExercises?:(id:string,edit:SessionExerciseEdit)=>void;exerciseChoices?:Record<string,ProgramExerciseChoice>;onExerciseChoice?:(name:string,choice?:ProgramExerciseChoice)=>void;onBack?:()=>void;initialProgram:SharedProgram|null;programId:string;version:number;onLoad:(program:SharedProgram)=>void}){
 const {profile}=useProfile();
 const profileMetric=(profile.appPersonalization as {preferredUnitSystem?:string}|undefined)?.preferredUnitSystem==='kg';
 const weight=Number(profile.currentWeight||profile.weight),height=Number(profile.height),weightLb=weight>0?weight*(profileMetric?2.2046226218:1):null;
 const maintenance=goalCalorieSuggestion({weightLb,goalWeightLb:weightLb,heightCm:height>0?height*(profileMetric?1:2.54):null,age:profileAge(profile as RecommendationProfile),gender:String(profile.gender||''),days:1,directions:['Maintain']})?.maintenance??null;
 const reviewElement=useRef<HTMLDivElement>(null);

 const [phaseEditorWeek,setPhaseEditorWeek]=useState<number|null>(null);
 const [insertAfter,setInsertAfter]=useState<number|null>(null);
 const [cycleLength,setCycleLength]=useState(4);
 const [firstDay,setFirstDay]=useState(1);
 const [addDayOpen,setAddDayOpen]=useState(false);
 const [references,setReferences]=useState<Record<string,ExerciseReference|null>>({});
 const [renameOpen,setRenameOpen]=useState(false),[renameValue,setRenameValue]=useState('');
 const nameSuggestionsId=useId(),nameSuggestions=useRef<HTMLDivElement>(null),cancelRename=useRef(false);
 const [nameMenuPosition,setNameMenuPosition]=useState({left:12,top:12,width:280,maxHeight:240});
 const [resetOpen,setResetOpen]=useState(false);
 const [weekMenuOpen,setWeekMenuOpen]=useState(false);
 const weekMenu=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!weekMenuOpen)return;const close=(event:PointerEvent)=>{if(!weekMenu.current?.contains(event.target as Node))setWeekMenuOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setWeekMenuOpen(false);};document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",escape);};},[weekMenuOpen]);
 const [progressOpen,setProgressOpen]=useState(false);
 const [workoutPopupId,setWorkoutPopupId]=useState<string|null>(null);
 const [summaryOpen,setSummaryOpen]=useState(false);
 const [summaryHeight,setSummaryHeight]=useState(0);
 const summaryPopup=useRef<HTMLDivElement>(null),summaryTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setSummaryOpen(false);},[programId]);
 useLayoutEffect(()=>{const popup=summaryPopup.current;if(!summaryOpen||!popup){setSummaryHeight(0);return;}const measure=()=>setSummaryHeight(popup.getBoundingClientRect().height);measure();const observer=new ResizeObserver(measure);observer.observe(popup);return()=>observer.disconnect();},[summaryOpen]);
 useEffect(()=>{if(!summaryOpen)return;const close=(event:PointerEvent)=>{const target=event.target as Node;if(!summaryPopup.current?.contains(target)&&!summaryTrigger.current?.contains(target))setSummaryOpen(false);};let scrollTimer:ReturnType<typeof setTimeout>|undefined;const scroll=(event:Event)=>{clearTimeout(scrollTimer);if(event.target instanceof Node&&summaryPopup.current?.contains(event.target))return;scrollTimer=setTimeout(()=>setSummaryOpen(false),550);};const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setSummaryOpen(false);summaryTrigger.current?.focus();}};document.addEventListener("scroll",scroll,true);document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",escape,true);return()=>{clearTimeout(scrollTimer);document.removeEventListener("scroll",scroll,true);document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",escape,true);};},[summaryOpen]);
 const progressPopup=useRef<HTMLElement>(null),progressTrigger=useRef<HTMLButtonElement>(null);
 const [dayIndex,setDayIndex]=useState(0);
 const [week,setWeek]=useState(1);
 const dayRail=useRef<HTMLDivElement>(null);
 const scrollTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const requestedDay=useRef<number|null>(null);
 const weekTransition=useRef<Animation|null>(null);
 useEffect(()=>()=>{if(scrollTimer.current)clearTimeout(scrollTimer.current);weekTransition.current?.cancel();},[]);
 useEffect(()=>{requestedDay.current=null;if(scrollTimer.current)clearTimeout(scrollTimer.current);setDayIndex(0);setWeek(1);},[programId]);
 useLayoutEffect(()=>{dayRail.current?.scrollTo({left:0,behavior:"instant"});},[programId]);
 const chooseWeek=(value:number)=>{setProgressOpen(false);setWeek(value);const activities=program?.activities || [];const workouts=activities.filter(activity=>activity.kind==="workout");const scheduled=workouts.length?workouts:activities.filter(activity=>["meal","hydration","lesson","review"].includes(activity.kind));const trainingDays=[...new Set(scheduled.map(activity=>(activity.week-1)*7+activity.day))].sort((a,b)=>a-b);const found=trainingDays.findIndex(day=>Math.floor((day-1)/7)+1===value);if(found<0)return;if(scrollTimer.current)clearTimeout(scrollTimer.current);const direction=found> (requestedDay.current??dayIndex)?1:-1;requestedDay.current=found;setDayIndex(found);const rail=dayRail.current;if(rail){weekTransition.current?.cancel();rail.scrollTo({left:found*rail.clientWidth,behavior:"instant"});const page=rail.children[found] as HTMLElement|undefined;if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&page?.animate)weekTransition.current=page.animate([{opacity:.55,transform:`translateX(${direction*18}px)`},{opacity:1,transform:"translateX(0)"}],{duration:240,easing:"cubic-bezier(.22,.68,.22,1)"});}};
 useEffect(()=>{if(!progressOpen)return;const close=(event:PointerEvent)=>{const target=event.target as Node;if(!progressPopup.current?.contains(target)&&!progressTrigger.current?.contains(target))setProgressOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setProgressOpen(false);progressTrigger.current?.focus();}};document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",escape,true);return()=>{document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",escape,true);};},[progressOpen]);
 const [resolvedProgram,setProgram]=useState(initialProgram?.id===programId?initialProgram:null),[message,setMessage]=useState("");
 const program=initialProgram?.id===programId?initialProgram:resolvedProgram;
 useLayoutEffect(()=>{const el=reviewElement.current;if(!el||!program||programCategory(program).domain!=='Nutrition')return;const measure=()=>{const top=el.getBoundingClientRect().top,bottom=(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||window.innerHeight);el.style.setProperty('--nutrition-review-height',`${Math.max(220,Math.floor(bottom-top-10))}px`);};measure();const observer=new ResizeObserver(measure);if(el.parentElement)observer.observe(el.parentElement);window.addEventListener('resize',measure);window.visualViewport?.addEventListener('resize',measure);return()=>{observer.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure);el.style.removeProperty('--nutrition-review-height');};},[program?.id]);
 useEffect(()=>{if(program?.id===programId)return;if(!programId){setMessage("Choose a program in step 1 to review its workouts.");return;}let active=true;setMessage("Loading program workouts…");void(async()=>{try{const {data}=await supabase.from("fitness_program_versions").select("definition").eq("program_id",programId).eq("version",version).maybeSingle();let definition=data?.definition as SharedProgram|undefined;if(!definition){const response=await fetch(`/api/program-catalog?id=${encodeURIComponent(programId)}&version=${version}`);if(response.ok)definition=(await response.json()).definition;}if(!active)return;if(!definition){setMessage("Program workouts could not be loaded. Go back and select it again.");return;}const complete=withNutritionMealPlans(definition);setProgram(complete);onLoad(complete);setMessage("");}catch{if(active)setMessage("Program workouts could not be loaded. Please try again.");}})();return()=>{active=false;};},[programId,version]);
 useEffect(()=>{if(!program)return;let active=true;setReferences({});const names=[...new Set([...program.activities.flatMap(activity=>(activity.exercises || []).map(exercise=>exercise.name)),...Object.values(sessionExercises).flatMap(edit=>edit.added.map(exercise=>exercise.name))])];void fetch("/api/program-exercises",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({names})}).then(async response=>{if(!response.ok)throw new Error("Exercise references unavailable");return response.json();}).then(result=>{if(active)setReferences(result.references);}).catch(()=>{});return()=>{active=false;};},[program?.id,program?.version,JSON.stringify(Object.values(sessionExercises).flatMap(edit=>edit.added.map(exercise=>exercise.name)))]);
 if(!program)return <p role="status">{message}</p>;
 const isNutrition=programCategory(program).domain==="Nutrition";
 const displayTitle=isNutrition?coreNutritionTitle(program.title).trim():program.title;
 const navigationPhase=(week:number)=>program.trainingPhases?.find(phase=>week>=phase.startWeek&&week<=phase.endWeek)?.name;
 const navigationColor=(week:number)=>isNutrition&&!navigationPhase(week)?programCategoryColor(program):phaseColor(navigationPhase(week)||weekProgression(program,week).phase);
 const workouts=program.activities.filter(activity=>activity.kind==="workout").sort((a,b)=>a.week-b.week||a.day-b.day);
 const scheduled=workouts.length?workouts:program.activities.filter(activity=>["meal","hydration","lesson","review"].includes(activity.kind));
 const totalDays=program.weeks*7;
 const days=[...new Set(scheduled.map(activity=>(activity.week-1)*7+activity.day))].sort((a,b)=>a-b);
 const splitMetadata=programSplitMetadata(program);
 const photo=programPhoto(program);
 const progression=weekProgression(program,week);
 const variations=workoutVariations(program);
 const weeklyIntensity=programIntensityTimeline(program);
 const weeklyTotals=Array.from({length:program.weeks},(_,index)=>{
  const activities=program.activities.filter(activity=>activity.week===index+1);
  if(isNutrition){const totals=nutritionMenuTotals(program,undefined,index+1);return {text:calorieText(totals.calories),protein:proteinText(totals.protein),comparison:weeklyProteinComparison(totals.protein,nutritionTargets?.targetProtein),description:'Sum of the scheduled meal ingredient portions for this week.'};}
  const loads=activities.filter(activity=>activity.kind==='workout').map(activity=>sessionWorkload(activity,sessionExercises,program)).filter((load):load is NonNullable<typeof load>=>load!==null);
  if(programCategory(program).domain==='Strength')return {text:`${loads.reduce((sum,load)=>sum+load.sets,0).toLocaleString()} sets`,description:'Total main-workout sets planned this week, including your exercise edits. Warm-up and cool-down sets are excluded.'};
  return {text:`≈ ${Math.round(loads.reduce((sum,load)=>sum+load.seconds,0)/60).toLocaleString()} min`,description:programCategory(program).domain==='Recovery'?'Estimated recovery time this week, including rests and transitions.':'Estimated total training time this week, including warm-ups, cool-downs, rests and transitions. Includes your exercise edits.'};
 });
 const activeWeekTotal=weeklyTotals[week-1];
 const phaseCount=programCategory(program).domain==="Nutrition"?(program.trainingPhases?.length||0):program.trainingPhases?.length||Array.from({length:program.weeks},(_,index)=>weekProgression(program,index+1).phase).filter((phase,index,phases)=>index===0||phase!==phases[index-1]).length;
 const goDay=(direction:number)=>{const next=Math.max(0,Math.min(days.length-1,(requestedDay.current ?? dayIndex)+direction));if(scrollTimer.current)clearTimeout(scrollTimer.current);requestedDay.current=next;setDayIndex(next);setWeek(Math.floor(((days[next] || 1)-1)/7)+1);const el=dayRail.current;if(el)el.scrollTo({left:next*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
 const addDay=(day:number)=>{if(!onProgramChange)return;const source=workouts.find(a=>(a.week-1)*7+a.day===days[dayIndex])||workouts.find(a=>a.week===week);const id=crypto.randomUUID(),next=addIndividualTrainingDay(program,week,day,id,source?.id);if(next===program)return;const added=next.activities.find(a=>a.id===`user-workout-day-${id}`)!;if(source)for(const suffix of ['',':warmup',':cooldown']){const edit=sessionExercises[source.id+suffix];if(edit)onSessionExercises?.(added.id+suffix,structuredClone(edit));}onProgramChange(next);setAddDayOpen(false);const nextDays=[...new Set(next.activities.filter(a=>isNutrition?['meal','hydration','lesson','review'].includes(a.kind):a.kind==='workout').map(a=>(a.week-1)*7+a.day))].sort((a,b)=>a-b),index=nextDays.indexOf((week-1)*7+day);requestedDay.current=index;setDayIndex(index);requestAnimationFrame(()=>{const rail=dayRail.current;if(rail)rail.scrollTo({left:index*rail.clientWidth,behavior:'instant'});});};
 const openWeekOptions=(after:number)=>{
  setWeekMenuOpen(false);
  setFirstDay(1);
  setCycleLength(suggestedCycleLength(program,after));
  setInsertAfter(after);
 };
 const addWeek=(sourceWeek:number|null,afterWeek:number)=>{
  if(!onProgramChange)return;
  const id=crypto.randomUUID();
  const next=addProgramWeek(program,sourceWeek,id,afterWeek,firstDay);
  if(next===program)return;
  setInsertAfter(null);
  const inserted=afterWeek+1;
  program.activities.filter(a=>a.week===sourceWeek).forEach((activity,index)=>{
   for(const suffix of ['',':warmup',':cooldown']){
    const edit=sessionExercises[activity.id+suffix];
    if(edit)onSessionExercises?.(`user-workout-week-${id}-${index}${suffix}`,structuredClone(edit));
   }
  });
  onProgramChange(next);setWeekMenuOpen(false);setWeek(inserted);const days=[...new Set(next.activities.filter(a=>isNutrition?['meal','hydration','lesson','review'].includes(a.kind):a.kind==='workout').map(a=>(a.week-1)*7+a.day))].sort((a,b)=>a-b),index=days.findIndex(day=>Math.floor((day-1)/7)+1===inserted);if(index>=0){requestedDay.current=index;setDayIndex(index);requestAnimationFrame(()=>{const rail=dayRail.current;if(rail)rail.scrollTo({left:index*rail.clientWidth,behavior:'instant'});});}};
 const weekRpe=(index:number)=><span className={styles.weekRpe} aria-label={weeklyIntensity[index]?.rpe!==null?`Planned RPE ${weeklyIntensity[index]?.rpe}/10`:'RPE not specified'} style={{'--week-rpe-color':(weeklyIntensity[index]?.rpe||0)>=8?'#fb7185':(weeklyIntensity[index]?.rpe||0)>=6?'#fbbf24':'#7dd3fc'} as import('react').CSSProperties}><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11"/><circle cx="14" cy="14" r="11" pathLength="100" strokeDasharray={`${(weeklyIntensity[index]?.rpe||0)*10} 100`}/></svg><b>{weeklyIntensity[index]?.rpe??'–'}</b><small className={styles.weekRpeLabel}>RPE</small></span>;
 const trainingNavigation=(programDay:number,currentWeek:number,index:number)=>{
  const step=(direction:number)=>{setWeekMenuOpen(false);goDay(direction);};
  return <nav className={styles.dayNavigation} aria-label="Training days">
    <button type="button" className={styles.browseArrow} aria-label="Previous training day" disabled={index===0} onClick={()=>step(-1)}>
    <ChevronLeft aria-hidden="true"/>
    </button>
    <button className={styles.rpeTrigger} ref={progressTrigger} type="button" aria-label={`Week ${week} progression information`} aria-expanded={progressOpen} onClick={()=>{setWeekMenuOpen(false);setProgressOpen(open=>!open);}} aria-description={`Planned RPE ${weeklyIntensity[week-1]?.rpe??"unspecified"}`}>
     {weekRpe(week-1)}
    </button>
    <span className={styles.daySummary} aria-live="polite">{days.length?<>{!isNutrition&&<span className={styles.trainingDay} title={`Training day ${index+1} of ${days.length}`}>Training day <b>{index+1}/{days.length}</b>
    </span>}<span title={`Program day ${programDay} of ${totalDays}`}>Program day <b>{programDay}/{totalDays}</b>
    </span>{(!isNutrition||navigationPhase(currentWeek))&&<span className={styles.dayPhase} style={{'--phase-color':navigationColor(currentWeek)} as import('react').CSSProperties} title={weekProgression(program,currentWeek).phaseRange}>
    <small>Phase</small>
    <b>{navigationPhase(currentWeek)||weekProgression(program,currentWeek).phase}</b>{onProgramChange&&<button type="button" className={styles.editPhase} aria-label={`Edit ${weekProgression(program,currentWeek).phase} phase`} onClick={()=>setPhaseEditorWeek(currentWeek)}>
    <Pencil/>
    </button>}</span>}</>:"No scheduled days"}</span>
    {onProgramChange&&<button type="button" className={styles.addTrainingDay} aria-label={`Add training day to week ${week}`}
      disabled={workouts.filter(a=>a.week===week).length>=7}
      onClick={()=>{setWeekMenuOpen(false);setProgressOpen(false);setAddDayOpen(true);}}><Plus aria-hidden="true"/></button>}
    <button type="button" className={styles.browseArrow} aria-label="Next training day" disabled={index>=days.length-1} onClick={()=>step(1)}>
    <ChevronRight aria-hidden="true"/>
    </button>
    </nav>;
 };
 return <>
 {insertAfter!==null&&onProgramChange&&createPortal(
  <dialog className={`${styles.addTrainingDayDialog} ${styles.weekBuilder}`} aria-label="Add week"
   ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setInsertAfter(null)}>
   <button type="button" className={styles.exerciseClose} aria-label="Cancel adding week" onClick={()=>setInsertAfter(null)}><X/></button>
   <h3><Plus/>Add Week {insertAfter+1}</h3>
   <p>Insert after Week {insertAfter}. Later weeks move forward.</p>
   <div>
    <button type="button" onClick={()=>addWeek(insertAfter,insertAfter)}>Copy Week {insertAfter}<small>Repeat the previous week’s workouts</small></button>
    {insertAfter>1&&<section>
     <button type="button" onClick={()=>addWeek(insertAfter+1-cycleLength,insertAfter)}>Continue cycle<small>Use Week {insertAfter+1-cycleLength} as the template</small></button>
     <label>Repeat every<select aria-label="Cycle length" value={cycleLength} onChange={e=>setCycleLength(Number(e.target.value))}>
      {Array.from({length:insertAfter-1},(_,i)=><option key={i} value={i+2}>{i+2} weeks</option>)}
     </select></label>
    </section>}
    <section>
     <button type="button" onClick={()=>addWeek(null,insertAfter)}>Build my own week<small>Start with one empty workout</small></button>
     <label>First training day<select aria-label="First training day" value={firstDay} onChange={e=>setFirstDay(Number(e.target.value))}>
      {Array.from({length:7},(_,i)=><option key={i} value={i+1}>Day {i+1}</option>)}
     </select></label>
    </section>
   </div>
  </dialog>,document.body)}
 {phaseEditorWeek!==null&&onProgramChange&&<ProgramPhaseEditor program={program} week={phaseEditorWeek} onSave={onProgramChange} onClose={()=>setPhaseEditorWeek(null)}/>} {addDayOpen&&onProgramChange&&createPortal(<dialog className={styles.addTrainingDayDialog} aria-label="Add individual training day" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setAddDayOpen(false)}><button type="button" className={styles.exerciseClose} aria-label="Close add training day" onClick={()=>setAddDayOpen(false)}><X/></button><h3><Plus/>Add training day · Week {week}</h3>{canAddMuscleBuildingE(program)&&<button type="button" className={styles.addFifth} onClick={()=>{
 const expanded=addMuscleBuildingE(program);
 onProgramChange(expanded);setAddDayOpen(false);
 const index=expanded.activities.filter(a=>a.kind==="workout"&&a.week<=week).length-1;
 requestedDay.current=index;setDayIndex(index);
 requestAnimationFrame(()=>{const rail=dayRail.current;if(rail)rail.scrollTo({left:index*rail.clientWidth,behavior:"instant"});});
}}>Add Workout E every week<small>Core and glutes · 3 main exercises</small></button>}<p>Copy the current workout to an available day in this week.</p><div>{Array.from({length:7},(_,index)=><button type="button" key={index} disabled={workouts.some(a=>a.week===week&&a.day===index+1)} onClick={()=>addDay(index+1)}>Day {index+1}</button>)}</div></dialog>,document.body)}{resetOpen&&createPortal(<dialog className={styles.resetDialog} aria-label="Reset plan confirmation" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setResetOpen(false)}><RotateCcw aria-hidden="true"/><h2>Reset this plan to the original program?</h2><p>This will discard your changes to weeks, workouts and exercises. Your saved workouts and completed training history will stay unchanged.</p><div><button type="button" onClick={()=>setResetOpen(false)}>Keep editing</button><button type="button" onClick={()=>{onResetProgram?.();setResetOpen(false);setWeekMenuOpen(false);chooseWeek(1);}}>Reset plan</button></div></dialog>,document.body)}<div ref={reviewElement} data-nutrition={isNutrition||undefined} className={styles.review} style={{"--review-color":programCategoryColor(program)} as import("react").CSSProperties}><div className={styles.programBanner} data-expanded={summaryOpen} style={{"--summary-height":`${summaryHeight}px`} as import("react").CSSProperties}><img className={styles.headerPhoto} src={photo.src} alt={photo.alt}/><header className={styles.programHeader} data-expanded={summaryOpen}>{headerAction&&<div className={styles.programHeaderAction}>{headerAction}</div>}<div className={styles.titleRow}>{onBack && <button type="button" className={styles.backArrow} aria-label="Back to programs" onClick={onBack}><ChevronLeft aria-hidden="true"/></button>}<ProgramAssessment program={program} sessionExercises={sessionExercises} exerciseChoices={exerciseChoices}/>{program.id.startsWith('custom-')&&onRename?<div className={styles.inlineProgramName}><input aria-label="Program name" maxLength={120} value={renameOpen?renameValue:program.title} onFocus={()=>{setRenameValue(program.title);setRenameOpen(true);cancelRename.current=false;}} onChange={event=>setRenameValue(event.target.value)} onBlur={()=>{if(!cancelRename.current&&renameValue.trim()&&renameValue.trim()!==program.title)onRename(renameValue.trim());cancelRename.current=false;setRenameOpen(false);}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelRename.current=true;event.currentTarget.blur();}}}/><button type="button" popoverTarget={nameSuggestionsId} aria-label="Suggested program names" onClick={event=>{const rect=event.currentTarget.parentElement!.getBoundingClientRect(),width=Math.min(300,innerWidth-24);setNameMenuPosition({left:Math.max(12,Math.min(rect.left,innerWidth-width-12)),top:Math.min(rect.bottom+5,Math.max(12,innerHeight-220)),width,maxHeight:Math.min(210,innerHeight-24)});}}><ChevronDown/></button><div id={nameSuggestionsId} ref={nameSuggestions} popover="auto" className={styles.programNameSuggestions} style={nameMenuPosition}>{[`${programCategory(program).label} Plan`,'My Weekly Training','Stronger Every Week','Build My Foundation','My Fitness Routine','Train My Way'].map(name=><button key={name} type="button" onClick={()=>{onRename(name);setRenameValue(name);setRenameOpen(false);nameSuggestions.current?.hidePopover();}}>{name}</button>)}</div></div>:<h2>{displayTitle}</h2>}
   {isNutrition&&onProgramChange&&<div className={styles.goalPosition}><NutritionDirectionDial program={program} onChange={onProgramChange}/></div>}
   <div className={styles.planTools}>
   <PlanCalendar workoutData={{references,sessionExercises,exerciseChoices,cover:photo.src}} waterGoal={Number(nutritionTargets?.waterGoal)} program={program} startDate={planStartDate} activeDay={days[dayIndex]??1} reviewDays={days}
     onSelect={day=>{goDay(days.indexOf(day)-(requestedDay.current??dayIndex));}}/>
   <span className={styles.resetSlot}>{hasProgramChanges&&onResetProgram&&<button type="button" className={styles.resetProgram} aria-label="Reset program changes" onClick={()=>setResetOpen(true)}><RotateCcw aria-hidden="true"/></button>}</span>
 </div></div></header>
 <div className={styles.headerDisclosure}><button ref={summaryTrigger} type="button" className={styles.summaryToggle} aria-label={summaryOpen?"Hide program details":"Show program details"} aria-expanded={summaryOpen} onClick={()=>setSummaryOpen(open=>!open)}><ChevronDown aria-hidden="true"/></button>{summaryOpen && <div ref={summaryPopup} className={styles.summaryPopup} role="region" aria-label="Program details"><div className={styles.titleMetadata}><ProgramLocationBadge program={program} onLocationChange={onProgramChange?location=>onProgramChange({...program,preferredLocation:location}):undefined}/><div className={styles.programSummaryStats}><div><CalendarDays aria-hidden="true"/><b>{program.weeks}</b><span>{program.weeks===1?'week':'weeks'} in program</span></div><div><Repeat2 aria-hidden="true"/><b>{programCategory(program).domain==="Nutrition"?7:program.sessionsPerWeek}<small>×</small></b><span>{programCategory(program).domain==="Nutrition"?"days per week":"per week"}</span></div><div><Dumbbell aria-hidden="true"/><b>{workouts.length||scheduled.length}</b><span>{workouts.length?'workouts':'practices'} total</span></div><div><Layers aria-hidden="true"/><b>{phaseCount}</b><span>{phaseCount===1?'phase':'phases'} total</span></div></div>
 {program.recoveryAreas?.length?<ProgramCareAreas areas={program.recoveryAreas}/>:null}
 {isNutrition&&<div className={styles.nutritionDetailRatings}><NutritionProgramDifficulty program={{program_id:program.id,version:program.version,title:program.title}} context={{maintenance,targetCalories:(nutritionMenuCalories(program)??0)/(program.weeks*7)||undefined,targetCarbs:Number(nutritionTargets?.targetCarbs)||undefined,targetFat:Number(nutritionTargets?.targetFat)||undefined}} restrictions={program.dietaryPreferences} active definition={program}/><span aria-label="Program reviews: Not yet rated"><span>{Array.from({length:5},(_,i)=><Star key={i}/>)}</span><small>Not yet rated</small></span></div>}{splitMetadata.split && <p className={styles.splitLabel}>Split: {splitMetadata.split}{splitMetadata.emphasis.length?` · ${splitMetadata.emphasis.join(" + ")} emphasis`:""}</p>}</div></div>}</div></div>
 <div className={styles.programSessionCard}><div className={styles.mealNavigation} data-training={!isNutrition||undefined} ref={weekMenu}>
  {isNutrition&&<MealScheduleTimeline program={program} programDay={days[dayIndex]||1} startDate={planStartDate}
    nutritionTargets={nutritionTargets} onProgramChange={onProgramChange}
    hasPrevious={dayIndex>0} hasNext={dayIndex<days.length-1} onStep={direction=>{setWeekMenuOpen(false);goDay(direction);}}/>}
  {!isNutrition&&trainingNavigation(days[dayIndex]||1,week,dayIndex)}
  <div className={styles.mealWeek}>
   <button type="button" aria-label={`Choose week, Week ${week}`} aria-description={[activeWeekTotal?.text,activeWeekTotal?.protein,activeWeekTotal?.comparison].filter(Boolean).join(", ")} aria-expanded={weekMenuOpen} onClick={()=>setWeekMenuOpen(open=>!open)}>
    Week {week}<ChevronDown aria-hidden="true"/>
    <small>{activeWeekTotal?.text}<b>{activeWeekTotal?.protein}</b>
     {activeWeekTotal?.comparison&&<span className={styles.proteinComparison}>{activeWeekTotal.comparison}</span>}
    </small>
   </button>
   {isNutrition&&navigationPhase(week)&&<button ref={progressTrigger} type="button" className={styles.weekInfo} aria-label={`Week ${week} progression information`} aria-expanded={progressOpen} onClick={()=>setProgressOpen(open=>!open)}><Info/></button>}
  </div>
  {weekMenuOpen&&<div className={styles.weekEditMenu} role="group" aria-label={`Manage week ${week}`}><div className={styles.mealWeekOptions}>
    {weeklyTotals.map((total,i)=><div key={i} className={styles.weekChoice}><button type="button" aria-current={week===i+1?"step":undefined}
      disabled={!days.some(day=>Math.ceil(day/7)===i+1)}
      onClick={()=>{setWeekMenuOpen(false);if(week!==i+1)chooseWeek(i+1);}}>
      Week {i+1}<span>{total.text}<b>{!isNutrition?`RPE ${weeklyIntensity[i]?.rpe??"–"}`:total.protein}</b>
       {total.comparison&&<span className={styles.proteinComparison}>{total.comparison}</span>}
      </span>
    </button>
    {!isNutrition&&onProgramChange&&<button type="button" aria-label={`Add week after Week ${i+1}`} disabled={program.weeks>=52} onClick={()=>openWeekOptions(i+1)}><Plus/></button>}
    </div>)}
   </div>
   {onProgramChange&&<><strong>Week {week}</strong>{isNutrition&&<button type="button" disabled={program.weeks>=52} onClick={()=>addWeek(week,week)}><Plus aria-hidden="true"/>Add week <small>Insert after week {week}</small></button>}<button type="button" disabled={program.weeks<=1} onClick={()=>{const next=removeProgramWeek(program,week);onProgramChange(next);setWeekMenuOpen(false);chooseWeek(Math.min(week,next.weeks));}}><Trash2 aria-hidden="true"/>Delete week {week}</button>
   {week!==program.weeks&&<button type="button" disabled={program.weeks>=52} onClick={()=>isNutrition?addWeek(program.weeks,program.weeks):openWeekOptions(program.weeks)}><Plus/>Add week to end</button>}</>}
   </div>}{progressOpen && <section ref={progressPopup} role="dialog" className={`${styles.weekProgression} ${styles.weekProgressionPopup}`} aria-label={`Week ${week} progression`}><button type="button" className={styles.progressClose} aria-label="Close week progression" onClick={()=>setProgressOpen(false)}><X aria-hidden="true"/></button><div><TrendingUp aria-hidden="true"/><strong>Week {week} · {progression.phase}</strong>{progression.totalSets!==null && <span>{progression.totalSets} planned sets{progression.setChange?` (${progression.setChange>0?"+":""}${progression.setChange})`:""}</span>}</div><p>{progression.phaseRange}{progression.rpe!==undefined?` · Target RPE ${progression.rpe}/10`:null}</p><p>{progression.summary}</p>{program.trainingPhases&&<ol className={styles.phaseOutline}>{program.trainingPhases.map(phase=><li key={phase.startWeek} aria-current={week>=phase.startWeek&&week<=phase.endWeek?"step":undefined}><b>Weeks {phase.startWeek}–{phase.endWeek}</b><span>{phase.name} · RPE {phase.rpe}</span></li>)}</ol>}<p>{progression.focus}</p></section>}</div>


 {isNutrition&&<div className={styles.nutritionReviewPane}><NutritionProgramReview key={`${program.id}:${days[dayIndex]}`} program={program} programDay={days[dayIndex]||1} onChange={onProgramChange} onProceed={onProceed} proceedDisabled={proceedDisabled}/></div>}
 {!isNutrition&&<div ref={dayRail} className={styles.dayRail} aria-label="Program days" onPointerDown={()=>{requestedDay.current=null;if(scrollTimer.current)clearTimeout(scrollTimer.current);}} onWheel={()=>{requestedDay.current=null;}} onScroll={event=>{const el=event.currentTarget;if(scrollTimer.current)clearTimeout(scrollTimer.current);scrollTimer.current=setTimeout(()=>{if(el.clientWidth){const index=Math.max(0,Math.min(days.length-1,Math.round(el.scrollLeft/el.clientWidth)));if(requestedDay.current!==null&&requestedDay.current!==index)return;requestedDay.current=null;setDayIndex(index);setWeek(Math.floor(((days[index] || 1)-1)/7)+1);}},200);}}>{days.map(programDay=>{const currentWeek=Math.floor((programDay-1)/7)+1,currentDay=(programDay-1)%7+1;const activities=scheduled.filter(activity=>activity.week===currentWeek).sort((a,b)=>a.day-b.day);const today=activities.filter(activity=>activity.day===currentDay);return <section key={programDay} className={styles.dayPage} aria-label={`Day ${programDay} of ${totalDays}, week ${currentWeek}`}><div className={styles.workouts}>{today.length?(isNutrition?today.slice(0,1):today).map(activity=><article key={activity.id}>
{!isNutrition&&activity.kind!=="workout"&&<section className={styles.nutritionDayActivity}><h4>{activity.kind==='hydration'?<Droplets/>:activity.kind==='review'?<ClipboardList/>:<UtensilsCrossed/>}{activity.title}</h4><p>{activity.prescription}</p></section>}{activity.kind==="workout" && <SessionExerciseEditor careInSummary programId={program.id} recoveryAreas={program.recoveryAreas} scope={isAthleticProgram(program)?"Athletic":programCategory(program).domain==="Cardio"?"Cardio":programCategory(program).domain==="Recovery"?"Recovery":"Strength"} onProceed={onProceed} proceedDisabled={proceedDisabled} workoutLetter={variations[activity.id]} onOpenWorkout={()=>onWorkoutOpen?onWorkoutOpen(activity.id,references):setWorkoutPopupId(activity.id)} exercises={activity.exercises || []} edit={sessionExercises[activity.id]} warmupEdit={sessionExercises[`${activity.id}:warmup`]} cooldownEdit={sessionExercises[`${activity.id}:cooldown`]} onPreparationChange={onSessionExercises?(phase,edit)=>onSessionExercises(`${activity.id}:${phase}`,edit):undefined} references={references} choices={exerciseChoices} onChoice={onExerciseChoice} onChange={onSessionExercises?edit=>onSessionExercises(activity.id,edit):undefined} workingRpe={weekProgression(program,currentWeek).rpe ?? (/technique reset/i.test(program.title)?5:programCategory(program).domain==="Recovery"?4:programCategory(program).domain==="Cardio"?6:7)}/>}</article>):<article className={styles.restDay}><CalendarDays aria-hidden="true"/><small>Week {currentWeek} · Day {programDay} · {weekProgression(program,currentWeek).phase} · {weekProgression(program,currentWeek).phaseRange}</small><h4>Rest / recovery day</h4><p>No training session scheduled.</p></article>}</div></section>;})}</div>}
 </div>
 {workoutPopupId&&<WorkoutVariationPopup onProgramChange={onProgramChange} program={program} activityId={workoutPopupId} references={references} choices={exerciseChoices} edits={sessionExercises} onChoice={onExerciseChoice} onEdit={onSessionExercises} onClose={()=>setWorkoutPopupId(null)}/>}
 </div></>;
}
