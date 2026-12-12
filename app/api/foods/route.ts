import {NextResponse} from 'next/server';
import {searchIndexedFoods,indexedFood} from '@/lib/nutrition/foodCatalog.server';
import type {IndexedFood} from '@/lib/nutrition/foodCatalog';
import {foodNutrientKeys} from '@/lib/nutrition/foodCatalog';
export const runtime='nodejs';
const nutrientIds:Record<string,number>={calories:1008,protein:1003,carbs:1005,fat:1004,saturatedFat:1258,fiber:1079,calcium:1087,iron:1089,magnesium:1090,potassium:1092,sodium:1093,vitaminC:1162,vitaminA:1106,vitaminD:1114,vitaminB12:1178};
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,q=(params.get('q')||'').trim().slice(0,120),source=params.get('source')||'all',page=Math.max(1,Math.min(10000,Number(params.get('page'))||1)),size=6;
 if(!Number.isInteger(page))return NextResponse.json({error:'Invalid page.'},{status:400});
 const id=params.get('id');if(id){const food=indexedFood(id);return food?NextResponse.json({food}):NextResponse.json({error:'Food not found.'},{status:404});}
 if(!['all','FNDDS','Foundation','SR Legacy','Branded'].includes(source))return NextResponse.json({error:'Unknown food source.'},{status:400});
 if(source!=='Branded')return NextResponse.json({...searchIndexedFoods(q,source,page,size),brandedAvailable:Boolean(process.env.FDC_API_KEY||process.env.USDA_API_KEY)});
 const key=process.env.FDC_API_KEY||process.env.USDA_API_KEY;
 if(!key)return NextResponse.json({foods:[],total:0,page,error:'Packaged-product search is not connected yet. Use the USDA food index or enter a custom food.',configurationRequired:true},{status:503});
 if(q.length<2)return NextResponse.json({foods:[],total:0,page,message:'Enter a food name, brand or barcode.'});
 try{
  const upstream=await fetch('https://api.nal.usda.gov/fdc/v1/foods/search?api_key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q,dataType:['Branded'],pageNumber:page,pageSize:size}),signal:AbortSignal.timeout(10000)});
  if(!upstream.ok)return NextResponse.json({foods:[],total:0,page,error:upstream.status===429?'USDA search limit reached. Try the local food index or retry later.':'USDA packaged-product search is temporarily unavailable.'},{status:502});
  const data=await upstream.json();
  const foods:IndexedFood[]=(data.foods||[]).map((food:{fdcId:number;description:string;brandOwner?:string;brandName?:string;gtinUpc?:string;publishedDate?:string;foodCategory?:string;servingSize?:number;servingSizeUnit?:string;foodNutrients?:Array<{nutrientId:number;value?:number}>})=>({id:`usda:${food.fdcId}`,fdcId:food.fdcId,name:String(food.description||'Unnamed packaged food').slice(0,500),source:'Branded',release:food.publishedDate||'USDA live label record',category:food.foodCategory||'Packaged food',brand:food.brandName||food.brandOwner,barcode:food.gtinUpc,url:`https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`,per100g:Object.fromEntries(foodNutrientKeys.map(name=>{const n=food.foodNutrients?.find(n=>n.nutrientId===nutrientIds[name])?.value;return [name,typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null];})) as IndexedFood['per100g'],portions:[{label:'100 g',grams:100},...(food.servingSize&&food.servingSizeUnit?.toLowerCase()==='g'?[{label:'Label serving',grams:food.servingSize}]:[])]}));
  return NextResponse.json({foods,total:data.totalHits||0,page,brandedAvailable:true});
 }catch{return NextResponse.json({foods:[],total:0,page,error:'USDA search could not be reached. The local food index is still available.'},{status:502});}
}
