"use client";
import {useState} from "react";
import {createPortal} from "react-dom";
import {Info,X} from "lucide-react";
import styles from "./StrengthPlanBuilder.module.css";
export default function PlanRuleInfo({title,description,status}:{title:string;description:string;status?:string}){
 const [open,setOpen]=useState(false);
 return <><button type="button" className={styles.ruleInfoButton} aria-label={`About ${title}`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Info aria-hidden="true"/></button>{open&&createPortal(<dialog className={styles.ruleInfoDialog} aria-label={`About ${title}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setOpen(false)}><button type="button" className={styles.ruleInfoClose} aria-label="Close rule explanation" onClick={()=>setOpen(false)}><X/></button><h2><Info aria-hidden="true"/><span>{title}</span></h2><p>{description}</p>{status&&<small>{status}</small>}</dialog>,document.body)}</>;
}
