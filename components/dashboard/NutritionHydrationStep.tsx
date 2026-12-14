"use client";
import {useId, useState, type PointerEvent} from 'react';
import {ChevronRight, ExternalLink} from 'lucide-react';
import {nutritionTargetLimits} from '@/lib/planning/nutritionTargetLimits';
import type {SharedProgram} from '@/lib/programs/types';
import HydrationLogo from './HydrationLogo';
import PlanRuleInfo from './PlanRuleInfo';
import styles from './NutritionHydrationStep.module.css';

const maximum = nutritionTargetLimits.waterGoal;
const clamp = (value:number) => Math.min(maximum, Math.max(1, value));
const arc = 'M24 160 A136 136 0 0 1 296 160';

const gallonOunces = 128;
const bottleOunces = 16.9;
const isValid = (value:number) => Number.isInteger(value)&&value>=1&&value<=maximum;

function HydrationEstimate({ounces}:{ounces:number}){
  const gallons = Math.floor(ounces/gallonOunces);
  const remainder = ounces%gallonOunces;
  const gallonLabel = `${gallons} gallon${gallons===1?'':'s'}`;
  const quarters = Math.round(4*remainder/bottleOunces);
  const whole = Math.floor(quarters/4);
  const fraction = ['', '¼', '½', '¾'][quarters%4];
  const bottles = quarters
    ? `${gallons?'about':'About'} ${whole||''}${fraction} ${quarters<=4?'bottle':'bottles'}`
    : gallons?'less than ¼ bottle':'Less than ¼ bottle';
  return <>
    <WaterRow gallons={gallons} remainder={remainder} quarters={quarters}/>
    <strong>{gallons ? gallonLabel+(remainder?' + '+bottles:'') : bottles}</strong>
    <span>{remainder?`${bottleOunces} fl oz (500 mL) per bottle`:`${ounces} US fl oz`}</span>
  </>;
}

function WaterRow({gallons,remainder,quarters}:{gallons:number;remainder:number;quarters:number}){
  const id = useId();
  // Match the rounded label so 17 fl oz shows one bottle without a sliver of a second.
  const bottles = remainder ? Math.max(1,Math.ceil(quarters/4)) : 0;
  const width = gallons*48+bottles*28;
  const outline = 'M9 6h10v4c0 4 5 5 5 10v22q0 4-4 4H8q-4 0-4-4V20c0-5 5-6 5-10Z';
  return <svg className={styles.waterRow} aria-hidden="true" viewBox={`0 0 ${width} 48`} width={width}>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#67e8f9"/><stop offset="1" stopColor="#0284ee"/>
      </linearGradient>
      <clipPath id={id+'-body'}><path d={outline}/></clipPath>
    </defs>
    {Array.from({length:gallons},(_,i)=><g key={'jug'+i} transform={`translate(${i*48} 0)`}>
      <path d="M10 6h13v5h8q5 0 8 6l4 9v15q0 5-5 5H9q-5 0-5-5V22q0-6 6-10ZM26 15v9h12l-4-7q-1-2-4-2Z"
        fillRule="evenodd" fill={`url(#${id})`} stroke="#bae6fd" strokeWidth="1.5"/>
      <rect x="9" y="1" width="15" height="5" rx="2" fill="#a5f3fc"/>
      <text x="23" y="39" fontSize="11" fontWeight="900" fill="#082f49" textAnchor="middle">1 gal</text>
    </g>)}
    {Array.from({length:bottles},(_,i)=>{
      const level = Math.min(1,remainder/bottleOunces-i);
      const y = 46-40*level;
      return <g key={'bottle'+i} transform={`translate(${gallons*48+i*28} 0)`}>
        <path d={outline} fill="#13344c"/>
        <path d={`M2 ${y}q6 -2 12 0t12 0v42H2Z`} clipPath={`url(#${id}-body)`} fill={`url(#${id})`}/>
        <path d={outline} fill="none" stroke="#a5f3fc" strokeWidth="1.5"/>
        <rect x="8" y="1" width="12" height="5" rx="1.5" fill="#a5f3fc"/>
        <path d="M5 23h18M5 34h18M8 19v21" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round"/>
      </g>;
    })}
  </svg>;
}

function WaterDial({value, onSelect}:{value:number; onSelect:(amount:number)=>void}) {
  const gradient = useId();
  const fraction = (value-1)/(maximum-1);
  function select(event:PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX-box.left-box.width/2;
    const y = Math.max(0, box.top+box.width/2-event.clientY);
    const angle = Math.atan2(y,x);
    onSelect(Math.round(1+(maximum-1)*(1-angle/Math.PI)));
  }
  return <div className={styles.slider} role="slider" tabIndex={0} aria-label="Daily hydration dial"
    aria-valuemin={1} aria-valuemax={maximum} aria-valuenow={value} aria-valuetext={value+' fluid ounces per day'}
    onPointerDown={event=>{
      if(!event.isPrimary||event.button!==0)return;
      event.currentTarget.setPointerCapture(event.pointerId);
      select(event);
    }}
    onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))select(event);}}
    onKeyDown={event=>{
      const keys:Record<string,number>={ArrowLeft:value-1,ArrowDown:value-1,ArrowRight:value+1,ArrowUp:value+1,
        Home:1,End:maximum,PageDown:value-10,PageUp:value+10};
      if(Object.hasOwn(keys,event.key)){event.preventDefault();onSelect(clamp(keys[event.key]));}
    }}>
    <svg viewBox="0 0 320 194" aria-hidden="true">
      <defs><linearGradient id={gradient} x1="0" x2="1">
        <stop stopColor="#478aff"/><stop offset=".55" stopColor="#22d3ee"/><stop offset="1" stopColor="#99f6e4"/>
      </linearGradient></defs>
      <g fill="none" strokeLinecap="round">
        <path d={arc} stroke="#122338" strokeWidth="20"/>
        <path d={arc} stroke="#284660" strokeWidth="13"/>
        <path d={arc} stroke={`url(#${gradient})`} strokeWidth="13" pathLength="1" strokeDasharray={fraction+' 1'}/>
      </g>
      {Array.from({length:41},(_,i)=><path key={i} transform={`rotate(${i*4.5} 160 160)`}
        d={i%5===0?'M40 160h10':'M40 160h5'} stroke={i/40<=fraction?'#a5f3fc':'#56748d'} strokeWidth="2"/>)}
      <circle cx="24" cy="160" r="10" fill="#0891b2" stroke="white" strokeWidth="4"
        transform={`rotate(${180*fraction} 160 160)`} className={styles.thumb}/>
      <g textAnchor="middle" fill="#bae6fd" fontSize="14"><text x="24" y="190">1</text><text x="296" y="190">{maximum}</text></g>
    </svg>
  </div>;
}

type Props = {
  program:SharedProgram; recommendation:number; fromGoal:boolean;
  onChange:(program:SharedProgram)=>void; onProceed:()=>void; ready:boolean;
};

export default function NutritionHydrationStep({program,recommendation,fromGoal,onChange,onProceed,ready}:Props){
  const days = program.activities.filter(a=>a.kind==='hydration');
  const saved = days[0]?.hydrationOunces;
  const [draft,setDraft] = useState(String(saved??recommendation));
  const amount = Number(draft);
  const valid = isValid(amount);
  const selected = valid&&days.length>0&&days.every(day=>day.hydrationOunces===amount);
  function select(value:string){
    setDraft(value);
    const ounces = Number(value);
    if(!isValid(ounces)||days.every(day=>day.hydrationOunces===ounces))return;
    onChange({...program,activities:program.activities.map(a=>a.kind==='hydration'?{...a,hydrationOunces:ounces}:a)});
  }
  return <section className={styles.panel} aria-label="Hydration plan">
    <div className={styles.heading}>
      <h3><HydrationLogo viewBox="0 5 24 15" aria-hidden="true"/>Daily hydration</h3>
      <PlanRuleInfo title="Hydration recommendation" description={fromGoal?'Uses the hydration target from your linked goal. Adjust for your own needs and any individual fluid guidance.':'64 US fluid ounces (about 1.89 litres) is the app’s editable starting value. General NHS guidance suggests 6–8 cups or glasses of fluid daily. Needs vary with activity and conditions. Follow any individual fluid guidance.'}/>
    </div>
    <button type="button" className={styles.goal} onClick={()=>select(String(recommendation))}>
      {fromGoal?'Your goal':'Suggested starting point'} <b>{recommendation} fl oz / day</b>
    </button>
    <div className={styles.dial}>
      <WaterDial value={clamp(Math.round(amount||recommendation))} onSelect={n=>select(String(n))}/>
      <label className={styles.amount}>
        <input aria-label="Daily hydration in fluid ounces" type="number" inputMode="numeric" min="1" max={maximum}
          step="1" value={draft} aria-invalid={!valid} onChange={event=>select(event.target.value)}
          onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/>
        fl oz / day
      </label>
    </div>
    <div className={styles.estimate} aria-live="polite" aria-atomic="true">
      {valid?<HydrationEstimate ounces={amount}/>:
        <span>{`Enter a whole number from 1 to ${maximum}.`}</span>}
    </div>
    <div className={styles.hint}>
      {selected?'Applied to every day of your plan.':'Tap the target, drag the dial or type an amount.'}
    </div>
    <a className={styles.guide} href="https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/" target="_blank" rel="noreferrer">Hydration guidance <ExternalLink size={15}/></a>
    <button type="button" className={styles.proceed} disabled={!ready||!selected} onClick={onProceed}>Proceed<ChevronRight/></button>
  </section>;
}
