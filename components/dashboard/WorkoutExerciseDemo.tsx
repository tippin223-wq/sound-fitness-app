"use client";

import {useState} from "react";
import {createPortal} from "react-dom";
import {Maximize2, Play, X} from "lucide-react";
import type {LocalWorkoutBuilderSelectedExercise} from "@/lib/localData/workoutBuilderData";
import {exercisePhoto} from "@/lib/training/exercisePhotos";
import {safeUrl, youtubeEmbed} from "@/lib/training/exerciseMedia";
import {usePublishedEntry} from "@/lib/usePublishedContent";
import ExerciseDemo from "./ExerciseDemo";
import styles from "./ScheduledWorkoutDialog.module.css";

export default function WorkoutExerciseDemo({exercise}:{exercise:LocalWorkoutBuilderSelectedExercise}) {
  const {id,name,semanticVariationId} = exercise;
  const [open,setOpen] = useState(false);
  const [failedImage,setFailedImage] = useState("");
  const [failedVideo,setFailedVideo] = useState(false);
  const variation = semanticVariationId && semanticVariationId !== id ? semanticVariationId : "";
  const specific = usePublishedEntry("exercises",variation,Boolean(variation));
  const movement = usePublishedEntry("exercises",id,Boolean(id));
  const specificVideo = safeUrl(specific?.fields?.["Video URL"]);
  const specificImage = safeUrl(specific?.fields?.["Image URL"]) || exercisePhoto(variation);
  const video = specificVideo || safeUrl(movement?.fields?.["Video URL"]);
  const embed = youtubeEmbed(video);
  const local = exercisePhoto(id);
  const poster = specificImage || safeUrl(movement?.fields?.["Image URL"]) || local;
  const image = poster === failedImage ? (local !== failedImage ? local : undefined) : poster;
  const direct = video && /\.(mp4|webm|ogg|m4v)(?:$|[?#])/i.test(video);
  if (!video && !image) return null;

  return <>
    <button type="button" className={styles.thumbnail} aria-haspopup="dialog"
      aria-label={video ? "Watch video for "+name : "Enlarge photo of "+name}
      onClick={()=>{setFailedVideo(false);setOpen(true);}}>
      {image && <img src={image} alt="" loading="lazy" onError={()=>setFailedImage(image)}/>}
      {video ? <Play size={28} fill="currentColor"/> : <Maximize2 className={styles.enlarge} size={19}/>}
    </button>
    {open && createPortal(
      <dialog className={styles.viewer} aria-label={name+" demonstration"}
        ref={node=>{if(node&&!node.open)node.showModal();}}
        onCancel={event=>event.stopPropagation()} onClose={()=>setOpen(false)}>
        <header>
          <h2>{name}</h2>
          <button type="button" aria-label="Close demonstration" onClick={event=>event.currentTarget.closest("dialog")?.close()}><X/></button>
        </header>
        {video && variation && !specificVideo && <p>Main movement demonstration</p>}
        {embed ? <iframe src={embed+"?autoplay=1"} title={name+" demonstration"} allow="autoplay; fullscreen" allowFullScreen/>
          : direct && !failedVideo ? <video src={video} poster={image} autoPlay playsInline controls onError={()=>setFailedVideo(true)}/>
          : image && <ExerciseDemo image={image} name={name} base={Boolean(variation && !specificImage)}/>}
        {failedVideo && <p role="status">Video playback unavailable.</p>}
        {video && <a href={video} target="_blank" rel="noreferrer">Open original video ↗</a>}
      </dialog>,document.body)}
  </>;
}
