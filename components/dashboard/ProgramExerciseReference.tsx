"use client";
import ExerciseDemo from "@/components/dashboard/ExerciseDemo";
import {exercisePhoto,preferredDemoVariation} from "@/lib/training/exercisePhotos";
import {exerciseAnatomy} from "@/lib/training/exerciseAnatomy";
import {useEffect,useLayoutEffect,useRef,useState,useMemo} from "react";
import {createPortal} from "react-dom";
import {BookOpen,ChevronRight,X,ImageIcon,Check,Repeat2,Route,Timer,Flame,Info,RotateCcw} from "lucide-react";
import {usePublishedEntry} from "@/lib/usePublishedContent";
import type {ExerciseReference} from "@/lib/programs/exerciseReferences";
import ProgramExercisePicker from "./ProgramExercisePicker";
import ExerciseModifierSelector from "./ExerciseModifierSelector";
import ExerciseVariationOptions from "./ExerciseVariationOptions";
import ExercisePrescriptionFields from "./ExercisePrescriptionFields";
import type {SessionExercise,ExerciseDetails} from "@/lib/programs/sessionExercises";
import type {ExercisePickerScope} from "@/lib/training/exerciseLibrarySections";
import {readCustomExercises} from "@/lib/localData/workoutData";
import type {ExerciseCatalogItem} from "@/types";
import styles from "./ProgramWorkoutReview.module.css";
import {exerciseProgrammingKind} from "@/lib/training/exerciseProgrammingKind";
import {walkingSemanticName,simpleExerciseSemanticName} from "@/lib/training/walkingSemantics";
import {singleSetReps} from "@/lib/training/exerciseSets";
import {averageWorkRpe,convertExerciseDistance} from "@/lib/training/exerciseIntervals";
import {cardioEffortGuide} from "@/lib/programs/cardioEffortGuide";
import type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
export type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
const customReference=(name:string,id?:string):ExerciseReference|null=>{const item=readCustomExercises<ExerciseCatalogItem>().find(item=>id?item.id===id:item.name===name);return item?{requestedName:name,libraryId:item.id,libraryName:item.name,image:item.image||"",cue:item.cue||"",variationName:item.name,variations:[]}:null;};
const safeUrl=(value?:string)=>{try{const url=new URL(value || "");return ["http:","https:"].includes(url.protocol)?url.href:undefined;}catch{return undefined;}};
function youtubeEmbed(value?:string){try{const url=new URL(value || "");const id=url.hostname==="youtu.be"?url.pathname.slice(1):["www.youtube.com","youtube.com"].includes(url.hostname)?url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1]:null;return id&&/^[\w-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}`:null;}catch{return null;}}
export default function ProgramExerciseReference({previewClassName,scope,exercise,reference:providedReference,choice,onChoice,onDetailsChange,onReset,rpe:defaultRpe,instructions,preparationId,preparationKind,routineVideo}:{previewClassName?:string;onReset?:()=>void;scope?:ExercisePickerScope;routineVideo?:{url:string;label:string};preparationId?:string;instructions?:string[];preparationKind?:string;rpe?:number;exercise:SessionExercise;onDetailsChange?:(details:ExerciseDetails)=>void;reference?:ExerciseReference|null;choice?:ProgramExerciseChoice;onChoice?:(choice?:ProgramExerciseChoice)=>void}){
 const [open,setOpen]=useState(false),[imageFailed,setImageFailed]=useState(false);
 const [guidanceOpen,setGuidanceOpen]=useState(false);
 const exerciseDialogRef=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{if(!open)return;const node=exerciseDialogRef.current;if(!node)return;const update=()=>{const viewport=window.visualViewport,width=viewport?.width||window.innerWidth,height=viewport?.height||window.innerHeight;node.style.inset="auto";node.style.margin="0";node.style.left=`${(viewport?.offsetLeft||0)+width/2}px`;node.style.top=`${(viewport?.offsetTop||0)+12}px`;node.style.transform="translateX(-50%)";node.style.width=`${Math.min(540,width-24)}px`;node.style.maxHeight=`${Math.max(0,height-24)}px`;};update();const viewport=window.visualViewport;viewport?.addEventListener("resize",update);viewport?.addEventListener("scroll",update);window.addEventListener("resize",update);return()=>{viewport?.removeEventListener("resize",update);viewport?.removeEventListener("scroll",update);window.removeEventListener("resize",update);};},[open]);
 const reference=useMemo(()=>providedReference||customReference(exercise.name),[providedReference,exercise.name]);
 const [replacement,setReplacement]=useState<ExerciseReference|null>(null);
 useEffect(()=>{setReplacement(null);if(!open)return;if(reference?.coreMovementName&&(!choice||reference.variations.some(item=>item.id===choice.variationId)))return;const requestedName=choice?.variationName||exercise.name;const custom=customReference(requestedName,choice?.libraryId);if(custom){setReplacement(custom);return;}let active=true;void fetch("/api/program-exercises",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({names:[requestedName]})}).then(response=>response.ok?response.json():null).then(result=>{if(active)setReplacement(result?.references?.[requestedName]||null);}).catch(()=>{});return()=>{active=false;};},[open,exercise.name,choice?.variationId,choice?.variationName,reference]);
 const selected=reference?.variations.find(variation=>variation.id===choice?.variationId);
 const libraryId=choice?.libraryId || selected?.libraryId || reference?.libraryId || "";
 const name=choice?.variationName || selected?.name || exercise.name;
 const effectiveReference=replacement||reference;
 const walkingName=walkingSemanticName(name);
 const detailTitle=walkingName?'Walking':(effectiveReference?.coreMovementName||name).replace(/\bflat route walk\b/ig,'').replace(/^[\s·:–—|,()\-]+|[\s·:–—|,()\-]+$/g,'').trim()||reference?.libraryName||'Walk';
 const semanticTitle=simpleExerciseSemanticName(name,effectiveReference?.variations);
 const source=choice&&!selected?replacement||(reference?.requestedName===choice.variationName?reference:null):reference;
 const demo=preferredDemoVariation(source?.variations||[],exercise.semanticModifierIds,selected?.id)
   || source?.variations.find(item=>item.id===source.variationId);
 const mediaId=preparationId||demo?.libraryId||libraryId;
 const published=usePublishedEntry("exercises",mediaId,open&&Boolean(mediaId));
 const variantId=demo?.id && demo.id!==mediaId ? demo.id : "";
 const variantEntry=usePublishedEntry("exercises",variantId,open&&(guidanceOpen||Boolean(previewClassName))&&Boolean(variantId));
 const specificPhoto=exercisePhoto(preparationId)||safeUrl(variantEntry?.fields?.["Image URL"])||exercisePhoto(demo?.id)||exercisePhoto(choice?.variationId)||exercisePhoto(choice?.libraryId);
 const base=Boolean(demo&&!specificPhoto&&source?.coreId===demo.libraryId);
 const image=specificPhoto||safeUrl(published?.fields?.["Image URL"])||demo?.image||source?.image;
 const publishedVideo=safeUrl(variantEntry?.fields?.["Video URL"])||
   (!demo||mediaId!==source?.coreId||base?safeUrl(published?.fields?.["Video URL"]):undefined);
 const video=publishedVideo||safeUrl(routineVideo?.url),embed=youtubeEmbed(video);
 const directVideo=video&&/\.(mp4|webm|ogg)(?:$|\?)/i.test(video);
 const programmingKind=exerciseProgrammingKind({...exercise,name});
 const cardioMode=programmingKind==='cardio';
 const cardio=instructions||!cardioMode?null:cardioEffortGuide({...exercise,name});
 const rpe=averageWorkRpe(exercise,defaultRpe);
 const dose=exercise.reps.replace(/ at conversational effort$/i, "");
 const distanceWork=exercise.intervals?.filter(item=>item.kind!=='rest'&&(item.basis==='distance'||item.basis==='both'))||[];
 const prescription=distanceWork.length?`${distanceWork.length} distance interval${distanceWork.length===1?'':'s'} · ${distanceWork.reduce((sum,item)=>sum+convertExerciseDistance(item.distance||0,item.distanceUnit||exercise.distanceUnit||'mi','km'),0).toFixed(2)} kilometers total`:exercise.intervals?.length?`${exercise.intervals.filter(item=>item.kind!=='rest').length} intervals · ${+(exercise.intervals.reduce((sum,item,index)=>sum+item.durationSeconds+(index<exercise.intervals!.length-1?item.restSeconds:0),0)/60).toFixed(1)} min total`:exercise.setTargets?.length?`${exercise.setTargets.filter(item=>item.kind!=='rest').length} sets · ${[...new Set(exercise.setTargets.filter(set=>set.kind!=='rest').map(set=>set.reps))].join(" / ")}${exercise.setTargets.filter(set=>set.kind!=='rest').every(set=>!/min|sec/i.test(set.reps))?" reps":""}`:`${exercise.sets>1?`${exercise.sets} × `:""}${dose}${exercise.distance?` · ${exercise.distance} ${exercise.distanceUnit||'mi'}`:''}${exercise.restSeconds>0?` · ${exercise.restSeconds}s recovery`:""}`;
 const workIntervals=exercise.intervals?.filter(item=>item.kind!=='rest')||[];
 const listIntervalMode=cardioMode;
 const intervalCount=exercise.intervals?.length?workIntervals.length:exercise.sets;
 const totalSeconds=exercise.intervals?.length?exercise.intervals.reduce((sum,item,index)=>sum+item.durationSeconds+(index<exercise.intervals!.length-1?item.restSeconds:0),0):(/min|sec/i.test(dose)?(parseFloat(dose)||0)*(/min/i.test(dose)?60:1)*exercise.sets+Math.max(0,exercise.sets-1)*exercise.restSeconds:0);
 const summaryUnit=distanceWork[0]?.distanceUnit==='mi'?'mi':'km';
 const repSets=(exercise.setTargets?.length?exercise.setTargets.filter(item=>item.kind!=='rest'):[{reps:dose}]).filter(item=>!/min|sec/i.test(item.reps));
 const averageReps=repSets.length?Number((repSets.reduce((sum,item)=>sum+singleSetReps(item.reps),0)/repSets.length).toFixed(1)):undefined;
 const summaryStats=[{label:cardioMode?'Intervals':'Sets',value:String(exercise.intervals?.length?workIntervals.length:exercise.setTargets?.filter(item=>item.kind!=='rest').length||exercise.sets),Icon:Repeat2,color:'#67e8f9'},distanceWork.length?{label:'Total distance',value:`${Number(distanceWork.reduce((sum,item)=>sum+convertExerciseDistance(item.distance||0,item.distanceUnit||exercise.distanceUnit||'mi',summaryUnit),0).toFixed(2))} ${summaryUnit==='mi'?'miles':'kilometers'}`,Icon:Route,color:'#c4b5fd'}:exercise.intervals?.length?{label:'Total time',value:`${Number((exercise.intervals.reduce((sum,item,index)=>sum+item.durationSeconds+(index<exercise.intervals!.length-1?item.restSeconds:0),0)/60).toFixed(1))} min`,Icon:Timer,color:'#c4b5fd'}:{label:averageReps!==undefined?'Average reps per set':'Time per set',value:averageReps!==undefined?String(averageReps):dose,Icon:Repeat2,color:'#c4b5fd'},...(rpe!==undefined?[{label:'Average RPE',value:`${rpe}/10`,Icon:Flame,color:'#bef264'}]:[])];
 const loads=Object.entries(exerciseAnatomy(demo?.name||name,exercise.semanticModifierIds));
 const guidance=<>
 {image&&<ExerciseDemo key={image} image={image} base={base} name={(base?source?.coreMovementName:demo?.name)||name}/>}
 {reference?.libraryId.startsWith("recovery-")&&<p className={styles.mediaNote}>{reference.cue}</p>}
 <section className={styles.anatomy}>
  <h3>Estimated load by area</h3>
  {loads.length>0&&<table><thead><tr><th>Area</th><th>Compression</th><th>Tension</th></tr></thead>
   <tbody>{loads.map(([area,load])=><tr key={area}><th scope="row">{area}</th>
   {[load.compression,load.tension].map((level,i)=><td key={i} data-level={level}>{level}</td>)}</tr>)}</tbody></table>}
  <p>Typical setup only. Load varies with position and resistance. Unlisted areas are unknown.</p>
 </section>
 {(replacement?.cue||reference?.libraryId.startsWith("custom-integrated-"))&&<p className={styles.mediaNote}>{replacement?.cue||reference?.cue}</p>}
 {instructions?<>{video&&<><div className={styles.exerciseMedia}>{embed?<iframe src={embed} title={publishedVideo?`${name} demonstration`:routineVideo?.label} allowFullScreen/>:<video controls playsInline preload="metadata" src={video}/>}</div><p className={styles.mediaNote}>{publishedVideo?`${name} demonstration`:routineVideo?.label}{!publishedVideo&&' · General routine reference. Individual movement instructions below.'}</p><a href={video} target="_blank" rel="noreferrer">Watch video ↗</a></>}<small className={styles.exerciseChanged}>{preparationKind}</small><ol className={styles.preparationInstructions}>{instructions.map(step=><li key={step}>{step}</li>)}</ol><p className={styles.mediaNote}>Use a comfortable range and easy effort. Stop if it hurts.</p></>:reference?<>{(embed||directVideo)?<div className={styles.exerciseMedia}>{embed?<iframe src={embed} title={`${name} library video`} allowFullScreen/>:<video controls playsInline preload="metadata" src={video} poster={image}/>}</div>:(!image||imageFailed)&&<p className={styles.mediaNote}><ImageIcon aria-hidden="true"/>No demonstration available for this library entry.</p>}{video&&!embed&&!directVideo&&<a href={video} target="_blank" rel="noreferrer">Watch library video ↗</a>}
 </>:<p>This programmed movement does not yet have a confirmed library match. It has not been replaced with a different exercise.</p>}
</>;
 return <>{previewClassName?<button type="button" className={previewClassName} aria-label={`Preview ${name}`}
   onClick={()=>{setImageFailed(false);setGuidanceOpen(false);setOpen(true);}}>
   {image&&!imageFailed?<img src={image} alt="" loading="lazy" onError={()=>setImageFailed(true)}/>:<BookOpen aria-hidden="true"/>}
   <span>{name}</span><ChevronRight aria-hidden="true"/>
 </button>:<button type="button" className={styles.exerciseReference} aria-label={`Review ${name}${instructions?' instructions':' in exercise library'}`} onClick={()=>{setImageFailed(false);setGuidanceOpen(false);setOpen(true);}}>{image?<img key={image} src={image} alt="" loading="lazy" onError={event=>{event.currentTarget.style.visibility="hidden";}}/>:<BookOpen aria-hidden="true"/>}<span><strong className={styles.exerciseListSemantic}>{semanticTitle}</strong>{detailTitle!==semanticTitle&&<span className={styles.exerciseListCore}>{simpleExerciseSemanticName(detailTitle)}</span>}{listIntervalMode?<span className={styles.exerciseListStats}><span><b>{intervalCount}</b><small>{intervalCount===1?'interval':'intervals'}</small></span>{totalSeconds>0&&<span><b>{Number((totalSeconds/60).toFixed(1))}</b><small>minutes total</small></span>}{distanceWork.length>0&&<span><b>{Number(distanceWork.reduce((sum,item)=>sum+convertExerciseDistance(item.distance||0,item.distanceUnit||'mi',summaryUnit),0).toFixed(2))}</b><small>{summaryUnit==='mi'?'miles':'kilometers'} total</small></span>}</span>:<small>{prescription}</small>}{!cardioMode&&exercise.tempo&&<small>{exercise.tempo}</small>}</span><>{cardio&&<span className={`${styles.rpeMeter} ${styles.zoneMeter}`} style={{color:cardio.color}} aria-label={`Target cardio zone ${(exercise.targetZone??cardio.zone)} of 5, effort guide`}><svg viewBox="0 0 36 36" aria-hidden="true">{Array.from({length:5},(_,index)=><circle key={index} cx="18" cy="18" r="15" pathLength="100" strokeDasharray="17 83" strokeDashoffset={-index*20} style={{stroke:index<(exercise.targetZone??cardio.zone)?cardio.color:"#ffffff18"}}/>)}</svg><b>{(exercise.targetZone??cardio.zone)}<small>ZONE</small></b></span>}{rpe!==undefined&&<span className={styles.rpeMeter} aria-label={`Average target RPE ${rpe} out of 10`}><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={`${rpe*10} 100`}/></svg><b>{rpe}<small>AVG RPE</small></b></span>}<ChevronRight aria-hidden="true"/></></button>}
 {open&&createPortal(<dialog className={styles.exerciseDialog} aria-label={`${name} library reference`} ref={node=>{exerciseDialogRef.current=node;if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" className={styles.exerciseClose} aria-label="Close exercise reference" onClick={()=>setOpen(false)}><X aria-hidden="true"/></button><header className={styles.exerciseDetailHero} data-has-photo={Boolean(image&&!imageFailed)} style={image&&!imageFailed?{backgroundImage:`url("${image}")`}:undefined}>{image&&!imageFailed&&<img className={styles.exerciseHeroPhoto} src={image} alt="" onError={()=>setImageFailed(true)}/>}<div className={styles.exerciseHeroContent}><div className={styles.exerciseSemanticTitle}><button type="button" className={styles.exerciseTitleInfo} aria-label="Demo and instructions" onClick={()=>setGuidanceOpen(true)}><Info/>Demo</button>{(onChoice||onDetailsChange)?<ExerciseVariationOptions name={semanticTitle} exercise={exercise} reference={effectiveReference} choice={choice} displayName={semanticTitle} onChoice={onChoice?value=>{onChoice(value);setImageFailed(false);}:undefined} onDetailsChange={onDetailsChange}/>:<h2>{semanticTitle}</h2>}{onReset&&<button type="button" className={styles.exerciseReset} aria-label="Reset exercise to program defaults" title="Reset exercise to program defaults" onClick={onReset}><RotateCcw/></button>}</div><div className={styles.exerciseCoreTitle}><span>{simpleExerciseSemanticName(detailTitle)}</span>{onChoice&&<ProgramExercisePicker triggerMode="pencil" scope={scope} name={name} reference={effectiveReference} value={choice} onChange={next=>{onChoice(next);setImageFailed(false);}}/>}</div><dl className={styles.exerciseHeroStats}>{summaryStats.map(({label,value,Icon,color})=><div key={label} style={{'--stat-color':color} as import('react').CSSProperties}><Icon aria-hidden="true"/><dd>{label==='Average RPE'?<svg className={styles.heroRpeMeter} viewBox="0 0 100 66" role="img" aria-label={`Average RPE ${rpe} out of 10`}><path d="M 6 50 A 44 44 0 0 1 94 50" pathLength="100" fill="none" stroke="#334155" strokeWidth="7"/><path d="M 6 50 A 44 44 0 0 1 94 50" pathLength="100" fill="none" stroke="var(--stat-color)" strokeWidth="7" strokeDasharray={`${Math.max(0,Math.min(10,rpe||0))*10} 100`}/><text x="50" y="46" textAnchor="middle">{rpe}<tspan fontSize="13">/10</tspan></text></svg>:label==='Total distance'?<span className={styles.heroDistanceValue}><b>{value.split(' ')[0]}</b><small>{value.split(' ').slice(1).join(' ')}</small></span>:value}</dd><dt>{label}</dt></div>)}</dl></div></header><div className={styles.exerciseDialogBody}>

 {!onDetailsChange&&<div style={{overflowY:"auto"}}>{guidance}</div>}
 {onDetailsChange&&<ExercisePrescriptionFields cardioMode={cardioMode} exercise={{...exercise,name}} rpe={rpe} zone={cardio?.zone} onChange={onDetailsChange}/>}



 <footer><>{onDetailsChange&&<ExerciseModifierSelector exercise={{...exercise,name}} libraryId={libraryId} cardioMode={cardioMode} coreName={simpleExerciseSemanticName(detailTitle)} reference={effectiveReference} choice={choice} scope={scope} onChoice={onChoice} onChange={onDetailsChange}/>}</><button type="button" onClick={()=>setOpen(false)}><Check aria-hidden="true"/>Done</button></footer></div></dialog>,document.body)}{open&&guidanceOpen&&createPortal(<dialog className={styles.exerciseGuidanceDialog} aria-label={`${detailTitle} demonstration and instructions`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setGuidanceOpen(false)}><button type="button" className={styles.exerciseClose} aria-label="Close exercise instructions" onClick={()=>setGuidanceOpen(false)}><X/></button><h3>{demo?.name||name}</h3>{guidance}<button type="button" className={styles.intervalSettingsDone} onClick={()=>setGuidanceOpen(false)}>Done</button></dialog>,document.body)}</>;
}
