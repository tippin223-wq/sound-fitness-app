"use client";

import {useState} from "react";
import {exerciseFrames} from "@/lib/training/exercisePhotos";
import styles from "./ExerciseDemo.module.css";

export default function ExerciseDemo({image,name,base=false}:{image:string;name:string;base?:boolean}) {
  const frames = exerciseFrames(image);
  const [position,setPosition] = useState(0);
  const [failed,setFailed] = useState(false);
  const generated = image.startsWith("/exercise-demos/ai-");
  const example = frames.length > 1
    ? image.split("/").pop()!.replace(/-[01]\.webp$/, "").replaceAll("_"," ")
    : name;
  if (failed) return <p role="status">Exercise photo unavailable.</p>;
  return <figure className={styles.demo}>
    <img src={frames[position] ?? image} alt={example + (frames.length > 1 ? " position " + (position+1) : "")}
      onError={()=>setFailed(true)}/>
    {frames.length > 1 && <div role="group" aria-label="Compare movement positions">
      {frames.map((src,index)=><button key={src} type="button" aria-pressed={position===index}
        onClick={()=>setPosition(index)}>Position {index+1}</button>)}
    </div>}
    <figcaption>{generated ? (base ? "AI-generated main movement" : "AI-generated example") : base ? "Main movement" : "Movement example"} · {example}</figcaption>
  </figure>;
}
