"use client";
import {UtensilsCrossed} from 'lucide-react';
import Image from 'next/image';
import {useState} from 'react';
import {ingredientImage} from '@/lib/nutrition/ingredientImages';
import styles from './NutritionProgramReview.module.css';
export default function IngredientPhoto({foodId}:{foodId:string}){
 const photo=ingredientImage(foodId),[failed,setFailed]=useState(false);
 if(!photo||failed)return <span className={styles.ingredientPhotoPlaceholder} aria-hidden="true"><UtensilsCrossed/></span>;
 return <Image unoptimized className={styles.ingredientPhoto} src={photo.src} alt={`Illustration: ${photo.alt}`} title="Illustrative ingredient image" width={32} height={32} loading="lazy" onError={()=>setFailed(true)}/>;
}
