export const planGuardrails=[
 {id:"technique",label:"Technique first",description:"Hold or reduce the load when technique changes."},
 {id:"range",label:"Comfortable range",description:"Use a controlled range that feels comfortable; modify painful movements."},
 {id:"care",label:"Respect care areas",description:"Follow the areas and adjustments recorded in your physical readiness preferences."},
 {id:"recovery",label:"Recovery first",description:"Review fatigue and recovery before adding training load."},
] as const;
export function parsePlanGuardrails(value?:string):string[]{try{const rows=JSON.parse(value||"[]");return Array.isArray(rows)?[...new Set(rows.filter((id:unknown):id is string=>typeof id==="string"&&(id==="none"||planGuardrails.some(option=>option.id===id))))]:[];}catch{return [];}}
