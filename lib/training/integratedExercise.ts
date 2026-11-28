import type {ExerciseCatalogItem} from '@/types';
import {exerciseAllowedInScope} from './exerciseLibrarySections';
export type IntegratedExercise=ExerciseCatalogItem & {custom:true;coreMovementPattern:'integrated-movement';integratedComponents:Array<{id:string;name:string}>};
export function createIntegratedExercise(parts:ExerciseCatalogItem[],id:string):IntegratedExercise {
 if(parts.length<2||parts.length>3||parts.some(part=>!part.id||!part.name||(!exerciseAllowedInScope(part,'Strength')&&part.name!=='Burpee')||'integratedComponents' in part))throw new Error('Choose two or three strength or mobility movements.');
 return {id,name:parts.map(part=>part.name).join(' → ').slice(0,200),body:'Full Body',muscles:[...new Set(parts.map(part=>part.muscles))].join(' • '),pattern:'Integrated',goal:'Strength',equipment:[...new Set(parts.map(part=>part.equipment))].join(' + '),level:'Intermediate',image:parts[0].image||'',librarySection:'Strength',custom:true,coreMovementPattern:'integrated-movement',integratedComponents:parts.map(part=>({id:part.id,name:part.name})),cue:parts.map((part,index)=>`${index+1}. ${part.name}: ${part.cue}`).join(' ')+ ' Complete the sequence in order for one combined repetition. Use a load and setup compatible with every movement; transition with control.'};
}
