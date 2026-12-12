"""Protein-focused cuisine-inspired recipes, using measured existing food references."""
import json,re
from pathlib import Path

recipes=[
('Egg potato and black-bean breakfast bowl','American','Breakfast','egg:150,black-beans:120,potato:100,spinach:40,olive-oil:3','egg-bowl'),
('Chicken quinoa chopped salad','American','Lunch','chicken-breast:150,quinoa:140,cucumber:80,tomato:100,olive-oil:5,lemon:15','salad'),
('Roast chicken potato and broccoli plate','American','Dinner','chicken-breast:150,potato:200,broccoli:150,carrot:80,olive-oil:7','roast'),
('Strawberry Greek-yogurt oat cup','American','Snack','greek-yogurt:250,strawberry:130,oats:25','yogurt'),
('Huevos with black beans and potatoes','Mexican','Breakfast','egg:150,black-beans:100,potato:120,tomato:100,cilantro:5,cumin:1','egg-bowl'),
('Chicken fajita rice bowl','Mexican','Lunch','chicken-breast:150,pepper:150,onion:50,brown-rice:140,paprika:1,lime:15,olive-oil:5','skillet'),
('Smoky chicken pinto bean chili','Mexican','Dinner','chicken-breast:140,pinto-beans:160,crushed-tomato:200,paprika:2,cumin:1,olive-oil:5','stew'),
('Black-bean tofu lime dip','Mexican','Snack','black-beans:120,tofu:120,lime:15,cumin:1,pepper:120','dip'),
('Italian-style tomato tofu breakfast skillet','Italian','Breakfast','tofu:200,spinach:50,tomato:150,oregano:1,olive-oil:5','skillet'),
('Lemon chicken white-bean salad','Italian','Lunch','chicken-breast:130,white-beans:100,cucumber:80,tomato:100,parsley:5,lemon:15,olive-oil:5','salad'),
('Chicken cacciatore-style tomato skillet','Italian','Dinner','chicken-breast:160,mushroom:100,pepper:100,crushed-tomato:200,onion:40,oregano:1,olive-oil:7','stew'),
('Lemon berry Greek yogurt','Italian','Snack','greek-yogurt:250,blueberry:70,raspberry:50,lemon:10','yogurt'),
('Herbed eggs with lentils and tomatoes','French','Breakfast','egg:150,lentils:130,tomato:120,parsley:5,olive-oil:5','egg-bowl'),
('Warm chicken lentil salad','French','Lunch','chicken-breast:130,lentils:160,carrot:80,onion:35,parsley:5,lemon:15,olive-oil:5','salad'),
('Rosemary chicken with white beans','French','Dinner','chicken-breast:150,white-beans:160,carrot:100,rosemary:2,stock:100,olive-oil:5','stew'),
('Apple cinnamon Greek-yogurt bowl','French','Snack','greek-yogurt:250,apple:150,cinnamon:1,oats:15','yogurt'),
('Cumin chickpea tofu breakfast','North African','Breakfast','chickpeas:150,tofu:150,tomato:100,cumin:2,olive-oil:5','skillet'),
('Paprika chicken chickpea quinoa bowl','North African','Lunch','chicken-breast:140,chickpeas:120,quinoa:120,pepper:100,paprika:2,cumin:1,lemon:15,olive-oil:5','skillet'),
('Moroccan-inspired chickpea tofu tagine','North African','Dinner','chickpeas:170,tofu:180,carrot:120,crushed-tomato:200,cumin:2,cinnamon:0.3,olive-oil:7','stew'),
('Orange cinnamon Greek yogurt','North African','Snack','greek-yogurt:250,orange:180,cinnamon:1','yogurt'),
('Cumin tofu potato bhurji-style scramble','Indian','Breakfast','tofu:200,potato:120,onion:50,tomato:100,cumin:2,paprika:1,olive-oil:5','skillet'),
('Tomato lentil tofu dal','Indian','Lunch','lentils:200,tofu:150,crushed-tomato:180,onion:40,cumin:2,garlic:5,ginger:5,olive-oil:5','stew'),
('Chana tofu masala-inspired stew','Indian','Dinner','chickpeas:180,tofu:180,crushed-tomato:200,onion:50,ginger:5,garlic:5,cumin:2,paprika:2,olive-oil:5','stew'),
('Cumin lime edamame chaat','Indian','Snack','edamame:220,cucumber:90,tomato:80,cumin:1,lime:15','salad'),
('Cumin white beans with eggs','Middle Eastern','Breakfast','white-beans:160,egg:150,tomato:100,parsley:5,lemon:15,olive-oil:5','egg-bowl'),
('Shawarma-style chicken quinoa salad','Middle Eastern','Lunch','chicken-breast:150,quinoa:140,cucumber:100,tomato:100,cumin:2,paprika:1,lemon:15,olive-oil:5','salad'),
('Lemon chickpea chicken tray','Middle Eastern','Dinner','chicken-breast:150,chickpeas:140,potato:150,carrot:100,lemon:20,cumin:1,olive-oil:7','roast'),
('Herbed yogurt cucumber bowl','Middle Eastern','Snack','greek-yogurt:300,cucumber:150,parsley:8,lemon:10,olive-oil:3','yogurt'),
('Sweet potato tofu black-bean hash','Caribbean','Breakfast','tofu:180,black-beans:150,sweet-potato:130,pepper:80,paprika:1,olive-oil:5','skillet'),
('Lime chicken black-bean rice bowl','Caribbean','Lunch','chicken-breast:140,black-beans:140,rice:140,corn:60,lime:20,cilantro:5,olive-oil:5','skillet'),
('Paprika salmon with rice and beans','Caribbean','Dinner','salmon:160,black-beans:140,brown-rice:160,pepper:100,paprika:1,lime:15,olive-oil:5','skillet'),
('Banana cinnamon Greek-yogurt parfait','Caribbean','Snack','greek-yogurt:250,banana:120,oats:25,cinnamon:1','yogurt'),
]
methods={
 'egg-bowl':['Steam diced potato if listed until fork-tender. Wash and chop the vegetables and herbs.','Warm the cooked beans or lentils and vegetables with the measured oil and spices; stir in spinach if listed until wilted.','Slice the weighed hard-boiled eggs and arrange over the warm beans and vegetables. Add the listed citrus juice or herbs and serve.'],
 'salad':['Wash and dice the produce; steam the carrots or other firm vegetables when listed. Measure the prepared grains, beans and lentils.','Cut cooked chicken into bite-size pieces, or prepare the listed edamame. Toss with the vegetables, grains and beans.','Mix the measured citrus juice, oil, herbs and spices and fold through the salad. Serve promptly, or refrigerate in a covered container.'],
 'roast':['Heat the oven to 400°F (200°C). Dice potatoes and carrots, toss with the measured oil and roast on a lined tray until tender, about 25–35 minutes. Add broccoli during the final 12–15 minutes when listed.','Warm the weighed cooked chicken and cooked chickpeas if included separately, or add to the tray near the end until hot throughout.','Arrange the chicken and vegetables on a plate. Add the measured citrus juice and herbs or spices when listed.'],
 'skillet':['Dice the vegetables and tofu if included. Steam diced potatoes or sweet potatoes until tender when listed.','Warm the measured oil in a skillet. Soften onion and firm vegetables, then add the listed spices and tofu, cooked chicken or cooked salmon.','Fold through cooked grains or beans if listed and heat through. Add tender greens, citrus juice or fresh herbs last when listed.'],
 'stew':['Dice the vegetables and mince the garlic and ginger when listed. Warm the measured oil in a saucepan and soften the onion or firm vegetables.','Add the listed tomatoes or broth and spices. Simmer until vegetables are tender; add a little water if the sauce becomes too thick.','Stir in the cooked beans or lentils, cubed tofu or weighed cooked chicken. Simmer gently until all ingredients are hot, stirring to prevent sticking.'],
 'dip':['Mash the cooked black beans and drained tofu with the measured lime juice and cumin. Add a splash of water to make a thick dip.','Wash, deseed and cut the pepper into strips. Serve the dip with the pepper strips.'],
 'yogurt':['Wash and cut the fruit or vegetables and herbs into bite-size pieces. Drain excess surface water.','Weigh the plain Greek yogurt into a bowl. Layer or fold through the listed fruit, vegetables, oats, citrus juice, herbs and spices only.','Serve chilled. Cover and refrigerate any leftovers promptly.'],
}
path=Path('lib/nutrition/dishCatalog.json');dishes=json.loads(path.read_text());foods={f['id']:f for f in json.loads(Path('lib/nutrition/foodReference.json').read_text())};prompts=[]
for title,cuisine,slot,amounts,method in recipes:
 id=re.sub(r'[^a-z0-9]+','-',title.lower()).strip('-');items=[(key,float(grams)) for pair in amounts.split(',') for key,grams in [pair.split(':')]];labels=[f'{g:g} g {foods[k]["label"].lower()}' for k,g in items]
 protein=sum(foods[k]['per100g']['protein']*g/100 for k,g in items);assert protein>=25,(title,protein)
 prep=['Measure one example serving. All meat, fish, eggs, grains and beans use cooked/prepared weights; vegetables use edible raw weights unless indicated otherwise.']
 if any(k in ['egg','chicken-breast','salmon'] for k,g in items):prep+=['Use safely prepared cooked protein: chicken must reach 165°F (74°C), fish 145°F (63°C), and hard-boiled eggs must have firm whites and yolks. Weigh the edible portion after cooking; keep raw animal foods separate from ready-to-eat ingredients. Reheat cooked leftovers to 165°F (74°C).']
 if not any(d['id']==id for d in dishes):dishes.append(dict(id=id,title=title,cuisine=cuisine,description=f'{cuisine}-inspired, protein-focused meal with measured ingredients.',servings=1,mealTypes=[slot],ingredients=labels,ingredientItems=[dict(id=f'{id}-{i}',foodId=k,grams=g,label=labels[i]) for i,(k,g) in enumerate(items)],measuredIngredients=True,instructions=prep+methods[method],instructionBasis='Original cuisine-inspired example recipe; not a claim of regional authenticity. USDA SR Legacy reference foods. Cooking safety: https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures',portionNote='Example recipe for one serving; amounts are not automatically scaled to your calorie target.',dietaryNotes=['Check ingredient labels and preparation for allergies and selected dietary requirements. Animal-protein dishes require a suitable plant-based substitution for vegan menus. These examples are not religious or allergy certification.'],image=dict(src=f'/images/meals/{id}.webp',alt=title+' prepared from the listed recipe ingredients',kind='ai-generated',credit='AI-generated illustrative image for Sound Fitness',promptFile='docs/cuisine-protein-images-prompts.json')))
 prompts.append(dict(id=id,prompt=f'Accurate realistic food photography for a nutrition recipe. One serving of {title}. ONLY these ingredients: '+', '.join(labels)+'. Final preparation: '+' '.join(methods[method])+'. Show the actual finished dish in one neutral ceramic bowl or plate on dark slate, three-quarter overhead view, natural soft daylight. No unlisted garnish, extra ingredients, hands, utensils, text, collage or packaging. Square composition.'))
path.write_text(json.dumps(dishes,indent=2)+'\n');Path('docs/cuisine-protein-images-prompts.json').write_text(json.dumps(prompts,indent=2)+'\n');print(f'{len(recipes)} new dishes, all at least 25 g protein; {len(dishes)} total dishes')
