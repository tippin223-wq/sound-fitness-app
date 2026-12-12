"use client";
import {useEffect,useRef,type ReactNode} from 'react';
import {ChevronUp,ChevronDown,ChevronLeft,ChevronRight} from 'lucide-react';
import styles from './ProgramWorkoutReview.module.css';

export default function ExerciseAdderCategoryRail({children,categories,activeCategory,onCategoryChange,horizontal=false}:{children:ReactNode;categories:string[];activeCategory?:string;onCategoryChange:(category:string)=>void;horizontal?:boolean}){
 const rail=useRef<HTMLElement>(null);
 const index=categories.indexOf(activeCategory||'');
 useEffect(()=>{
  const node=rail.current;if(!node)return;
  const selected=node.querySelector<HTMLElement>('[aria-pressed="true"]');if(!selected)return;
  const bounds=node.getBoundingClientRect(),item=selected.getBoundingClientRect();
  node.scrollTo({...horizontal?{left:node.scrollLeft+item.left-bounds.left-(node.clientWidth-item.width)/2}:{top:node.scrollTop+item.top-bounds.top-(node.clientHeight-item.height)/2},behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 },[activeCategory,categories.length,horizontal]);
 const move=(direction:number)=>{
  const next=index+direction;if(next>=0&&next<categories.length)onCategoryChange(categories[next]);
 };
 return <div className={horizontal?styles.adderDomainRow:styles.adderCategoryColumn}>
  <button type="button" className={styles.adderCategoryArrow} aria-label="Previous exercise category" disabled={index<=0} onClick={()=>move(-1)}>{horizontal?<ChevronLeft aria-hidden="true"/>:<ChevronUp aria-hidden="true"/>}</button>
  <nav ref={rail} className={horizontal?styles.exerciseDomainTabs:styles.adderCategoryRail} aria-label={horizontal?"Main exercise categories":"Add exercise categories"}>{children}</nav>
  <button type="button" className={styles.adderCategoryArrow} aria-label="Next exercise category" disabled={index<0||index>=categories.length-1} onClick={()=>move(1)}>{horizontal?<ChevronRight aria-hidden="true"/>:<ChevronDown aria-hidden="true"/>}</button>
 </div>;
}
