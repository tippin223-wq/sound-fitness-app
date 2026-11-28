import type {ExerciseCatalogItem} from "@/types";
import {exerciseAllowedInScope,exerciseLibrarySection,type ExercisePickerScope} from "./exerciseLibrarySections";
/** Shared category source for add and replacement pickers. */
export async function loadExercisePickerCatalog(scope?:ExercisePickerScope,custom:ExerciseCatalogItem[]=[]){
 const [library,cards,normalized]=await Promise.all([import('./exerciseLibrary'),import('./coreMovementPatternCards'),import('./normalizedExerciseCatalog')]);
 const definitions=cards.CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS;
 const normalizedItems=normalized.getNormalizedExerciseCatalog().items;
 const normalize=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
 const mapped=library.exerciseLibrary.map(item=>{
  const match=normalizedItems.find(entry=>entry.legacyExerciseId===item.id);
  const definition=definitions.find(def=>[def.name,...def.aliases].some(alias=>normalize(alias)===normalize(item.name)))||definitions.find(def=>def.coreMovementId===match?.coreMovementId);
  const section=exerciseLibrarySection(item);return {...item,category:section==='Strength'?definition?.category||'Integrated':section};
 });
 const core=definitions.map(def=>({...cards.coreMovementPatternCardToExercise(def),category:def.category}));
 const items=[...mapped,...core,...custom.map(item=>({...item,image:item.image||"",cue:item.cue||"",category:exerciseLibrarySection(item)==="Strength"?"Integrated":exerciseLibrarySection(item)}))].filter(item=>exerciseAllowedInScope(item,scope));
 const groups=[...new Set(items.map(item=>item.category))];
 return {items,patterns:groups.map(group=>({id:group,name:group,group}))};
}
