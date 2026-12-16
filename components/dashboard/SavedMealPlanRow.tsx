"use client";

import {Apple,CalendarDays,ChevronRight,Utensils} from "lucide-react";
import type {LocalWeeklyPlan} from "@/lib/localData/workoutPlanData";
import type {SharedProgram} from "@/lib/programs/types";
import {savedMenu} from "@/lib/nutrition/savedMenu";
import {planMealTotals} from "@/lib/nutrition/planMealTotals";
import {inspectMealHistory} from "@/lib/planning/meals";
import styles from "@/app/dashboard/training-plans/training-plans.module.css";

export default function SavedMealPlanRow({plan,definition,onOpen}:{plan:LocalWeeklyPlan;definition?:SharedProgram;onOpen:()=>void}){
  const menu=savedMenu(plan,definition);
  const history=inspectMealHistory();
  const meals=menu?planMealTotals(menu.activities,plan.weekStartDate,history.meals):null;
  return <div className={styles.programSaved}>
    <button type="button" className={styles.mealPlanRow} aria-haspopup="dialog" onClick={onOpen}>
      <span className={styles.sessionsRemaining}><b>{history.issue||!meals?.total?'—':meals.remaining}</b><small>meals remaining</small></span>
      <span className={styles.mealIdentity}>
        <strong><Apple aria-hidden="true"/>{plan.title}</strong>
        <span className={styles.savedPlanFacts}>
          {meals?.total?<span><Utensils aria-hidden="true"/><b>{meals.total}</b> meals</span>:null}
          {menu&&<span><CalendarDays aria-hidden="true"/><b>{menu.weeks}</b> {menu.weeks===1?'week':'weeks'}</span>}
        </span>
      </span>
      <span className={styles.mealDetailsAction}>Meal plan details <ChevronRight aria-hidden="true"/></span>
    </button>
  </div>;
}
