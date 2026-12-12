"""Build the small meal reference subset from the official USDA SR Legacy CSV archive."""
import csv,io,json,os,urllib.request,zipfile,re
from pathlib import Path
URL='https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip'
archive=Path(os.environ.get('TEMP','/tmp'))/'sound-fitness-usda-sr-legacy.zip'
if not archive.exists():urllib.request.urlretrieve(URL,archive)
z=zipfile.ZipFile(archive)
def table(name):return csv.DictReader(io.TextIOWrapper(z.open(next(n for n in z.namelist() if n.endswith('/'+name))),encoding='utf-8-sig'))
# Explicit selections: preparation state matters; all cooked beans are without salt.
refs={
'beef-ground':(171794,'Cooked 90% lean ground beef',None),'tuna':(171986,'Light tuna canned in water, no salt, drained',None),'cod':(175178,'Cooked Pacific cod',None),'turkey-ground':(171506,'Cooked ground turkey',None),'shrimp':(175180,'Cooked shrimp',None),'milk':(170872,'Low-fat 1% milk',None),'cottage-cheese':(173417,'Low-fat 1% cottage cheese',None),'cocoa':(169593,'Unsweetened cocoa powder',None),'egg-raw':(171287,'Raw whole egg, edible portion',None),'egg':(173424,'Hard-boiled whole egg',None),'chicken-breast':(171477,'Roasted chicken breast',None),'salmon':(175168,'Cooked Atlantic salmon',None),'greek-yogurt':(170894,'Plain nonfat Greek yogurt',245),'broccoli':(170379,'Raw broccoli florets',91),'chickpeas':(173757,'Cooked chickpeas',164),'white-beans':(175203,'Cooked white beans',179),'lentils':(172421,'Cooked lentils',198),'pinto-beans':(175200,'Cooked pinto beans',171),'black-beans':(173735,'Cooked black beans',172),'tofu':(172475,'Firm tofu',252),'edamame':(168411,'Prepared shelled edamame',155),'oats':(173904,'Dry rolled oats',81),'brown-rice':(169704,'Cooked brown rice',202),'quinoa':(168917,'Cooked quinoa',185),'rice':(168878,'Cooked white rice',158),'dry-rice':(168877,'Dry white rice',185),'tomato':(170457,'Raw tomato',180),'spinach':(168462,'Raw spinach',30),'olive-oil':(171413,'Olive oil',216),'cumin':(170923,'Cumin',None),'lemon':(167747,'Lemon juice',244),'cinnamon':(171320,'Ground cinnamon',None),'parsley':(170416,'Fresh parsley',60),'cucumber':(168409,'Cucumber',104),'zucchini':(169291,'Zucchini',113),'pepper':(170108,'Red bell pepper',149),'carrot':(170393,'Carrot',128),'oregano':(171328,'Dried oregano',None),'potato':(170026,'Potato',150),'crushed-tomato':(170501,'Canned crushed tomatoes',242),'onion':(170000,'Onion',160),'rosemary':(173473,'Fresh rosemary',None),'apple':(171688,'Apple with skin',125),'orange':(169097,'Orange',180),'grapes':(174683,'Grapes',151),'mushroom':(169251,'White mushrooms',70),'ginger':(169231,'Ginger root',None),'scallion':(170005,'Scallion',100),'lime':(168156,'Lime juice',242),'garlic':(169230,'Garlic',None),'cabbage':(169975,'Cabbage',89),'banana':(173944,'Banana',150),'corn':(169999,'Cooked corn',149),'sweet-potato':(168482,'Sweet potato',133),'paprika':(171329,'Paprika',None),'cilantro':(169997,'Cilantro',16),'water':(173647,'Water',237),'tamari':(174278,'Tamari',255),'hummus':(174289,'Commercial hummus reference',246),'stock':(171583,'Vegetable broth reference',221),'soy-yogurt':(175227,'Plain soy yogurt (SILK reference)',245),'strawberry':(167762,'Strawberries',152),'blueberry':(171711,'Blueberries',148),'raspberry':(167755,'Raspberries',123),'blackberry':(173946,'Blackberries',144)}
foods={int(row['fdc_id']):row for row in table('food.csv')}
keys={1008:'calories',1003:'protein',1005:'carbs',1004:'fat',1258:'saturatedFat',1079:'fiber',1087:'calcium',1089:'iron',1090:'magnesium',1092:'potassium',1093:'sodium',1162:'vitaminC',1106:'vitaminA',1114:'vitaminD',1178:'vitaminB12'}
selected={row[0] for row in refs.values()};nutrients={id:{key:None for key in keys.values()} for id in selected}
for row in table('food_nutrient.csv'):
 id=int(row['fdc_id']);nut=int(row['nutrient_id'])
 if id in selected and nut in keys and row['amount']!='':nutrients[id][keys[nut]]=float(row['amount'])
profiles=[]
for key,(fdc,label,cup) in refs.items():profiles.append(dict(id=key,label=label,per100g=nutrients[fdc],reference=foods[fdc]['description'],sources=[dict(fdcId=fdc,url=f'https://fdc.nal.usda.gov/food-details/{fdc}/nutrients')],dataset='USDA SR Legacy, April 2018',cupGrams=cup))
def blend(id,label,parts,cup):
 rows=[next(row for row in profiles if row['id']==part) for part in parts]
 values={key:sum(row['per100g'][key] for row in rows)/len(rows) if all(row['per100g'][key] is not None for row in rows) else None for key in keys.values()}
 profiles.append(dict(id=id,label=label,per100g=values,reference='Equal edible-weight blend: '+', '.join(parts),sources=[source for row in rows for source in row['sources']],dataset='USDA SR Legacy, April 2018',cupGrams=cup))
blend('mixed-fruit','Mixed apple, orange and grapes',['apple','orange','grapes'],150)
blend('mixed-berries','Mixed strawberries, blueberries, raspberries and blackberries',['strawberry','blueberry','raspberry','blackberry'],142)
by_id={row['id']:row for row in profiles}
def parse(label):
 text=label.lower()
 if re.match(r'^\d+(?:\.\d+)? g ',text):
  custom={'hard-boiled egg':'egg','roasted chicken breast':'chicken-breast','cooked salmon':'salmon','greek yogurt':'greek-yogurt'}
  key=next((value for term,value in custom.items() if term in text),None)
  if key:return key,float(text.split()[0])
 choices=[('strawberries','strawberry'),('blueberries','blueberry'),('broccoli','broccoli'),('mixed berries','mixed-berries'),('apple, orange and grapes','mixed-fruit'),('soy yogurt','soy-yogurt'),('white rice','dry-rice'),('brown rice','brown-rice'),('cooked rice','rice'),('chickpeas','chickpeas'),('white beans','white-beans'),('black beans','black-beans'),('pinto beans','pinto-beans'),('lentils','lentils'),('quinoa','quinoa'),('tofu','tofu'),('edamame','edamame'),('oats','oats'),('crushed tomatoes','crushed-tomato'),('tomato','tomato'),('spinach','spinach'),('olive oil','olive-oil'),('cumin','cumin'),('lemon','lemon'),('cinnamon','cinnamon'),('parsley','parsley'),('cucumber','cucumber'),('zucchini','zucchini'),('bell pepper','pepper'),('carrot','carrot'),('oregano','oregano'),('sweet potato','sweet-potato'),('potato','potato'),('onion','onion'),('rosemary','rosemary'),('apple','apple'),('mushrooms','mushroom'),('ginger','ginger'),('scallion','scallion'),('lime','lime'),('garlic','garlic'),('cabbage','cabbage'),('banana','banana'),('corn','corn'),('paprika','paprika'),('cilantro','cilantro'),('tamari','tamari'),('hummus','hummus'),('stock','stock'),('water','water')]
 key=next((key for term,key in choices if term in text),None);assert key,label
 if label=='Water for steaming':return key,0
 def fraction(value):return float(value.split('/')[0])/float(value.split('/')[1]) if '/' in value else float(value)
 m=re.match(r'([0-9/]+(?: [0-9/]+)?) ',text);amount=sum(fraction(v) for v in m[1].split())
 if '150 g ' in text:return key,150
 if 'cup' in text:
  cup=by_id[key]['cupGrams'];assert cup,(label,key)
  if 'grated carrot' in text:cup=110
  if 'sliced carrot' in text:cup=122
  if 'cherry tomatoes' in text:cup=149
  return key,round(amount*cup,3)
 teaspoon={'olive-oil':4.5,'cumin':2.1,'lemon':5,'lime':5,'cinnamon':2.6,'oregano':1,'rosemary':1.2,'ginger':2,'paprika':2.3,'tamari':5.3}
 tablespoon={'lemon':15,'lime':15,'parsley':3.8,'cilantro':1,'onion':10,'scallion':6}
 if 'tsp' in text:return key,round(amount*teaspoon[key],3)
 if 'tbsp' in text:return key,round(amount* tablespoon[key],3)
 whole={'potato':213,'sweet-potato':130,'tomato':123,'apple':149,'pepper':119,'garlic':3,'banana':118}
 return key,round(amount*whole[key],3)
dish_path=Path('lib/nutrition/dishCatalog.json');dishes=json.loads(dish_path.read_text())
for dish in dishes:
 if dish.get('measuredIngredients'):continue
 dish['ingredientItems']=[dict(id=f'{dish["id"]}-{i}',foodId=parse(label)[0],grams=parse(label)[1],label=label) for i,label in enumerate(dish['ingredients'])]
dish_path.write_text(json.dumps(dishes,indent=2)+'\n')
Path('lib/nutrition/foodReference.json').write_text(json.dumps(profiles,indent=2)+'\n')
print(f'{len(profiles)} food references; {sum(len(d["ingredientItems"]) for d in dishes)} measured ingredients')
