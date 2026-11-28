type ProgramIdentity = {program_id:string};
export type CatalogPage<T> = {kind:"recommended"|"browse";programs:T[]};

/** Recommendations own their first pages; every remaining identity appears once. */
export function buildProgramPages<T extends ProgramIdentity>(
 programs:T[], rankedRecommendationIds:string[], pageSize:number,
):CatalogPage<T>[] {
 const size=Math.max(1,Math.floor(pageSize)||1);
 const unique=[...new Map(programs.map(program=>[program.program_id,program])).values()];
 const byId=new Map(unique.map(program=>[program.program_id,program]));
 const recommended=[...new Set(rankedRecommendationIds)].flatMap(id=>byId.has(id)?[byId.get(id)!]:[]).slice(0,size*2);
 const recommendedIds=new Set(recommended.map(program=>program.program_id));
 const remaining=unique.filter(program=>!recommendedIds.has(program.program_id));
 const pages:CatalogPage<T>[]=[];
 for(const [kind,items] of [["recommended",recommended],["browse",remaining]] as const){
  for(let index=0;index<items.length;index+=size)pages.push({kind,programs:items.slice(index,index+size)});
 }
 return pages;
}
