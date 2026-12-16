"use client";
import {createPortal} from "react-dom";
import {Check,Plus,LayoutGrid,X} from "lucide-react";
import type {CSSProperties} from "react";
import styles from "./TrainingPlanSavedDialog.module.css";
export default function TrainingPlanSavedDialog({title,nutrition=false,onCreateAnother,onReturn,onClose}:{title:string;nutrition?:boolean;onCreateAnother?:()=>void;onReturn:()=>void;onClose:()=>void}) {
 return createPortal(<dialog className={styles.dialog} aria-label={nutrition?"Nutrition plan saved":"Training plan saved"} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={onClose}><div className={styles.confetti} aria-hidden="true">{Array.from({length:28},(_,index)=><i key={index} style={{"--x":`${(index*37)%100}%`,"--delay":`${index%7*.08}s`,"--drift":`${(index%2?1:-1)*(12+index%5*8)}px`,"--color":["#e879f9","#fbbf24","#38bdf8","#6ee7b7"][index%4]} as CSSProperties}/>)}</div><button type="button" className={styles.close} aria-label="Close save celebration" onClick={onClose}><X/></button><div className={styles.successIcon}><Check aria-hidden="true"/></div><h2>Your {nutrition?"nutrition":"training"} plan is saved!</h2><p className={styles.planName}>{title}</p><p>Ready for your next step?</p><div className={styles.actions}>{onCreateAnother&&<button type="button" onClick={onCreateAnother}><Plus aria-hidden="true"/>Create another {nutrition?"nutrition":"training"} plan</button>}<button type="button" onClick={onReturn}><LayoutGrid aria-hidden="true"/>Back to training plans</button></div></dialog>,document.body);
}
