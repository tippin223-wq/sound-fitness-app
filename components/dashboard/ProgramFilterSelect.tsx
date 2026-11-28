"use client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Check,ChevronDown} from "lucide-react";
import styles from "./ProgramFilterSelect.module.css";
type Option={value:string;label:string;selectedLabel?:string};
export default function ProgramFilterSelect({label,value,options,onChange,color="#67e8f9"}:{label:string;value:string;options:Option[];onChange:(value:string)=>void;color?:string}){
 const [open,setOpen]=useState(false),[position,setPosition]=useState({top:0,left:0,width:240,maxHeight:260});
 const trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null);
 const selected=options.find(option=>option.value===value);
 useLayoutEffect(()=>{if(!open)return;const place=()=>{const box=trigger.current?.getBoundingClientRect();if(!box)return;const width=Math.min(Math.max(box.width,240),window.innerWidth-24);
 const desiredHeight=Math.min(300,menu.current?.scrollHeight || options.length*40+10);
 const below=Math.max(0,window.innerHeight-box.bottom-17),above=Math.max(0,box.top-17);
 const opensAbove=below<desiredHeight&&above>below;
 const maxHeight=Math.min(desiredHeight,opensAbove?above:below);
 setPosition({top:opensAbove?Math.max(12,box.top-5-maxHeight):box.bottom+5,left:Math.max(12,Math.min(box.left,window.innerWidth-width-12)),width,maxHeight});};place();window.addEventListener("resize",place);document.addEventListener("scroll",place,true);return()=>{window.removeEventListener("resize",place);document.removeEventListener("scroll",place,true);};},[open,options.length]);
 useLayoutEffect(()=>{if(open)menu.current?.querySelector<HTMLButtonElement>(`[role="option"][aria-selected="true"]`)?.focus();},[open]);
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{const target=event.target as Node;if(!menu.current?.contains(target)&&!trigger.current?.contains(target))setOpen(false);};document.addEventListener("pointerdown",outside,true);return()=>document.removeEventListener("pointerdown",outside,true);},[open]);
 const choose=(next:string)=>{onChange(next);setOpen(false);trigger.current?.focus();};
 return <><button ref={trigger} type="button" className={styles.trigger} style={{"--filter-accent":color} as import("react").CSSProperties} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(value=>!value)} onKeyDown={event=>{if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();setOpen(true);}}}><span>{selected?.selectedLabel || selected?.label || "Choose"}</span><ChevronDown aria-hidden="true"/></button>
 {open&&createPortal(<div ref={menu} role="listbox" aria-label={label} data-program-filter-options className={styles.menu} style={{...position,"--filter-accent":color} as import("react").CSSProperties} onKeyDown={event=>{
  const buttons=[...menu.current!.querySelectorAll<HTMLButtonElement>('[role="option"]')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setOpen(false);trigger.current?.focus();}
  else if(["ArrowDown","ArrowUp","Home","End"].includes(event.key)){event.preventDefault();const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(index+(event.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length;buttons[next]?.focus();}
  else if(event.key==="Tab")setOpen(false);
 }}>{options.map(option=><button type="button" key={option.value} role="option" aria-selected={value===option.value} onClick={()=>choose(option.value)}><span>{option.label}</span>{value===option.value&&<Check aria-hidden="true"/>}</button>)}</div>,trigger.current?.closest("dialog") || document.body)}</>;
}
