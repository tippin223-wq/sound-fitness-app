"use client";
import {useId,useState} from 'react';
import {ChevronDown,Info,Timer} from 'lucide-react';
import styles from './ProgramWorkoutReview.module.css';
const tempos=[
 {name:'Controlled',timing:'2–0–1–0',lower:2,bottom:0,lift:'1 second',top:0},
 {name:'Slow & controlled',timing:'3–1–2–1',lower:3,bottom:1,lift:'2 seconds',top:1},
 {name:'Explosive',timing:'2–0–X–0',lower:2,bottom:0,lift:'As quickly as controlled technique allows',top:0},
 {name:'Eccentric focus',timing:'4–1–1–0',lower:4,bottom:1,lift:'1 second',top:0},
 {name:'Paused',timing:'2–2–1–1',lower:2,bottom:2,lift:'1 second',top:1},
];
export default function ExerciseTempoSelector({value,onChange,field=false}:{value?:string;field?:boolean;onChange:(value:string)=>void}){
 const id=useId(),[info,setInfo]=useState<string|null>(null);
 return <div className={`${styles.tempoSelector} ${field?styles.tempoModifierField:''}`}>{field&&<span><Timer size={14}/>Tempo</span>}<button type="button" popoverTarget={id}>{!field&&'Tempo · '}{tempos.find(t=>value===`${t.name} (${t.timing})`)?.name||value||'Choose'}<ChevronDown size={13}/></button><div id={id} popover="auto" className={styles.tempoPopover}><h3>Movement tempo</h3><p>Lower · bottom pause · lift · top pause (seconds). X = explosive. For movements without a literal top or bottom, use the end of each phase.</p>{tempos.map(t=><div key={t.name}><button type="button" aria-pressed={value===`${t.name} (${t.timing})`} onClick={()=>{onChange(`${t.name} (${t.timing})`);document.getElementById(id)?.hidePopover();}}><b>{t.name}</b><small>{t.timing}</small></button><button type="button" aria-label={`${t.name} timing details`} aria-expanded={info===t.name} onClick={()=>setInfo(info===t.name?null:t.name)}><Info size={16}/></button>{info===t.name&&<p>Lower (eccentric): {t.lower}s · Bottom pause: {t.bottom}s · Lift (concentric): {t.lift} · Top pause: {t.top}s.</p>}</div>)}</div></div>;
}
