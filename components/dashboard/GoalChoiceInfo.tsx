"use client";
import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {Info,X} from "lucide-react";
import styles from "@/app/dashboard/goals/goals.module.css";
export default function GoalChoiceInfo({title,text,children}:{title:string;text?:string;children?:ReactNode}){
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),popup=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false);
 const close=()=>{popup.current?.hidePopover();};
 const position=()=>{const el=popup.current,rect=trigger.current?.getBoundingClientRect();if(!el||!rect)return;if(rect.bottom<0||rect.top>window.innerHeight){el.hidePopover();return;}const width=Math.min(340,window.innerWidth-24);el.style.width=`${width}px`;el.style.left=`${Math.max(12,Math.min(rect.left+rect.width/2-width/2,window.innerWidth-width-12))}px`;const below=window.innerHeight-rect.bottom-20,above=rect.top-20,up=below<160&&above>below;el.style.maxHeight=`${Math.min(window.innerHeight-24,Math.max(80,up?above:below))}px`;const height=el.getBoundingClientRect().height;el.style.top=`${Math.max(12,Math.min(up?rect.top-height-8:rect.bottom+8,window.innerHeight-height-12))}px`;};
 const show=()=>{const el=popup.current;if(!el)return;if(!el.matches(":popover-open"))el.showPopover();position();};
 useEffect(()=>{if(!open)return;window.addEventListener("resize",position);document.addEventListener("scroll",position,true);return()=>{window.removeEventListener("resize",position);document.removeEventListener("scroll",position,true);};},[open]);
 return <><button ref={trigger} type="button" aria-label={`About ${title}`} aria-expanded={open} aria-controls={id} aria-haspopup="dialog" className={styles.goalChoiceInfoTrigger} onClick={()=>{if(popup.current?.matches(":popover-open")){close();return;}show();}}><Info className="size-5" aria-hidden="true"/></button>
 <div ref={popup} id={id} popover="auto" role="dialog" aria-label={`About ${title}`} className={styles.goalChoiceInfoPopup} onToggle={event=>setOpen(event.newState==="open")}><button type="button" aria-label="Close goal information" onClick={close}><X aria-hidden="true"/></button><strong>{title}</strong>{children??<p>{text}</p>}</div></>;
}
