"use client";
import {useEffect,useRef,useState} from "react";
import {Grape,Beef,Carrot,Leaf,Fish,WheatOff,MilkOff,NutOff,MoonStar,CookingPot,UtensilsCrossed} from 'lucide-react';
import {compactDietaryLabels} from '@/lib/nutrition/dietaryLabels';
import styles from './DietaryRestrictionBadges.module.css';
const visuals:Record<string,{Icon:typeof Leaf;color:string}>={Mediterranean:{Icon:Grape,color:'#a78bfa'},Omnivore:{Icon:Beef,color:'#f472b6'},Vegetarian:{Icon:Carrot,color:'#fb923c'},Vegan:{Icon:Leaf,color:'#4ade80'},Pescatarian:{Icon:Fish,color:'#38bdf8'},'Gluten-free':{Icon:WheatOff,color:'#fbbf24'},'Dairy-free':{Icon:MilkOff,color:'#c4b5fd'},'Nut-free':{Icon:NutOff,color:'#fb7185'},Halal:{Icon:MoonStar,color:'#2dd4bf'},Kosher:{Icon:CookingPot,color:'#f0abfc'}};
export function nutritionProgramTitle(title:string,restrictions:string[]=[]){return restrictions.reduce((name,label)=>name.toLowerCase().startsWith(label.toLowerCase()+' ')?name.slice(label.length+1):name,title);}
export default function DietaryRestrictionBadges({restrictions,active=true,onCycleEnd}:{restrictions:string[];active?:boolean;onCycleEnd?:()=>void}){
 const labels=compactDietaryLabels(restrictions);
 const viewport=useRef<HTMLDivElement>(null),track=useRef<HTMLDivElement>(null);
 const [overflow,setOverflow]=useState(0),[width,setWidth]=useState(0);
 const onEnd=useRef(onCycleEnd);onEnd.current=onCycleEnd;
 useEffect(()=>{const measure=()=>{const size=viewport.current?.clientWidth||0;setWidth(size);setOverflow(Math.max(0,(track.current?.scrollWidth||0)-size));};measure();const observer=new ResizeObserver(measure);if(viewport.current)observer.observe(viewport.current);if(track.current)observer.observe(track.current);return()=>observer.disconnect();},[restrictions.join('|')]);
 useEffect(()=>{if(!active)return;if(overflow>0&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const timer=setTimeout(()=>onEnd.current?.(),3500);return()=>clearTimeout(timer);},[active,overflow]);
 if(!restrictions.length)return null;
 return <div ref={viewport} className={styles.restrictions} data-overflow={overflow>0||undefined} data-active={active||undefined} aria-label="Menu dietary labels" title={restrictions.join(", ")} tabIndex={overflow>0?0:undefined} style={{"--diet-width":`${width}px`,"--diet-travel":`${-overflow}px`,"--diet-duration":`${Math.max(8,labels.length*3)}s`} as React.CSSProperties}><div ref={track} onAnimationEnd={event=>{if(active&&event.target===event.currentTarget)onEnd.current?.();}}>{labels.map(label=>{const {Icon,color}=visuals[label]||{Icon:UtensilsCrossed,color:'#94a3b8'};return <span key={label} style={{'--diet-color':color} as React.CSSProperties}><Icon aria-hidden="true"/><b>{label}</b></span>;})}</div></div>;
}
