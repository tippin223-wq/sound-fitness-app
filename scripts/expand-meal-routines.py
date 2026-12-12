"""Authored additional meals using the existing measured USDA food references."""
import json,re
from pathlib import Path

# title | cuisine | meal slot | measured ingredients | cooking method
recipes=[
('Apple cinnamon overnight oats','Mediterranean','Breakfast','oats:45,soy-yogurt:180,apple:120,cinnamon:1','overnight'),
('Blueberry quinoa breakfast porridge','Mediterranean','Breakfast','quinoa:185,soy-yogurt:150,blueberry:90,cinnamon:1','porridge'),
('Chickpea spinach breakfast hash','Mediterranean','Breakfast','chickpeas:160,potato:150,spinach:45,onion:35,olive-oil:5,cumin:1','hash'),
('White-bean zucchini breakfast skillet','Mediterranean','Breakfast','white-beans:180,zucchini:100,tomato:130,oregano:1,olive-oil:5','skillet'),
('Mushroom tofu breakfast scramble','East Asian','Breakfast','tofu:160,mushroom:90,spinach:40,scallion:15,olive-oil:5,tamari:5','scramble'),
('Edamame carrot breakfast rice cakes','East Asian','Breakfast','edamame:150,rice:120,carrot:60,scallion:15,olive-oil:5','cakes'),
('Ginger sweet potato congee','East Asian','Breakfast','dry-rice:45,sweet-potato:110,edamame:100,ginger:5,water:400','congee'),
('Banana soy-yogurt oat breakfast cup','East Asian','Breakfast','soy-yogurt:200,oats:35,banana:100,cinnamon:1','cold'),
('Black-bean pepper breakfast skillet','Latin American','Breakfast','black-beans:170,pepper:110,corn:70,tomato:100,olive-oil:5,cumin:1','skillet'),
('Sweet potato pinto breakfast patties','Latin American','Breakfast','pinto-beans:160,sweet-potato:130,onion:30,olive-oil:5,paprika:1','cakes'),
('Warm quinoa banana breakfast bowl','Latin American','Breakfast','quinoa:185,banana:100,soy-yogurt:150,cinnamon:1','porridge'),
('Tomato tofu potato breakfast bake','Latin American','Breakfast','tofu:150,potato:150,tomato:120,pepper:60,olive-oil:5,paprika:1','tray'),
('Lentil cucumber parsley quinoa salad','Mediterranean','Lunch','lentils:160,quinoa:140,cucumber:100,parsley:6,lemon:15,olive-oil:5','salad'),
('Roasted chickpea carrot lunch bowl','Mediterranean','Lunch','chickpeas:165,carrot:120,brown-rice:140,lemon:15,olive-oil:5,cumin:1','roast-bowl'),
('White-bean spinach potato soup','Mediterranean','Lunch','white-beans:180,potato:130,spinach:50,onion:40,stock:250,olive-oil:5','soup'),
('Quinoa zucchini tomato stuffed peppers','Mediterranean','Lunch','quinoa:160,lentils:120,pepper:150,zucchini:80,crushed-tomato:100,olive-oil:5','stuffed'),
('Tofu cabbage slaw bowl','East Asian','Lunch','tofu:160,cabbage:100,carrot:65,brown-rice:140,lime:15,tamari:5','salad'),
('Ginger mushroom edamame soup','East Asian','Lunch','edamame:160,mushroom:100,rice:120,ginger:6,stock:300,scallion:15','soup'),
('Broccoli tofu quinoa lunch skillet','East Asian','Lunch','tofu:150,broccoli:130,quinoa:150,garlic:4,tamari:5,olive-oil:5','skillet'),
('Sweet potato edamame rice salad','East Asian','Lunch','sweet-potato:150,edamame:150,rice:120,cucumber:80,lime:15,ginger:4','roast-salad'),
('Lime black-bean sweet potato salad','Latin American','Lunch','black-beans:170,sweet-potato:140,cabbage:70,lime:15,cilantro:4,olive-oil:5','roast-salad'),
('Pinto quinoa tomato lunch stew','Latin American','Lunch','pinto-beans:160,quinoa:140,crushed-tomato:150,pepper:90,cumin:1,stock:150','stew'),
('Smoky chickpea corn stuffed potato','Latin American','Lunch','potato:220,chickpeas:140,corn:70,tomato:90,paprika:1,olive-oil:5','stuffed-potato'),
('Lentil pepper rice lunch salad','Latin American','Lunch','lentils:160,brown-rice:140,pepper:100,tomato:90,lime:15,cilantro:4','salad'),
('Rosemary lentil mushroom potato bake','Mediterranean','Dinner','lentils:180,mushroom:110,potato:180,rosemary:2,olive-oil:7,garlic:4','tray'),
('Chickpea spinach tomato braise','Mediterranean','Dinner','chickpeas:190,spinach:70,crushed-tomato:180,onion:45,olive-oil:7,oregano:1','stew'),
('White-bean quinoa stuffed zucchini','Mediterranean','Dinner','white-beans:170,quinoa:140,zucchini:220,crushed-tomato:100,parsley:5,olive-oil:5','stuffed-zucchini'),
('Lemon tofu broccoli potato tray','Mediterranean','Dinner','tofu:180,broccoli:160,potato:180,lemon:20,olive-oil:7,garlic:4','tray'),
('Ginger tofu sweet potato stir-fry','East Asian','Dinner','tofu:180,sweet-potato:170,pepper:100,ginger:7,tamari:7,olive-oil:7','stir-fry'),
('Mushroom cabbage edamame rice pot','East Asian','Dinner','edamame:180,cabbage:130,mushroom:100,rice:150,ginger:5,stock:160','stew'),
('Garlic broccoli lentil rice skillet','East Asian','Dinner','lentils:180,broccoli:150,brown-rice:160,garlic:5,tamari:7,olive-oil:7','skillet'),
('Roasted tofu carrot quinoa bowl','East Asian','Dinner','tofu:180,carrot:160,quinoa:160,ginger:5,lime:15,olive-oil:7','roast-bowl'),
('Black-bean sweet potato stuffed peppers','Latin American','Dinner','black-beans:190,sweet-potato:150,pepper:180,crushed-tomato:110,cumin:1,olive-oil:7','stuffed'),
('Smoky pinto mushroom rice skillet','Latin American','Dinner','pinto-beans:190,mushroom:130,brown-rice:160,paprika:2,onion:45,olive-oil:7','skillet'),
('Lentil corn tomato chili','Latin American','Dinner','lentils:190,corn:100,crushed-tomato:200,pepper:100,cumin:2,olive-oil:5','stew'),
('Lime tofu cabbage potato supper','Latin American','Dinner','tofu:180,cabbage:130,potato:180,lime:20,cilantro:5,olive-oil:7','tray'),
('Apple slices with cinnamon soy yogurt','Mediterranean','Snack','apple:150,soy-yogurt:170,cinnamon:1','cold'),
('White-bean lemon dip with cucumber','Mediterranean','Snack','white-beans:120,cucumber:130,lemon:12,olive-oil:4,parsley:3','dip'),
('Roasted paprika chickpeas with carrots','Mediterranean','Snack','chickpeas:110,carrot:120,paprika:1,olive-oil:4','roast-snack'),
('Strawberry oat soy-yogurt parfait','Mediterranean','Snack','strawberry:130,soy-yogurt:170,oats:20','cold'),
('Warm rosemary white beans with tomatoes','Mediterranean','Snack','white-beans:130,tomato:100,rosemary:1,olive-oil:4','skillet'),
('Lime edamame cucumber cup','East Asian','Snack','edamame:120,cucumber:100,lime:10','salad'),
('Ginger tofu tomato snack bowl','East Asian','Snack','tofu:110,tomato:100,ginger:3,tamari:4','skillet'),
('Blueberry banana soy-yogurt cup','East Asian','Snack','blueberry:90,banana:70,soy-yogurt:170','cold'),
('Warm corn edamame snack bowl','East Asian','Snack','corn:90,edamame:110,scallion:10,lime:10','skillet'),
('Crisp tofu cubes with cucumber','East Asian','Snack','tofu:120,cucumber:120,olive-oil:4,tamari:4','roast-snack'),
('Lime black-bean tomato snack salad','Latin American','Snack','black-beans:120,tomato:100,lime:12,cilantro:3','salad'),
('Cinnamon banana oat snack bake','Latin American','Snack','banana:100,oats:30,soy-yogurt:90,cinnamon:1','oat-bake'),
('Pinto bean lime dip with peppers','Latin American','Snack','pinto-beans:120,pepper:130,lime:12,cumin:1','dip'),
('Sweet potato chickpea snack bites','Latin American','Snack','sweet-potato:120,chickpeas:100,paprika:1,olive-oil:4','cakes'),
]

methods={
 'overnight':['Mix the oats and soy yogurt in a covered container. Stir in the cinnamon and half the chopped fruit.','Refrigerate overnight until the oats soften; add the remaining fruit just before serving.'],
 'porridge':['Warm the cooked quinoa in a saucepan with a small splash of water, stirring until hot.','Slice the fruit. Take the quinoa off the heat and serve with the soy yogurt, fruit and cinnamon.'],
 'cold':['Wash the fruit, remove any peel, stems or cores that are not eaten, and cut into bite-size pieces.','Spoon the soy yogurt into a bowl or cup. Layer with the listed fruit and oats, if included, then add cinnamon if listed. Serve chilled.'],
 'hash':['Cut potato or sweet potato into small cubes and steam until just tender. Chop the remaining vegetables.','Heat the oil in a skillet. Add onion if listed, then the potatoes and remaining vegetables; turn until lightly browned.','Add the cooked beans and seasonings. Stir until hot throughout and the spinach, if included, has wilted.'],
 'scramble':['Drain and crumble the tofu. Slice the mushrooms and scallions and roughly chop the spinach.','Heat the oil in a skillet. Cook the mushrooms until softened, then add tofu and tamari.','Fold in spinach and scallions and cook, stirring, until the tofu is hot and the greens wilt.'],
 'cakes':['Mash the cooked beans or edamame coarsely. Mash cooked sweet potato if listed; otherwise mash the cooked rice so it becomes sticky.','Mix with the finely chopped vegetables and listed seasonings. Form small, firmly pressed patties; if crumbly, chill before cooking.','Warm the measured oil in a nonstick skillet. Cook the patties over medium heat until both faces are golden and the centers are hot.'],
 'congee':['Rinse the dry rice and place in a saucepan with the measured water and grated ginger.','Bring to a boil, reduce to a gentle simmer and cook, stirring occasionally, until the rice breaks down into porridge. Add water as needed to prevent sticking.','Add small sweet-potato cubes and cook until tender, then add the prepared edamame and heat through.'],
 'salad':['Cut the listed raw vegetables or fruit into bite-size pieces. Rinse and drain the cooked beans or edamame.','Combine the measured cooked grains, beans or tofu with the vegetables. Crumble or cube tofu when included.','Toss with the listed citrus juice, herbs and seasonings. Add the measured olive oil only when it is listed. Serve promptly or cover and refrigerate.'],
 'roast-salad':['Heat the oven to 400°F (200°C). Dice the sweet potato and roast on a lined tray until tender, about 25–35 minutes; use the listed oil if present.','Cool the roasted sweet potato slightly. Combine with the cooked beans, edamame or grains and chopped raw vegetables.','Toss with the listed citrus juice, herbs and seasonings and serve.'],
 'soup':['Dice the potatoes if listed, and finely slice the vegetables, ginger and onion.','Warm oil if listed and soften the onion; add the broth and potatoes or firm vegetables. Simmer until tender.','Add the cooked beans, edamame, rice or tofu and remaining vegetables. Simmer until all ingredients are hot; stir in tender greens and herbs last.'],
 'stew':['Dice the vegetables and mince any garlic or ginger. Warm the listed oil, or a splash of broth if no oil is listed, in a saucepan.','Soften the onion or firm vegetables, add the tomatoes or broth and seasonings, and simmer until the vegetables are tender.','Stir in the cooked beans, lentils, edamame and grains listed for the dish. Add tender greens last and cook until hot throughout.'],
 'skillet':['Cut the listed vegetables and tofu, if included, into bite-size pieces.','Heat the listed oil, or a splash of water if none is listed, in a nonstick skillet. Cook firm vegetables first until tender-crisp.','Add the cooked beans, grains or tofu and the listed seasonings; stir until hot throughout. Add herbs or citrus juice at the end when listed.'],
 'tray':['Heat the oven to 400°F (200°C). Dice the potato or sweet potato into small, even pieces and roast with part of the oil for about 15 minutes.','Cut the remaining vegetables and tofu, if included. Add them to the tray with the cooked beans or lentils, remaining oil and listed seasonings.','Roast, turning once, until potatoes are tender and vegetables are cooked, about 15–25 minutes more. Add citrus juice or fresh herbs after roasting when listed.'],
 'roast-bowl':['Heat the oven to 400°F (200°C). Cut the carrots and tofu, if included, into bite-size pieces.','Toss the carrots and chickpeas or tofu with the measured oil and dry seasonings. Roast on a lined tray until carrots are tender and edges lightly brown, about 25 minutes.','Warm the measured cooked grain separately. Assemble the grain, roasted ingredients and listed citrus juice or ginger in a bowl.'],
 'stuffed':['Heat the oven to 400°F (200°C). Halve and deseed the peppers; bake cut-side up for 10 minutes to soften.','Mix the measured cooked beans and grain or cooked diced sweet potato with the finely diced vegetables, tomatoes and seasonings.','Fill the pepper halves, drizzle with the measured oil and bake until the peppers are tender and the filling hot, about 20–30 minutes.'],
 'stuffed-zucchini':['Heat the oven to 400°F (200°C). Halve the zucchini lengthwise and scoop out a shallow channel, keeping the flesh.','Chop the scooped flesh and mix with the cooked white beans, cooked quinoa, tomatoes, parsley and oil.','Fill the zucchini halves and bake on a lined tray until tender and hot through, about 25–35 minutes.'],
 'stuffed-potato':['Heat the oven to 400°F (200°C). Scrub the potato, prick the skin and bake until soft through, about 45–60 minutes depending on size.','Warm the cooked chickpeas and corn with the chopped tomato, paprika and oil in a skillet.','Split the baked potato, fluff its flesh with a fork and spoon the hot filling inside.'],
 'stir-fry':['Cut sweet potato into small cubes and steam until tender. Drain and cube the tofu and chop the pepper.','Heat the measured oil in a skillet. Add tofu and pepper and cook until the tofu edges begin to color.','Fold in the cooked sweet potato, grated ginger and tamari and stir until hot throughout.'],
 'dip':['Mash the cooked beans with the listed citrus juice, herbs or spices and olive oil if listed. Add a splash of water to reach a spoonable consistency.','Wash and slice the cucumber or pepper into sticks. Serve alongside the bean dip.'],
 'roast-snack':['Heat the oven to 400°F (200°C). Drain and dry chickpeas or tofu; cut tofu into cubes when included.','Toss with the measured oil and paprika or tamari as listed. Spread on a lined tray and roast, turning once, until lightly crisp, about 20–30 minutes.','Wash and cut the raw carrot or cucumber into sticks and serve alongside.'],
 'oat-bake':['Heat the oven to 350°F (175°C). Mash the banana and combine with the oats, soy yogurt and cinnamon.','Spoon into a small oven-safe dish and bake until set and lightly golden, about 20–25 minutes. Cool slightly before serving.'],
}

path=Path('lib/nutrition/dishCatalog.json');dishes=json.loads(path.read_text())
foods={f['id']:f for f in json.loads(Path('lib/nutrition/foodReference.json').read_text())}
prompts=[]
for title,cuisine,slot,amounts,method in recipes:
 id=re.sub(r'[^a-z0-9]+','-',title.lower()).strip('-')
 items=[(key,float(grams)) for pair in amounts.split(',') for key,grams in [pair.split(':')]]
 labels=[f'{grams:g} g {foods[key]["label"].lower()}' for key,grams in items]
 if not any(d['id']==id for d in dishes):
  dishes.append(dict(id=id,title=title,cuisine=cuisine,description=title+'. A measured, single-serving recipe.',servings=1,mealTypes=[slot],ingredients=labels,ingredientItems=[dict(id=f'{id}-{i}',foodId=key,grams=grams,label=labels[i]) for i,(key,grams) in enumerate(items)],measuredIngredients=True,instructions=['Measure the ingredients for one example serving. Grain, bean, lentil and edamame weights are cooked/prepared weights unless explicitly labeled dry. Wash produce; drain cooked beans and tofu.']+methods[method],instructionBasis='Original measured recipe using USDA SR Legacy food composition references; cooking times vary with equipment and ingredient size.',portionNote='Example recipe for one serving; amounts are not automatically scaled to your calorie target.',dietaryNotes=['Verify packaged foods, oats, broth, tamari and preparation for allergies and selected dietary requirements. These recipes are not religious or allergy certification.'],image=dict(src=f'/images/meals/{id}.webp',alt=title+' prepared from the listed recipe ingredients',kind='ai-generated',credit='AI-generated illustrative image for Sound Fitness',promptFile='docs/expanded-meal-images-prompts.json')))
 prompt=f'Accurate realistic food photograph for a nutrition recipe. One serving of {title}. The dish contains ONLY these foods: '+', '.join(labels)+'. Preparation and final form: '+' '.join(methods[method])+'. Show the finished food in one neutral ceramic bowl or plate on dark slate, three-quarter overhead angle, soft daylight, centered with breathing room. No extra food, garnish, utensils, hands, text, labels or collage. Square composition. This must depict the actual recipe, not a generic food photograph.'
 prompts.append(dict(id=id,prompt=prompt))
path.write_text(json.dumps(dishes,indent=2)+'\n')
Path('docs/expanded-meal-images-prompts.json').write_text(json.dumps(prompts,indent=2)+'\n')
print(f'{len(recipes)} additional recipes; {len(dishes)} total')
