"""Build a compact source-preserving food index from official USDA bulk releases.
Raw archives are cached outside the repository; only normalized searchable data is shipped.
"""
import csv,io,json,os,urllib.request,zipfile
from pathlib import Path
TEMP=Path(os.environ.get('TEMP','/tmp'))
KEYS={1008:'calories',1003:'protein',1005:'carbs',1004:'fat',1258:'saturatedFat',1079:'fiber',1087:'calcium',1089:'iron',1090:'magnesium',1092:'potassium',1093:'sodium',1162:'vitaminC',1106:'vitaminA',1114:'vitaminD',1178:'vitaminB12'}
BASE='https://fdc.nal.usda.gov/fdc-datasets/'
def archive(name,file):
 p=TEMP/('sound-fitness-usda-'+name+'.zip')
 if not p.exists():urllib.request.urlretrieve(BASE+file,p)
 return zipfile.ZipFile(p)
def portions(rows):
 result=[dict(label='100 g',grams=100)]
 for p in rows:
  grams=p.get('gramWeight',0)
  if not isinstance(grams,(int,float)) or grams<=0:continue
  label=p.get('portionDescription') or ' '.join(str(v) for v in [p.get('amount'),p.get('modifier') or p.get('measureUnit',{}).get('name')] if v is not None)
  if not label or label=='undetermined':continue
  if not any(x['label']==label and x['grams']==grams for x in result):result.append(dict(label=label,grams=grams))
 return result[:24]
foods=[]
for name,file,source,release in [('fndds','FoodData_Central_survey_food_json_2024-10-31.zip','FNDDS','2021–2023, published October 2024'),('foundation','FoodData_Central_foundation_food_json_2026-10-29.zip','Foundation','October 2026')]:
 z=archive(name,file);data=json.loads(z.read(next(n for n in z.namelist() if n.endswith('.json'))))
 for f in next(iter(data.values())):
  ns={row['nutrient']['id']:row.get('amount') for row in f.get('foodNutrients',[])}
  values={key:ns.get(id) for id,key in KEYS.items()}
  if values['calories'] is None:values['calories']=ns.get(2048,ns.get(2047))
  foods.append(dict(id='usda:'+str(f['fdcId']),fdcId=f['fdcId'],name=f['description'],source=source,release=release,category=f.get('wweiaFoodCategory',{}).get('wweiaFoodCategoryDescription') or f.get('foodCategory',{}).get('description','Other foods'),per100g=values,portions=portions(f.get('foodPortions',[]))))
z=archive('sr-legacy','FoodData_Central_sr_legacy_food_csv_2018-04.zip')
def table(name):return csv.DictReader(io.TextIOWrapper(z.open(next(n for n in z.namelist() if n.endswith('/'+name))),encoding='utf-8-sig'))
categories={r['id']:r['description'] for r in table('food_category.csv')}
sr={int(r['fdc_id']):dict(id='usda:'+r['fdc_id'],fdcId=int(r['fdc_id']),name=r['description'],source='SR Legacy',release='April 2018',category=categories.get(r['food_category_id'],'Other foods'),per100g={key:None for key in KEYS.values()},portions=[]) for r in table('food.csv')}
for r in table('food_nutrient.csv'):
 id=int(r['fdc_id']);nut=int(r['nutrient_id'])
 if id in sr and nut in KEYS and r['amount']!='':sr[id]['per100g'][KEYS[nut]]=float(r['amount'])
units={r['id']:r['name'] for r in table('measure_unit.csv')}
for r in table('food_portion.csv'):
 if int(r['fdc_id']) in sr:
  sr[int(r['fdc_id'])]['portions'].append(dict(gramWeight=float(r['gram_weight']),amount=float(r['amount']) if r['amount'] else None,modifier=r.get('modifier') or units.get(r['measure_unit_id'],'unit')))
for f in sr.values():f['portions']=portions(f['portions']);foods.append(f)
unique={f['id']:f for f in foods};foods=list(unique.values())
for f in foods:f['url']='https://fdc.nal.usda.gov/food-details/'+str(f['fdcId'])+'/nutrients'
output=Path('lib/nutrition/usdaFoodIndex.json');output.write_text(json.dumps(foods,separators=(',',':'),ensure_ascii=False)+'\n',encoding='utf-8')
counts={source:sum(f['source']==source for f in foods) for source in ['FNDDS','Foundation','SR Legacy']}
Path('lib/nutrition/usdaFoodIndexMeta.json').write_text(json.dumps(dict(total=len(foods),sources=counts,reference='USDA FoodData Central',license='US public-domain data; source attribution retained',downloads='https://fdc.nal.usda.gov/download-datasets/'),indent=2)+'\n')
print(len(foods),'foods',counts,output.stat().st_size,'bytes')
