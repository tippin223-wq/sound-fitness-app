"use client";
import Link from 'next/link';
import {useState} from 'react';
import FoodCatalogPicker from '@/components/dashboard/FoodCatalogPicker';
import {foodPortionNutrients,type IndexedFood} from '@/lib/nutrition/foodCatalog';
import {emptyMealDraft,inspectMealDraft,mealDraftVersion,saveMealDraft} from '@/lib/planning/meals';
import {planningAccountGeneration,planningOwner} from '@/lib/planning/store';
export default function FoodLibrary(){
 const [status,setStatus]=useState(''),[error,setError]=useState('');
 const useFood=(food:IndexedFood,grams:number)=>{try{
  const existing=inspectMealDraft();if(existing.issue)throw new Error(existing.issue);if(existing.draft)throw new Error('A meal draft is already open. Continue or discard it in the meal log before starting another.');
  const nutrients=foodPortionNutrients(food,grams),now=new Date();
  const draft={...emptyMealDraft(),id:crypto.randomUUID(),time:`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,kind:'Other' as const,title:food.name.slice(0,120),notes:`Food: ${food.name}\nPortion: ${Number(grams.toFixed(2))} g\nSource: ${food.source} · ${food.release}\nRecord: ${food.id}${food.url?'\n'+food.url:''}\nValues are for this portion; unreported nutrients stay blank.`,...Object.fromEntries(['calories','protein','carbs','fat'].map(key=>{const n=nutrients[key as keyof typeof nutrients];return [key,n===null?'':String(Number(n.toFixed(4)))];}))};
  saveMealDraft(draft,mealDraftVersion(),planningOwner(),planningAccountGeneration());setError('');setStatus('Food added to a meal draft. Open the meal log to choose its meal label and save it as eaten.');
 }catch(cause){setStatus('');setError(cause instanceof Error?cause.message:'Could not prepare this meal.');}};
 return <main className="mx-auto max-w-4xl space-y-4"><header><p className="text-xs uppercase tracking-widest text-cyan-200">Nutrition · Food library</p><h1 className="mt-2 text-3xl font-bold">Find foods to track</h1><p className="mt-2 text-sm text-slate-300">Search ingredients, everyday dishes and prepared foods. Tracking includes all foods; meal-plan recommendations remain separate.</p><div className="mt-3 flex flex-wrap gap-4 text-sm text-cyan-200"><Link href="/nutrition">Nutrition dashboard</Link><Link href="/nutrition/meals/builder">Meal log →</Link><Link href="/nutrition/meals/history">Meal history</Link></div></header>{status&&<p role="status" className="rounded-lg border border-emerald-300/30 p-3 text-sm text-emerald-200">{status} <Link href="/nutrition/meals/builder" className="underline">Open meal log</Link></p>}{error&&<p role="alert" className="rounded-lg border border-amber-300/30 p-3 text-sm text-amber-200">{error} <Link href="/nutrition/meals/builder" className="underline">Open meal log</Link></p>}<section className="flex h-[min(700px,75dvh)] min-h-[380px] flex-col rounded-xl border border-cyan-200/20 bg-slate-950/65 p-4"><FoodCatalogPicker onUse={useFood} useLabel="Use in meal log"/></section><p className="text-xs text-slate-400">USDA FoodData Central sources and portions remain attached to each selection. This creates a draft; it does not record a meal until you save it. Missing foods can be entered as custom foods.</p></main>;
}
