import rawFoods from './usdaFoodIndex.json';
import meta from './usdaFoodIndexMeta.json';
import type {IndexedFood} from './foodCatalog';
const foods=rawFoods as IndexedFood[];
const normalized=(text:string)=>text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const rows=foods.map(food=>({food,text:normalized(food.name+' '+food.category)}));
const aliases:Record<string,string>={omelette:'omelet',omelettes:'omelet',omelets:'omelet',eggs:'egg',burgers:'burger',fries:'french fried',sodas:'soft drink',soda:'soft drink',yoghurt:'yogurt'};
export function searchIndexedFoods(query:string,source='all',page=1,size=6){
 const words=normalized(query).split(' ').filter(Boolean).map(word=>aliases[word]||word).flatMap(word=>word.split(' '));
 const matches=rows.filter(row=>(source==='all'||row.food.source===source)&&words.every(word=>row.text.includes(word))).map(row=>({food:row.food,score:query?(normalized(row.food.name)===normalized(query)?100:0)+(normalized(row.food.name).startsWith(normalized(query))?20:0)+(row.food.source==='FNDDS'?4:row.food.source==='Foundation'?2:0):0})).sort((a,b)=>b.score-a.score||a.food.name.localeCompare(b.food.name));
 return {foods:matches.slice((page-1)*size,page*size).map(row=>row.food),total:matches.length,page,totalIndexed:meta.total,sources:meta.sources};
}
export function indexedFood(id:string){return foods.find(food=>food.id===id);}
