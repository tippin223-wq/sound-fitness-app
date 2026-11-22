export type ProgramExerciseChoice={libraryId:string;variationId:string;variationName:string};
export function parseProgramExerciseChoices(value:unknown):Record<string,ProgramExerciseChoice>{
 if(typeof value!=="string"||!value||value.length>100000)return {};
 try{const parsed=JSON.parse(value);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return {};return Object.fromEntries(Object.entries(parsed).filter(([name,entry])=>name.length<=200&&entry&&typeof entry==="object"&&["libraryId","variationId","variationName"].every(key=>typeof (entry as Record<string,unknown>)[key]==="string"&&((entry as Record<string,string>)[key]).length<=200)).slice(0,400)) as Record<string,ProgramExerciseChoice>;}catch{return {};}
}
