import snapshot from './exerciseWorkloadRatings.json';
import {rateExerciseWorkload,type WorkloadProfile} from './exerciseWorkloadModel';
export const exerciseWorkloadRatings=snapshot.exercises as WorkloadProfile[];
const key=(name:string)=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
const byId=new Map(exerciseWorkloadRatings.map(profile=>[key(profile.exerciseId),profile]));
const byName=new Map(exerciseWorkloadRatings.map(profile=>[key(profile.name),profile]));
export function exerciseWorkload(nameOrId:string):WorkloadProfile{
 return byId.get(key(nameOrId))||byName.get(key(nameOrId))||rateExerciseWorkload({id:nameOrId,name:nameOrId});
}
