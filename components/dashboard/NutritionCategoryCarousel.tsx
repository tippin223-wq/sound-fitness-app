"use client";
import {useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {Apple,ChevronLeft,ChevronRight,Info} from 'lucide-react';
import styles from './NutritionCategoryCarousel.module.css';
import {eatingDirections,portionPercent} from '@/lib/nutrition/portionLevels';
export function nutritionCalorieReference(category:string,maintenance:number|null){
 const baseline=maintenance?`≈${maintenance.toLocaleString()} kcal/day`:'your maintenance needs';
 if(category==='Gentle Loss')return `Slightly below ${baseline}`;
 if(category==='Gentle Gain')return `Slightly above ${baseline}`;
 if(category==='Fat Loss')return `Below ${baseline}`;
 if(category==='Muscle Gain')return `Above ${baseline}`;
 if(category==='Training Fuel & Performance')return maintenance?`Around ${baseline} or higher on demanding days`:'Maintenance or higher for training demands';
 return maintenance?`Around ${baseline}`:'Around maintenance for your body size';
}
export default function NutritionCategoryCarousel({categories,selected,onChange,onInfo,maintenance}:{categories:Array<{label:string;Icon:typeof Apple;color:string;photo:string;count:number}>;selected:string[];onChange:(labels:string[])=>void;onInfo:(label:string)=>void;maintenance:number|null}){
 const ordered=eatingDirections.flatMap(label=>categories.filter(category=>category.label===label).map(category=>({...category,label})));
 const selectedIndex=ordered.findIndex(item=>selected.includes(item.label));
 const [preview,setPreview]=useState(eatingDirections.indexOf('Sustainable Eating'));
 const index=selectedIndex>=0?selectedIndex:Math.min(preview,ordered.length-1),current=ordered[index];
 const dragging=useRef<number|null>(null);
 const choose=(value:number)=>{const next=Math.max(0,Math.min(ordered.length-1,value));if(!ordered[next])return;setPreview(next);onChange([ordered[next].label]);};
 const point=(angle:number)=>{const radians=angle*Math.PI/180;return {x:160+125*Math.cos(radians),y:150+125*Math.sin(radians)};};
 const step=180/ordered.length,last=ordered.length-1;
 const fromPointer=(event:PointerEvent<SVGSVGElement>)=>{const rect=event.currentTarget.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*320-160,y=(event.clientY-rect.top)/rect.height*180-150;const angle=Math.max(0,Math.min(180,Math.atan2(x,-y)*180/Math.PI+90));choose(Math.min(last,Math.floor(angle/step)));};
 if(!current)return null;const Icon=current.Icon,marker=point(180+(index+.5)*step);
 return <div className={styles.carousel} style={{'--nutrition-color':current.color} as CSSProperties}><header><button type="button" aria-label="Lower-calorie nutrition direction" disabled={index===0} onClick={()=>choose(index-1)}><ChevronLeft/></button><h3>Nutrition direction<small>Choose your calorie direction</small></h3><button type="button" aria-label="Higher-calorie nutrition direction" disabled={index===ordered.length-1} onClick={()=>choose(index+1)}><ChevronRight/></button></header><div className={styles.semicircle}><svg viewBox="0 0 320 180" role="slider" tabIndex={0} aria-label="Nutrition calorie direction" aria-valuemin={0} aria-valuemax={last} aria-valuenow={index} aria-valuetext={current.label} onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();dragging.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);fromPointer(event);}} onPointerMove={event=>{if(dragging.current===event.pointerId)fromPointer(event);}} onPointerUp={event=>{dragging.current=null;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={()=>{dragging.current=null;}} onLostPointerCapture={()=>{dragging.current=null;}} onKeyDown={event=>{if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End','Enter',' '].includes(event.key)){event.preventDefault();choose(event.key==='Home'?0:event.key==='End'?last:event.key==='Enter'||event.key===' '?index:index+(['ArrowLeft','ArrowDown'].includes(event.key)?-1:1));}}}>{ordered.map((item,i)=>{const start=point(185+i*step),end=point(175+(i+1)*step);return <path key={item.label} d={`M ${start.x} ${start.y} A 125 125 0 0 1 ${end.x} ${end.y}`} fill="none" stroke={item.color} strokeWidth={i===index?15:11} strokeLinecap="round" opacity={i===index?1:.48}/>;})}<circle cx={marker.x} cy={marker.y} r="8" fill={current.color} stroke="#f8fafc" strokeWidth="2"/></svg><button type="button" className={styles.centerChoice} aria-label={`Choose ${current.label}`} onClick={()=>choose(index)}><Icon key={current.label} aria-hidden="true"/><strong>{current.label}</strong></button></div><div className={styles.directionLabels}>{ordered.map((item,i)=><button key={item.label} type="button" style={{color:item.color}} aria-pressed={selected.includes(item.label)} onClick={()=>choose(i)}>{item.label.replace(' ','\n')}</button>)}</div><div className={styles.directionReference}><span>{nutritionCalorieReference(current.label,maintenance)}</span><button type="button" aria-label={`About ${current.label}`} onClick={()=>onInfo(current.label)}><Info/></button><small>{portionPercent[current.label]}% core portions · {current.count} programs</small>{selectedIndex<0&&<button type="button" className={styles.confirmDirection} onClick={()=>choose(index)}>Choose {current.label}</button>}</div><p>Portions scale from the base menu. Your daily calorie needs may differ.</p></div>;
}
