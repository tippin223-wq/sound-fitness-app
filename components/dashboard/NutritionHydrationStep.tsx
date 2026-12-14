"use client";
import {useState} from 'react';
import {ChevronRight,Sparkles} from 'lucide-react';
import type {SharedProgram} from '@/lib/programs/types';
import HydrationLogo from './HydrationLogo';
import PlanRuleInfo from './PlanRuleInfo';
import styles from './NutritionProgramReview.module.css';
import reviewStyles from './ProgramWorkoutReview.module.css';
export default function NutritionHydrationStep({program,recommendation,fromGoal,onChange,onProceed,ready}:{program:SharedProgram;recommendation:number;fromGoal:boolean;onChange:(program:SharedProgram)=>void;onProceed:()=>void;ready:boolean}){
 const saved=program.activities.find(a=>a.kind==='hydration')?.hydrationOunces;
 const [draft,setDraft]=useState(String(saved??recommendation));
 const apply=(amount:number)=>onChange({...program,activities:program.activities.map(a=>a.kind==='hydration'?{...a,hydrationOunces:amount}:a)});
 return <section className={styles.review} aria-label="Hydration plan"><div className={styles.mealHeading}><h3><HydrationLogo viewBox="0 5 24 15" className={styles.hydrationLogo} aria-hidden="true"/>Daily hydration</h3><PlanRuleInfo title="Hydration recommendation" description={fromGoal?'Uses the hydration target from your linked goal. Adjust for your own needs and any individual fluid guidance.':'64 US fluid ounces (about 1.89 litres) is the app’s editable starting value, not a calculated personal requirement. General NHS guidance suggests 6–8 cups or glasses of fluid daily; needs vary with activity and conditions. Follow any individual fluid guidance.'}/></div><p><Sparkles size={15}/> {fromGoal?'Your goal target':'Suggested starting point'} · <b>{recommendation} fl oz / day</b></p><label className={styles.hydrationAmount}><input aria-label="Daily hydration in fluid ounces" type="number" min="1" step="1" value={draft} onChange={event=>{setDraft(event.target.value);const amount=event.target.valueAsNumber;if(Number.isFinite(amount)&&amount>0)apply(amount);}}/><span>fl oz / day</span></label><p>Applies to each day of your meal plan.</p>{!saved&&<button className={styles.edit} type="button" onClick={()=>{const amount=Number(draft);if(Number.isFinite(amount)&&amount>0)apply(amount);}}>Use this daily target</button>}<a className={styles.source} href="https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/" target="_blank" rel="noreferrer">Hydration guidance</a><div className={reviewStyles.sessionExerciseActions}><button type="button" className={reviewStyles.reviewProceed} disabled={!ready||!Number(draft)} onClick={onProceed}>Proceed<ChevronRight/></button></div></section>;
}
