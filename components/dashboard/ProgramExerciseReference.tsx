"use client";
import {useState} from "react";
import {createPortal} from "react-dom";
import {BookOpen,ChevronRight,X,ImageIcon,Check,RotateCcw} from "lucide-react";
import {usePublishedEntry} from "@/lib/usePublishedContent";
import type {ExerciseReference} from "@/lib/programs/exerciseReferences";
import ProgramFilterSelect from "./ProgramFilterSelect";
import styles from "./ProgramWorkoutReview.module.css";
import type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
export type {ProgramExerciseChoice} from "@/lib/programs/exerciseChoices";
const safeUrl=(value?:string)=>{try{const url=new URL(value || "");return ["http:","https:"].includes(url.protocol)?url.href:undefined;}catch{return undefined;}};
function youtubeEmbed(value?:string){try{const url=new URL(value || "");const id=url.hostname==="youtu.be"?url.pathname.slice(1):["www.youtube.com","youtube.com"].includes(url.hostname)?url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1]:null;return id&&/^[\w-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}`:null;}catch{return null;}}
export default function ProgramExerciseReference({exercise,reference,choice,onChoice}:{exercise:{name:string;sets:number;reps:string;restSeconds:number};reference?:ExerciseReference|null;choice?:ProgramExerciseChoice;onChoice?:(choice?:ProgramExerciseChoice)=>void}){
 const [open,setOpen]=useState(false),[imageFailed,setImageFailed]=useState(false);
 const selected=reference?.variations.find(variation=>variation.id===choice?.variationId);
 const libraryId=selected?.libraryId || reference?.libraryId || "";
 const published=usePublishedEntry("exercises",libraryId,open&&Boolean(libraryId));
 const name=selected?.name || exercise.name;
 const image=safeUrl(published?.fields?.["Image URL"]) || selected?.image || reference?.image;
 const video=safeUrl(published?.fields?.["Video URL"]),embed=youtubeEmbed(video);
 const directVideo=video&&/\.(mp4|webm|ogg)(?:$|\?)/i.test(video);
 return <><button type="button" className={styles.exerciseReference} aria-label={`Review ${name} in exercise library`} onClick={()=>{setImageFailed(false);setOpen(true);}}>{image?<img src={image} alt="" loading="lazy" onError={event=>{event.currentTarget.style.visibility="hidden";}}/>:<BookOpen aria-hidden="true"/>}<span><strong>{name}</strong><small>{exercise.sets} × {exercise.reps} · {exercise.restSeconds}s rest</small>{selected&&<small className={styles.exerciseChanged}>Variation selected</small>}</span><ChevronRight aria-hidden="true"/></button>
 {open&&createPortal(<dialog className={styles.exerciseDialog} aria-label={`${name} library reference`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" className={styles.exerciseClose} aria-label="Close exercise reference" onClick={()=>setOpen(false)}><X aria-hidden="true"/></button><h2><BookOpen aria-hidden="true"/>{name}</h2><p className={styles.exercisePrescription}>{exercise.sets} × {exercise.reps} · {exercise.restSeconds}s rest</p>
 {reference?<><div className={styles.exerciseMedia}>{embed?<iframe src={embed} title={`${name} library video`} allowFullScreen/>:directVideo?<video controls playsInline preload="metadata" src={video} poster={image}/>:image&&!imageFailed?<img src={image} alt={`${reference.libraryName} library reference`} onError={()=>setImageFailed(true)}/>:<p><ImageIcon aria-hidden="true"/>No demonstration available for this library entry.</p>}</div><p className={styles.mediaNote}>Library reference: {reference.libraryName}. The demonstration may show the base movement rather than the selected variation.</p>{video&&!embed&&!directVideo&&<a href={video} target="_blank" rel="noreferrer">Watch library video ↗</a>}
 {reference.variations.length>0&&onChoice&&<div className={styles.exerciseVariation}><label>Exercise variation</label><ProgramFilterSelect label="Exercise variation" value={selected?.id || "original"} color="var(--review-color)" options={[{value:"original",label:`As programmed: ${exercise.name}`},...reference.variations.map(variation=>({value:variation.id,label:variation.name}))]} onChange={id=>{const variation=reference.variations.find(item=>item.id===id);onChoice(variation?{libraryId:variation.libraryId,variationId:variation.id,variationName:variation.name}:undefined);setImageFailed(false);}}/><p>Uses the existing library variations. Check that you have the equipment for your selection. Sets and reps remain as programmed.</p>{selected&&<button type="button" onClick={()=>onChoice(undefined)}><RotateCcw aria-hidden="true"/>Use programmed exercise</button>}</div>}
 <small className={styles.libraryIdentity}>Library ID: {libraryId}</small></>:<p>This programmed movement does not yet have a confirmed library match. It has not been replaced with a different exercise.</p>}
 <footer><a href="/dashboard/exercise-library" target="_blank" rel="noreferrer"><BookOpen aria-hidden="true"/>Open exercise library ↗</a><button type="button" onClick={()=>setOpen(false)}><Check aria-hidden="true"/>Done</button></footer></dialog>,document.body)}</>;
}
