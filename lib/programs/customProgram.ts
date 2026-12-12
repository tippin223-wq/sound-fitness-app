import {withNutritionMealPlans} from "./nutritionMealPlans";
import type {SharedProgram} from "./types";

/** A private blank weekly template; never a published catalog identity. */
export function createCustomProgram(id:string,split:string,sessions:number,goal:string,category:string):SharedProgram {
 if(/nutrition|eating|fat loss|muscle gain/i.test(category))return withNutritionMealPlans({id,version:1,title:"Your custom meal plan",category,goal,weeks:1,sessionsPerWeek:0,totalLevels:0,pointsPerLevel:100,status:"review",audience:"Your editable weekly meal plan",equipment:[],progression:[],dietaryPreferences:[],exclusions:[],nutritionPolicy:"Edit meals and portions to suit your needs.",sources:[],rewards:[],activities:[]});
 const count=1; // Begin with Workout A; the member adds further workouts explicitly.
 const labels=split==="Upper / Lower"?["Upper body","Lower body"]:split==="Push / Pull / Legs"?["Push","Pull","Legs"]:split==="Mixed Split"?["Upper body","Lower body","Full body"]:["Full body"];
 return {id,version:1,title:"Your custom program",category,goal,weeks:1,sessionsPerWeek:count,totalLevels:1,pointsPerLevel:100,status:"review",audience:"Your custom weekly template",equipment:[],progression:[],dietaryPreferences:[],exclusions:[],nutritionPolicy:"",sources:[],rewards:[],activities:Array.from({length:count},(_,index)=>({id:`${id}-session-${index+1}`,week:1,day:Math.floor(index*7/count)+1,title:labels[index%labels.length],kind:"workout",points:0,prescription:labels[index%labels.length],signal:{title:"Custom session",action:"Add your exercises",evidence:"Your selections"},exercises:[]}))};
}
export function parseCustomProgram(value?:string):SharedProgram|null {
 if(!value)return null;
 try {const p=JSON.parse(value) as SharedProgram;return p.id?.startsWith("custom-")&&p.version===1&&p.weeks===1&&Array.isArray(p.activities)&&p.activities.length>=1&&(p.sessionsPerWeek===0?p.activities.length<=21&&p.activities.every(a=>["meal","hydration","review"].includes(a.kind)):p.activities.length<=7&&p.activities.every(a=>a.kind==="workout"&&Array.isArray(a.exercises)))?p:null;}catch{return null;}
}
