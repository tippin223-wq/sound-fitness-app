"use client";

import {Apple,CalendarDays,ChevronRight,Utensils} from "lucide-react";
import type {LocalWeeklyPlan} from "@/lib/localData/workoutPlanData";
import type {planMealTotals} from "@/lib/nutrition/planMealTotals";
import styles from "@/app/dashboard/training-plans/training-plans.module.css";

export default function SavedMealPlanRow({plan,meals,weeks,issue,onOpen}:{
  plan:LocalWeeklyPlan;meals?:ReturnType<typeof planMealTotals>;weeks?:number;issue:boolean;onOpen:()=>void;
}){
  return <div className={styles.programSaved}>
    <button type="button" className={styles.mealPlanRow} aria-haspopup="dialog" onClick={onOpen}>
      <span className={styles.sessionsRemaining}><b>{issue||!meals?.total?'—':meals.remaining}</b><small>meals remaining</small></span>
      <span className={styles.mealIdentity}>
        <strong><Apple aria-hidden="true"/>{plan.title}</strong>
        <span className={styles.savedPlanFacts}>
          {meals?.total&&(issue||meals.remaining!==meals.total)?<span><Utensils aria-hidden="true"/><b>{meals.total}</b> total meals</span>:null}
          {weeks&&<span><CalendarDays aria-hidden="true"/><b>{weeks}</b> {weeks===1?'week':'weeks'}</span>}
        </span>
      </span>
      <span className={styles.mealDetailsAction}>Meal plan details <ChevronRight aria-hidden="true"/></span>
    </button>
  </div>;
}
