"use client";
import {useId,useState} from 'react';
import {Layers,ArrowDown,Plus} from 'lucide-react';
import {CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS,coreMovementPatternCardToExercise} from "@/lib/training/coreMovementPatternCards";
import {exerciseLibrary} from '@/lib/training/exerciseLibrary';
import {exerciseAllowedInScope} from '@/lib/training/exerciseLibrarySections';
import {createIntegratedExercise,type IntegratedExercise} from '@/lib/training/integratedExercise';
import styles from './ExerciseLibrarySections.module.css';
export default function IntegratedExerciseComposer({onCreate}:{onCreate:(exercise:IntegratedExercise)=>void}){
 const [values,setValues]=useState(['','','']),[message,setMessage]=useState('');
 const listId=useId();
 const options=[...exerciseLibrary,...CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS.map(coreMovementPatternCardToExercise)].filter(item=>(exerciseAllowedInScope(item,'Strength')||item.name==='Burpee')&&item.pattern!=='Integrated');
 const parts=values.filter(value=>value.trim()).map(value=>options.find(item=>item.name.toLowerCase()===value.trim().toLowerCase()));
 const ready=Boolean(values[0].trim()&&values[1].trim()&&parts.length>=2&&parts.every(Boolean));
 return <section className={styles.composer} aria-label="Combine movements"><h3><Layers aria-hidden="true"/>Combine movements</h3><p>Build one integrated exercise from two or three movements.</p><datalist id={listId}>{options.map(item=><option key={item.id} value={item.name}/>)}</datalist>{values.map((value,index)=><div key={index}>{index>0&&<span className={styles.to}><ArrowDown aria-hidden="true"/>then</span>}<label>Exercise {index+1}{index===2?' (optional)':''}<input list={listId} value={value} placeholder={['e.g. Squat','e.g. Overhead press','e.g. Burpee'][index]} onChange={event=>{setMessage('');setValues(current=>current.map((entry,i)=>i===index?event.target.value:entry));}}/></label></div>)}<button type="button" disabled={!ready} className={styles.done} onClick={()=>{if(!ready)return;try{onCreate(createIntegratedExercise(parts.filter((part):part is (typeof exerciseLibrary)[number]=>Boolean(part)),`custom-integrated-${crypto.randomUUID()}`));setValues(['','','']);setMessage('Integrated exercise added to My Exercises.');}catch(error){setMessage(error instanceof Error?error.message:'Unable to add exercise.');}}}><Plus aria-hidden="true"/>Create integrated exercise</button>{message&&<p role="status">{message}</p>}</section>;
}
