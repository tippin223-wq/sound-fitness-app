"use client";
import {useEffect,useState,type ReactNode} from "react";
import styles from "@/app/dashboard/goals/goals.module.css";

export default function GoalBankPager({children,label}:{children:ReactNode[];label:string}){
 const [size,setSize]=useState(2),[page,setPage]=useState(0);
 useEffect(()=>{const query=window.matchMedia("(max-width: 640px)");const update=()=>setSize(query.matches?2:3);update();query.addEventListener("change",update);return()=>query.removeEventListener("change",update);},[]);
 const count=Math.ceil(children.length/size),current=Math.min(page,Math.max(0,count-1));
 const pages=count<=7?Array.from({length:count},(_,index)=>index):Array.from(new Set([0,current-1,current,current+1,count-1].filter(index=>index>=0&&index<count))).sort((a,b)=>a-b);
 return <><div className={styles.goalBankPageRows}>{children.slice(current*size,(current+1)*size)}</div>{count>1&&<nav className={styles.goalBankPages} aria-label={`${label} pages`}>{pages.map((index,position)=><span key={index}>{position>0&&index>pages[position-1]+1&&<span aria-hidden="true">…</span>}<button type="button" key={index} aria-label={`${label} page ${index+1}`} aria-current={current===index?"page":undefined} onClick={()=>setPage(index)}>{index+1}</button></span>)}</nav>}</>;
}
