import type {CSSProperties,ReactNode} from "react";
import styles from "@/app/dashboard/goals/goals.module.css";
export function GoalPromptParticles(){return <span className={styles.goalPromptParticles} aria-hidden="true">{Array.from({length:14},(_,index)=><i key={index} style={{"--particle-x":`${5+index*6.9}%`,"--particle-drift":`${index%2?-5-index%5:5+index%5}px`,"--particle-delay":`${index*-.27}s`,"--particle-color":["#fbbf24","#fff3a3","#fb923c","#a5f3fc","#f0abfc"][index%5],"--particle-size":`${index%3===0?4:2}px`} as CSSProperties}/>)}</span>;}
export default function GoalPromptEffect({active,children}:{active?:boolean;children:ReactNode}){
 const text=typeof children==="string"?children:null;
 return <span className={styles.goalPromptEffect} data-active={active || undefined} aria-label={text || undefined}><span aria-hidden={text?true:undefined}>{active&&text?text.split(" ").map((word,wordIndex,words)=><span className={styles.goalPromptWord} key={wordIndex}>{Array.from(word).map((letter,index)=>{const offset=words.slice(0,wordIndex).reduce((total,item)=>total+item.length+1,0)+index;return <span className={styles.goalPromptLetter} key={index} style={{animationDelay:`${offset*-.085}s`}}>{letter}</span>;})}{wordIndex<words.length-1?"\u00a0":""}</span>):children}</span>{active&&<GoalPromptParticles/>}</span>;
}
