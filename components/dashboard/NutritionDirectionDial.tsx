"use client";
import {ChevronLeft,ChevronRight,Flame,Leaf,BicepsFlexed} from 'lucide-react';
import {setNutritionDirection} from '@/lib/nutrition/nutritionProgramDirection';
import {eatingDirections,portionPercent,type EatingDirection} from '@/lib/nutrition/portionLevels';
import type {SharedProgram} from '@/lib/programs/types';
import styles from './NutritionDirectionDial.module.css';

const appearance = {
  'Fat Loss': {color:'#fb7185', Icon:Flame},
  'Gentle Loss': {color:'#fdba74', Icon:Flame},
  'Sustainable Eating': {color:'#6ee7b7', Icon:Leaf},
  'Gentle Gain': {color:'#fde68a', Icon:BicepsFlexed},
  'Muscle Gain': {color:'#fbbf24', Icon:BicepsFlexed},
} satisfies Record<EatingDirection,{color:string; Icon:typeof Leaf}>;

const last = eatingDirections.length-1;
const step = Math.PI/eatingDirections.length;

export default function NutritionDirectionDial({program,onChange}:{program:SharedProgram;onChange:(program:SharedProgram)=>void}){
  const direction = program.nutritionDirection || 'Sustainable Eating';
  const index = eatingDirections.indexOf(direction);
  const {color,Icon} = appearance[direction];
  const choose = (value:number) => {
    const next = eatingDirections[Math.max(0,Math.min(last,value))];
    if(next!==direction) onChange(setNutritionDirection(program,next));
  };
  return <div className={styles.dial} style={{'--direction-color':color} as React.CSSProperties}>
    <svg viewBox="0 0 100 56" role="slider" tabIndex={0} aria-label="Program eating goal"
      aria-valuemin={0} aria-valuemax={last} aria-valuenow={index} aria-valuetext={direction}
      onKeyDown={event=>{
        const keys:Record<string,number> = {Home:0,End:last,ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1};
        if(Object.hasOwn(keys,event.key)){event.preventDefault();choose(keys[event.key]);}
      }}
      onClick={event=>{
        // Select by angle so the touch zones follow the curved segments.
        const matrix = event.currentTarget.getScreenCTM();
        if(!matrix)return;
        const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
        const angle = Math.atan2(Math.max(0,50-point.y),50-point.x);
        choose(Math.floor(angle/step));
      }}>
      {eatingDirections.map((label,i)=>{
        const start = Math.PI+i*step+.08, end = Math.PI+(i+1)*step-.08;
        return <path key={label} d={`M ${(50+44*Math.cos(start)).toFixed(3)} ${(50+44*Math.sin(start)).toFixed(3)} A 44 44 0 0 1 ${(50+44*Math.cos(end)).toFixed(3)} ${(50+44*Math.sin(end)).toFixed(3)}`}
          stroke={appearance[label].color} strokeWidth={i===index?7:4} opacity={i===index?1:.4} fill="none" strokeLinecap="round"/>;
      })}
    </svg>
    <Icon className={styles.icon}/>
    <div className={styles.choice}>
      <button type="button" disabled={index===0} aria-label="Lower program portions" onClick={()=>choose(index-1)}><ChevronLeft/></button>
      <span>{direction}</span>
      <button type="button" disabled={index===last} aria-label="Higher program portions" onClick={()=>choose(index+1)}><ChevronRight/></button>
    </div>
    <small>{portionPercent[direction]}% core portions</small>
  </div>;
}
