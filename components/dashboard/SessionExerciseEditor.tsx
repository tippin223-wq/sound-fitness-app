"use client";
import {exerciseAnatomy,loadConflicts,painAreas,type Area} from "@/lib/training/exerciseAnatomy";
import {supportedForCare} from "@/lib/programs/recoveryProtection";
import {readSoundFitnessProfileRecord} from "@/lib/profile-storage";
import {useEffect,useState,useRef,useLayoutEffect} from 'react';
import {createPortal} from 'react-dom';
import {Plus,Trash2,RotateCcw,X,Search,Flame,Wind,GripVertical,ArrowUp,ArrowDown,Dumbbell,ArrowRight,ChevronUp,ChevronDown} from 'lucide-react';
import ProgramExerciseReference,{type ProgramExerciseChoice} from './ProgramExerciseReference';
import type {ExerciseReference} from '@/lib/programs/exerciseReferences';
import {sessionExerciseRows,type SessionExercise,type SessionExerciseEdit} from '@/lib/programs/sessionExercises';
import {sessionPreparation,preparationGuidance,bodyweightWarmupLibrary,mobilityLibrary} from '@/lib/training/sessionPreparation';
import {loadExercisePickerCatalog} from '@/lib/training/exercisePickerCatalog';
import {exercisePickerGroupIcon,exercisePickerColor} from './exercisePickerVisuals';
import type {ExercisePickerScope} from "@/lib/training/exerciseLibrarySections";
import {readCustomExercises} from "@/lib/localData/workoutData";
import type {ExerciseCatalogItem} from "@/types";
import styles from './ProgramWorkoutReview.module.css';
import {exerciseProgrammingKind} from "@/lib/training/exerciseProgrammingKind";
import {exercisePickerDomain as domainForCategory} from "@/lib/training/exercisePickerCategories";
import ExerciseAdderCategoryRail from './ExerciseAdderCategoryRail';
export default function SessionExerciseEditor({careInSummary=false,programId,recoveryAreas,scope="Strength",exercises,edit,references,choices,onChoice,onChange,workingRpe=7,onProceed,proceedDisabled=false,workoutLetter,onOpenWorkout,warmupEdit,cooldownEdit,onPreparationChange}:{careInSummary?:boolean;programId?:string;recoveryAreas?:Area[];scope?:ExercisePickerScope;onProceed?:()=>void;proceedDisabled?:boolean;workoutLetter?:string;onOpenWorkout?:()=>void;warmupEdit?:SessionExerciseEdit;cooldownEdit?:SessionExerciseEdit;onPreparationChange?:(phase:'warmup'|'cooldown',edit:SessionExerciseEdit)=>void;workingRpe?:number;exercises:SessionExercise[];edit?:SessionExerciseEdit;references:Record<string,ExerciseReference|null>;choices:Record<string,ProgramExerciseChoice>;onChoice?:(name:string,choice?:ProgramExerciseChoice)=>void;onChange?:(edit:SessionExerciseEdit)=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[library,setLibrary]=useState<Array<{id:string;name:string;category:string}>>([]),[failed,setFailed]=useState(false);
 const [addCategory,setAddCategory]=useState('all'),[addDomain,setAddDomain]=useState(scope==='Athletic'?'Athletics':scope);

 const [phase,setPhase]=useState(1),[reordering,setReordering]=useState<string|null>(null);
 const scrollDrag=useRef<{pointerId:number;startX:number;startY:number;scrollTop:number;active:boolean}|null>(null);
 const suppressDragClick=useRef(false);
 const [dragging,setDragging]=useState(false);
 const endDrag=(element:HTMLDivElement,pointerId:number)=>{const drag=scrollDrag.current;if(!drag||drag.pointerId!==pointerId)return;suppressDragClick.current=drag.active;scrollDrag.current=null;setDragging(false);if(element.hasPointerCapture(pointerId))element.releasePointerCapture(pointerId);};
 const [sets,setSets]=useState(2),[reps,setReps]=useState('8–12'),[rest,setRest]=useState(90);
 useEffect(()=>{setLibrary([]);setAddDomain(scope==='Athletic'?'Athletics':scope);setAddCategory('all');setSets(2);setReps('10');setRest(90);},[scope]);
 useEffect(()=>{if(!open||phase!==1)return;let active=true;setFailed(false);void loadExercisePickerCatalog(undefined,readCustomExercises<ExerciseCatalogItem>()).then(catalog=>{if(active){setLibrary(catalog.items.map(e=>({id:e.id,name:e.name,category:e.category})));}}).catch(()=>{if(active)setFailed(true);});return()=>{active=false;};},[open,phase,scope]);
 const [pain]=useState(()=>painAreas(readSoundFitnessProfileRecord()));
 const care=recoveryAreas?.length?recoveryAreas:undefined;
 const workingRows=sessionExerciseRows(exercises,edit);
 const preparation=scope==="Recovery"?{warmup:[],cooldown:[]}:sessionPreparation(workingRows.map(row=>row.exercise),programId);
 const warmupCount=sessionExerciseRows(preparation.warmup,warmupEdit).length;
 const phaseCounts=[warmupCount,workingRows.length,sessionExerciseRows(preparation.cooldown,cooldownEdit).length];
 const numberOffset=phase===0?0:phase===1?warmupCount:warmupCount+workingRows.length;
 const originals=phase===0?preparation.warmup:phase===2?preparation.cooldown:exercises;
 const value=(phase===0?warmupEdit:phase===2?cooldownEdit:edit)||{removed:[],added:[]};
 const change=phase===1?onChange:onPreparationChange?(edit:SessionExerciseEdit)=>onPreparationChange(phase===0?'warmup':'cooldown',edit):undefined;
 const rows=sessionExerciseRows(originals,value);
 const exerciseList=useRef<HTMLDivElement>(null);
 const [highlightedExercise,setHighlightedExercise]=useState<{phase:number;key:string;index:number}|null>(null);
 const selected=highlightedExercise?.phase===phase?highlightedExercise:null;
 const match=rows.findIndex(row=>row.key===selected?.key);
 const exerciseIndex=match>=0?match:Math.max(0,Math.min(selected?.index??0,rows.length-1));
 const orderKey=JSON.stringify(rows.map(row=>row.key));
 const totalExercises=phaseCounts.reduce((sum,count)=>sum+count,0);
 const selectedIndex=useRef(0);
 useLayoutEffect(()=>{selectedIndex.current=exerciseIndex;},[exerciseIndex]);
 const chooseExercise=(index:number)=>{
  const node=exerciseList.current;
  const child=node?.children[index] as HTMLElement|undefined;
  if(!node||!child||!rows[index])return;
  node.scrollTo({top:child.offsetTop+(child.offsetHeight-node.clientHeight)/2,
   behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 // Measure the untransformed slots so perspective never moves a snap target.
 useLayoutEffect(()=>{
  const node=exerciseList.current;
  if(!node)return;
  const slots=Array.from(node.children) as HTMLElement[];
  const keys:string[]=JSON.parse(orderKey);
  if(!keys.length)return;
  let centers:number[]=[],heights:number[]=[];
  let current=-1;
  const paint=()=>{
   if(!centers.length)return;
   // At either end the rail runs out of content before that row reaches center.
   // Interpolate from the edge row to the first centered snap point.
   const half=node.clientHeight/2;
   const end=node.scrollHeight-node.clientHeight;
   const last=centers.length-1;
   let middle=node.scrollTop+half;
   if(last===1&&end>0){
    middle=centers[0]+(centers[1]-centers[0])*node.scrollTop/end;
   }else if(last>1&&middle<centers[1]){
    middle=centers[0]+(centers[1]-centers[0])*node.scrollTop/(centers[1]-half);
   }else if(last>1&&middle>centers[last-1]){
    middle=centers[last]-(centers[last]-centers[last-1])*(end-node.scrollTop)/(end+half-centers[last-1]);
   }
   let nearest=0;
   centers.forEach((center,i)=>{
    if(Math.abs(center-middle)<Math.abs(centers[nearest]-middle))nearest=i;
    const distance=Math.max(-1,Math.min(1,(center-middle)/heights[i]));
    slots[i].style.setProperty('--tilt',(-distance*32)+'deg');
    slots[i].style.setProperty('--away',String(Math.abs(distance)));
   });
   if(current!==nearest){
    current=nearest;
    setHighlightedExercise({phase,key:keys[nearest],index:nearest});
   }
  };
  const measure=()=>{
   if(!node.clientHeight)return;
   heights=slots.map(slot=>slot.offsetHeight);
   const edgePadding=(height:number)=>{
    const centered=Math.max(0,(node.clientHeight-height)/2);
    // Preserve about 76px of swipe travel between snaps on compact screens.
    return (slots.length===1?centered:Math.max(0,centered-Math.min(Math.max(height*.2,height-76),centered*.8)))+'px';
   };
   node.style.paddingTop=edgePadding(heights[0]);
   node.style.paddingBottom=edgePadding(heights[heights.length-1]);
   centers=slots.map((slot,i)=>slot.offsetTop+heights[i]/2);
   node.scrollTop=centers[selectedIndex.current]-node.clientHeight/2;
   paint();
  };
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(node);
  slots.forEach(slot=>observer.observe(slot));
  node.addEventListener('scroll',paint,{passive:true});
  return ()=>{observer.disconnect();node.removeEventListener('scroll',paint);node.style.paddingBlock='';};
 },[orderKey,phase]);
 const move=(key:string,direction:number)=>{const order=rows.map(row=>row.key),index=order.indexOf(key),next=index+direction;if(next<0||next>=order.length)return;[order[index],order[next]]=[order[next],order[index]];change?.({...value,order});};
 const starterLibrary=phase===0?bodyweightWarmupLibrary:mobilityLibrary;
 const preparationCategory=(item:(typeof starterLibrary)[number])=>item.areas.some(area=>['legs','hips','ankles'].includes(area))?'Lower Body Compound':item.areas.includes('push')?'Upper Push':item.areas.includes('pull')?'Upper Pull':item.areas.includes('shoulders')?'Upper Push':'Core';
 const candidates=phase===1?library:starterLibrary.map(item=>({...item,category:phase===2?'Mobility':preparationCategory(item)}));
 const available=candidates.filter(item=>
  (!care||(item.id!=="recovery-cold-pack"&&supportedForCare(care,item.name,item.id)))&&
  (!pain.length||!loadConflicts(exerciseAnatomy(item.name),pain).length));
 const selectedExercise=rows[exerciseIndex]?.exercise;
 const conflicts=selectedExercise?loadConflicts(exerciseAnatomy(selectedExercise.exerciseChoice?.variationName||choices[selectedExercise.name]?.variationName||selectedExercise.name,selectedExercise.semanticModifierIds),pain):[];
 const allAdderCategories=[...new Set(available.map(item=>item.category))];
 const adderDomains=['Strength','Cardio','Athletics','Mobility','Recovery'].filter(domain=>allAdderCategories.some(category=>domainForCategory(category)===domain));
 const activeDomain=adderDomains.includes(addDomain)?addDomain:adderDomains[0];
 const adderCategories=allAdderCategories.filter(category=>domainForCategory(category)===activeDomain);
 const activeAddCategory=adderCategories.includes(addCategory)?addCategory:adderCategories[0];
 const filteredAdditions=available.filter(item=>item.category===activeAddCategory&&item.name.toLowerCase().includes(query.trim().toLowerCase()));
 const sectionName=['warm-up','session','cool-down'][phase];
 return <div className={styles.sessionEditor}><div className={styles.sessionSectionRow}>{scope==="Recovery"?<p className={styles.recoveryGuidance}>{care?<>{!careInSummary&&<><strong>{care.length===1?"Care area":"Care areas"} · {care.join(" + ")}</strong><br/></>}Keep the leg supported · </>:"Recovery · "}{workingRows.length} exercises</p>:<div className={styles.workoutSections}><h4>Workout sections</h4><nav className={styles.sessionPhaseNav} aria-label="Session sections">{[{name:'Warm-up',Icon:Flame,color:'#7dd3fc'},{name:'Main workout',Icon:Dumbbell,color:'var(--review-color,#c084fc)'},{name:'Cool-down',Icon:Wind,color:'#6ee7b7'}].map(({name,Icon,color},index)=><button key={name} type="button" className={styles.phaseTab} data-active={phase===index} aria-label={`${name}, ${phaseCounts[index]} exercises`} aria-pressed={phase===index} style={{'--phase-color':color} as import('react').CSSProperties} onClick={()=>setPhase(index)}><Icon aria-hidden="true"/><span aria-hidden="true">{name}</span><small className={styles.phaseCount} aria-hidden="true">({phaseCounts[index]})</small></button>)}</nav></div>}{workoutLetter&&<button type="button" className={styles.stackedWorkoutBadge} onClick={onOpenWorkout} aria-haspopup={onOpenWorkout?'dialog':undefined} aria-label={`Browse Workout ${workoutLetter}`}><span>Workout</span><b style={{color:['#c084fc','#38bdf8','#fbbf24','#34d399','#fb7185','#fb923c'][(workoutLetter.charCodeAt(0)-65)%6]}}>{workoutLetter}</b></button>}</div>
 {!programId?.startsWith('custom-')&&phase!==1&&<p className={styles.preparationCue}>{phase===0?preparationGuidance.warmup:preparationGuidance.cooldown}</p>}
 {conflicts.length>0&&<p className={styles.loadWarning} role="status">May load your {conflicts.join(" and ").toLowerCase()}. Review before continuing.</p>}
 <div className={styles.sessionExerciseBrowser}>
 <button type="button" data-direction="up" className={styles.exerciseListArrow} aria-label="Scroll exercises up" disabled={exerciseIndex<=0} onClick={()=>chooseExercise(exerciseIndex-1)}><ChevronUp/></button>
 <div ref={exerciseList} onKeyDown={event=>{
  if(event.target!==event.currentTarget||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  event.preventDefault();
  chooseExercise(event.key==='Home'?0:event.key==='End'?rows.length-1:exerciseIndex+(event.key==='ArrowUp'?-1:1));
 }} className={styles.sessionExerciseList} data-dragging={dragging} onDragStart={event=>event.preventDefault()} onPointerDown={event=>{
 suppressDragClick.current=false;
 if(event.pointerType!=='mouse'||event.button!==0)return;
 const target=event.target as HTMLElement;
 if(target.closest('input,textarea,select,[contenteditable="true"]')||target.closest(`.${styles.exerciseDragHandle},.${styles.sessionExerciseMeta}`))return;
 scrollDrag.current={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,scrollTop:event.currentTarget.scrollTop,active:false};
 }} onPointerMove={event=>{
 const drag=scrollDrag.current;if(!drag||drag.pointerId!==event.pointerId)return;
 const dy=event.clientY-drag.startY,dx=event.clientX-drag.startX;
 if(!drag.active){if(Math.abs(dy)<7||Math.abs(dy)<Math.abs(dx)||event.currentTarget.scrollHeight<=event.currentTarget.clientHeight)return;drag.active=true;event.currentTarget.dataset.dragging="true";suppressDragClick.current=true;setDragging(true);event.currentTarget.setPointerCapture(event.pointerId);}
 event.preventDefault();event.currentTarget.scrollTop=drag.scrollTop-dy;
 }} onPointerUp={event=>endDrag(event.currentTarget,event.pointerId)} onPointerCancel={event=>endDrag(event.currentTarget,event.pointerId)} onLostPointerCapture={()=>{scrollDrag.current=null;setDragging(false);}} onClickCapture={event=>{if(suppressDragClick.current){event.preventDefault();event.stopPropagation();suppressDragClick.current=false;}}} tabIndex={0} aria-label={`${sectionName} exercises`}>{rows.map((row,index)=>{const starter=phase===1?undefined:starterLibrary.find(item=>item.id===(row.exercise as {libraryId?:string;id?:string}).libraryId||item.id===(row.exercise as {id?:string}).id||item.name===row.exercise.name);return <div key={row.key} className={styles.exerciseSlot} data-current={index===exerciseIndex}
 onClick={()=>{if(index!==exerciseIndex)chooseExercise(index);}}>
 <div className={styles.editableExercise} inert={index!==exerciseIndex} data-added={Boolean(row.addedId)}>
 <span className={styles.exerciseNumber}>Exercise <b>{numberOffset+index+1}</b> of {totalExercises}</span>
 {change&&<div className={styles.exerciseDragHandle}><button type="button" className={styles.reorderExercise} aria-label={`Reorder ${row.exercise.name}`} aria-expanded={reordering===row.key} onClick={()=>setReordering(current=>current===row.key?null:row.key)}><GripVertical/></button>{reordering===row.key&&<div className={styles.reorderControls}><button type="button" aria-label={`Move ${row.exercise.name} up`} disabled={index===0} onClick={()=>move(row.key,-1)}><ArrowUp/></button><button type="button" aria-label={`Move ${row.exercise.name} down`} disabled={index===rows.length-1} onClick={()=>move(row.key,1)}><ArrowDown/></button></div>}</div>}<div className={styles.exerciseMain}><ProgramExerciseReference scope={phase===1?scope:phase===2?"Mobility":"Strength"} exercise={row.exercise} onReset={change&&row.originalIndex!==null&&Object.keys(value.details?.[row.key]||{}).length?()=>{const details={...value.details};delete details[row.key];change({...value,details});}:undefined} onDetailsChange={change&&!care?details=>change({...value,details:{...value.details,[row.key]:{...value.details?.[row.key],...details}}}):undefined} rpe={phase===0?3:phase===2?2:workingRpe} reference={references[row.exercise.name]} preparationId={starter?.id} instructions={starter?.instructions} preparationKind={phase===0?'Bodyweight warm-up':phase===2?'Starter mobility library':undefined} routineVideo={phase===1?undefined:phase===0?{url:'https://www.youtube.com/watch?v=oLu9kwDzBdg',label:'Full warm-up routine · NHS'}:{url:'https://www.youtube.com/watch?v=Xyto7aO3rsA',label:'Full cool-down routine · British Heart Foundation'}} choice={care?undefined:row.exercise.exerciseChoice||choices[row.exercise.name]} onChoice={change&&!care?choice=>{const nextType=exerciseProgrammingKind({name:choice?.variationName||originals[row.originalIndex??0]?.name||row.exercise.name});const previousType=exerciseProgrammingKind(row.exercise);change({...value,details:{...value.details,[row.key]:{...value.details?.[row.key],exerciseChoice:choice,exerciseType:nextType,...(nextType!==previousType?{sets:nextType==='cardio'?1:2,reps:nextType==='cardio'?'15 min':nextType==='strength'?'10':'30 sec',restSeconds:0,intervals:[],setTargets:[],pace:undefined,tempo:undefined,distance:undefined,targetZone:undefined,semanticModifierIds:undefined,modifier:undefined}:{})}}});}:undefined}/></div>{change&&<div className={styles.sessionExerciseMeta}><button type="button" className={styles.removeSessionExercise} aria-label={`Remove ${row.exercise.name} from this ${sectionName}`} onClick={()=>change(row.addedId?{...value,added:value.added.filter(e=>e.id!==row.addedId)}:{...value,removed:[...value.removed,row.originalIndex!]})}><Trash2 aria-hidden="true"/></button></div>}</div></div>;})}
 {!rows.length&&<p className={styles.preparationCue}>No exercises. Use + to add one.</p>}</div><nav className={styles.exerciseVerticalDots} aria-label="Exercise indicators">{rows.map((row,index)=><button type="button" key={row.key} aria-label={`Show exercise ${numberOffset+index+1}: ${row.exercise.name}`} aria-current={index===exerciseIndex?'step':undefined} onClick={()=>chooseExercise(index)}/>)}</nav>
 <button type="button" data-direction="down" className={styles.exerciseListArrow} aria-label="Scroll exercises down" disabled={!rows.length||exerciseIndex>=rows.length-1} onClick={()=>chooseExercise(exerciseIndex+1)}><ChevronDown/></button></div>
 {change&&<div className={styles.sessionExerciseActions}><button type="button" className={styles.addExercisePlus} aria-label={`Add exercise to ${sectionName}`} title={`Add exercise to ${sectionName}`} onClick={()=>{setQuery('');setAddCategory('all');setOpen(true);}} disabled={value.added.length>=20}><Plus aria-hidden="true"/></button>{value.removed.length>0&&<button type="button" className={styles.restoreSessionExercises} onClick={()=>change({...value,removed:[]})}><RotateCcw aria-hidden="true"/>Restore {phase===1?'programmed':'suggested'} ({value.removed.length})</button>}{onProceed&&<button type="button" className={styles.reviewProceed} disabled={proceedDisabled} onClick={onProceed}>Proceed<ArrowRight aria-hidden="true"/></button>}</div>}
 {!programId?.startsWith('custom-')&&<div className={styles.exerciseLegend}><span>{phase===1?'Programmed':'Suggested'}</span><span>Added by you</span></div>}
 {open&&createPortal(<dialog className={styles.exerciseAdderDialog} aria-label={`Add exercise to ${sectionName}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button className={styles.exerciseClose} type="button" aria-label="Close exercise adder" onClick={()=>setOpen(false)}><X aria-hidden="true"/></button><h2><Plus aria-hidden="true"/>Add to {sectionName}</h2><p>{care?"Supported options for "+care.join(" and "):"This "+sectionName+" only · added exercises are green."} {pain.length>0&&"Filtering for "+pain.join(", ")+". Unlisted loads are unknown."}</p><label className={styles.exerciseSearch}><Search aria-hidden="true"/><input aria-label="Search exercise library" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search exercises"/></label><ExerciseAdderCategoryRail horizontal categories={adderDomains} activeCategory={activeDomain} onCategoryChange={domain=>{setAddDomain(domain);setAddCategory('all');setQuery('');}}>{adderDomains.map(domain=>{const Icon=exercisePickerGroupIcon(domain==='Athletics'?'Athletic':domain);return <button type="button" key={domain} aria-pressed={activeDomain===domain} style={{'--domain-color':exercisePickerColor(domain==='Athletics'?'Athletic':domain)} as import('react').CSSProperties} onClick={()=>{setAddDomain(domain);setAddCategory('all');setQuery('');}}><Icon aria-hidden="true"/><span>{domain}</span></button>;})}</ExerciseAdderCategoryRail><div className={styles.exerciseAdderLayout}><ExerciseAdderCategoryRail categories={adderCategories} activeCategory={activeAddCategory} onCategoryChange={category=>{setAddCategory(category);setQuery('');}}>{adderCategories.map(category=>{const Icon=exercisePickerGroupIcon(category);return <button key={category} type="button" aria-pressed={activeAddCategory===category} style={{'--category-color':exercisePickerColor(category)} as import('react').CSSProperties} onClick={()=>{setAddCategory(category);setQuery('');}}><Icon aria-hidden="true"/><span>{category}</span></button>;})}</ExerciseAdderCategoryRail><div className={styles.exerciseAdderResults}>{filteredAdditions.map(e=><button key={e.id} type="button" disabled={phase===1&&!reps.trim()} onClick={()=>{const starter=starterLibrary.find(item=>item.id===e.id);change?.({...value,added:[...value.added,{...(phase===1?{exerciseType:activeDomain==='Cardio'||activeDomain==='Athletics'&&exerciseProgrammingKind({name:e.name})==='cardio'?'cardio' as const:activeDomain==='Mobility'?'mobility' as const:activeDomain==='Recovery'?'recovery' as const:'strength' as const,name:e.name,sets:activeDomain==='Cardio'||activeDomain==='Athletics'&&exerciseProgrammingKind({name:e.name})==='cardio'||activeDomain==='Mobility'||activeDomain==='Recovery'?1:sets,reps:activeDomain==='Cardio'||activeDomain==='Athletics'&&exerciseProgrammingKind({name:e.name})==='cardio'?'15 min':activeDomain==='Mobility'||activeDomain==='Recovery'?'30 sec':reps.trim(),restSeconds:activeDomain==='Strength'?rest:0}:starter!),id:crypto.randomUUID(),libraryId:e.id}]});setOpen(false);}}><span>{e.name}</span><Plus aria-hidden="true"/></button>)}{!available.length&&<p>{failed?'Exercise library could not be loaded. Close and try again.':candidates.length?'No suitable options for this area.':'Loading exercise library…'}</p>}{available.length>0&&!filteredAdditions.length&&<p>No matching exercises in this category.</p>}</div></div></dialog>,document.body)}</div>;
}
