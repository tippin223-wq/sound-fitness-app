"use client";
import {useEffect,useRef,useState} from 'react';
import {Info} from 'lucide-react';
import {supabase} from '@/lib/supabaseClient';
import type {SharedProgram} from '@/lib/programs/types';
import {withCardioProgramming} from "@/lib/programs/cardioProgramming";
import ProgramAssessment from './ProgramAssessment';
import styles from './ProgramAssessment.module.css';
export default function CatalogProgramInfo({id,version,title}:{id:string;version:number;title:string}){
 const [definition,setDefinition]=useState<SharedProgram|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const open=async()=>{if(loading)return;setLoading(true);setError('');try{
  const result=await supabase.from('fitness_program_versions').select('definition').eq('program_id',id).eq('version',version).maybeSingle();
  let program=result.data?.definition as SharedProgram|undefined;
  if(!program){const response=await fetch(`/api/program-catalog?id=${encodeURIComponent(id)}&version=${version}`);if(!response.ok)throw new Error('Could not load program information. Try again.');program=(await response.json()).definition;}
  if(!program||program.id!==id||program.version!==version)throw new Error('Could not load this program version. Try again.');
  if(mounted.current)setDefinition(withCardioProgramming(program));
 }catch(cause){if(mounted.current)setError(cause instanceof Error?cause.message:'Could not load program information.');}finally{if(mounted.current)setLoading(false);}};
 return <span className={styles.catalogInfo} onClick={event=>event.stopPropagation()} onKeyDown={event=>event.stopPropagation()}><button type="button" className={styles.info} aria-label={`View ${title} information`} aria-haspopup="dialog" aria-busy={loading} disabled={loading} onClick={()=>void open()}><Info aria-hidden="true"/></button>{error&&<small role="alert">{error}</small>}{definition&&<ProgramAssessment program={definition} initialOpen hideTrigger onDismiss={()=>setDefinition(null)}/>}</span>;
}
