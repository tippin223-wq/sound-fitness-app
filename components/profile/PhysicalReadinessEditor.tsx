"use client";

import {useRef,useState} from "react";
import {createPortal} from "react-dom";
import {PersonStanding,X} from "lucide-react";
import {useProfile} from "./ProfileProvider";
import PhysicalReadinessMeter from "./PhysicalReadinessMeter";
import TrainingAreaSelector from "@/components/anatomy/TrainingAreaSelector";
import {normalizeTrainingAreaPreferences,type TrainingAreaPreferences} from "@/lib/trainingAreaCare";
import {readSoundFitnessProfile} from "@/lib/profile-storage";
import {planningAccountGeneration,planningKeys,planningRecordVersion} from "@/lib/planning/store";
import styles from "./PhysicalReadinessEditor.module.css";

export default function PhysicalReadinessEditor(){
  const {profile,updateProfile}=useProfile();
  const [open,setOpen]=useState(false);
  const [error,setError]=useState("");
  const generation=useRef<number>(0);
  const preferences=normalizeTrainingAreaPreferences((profile.trainingRegressions||{areas:[],movements:[],adjustments:[]}) as TrainingAreaPreferences);
  function update(change:Partial<TrainingAreaPreferences>){
    try{
      const version=planningRecordVersion(planningKeys.profile);
      const current=readSoundFitnessProfile();
      const previous=normalizeTrainingAreaPreferences((current.trainingRegressions||{areas:[],movements:[],adjustments:[]}) as TrainingAreaPreferences);
      updateProfile({...current,trainingRegressions:{...previous,...change}},version,generation.current);
      setError("");
    }catch{setError("Your update could not be saved. Close and reopen to try again.");}
  }
  return <>
    <button type="button" className={styles.trigger} aria-label="Update physical readiness and body-area pain" aria-haspopup="dialog" onClick={()=>{generation.current=planningAccountGeneration();setError("");setOpen(true);}}><PhysicalReadinessMeter preferences={preferences} focusable={false}/></button>
    {open&&createPortal(<dialog className={styles.dialog} aria-labelledby="physical-readiness-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
      <button type="button" className={styles.close} aria-label="Close physical readiness" onClick={()=>setOpen(false)}><X/></button>
      <h2 id="physical-readiness-title"><PersonStanding aria-hidden="true"/>Physical readiness</h2>
      <PhysicalReadinessMeter preferences={preferences}/>
      <TrainingAreaSelector allowNoConcerns={false} bodyModel={String(profile.gender).toLowerCase()==="female"?"female":"male"} selected={preferences.areas} careLevels={preferences.areaCareLevels} noConcerns={preferences.noAreasOfConcern} onChange={areas=>update({areas,noAreasOfConcern:false,areaCareLevels:Object.fromEntries(areas.map(area=>{const level=preferences.areaCareLevels?.[area];return [area,Number.isInteger(level)&&Number(level)>=1&&Number(level)<=10?Number(level):1];}))})} onCareChange={(area,level)=>update({areaCareLevels:{...preferences.areaCareLevels,[area]:level}})} onNoConcernsChange={checked=>update({noAreasOfConcern:checked,...(checked?{areas:[],areaCareLevels:{}}:{})})}/>
      <p className={styles.caption}>Changes save to your profile as you update them.</p>
      {error&&<p role="alert">{error}</p>}
    </dialog>,document.body)}
  </>;
}
