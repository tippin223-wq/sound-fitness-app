import type {SessionExerciseEdit} from './sessionExercises';
const empty=():SessionExerciseEdit=>({removed:[],added:[]});
/** Apply only the template changes, retaining each day's unrelated edits/progression. */
export function applyWorkoutEditDelta(previous:SessionExerciseEdit|undefined,next:SessionExerciseEdit,target:SessionExerciseEdit|undefined):SessionExerciseEdit{
 const before=previous||empty(),result=structuredClone(target||empty());
 const removedAddedIds=new Set(before.added.filter(item=>!next.added.some(value=>value.id===item.id)).map(item=>item.id));
 result.added=result.added.filter(item=>!removedAddedIds.has(item.id));
 for(const item of next.added)if(JSON.stringify(item)!==JSON.stringify(before.added.find(value=>value.id===item.id))){const index=result.added.findIndex(value=>value.id===item.id);if(index<0)result.added.push(structuredClone(item));else result.added[index]=structuredClone(item);}
 result.removed=[...new Set([...result.removed.filter(index=>!before.removed.includes(index)||next.removed.includes(index)),...next.removed.filter(index=>!before.removed.includes(index))])];
 if(JSON.stringify(before.order)!==JSON.stringify(next.order))result.order=next.order?.slice();
 for(const key of new Set([...Object.keys(before.details||{}),...Object.keys(next.details||{})])){
  const a=before.details?.[key]||{},b=next.details?.[key]||{};
  for(const field of new Set([...Object.keys(a),...Object.keys(b)])){
   const name=field as keyof typeof b;
   if(JSON.stringify(a[name])===JSON.stringify(b[name]))continue;
   result.details??={};result.details[key]??={};
   if(b[name]===undefined)delete result.details[key][name];
   else Object.assign(result.details[key],{[name]:structuredClone(b[name])});
  }
 }
 return result;
}
