"use client";
import ExerciseDemo from "@/components/dashboard/ExerciseDemo";
import {useState} from 'react';
import {createPortal} from 'react-dom';
import {Dumbbell,Activity,PersonStanding,Wind,Search,X,BookOpen} from 'lucide-react';
import {exerciseLibrary} from '@/lib/training/exerciseLibrary';
import {exerciseLibrarySection,type ExerciseLibrarySection} from '@/lib/training/exerciseLibrarySections';
import styles from './ExerciseLibrarySections.module.css';
const sections=[{name:'Strength',Icon:Dumbbell,color:'#c084fc'},{name:'Cardio',Icon:Activity,color:'#fb7185'},{name:'Mobility',Icon:PersonStanding,color:'#2dd4bf'},{name:'Recovery',Icon:Wind,color:'#34d399'}] as const;
export function ExerciseLibrarySectionTabs({value,onChange}:{value:ExerciseLibrarySection;onChange:(value:ExerciseLibrarySection)=>void}){
 return <nav className={styles.tabs} aria-label="Exercise library sections">{sections.map(({name,Icon,color})=><button key={name} type="button" aria-pressed={value===name} style={{'--section-color':color} as React.CSSProperties} onClick={()=>onChange(name)}><Icon aria-hidden="true"/><span>{name}</span></button>)}</nav>;
}
export default function ExerciseLibrarySections({section}:{section:Exclude<ExerciseLibrarySection,'Strength'>}){
 const [query,setQuery]=useState(''),[selected,setSelected]=useState<(typeof exerciseLibrary)[number]|null>(null);
 const config=sections.find(item=>item.name===section)!,Icon=config.Icon;
 const items=exerciseLibrary.filter(item=>exerciseLibrarySection(item)===section&&`${item.name} ${item.muscles} ${item.equipment}`.toLowerCase().includes(query.toLowerCase()));
 return <section className={styles.library} style={{'--section-color':config.color} as React.CSSProperties}>
  <h1><Icon aria-hidden="true"/>{section} library</h1>
  <p>{section==='Cardio'?'Choose an activity; program its time or distance, intervals, recovery and effort.':section==='Mobility'?'Controlled movement and stretches for comfortable range of motion.':'Optional recovery activities, including foam rolling and relaxed breathing.'}</p>
  <label className={styles.search}><Search aria-hidden="true"/><input value={query} onChange={event=>setQuery(event.target.value)} aria-label={`Search ${section.toLowerCase()} library`} placeholder={`Search ${section.toLowerCase()}`}/></label>
  <div className={styles.grid}>{items.map(item=><button type="button" key={item.id} className={styles.card} onClick={()=>setSelected(item)}>{item.image?<img src={item.image} alt="" loading="lazy" onError={event=>{event.currentTarget.style.visibility='hidden';}}/>:<Icon aria-hidden="true"/>}<strong>{item.name}</strong><small>{item.equipment}</small></button>)}</div>
  {!items.length&&<p>No matching activities.</p>}
  {selected&&createPortal(<dialog className={styles.dialog} aria-label={selected.name} style={{'--section-color':config.color} as React.CSSProperties} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setSelected(null)}><button className={styles.close} type="button" aria-label="Close activity details" onClick={()=>setSelected(null)}><X/></button><h2><Icon aria-hidden="true"/>{selected.name}</h2>{selected.image&&<ExerciseDemo key={selected.image} image={selected.image} name={selected.name}/>}<p>{selected.cue}</p><dl><dt>Equipment</dt><dd>{selected.equipment}</dd><dt>Focus</dt><dd>{selected.muscles}</dd><dt>How to program it</dt><dd>{section==='Cardio'?'Use time or distance. For intervals, record rounds, work time or distance, recovery and target RPE or zone. For continuous efforts, maintain a steady effort.':section==='Mobility'?'Use controlled repetitions or a comfortable hold time, recording sides and rounds where applicable.':'Use a comfortable duration per area; avoid painful pressure.'}</dd></dl>{!selected.image&&<p className={styles.note}><BookOpen aria-hidden="true"/>Written guidance available; no demonstration media attached yet.</p>}<button type="button" className={styles.done} onClick={()=>setSelected(null)}>Done</button></dialog>,document.body)}
 </section>;
}
