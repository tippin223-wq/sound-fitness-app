"use client";
import {useMemo} from 'react';
import {Check, Pencil} from 'lucide-react';
import type {SharedProgram} from '@/lib/programs/types';
import {nutritionMenuTotals} from '@/lib/nutrition/nutritionProgramDirection';
import styles from './NutritionFinalReview.module.css';

type Props = {
  program:SharedProgram;
  title:string;
  restrictions:string[];
  goal?:string;
  notes:string;
  onNotes:(notes:string)=>void;
  edit:(step:'review-plan'|'execution')=>void;
  onSave:()=>void;
  disabled:boolean;
  saving:boolean;
  saved:boolean;
  issue?:string|null;
};

export default function NutritionFinalReview({program,title,restrictions,goal,notes,onNotes,edit,onSave,disabled,saving,saved,issue}:Props){
  const totals = useMemo(()=>nutritionMenuTotals(program),[program]);
  const days = program.weeks*7;
  const water = program.activities.find(a=>a.kind==='hydration')?.hydrationOunces;
  const average = (total:number|null,unit:string) => total===null?'Unavailable':Math.round(total/days).toLocaleString('en-US')+' '+unit;

  return <section className={styles.review} aria-label="Nutrition plan summary">
    <header>
      <h2>{title||program.title}</h2>
      <p>{program.weeks} {program.weeks===1?'week':'weeks'} · {program.nutritionDirection||'Sustainable Eating'}</p>
    </header>
    <div className={styles.summary}>
      <button type="button" onClick={()=>edit('review-plan')} aria-label="Edit meal plan">
        Daily menu averages <Pencil size={16}/>
      </button>
      <dl className={styles.totals}>
        <div><dt>Calories</dt><dd>{average(totals.calories,'kcal')}</dd></div>
        <div><dt>Protein</dt><dd>{average(totals.protein,'g')}</dd></div>
      </dl>
      <button type="button" onClick={()=>edit('execution')} aria-label="Edit daily hydration">
        Daily hydration <b>{water?water+' fl oz':'Choose amount'}</b><Pencil size={16}/>
      </button>
      <dl className={styles.details}>
        <div><dt>Dietary restrictions</dt><dd>{restrictions.join(', ')||'None selected'}</dd></div>
        {goal&&<div><dt>Linked goal</dt><dd>{goal}</dd></div>}
      </dl>
    </div>
    <label>Notes (optional)
      <textarea rows={2} value={notes} onChange={event=>onNotes(event.target.value)} placeholder="Prep lunches on Sunday"/>
    </label>
    {issue&&<p role="alert">{issue}</p>}
    <button className={styles.confirm} type="button" disabled={disabled||saved} onClick={onSave}>
      <Check size={20}/>{saving?'Saving…':saved?'Nutrition plan saved':'Confirm and save plan'}
    </button>
  </section>;
}
