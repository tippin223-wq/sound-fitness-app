"use client";
import {useId,useRef,useState} from "react";
import {House,Building2,Trees,Waves,Goal,Timer,BriefcaseBusiness,MapPin,ChevronDown,Check} from 'lucide-react';
import {programLocation,programLocationOptions,type ProgramLocationKind} from '@/lib/programs/programLocation';
import type {CatalogProgram} from '@/lib/programs/programTaxonomy';
import styles from './ProgramWorkoutReview.module.css';
const icons={home:House,gym:Building2,outdoors:Trees,pool:Waves,court:Goal,track:Timer,travel:BriefcaseBusiness,flexible:MapPin} satisfies Record<ProgramLocationKind,typeof House>;
export default function ProgramLocationBadge({program,onLocationChange}:{program:CatalogProgram & {id?:string;preferredLocation?:ProgramLocationKind};onLocationChange?:(location:ProgramLocationKind)=>void}){
 const id=useId(),popup=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:12,top:12,width:320,maxHeight:300});
 const location=programLocation(program),Icon=icons[location.kind];
 const place=(button:HTMLElement)=>{const rect=button.getBoundingClientRect(),viewport=window.visualViewport,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight,w=Math.min(320,width-24),h=Math.min(280,height-24);const below=rect.bottom+7;setPosition({left:Math.max(left+12,Math.min(rect.left,left+width-w-12)),top:Math.max(top+12,Math.min(below+h<=top+height-12?below:rect.top-h-7,top+height-h-12)),width:w,maxHeight:h});};
 if(program.id?.startsWith('custom-')&&onLocationChange)return <><button type="button" className={`${styles.programLocationBadge} ${styles.programLocationTrigger}`} aria-label={`Program location: ${location.label}`} aria-haspopup="menu" popoverTarget={id} onClick={event=>place(event.currentTarget)}><Icon aria-hidden="true"/><span>{location.label}</span><ChevronDown aria-hidden="true"/></button><div ref={popup} id={id} popover="auto" role="menu" aria-label="Choose program location" className={styles.programLocationMenu} style={position}><h3><MapPin aria-hidden="true"/>Training setting</h3><div>{programLocationOptions.map(option=>{const OptionIcon=icons[option.kind],selected=(program.preferredLocation||location.kind)===option.kind;return <button type="button" role="menuitemradio" aria-checked={selected} key={option.kind} title={option.detail} onClick={()=>{onLocationChange(option.kind);popup.current?.hidePopover();}}><OptionIcon aria-hidden="true"/><span>{option.label}</span>{selected&&<Check aria-hidden="true"/>}</button>;})}</div></div></>;
 return <span className={styles.programLocationBadge} title={location.detail} aria-label={`Suggested location: ${location.label}. ${location.detail}`}><Icon aria-hidden="true"/>{location.label}</span>;
}
