export const exerciseTargetCategories = ["Strength","Cardio","Endurance","Agility"] as const;
export type ExerciseTargetCategory = typeof exerciseTargetCategories[number];
export const exerciseTargetCatalog = [
 {id:"pull-ups",label:"Pull-ups",category:"Strength",unit:"reps",max:50,step:1},
 {id:"overhead-press",label:"Overhead press",category:"Strength",unit:"lb",max:315,step:1},
 {id:"dumbbell-row",label:"Dumbbell row",category:"Strength",unit:"lb / hand",max:200,step:1},
 {id:"goblet-squat",label:"Goblet squat",category:"Strength",unit:"lb",max:200,step:1},
 {id:"dips",label:"Dips",category:"Strength",unit:"reps",max:50,step:1},
 {id:"run-duration",label:"Running",category:"Cardio",unit:"min",max:150,step:1},
 {id:"cycling-distance",label:"Cycling",category:"Cardio",unit:"km",max:100,step:1},
 {id:"walking-distance",label:"Walking",category:"Cardio",unit:"km",max:30,step:.5},
 {id:"swimming-distance",label:"Swimming",category:"Cardio",unit:"m",max:5000,step:25},
 {id:"push-ups",label:"Push-ups",category:"Endurance",unit:"reps",max:100,step:1},
 {id:"plank",label:"Plank hold",category:"Endurance",unit:"sec",max:600,step:5},
 {id:"wall-sit",label:"Wall sit",category:"Endurance",unit:"sec",max:300,step:5},
 {id:"burpees",label:"Burpees",category:"Endurance",unit:"reps",max:100,step:1},
 {id:"shuttle-run",label:"5–10–5 shuttle",category:"Agility",unit:"sec · lower is better",max:60,step:.1},
 {id:"agility-t-test",label:"Agility T-test",category:"Agility",unit:"sec · lower is better",max:60,step:.1},
] as const;
export type AddedExerciseTarget = {id:string;value:string;reps?:string};
export function validExerciseTargets(value:unknown): value is AddedExerciseTarget[] {
 return Array.isArray(value) && value.length <= exerciseTargetCatalog.length && new Set(value.map(item=>item?.id)).size === value.length && value.every(item=>{
  const definition=exerciseTargetCatalog.find(target=>target.id===item?.id);
  return (item.reps == null || (typeof item.reps === "string" && /^\d+$/.test(item.reps) && Number(item.reps)>=1 && Number(item.reps)<=30)) && definition && typeof item.value === "string" && /^\d+(?:\.\d+)?$/.test(item.value) && Number(item.value)<=definition.max;
 });
}
