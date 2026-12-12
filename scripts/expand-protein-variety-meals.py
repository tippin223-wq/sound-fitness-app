"""Six original protein-variety recipes; measured prepared weights, USDA references."""
import json
from pathlib import Path
recipes=[
('beef-black-bean-chili','Beef and black-bean chili','American',['Dinner','Lunch'],'beef-ground:130,black-beans:150,crushed-tomato:200,pepper:90,onion:50,olive-oil:5,paprika:2,cumin:1',15,30,[
 'Dice the pepper and onion. Warm the measured oil in a saucepan; soften the onion for 4 minutes, then add the pepper and cook for another 3 minutes.',
 'Add paprika, cumin and crushed tomatoes. Simmer gently for 10 minutes, stirring; use a little water if it becomes too thick.',
 'Fold in the weighed cooked beef and cooked black beans. Stir until hot throughout, then serve in a bowl.']),
('ginger-beef-rice-bowl','Ginger beef rice bowl','East Asian',['Lunch','Dinner'],'beef-ground:130,rice:150,broccoli:120,carrot:80,scallion:15,ginger:5,garlic:4,tamari:10,olive-oil:5',15,25,[
 'Cut the broccoli into small florets and thinly slice the carrot and scallion; mince the ginger and garlic. Steam the broccoli and carrot until tender-crisp, about 5 minutes.',
 'Warm the oil in a skillet; stir ginger and garlic for 30 seconds. Add the cooked beef, vegetables and tamari; toss until hot throughout.',
 'Place the prepared rice in a bowl, add the beef and vegetables and scatter the measured scallion on top.']),
('tuna-white-bean-potato-salad','Tuna, white-bean and potato salad','Mediterranean',['Lunch','Dinner'],'tuna:130,white-beans:100,potato:150,cucumber:80,tomato:100,parsley:5,lemon:15,olive-oil:5',15,25,[
 'Dice the potato and boil until fork-tender, about 12–15 minutes. Drain and let the steam escape. Drain the tuna and cooked white beans; weigh the listed drained portions.',
 'Wash and dice the cucumber and tomato and chop the parsley. Flake the tuna with a fork.',
 'Whisk the lemon juice and olive oil. Gently toss everything together, keeping some tuna flakes visible. Serve promptly or chill in a covered container.']),
('tomato-cod-potato-plate','Tomato cod with potatoes','Italian',['Dinner','Lunch'],'cod:160,potato:180,zucchini:120,crushed-tomato:180,oregano:1,lemon:15,olive-oil:5',15,30,[
 'Cut the potato into bite-size chunks and boil until tender, about 15 minutes. Drain. Slice the zucchini.',
 'Warm the oil in a skillet and soften the zucchini for 4 minutes. Add crushed tomato and oregano; simmer for 8 minutes.',
 'Gently place the cooked cod into the sauce until heated through. Plate with the potatoes and add lemon juice. Avoid vigorous stirring so the fish stays in flakes.']),
('turkey-pinto-breakfast-hash','Turkey and pinto breakfast hash','American',['Breakfast','Lunch'],'turkey-ground:140,pinto-beans:100,potato:140,spinach:40,pepper:100,olive-oil:5,paprika:1',15,25,[
 'Dice the potato and steam or boil until tender, about 10–12 minutes. Dice the pepper and wash the spinach.',
 'Warm the measured oil in a skillet; cook the pepper for 4 minutes. Add the prepared potatoes and paprika and stir for 3 minutes.',
 'Fold in the cooked ground turkey and pinto beans and heat through. Add spinach until wilted and serve as a warm breakfast skillet.']),
('shrimp-cucumber-lime-cups','Shrimp cucumber lime cups','Latin American',['Snack','Lunch'],'shrimp:130,cucumber:160,tomato:80,lime:15,cilantro:5',12,12,[
 'Use chilled, safely cooked and peeled shrimp. Pat dry and weigh the edible portion. Wash the cucumber, tomato and cilantro.',
 'Cut cucumber into thick rounds and dice the tomato finely. Chop the cilantro. Toss the shrimp with lime juice, tomato and cilantro.',
 'Spoon the shrimp mixture over the cucumber rounds and serve promptly as an appetizer. Keep chilled until serving; lime juice is a flavoring and does not cook raw seafood.'])]
recipes += [
('egg-spinach-potato-plate','Egg, spinach and potato plate','Everyday',['Breakfast','Lunch'],'egg:150,potato:150,spinach:60,tomato:100,parsley:5,olive-oil:5',12,25,[
 'Boil the diced potato until tender, about 12–15 minutes. Prepare hard-boiled eggs with firm whites and yolks, cool, peel and weigh the edible portion.',
 'Wash the spinach and tomato. Warm the oil in a skillet, wilt the spinach and warm the drained potatoes.',
 'Arrange sliced eggs over the potatoes and spinach. Add diced tomato and chopped parsley.']),
('cottage-cheese-berry-bowl','Cottage cheese berry bowl','Everyday',['Breakfast','Snack'],'cottage-cheese:250,strawberry:100,blueberry:70,oats:20',5,5,[
 'Wash the berries and slice the strawberries. Weigh the cottage cheese into a bowl.',
 'Add the berries and measured rolled oats. Serve chilled; use labeled gluten-free oats if required.']),
('banana-yogurt-protein-shake','Banana yogurt protein shake','Everyday',['Breakfast','Snack','Shakes'],'greek-yogurt:250,milk:200,banana:100,oats:20',5,5,[
 'Peel the banana and weigh all ingredients. Add the milk and yogurt to a blender first, followed by banana and oats.',
 'Blend for 45–60 seconds until smooth. Pause and scrape the sides with the blender switched off if needed; add a little water if you prefer a thinner texture.',
 'Pour the entire recipe into a glass and serve promptly. Nutrition covers the whole blended serving.']),
('berry-yogurt-protein-shake','Berry yogurt protein shake','Everyday',['Breakfast','Snack','Shakes'],'greek-yogurt:250,milk:200,strawberry:100,blueberry:80',5,5,[
 'Wash the berries and remove strawberry tops. Weigh the milk, yogurt and edible fruit.',
 'Blend the milk and yogurt with the berries for 45–60 seconds until smooth. Frozen berries can be used if suitable and handled according to package directions.',
 'Pour the entire recipe into a glass and serve promptly. Nutrition covers the whole blended serving.']),
('chocolate-banana-protein-shake','Chocolate banana protein shake','Everyday',['Breakfast','Snack','Shakes'],'greek-yogurt:250,milk:200,banana:100,cocoa:8',5,5,[
 'Peel the banana and weigh the edible fruit. Put milk and yogurt in a blender, then add banana and unsweetened cocoa powder.',
 'Blend for 45–60 seconds until fully smooth, scraping down with the blender switched off if needed. Add water if a thinner texture is preferred.',
 'Pour the entire recipe into a glass and serve promptly. No protein powder or added sugar is required; protein comes from the yogurt and milk.'])]
recipes += [
('spinach-tomato-omelet','Spinach and tomato omelet','Everyday',['Breakfast','Lunch'],'egg-raw:150,spinach:50,tomato:80,olive-oil:5',10,15,[
 'Wash and chop the spinach and tomato. Warm half the measured oil in a nonstick skillet; soften the tomato and spinach for 2–3 minutes and transfer to a dish.',
 'Beat the weighed eggs with a fork. Add the remaining oil to the skillet over medium-low heat and pour in the eggs. Lift the edges gently so uncooked egg flows underneath.',
 'When the surface is nearly set, add the vegetables to one half, fold the other half over and continue cooking until the egg is fully set. Slide onto a plate.']),
('soft-scrambled-eggs','Soft scrambled eggs','Everyday',['Breakfast'],'egg-raw:150,milk:30,olive-oil:4',5,8,[
 'Beat the weighed eggs and milk in a bowl until combined. Warm the measured oil in a nonstick skillet over low to medium-low heat.',
 'Pour in the egg mixture. Gently sweep a spatula across the bottom as curds form, pausing between strokes; reduce heat if they begin to brown.',
 'Stop cooking once the curds are tender and fully set, with no runny liquid remaining. Serve immediately.']),
('eggs-over-easy','Eggs over easy','Everyday',['Breakfast'],'egg-raw:100,olive-oil:4',4,6,[
 'For a soft yolk use commercially pasteurized shell eggs. Otherwise cook both yolk and white until firm. Crack the weighed edible eggs into a small bowl without breaking the yolks.',
 'Warm the measured oil in a nonstick skillet over medium-low heat. Slide in the eggs and cook until the whites are mostly set, about 2–3 minutes.',
 'Slip a wide spatula underneath each egg and gently flip. Briefly cook the second side for the over-easy style with pasteurized eggs, keeping the whites set; cook longer for firm yolks. Serve promptly.']),
('crisp-potato-hash-browns','Crisp potato hash browns','Everyday',['Breakfast','Snack'],'potato:200,onion:30,olive-oil:7',12,22,[
 'Wash the potato and grate it coarsely. Grate the onion. Rinse the shredded potato, drain, then squeeze very dry in a clean kitchen towel.',
 'Mix the potato and onion. Warm the measured oil in a nonstick skillet over medium heat and form two thin patties. Press lightly into an even layer.',
 'Cook without moving for about 5–7 minutes until the underside is golden. Flip carefully and cook the other side for 5–7 minutes until crisp and tender throughout. Serve as a breakfast side.'])]
foods={f['id']:f for f in json.loads(Path('lib/nutrition/foodReference.json').read_text())}
p=Path('lib/nutrition/dishCatalog.json');dishes=json.loads(p.read_text())
for id,title,cuisine,types,amounts,active,total,steps in recipes:
 items=[(k,float(g)) for pair in amounts.split(',') for k,g in [pair.split(':')]]
 labels=[f'{g:g} g {foods[k]["label"].lower()}' for k,g in items]
 safety='Measure one example serving. Grains and beans use prepared weights; vegetables use raw edible weights. Raw egg weights exclude shells. Keep dairy chilled and follow ingredient storage instructions.'
 if any(k in ['beef-ground','turkey-ground','cod','shrimp','tuna'] for k,g in items): safety+=' Meat and seafood use cooked or drained weights. If cooking from raw: ground beef 160°F (71°C), ground turkey 165°F (74°C), fish 145°F (63°C), shrimp pearly and opaque. Weigh after cooking and keep raw foods separate. Reheat leftovers to 165°F (74°C).'
 dish=dict(id=id,title=title,cuisine=cuisine,description=f'{cuisine}-inspired dish with {foods[items[0][0]]["label"].lower()} and measured ingredients.',servings=1,foodCategory='Shake' if 'Shakes' in types else 'Dish',mealTypes=[t for t in types if t!='Shakes'],ingredients=labels,ingredientItems=[dict(id=f'{id}-{i}',foodId=k,grams=g,label=labels[i]) for i,(k,g) in enumerate(items)],measuredIngredients=True,instructions=[safety]+steps,instructionBasis='Original cuisine-inspired example recipe, not a claim of regional authenticity. Cooking safety: https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures and https://www.fda.gov/Food/ResourcesForYou/Consumers/ucm077342.htm',portionNote='One example serving; amounts are not automatically scaled to your calorie target. Adjust ingredients and portions to your needs. Prepared meat, fish, grains and bean weights are used in the nutrition calculation.',dietaryNotes=['Check the listed ingredients for egg, dairy, seafood, soy and other allergens as applicable. Preparation is not verified halal, kosher or allergen-free.'],image=dict(src=f'/images/meals/{id}.webp',alt=title+' prepared from the listed recipe ingredients',kind='ai-generated',credit='AI-generated illustrative image for Sound Fitness',promptFile='docs/protein-variety-images-prompts.json'),prep=dict(activeMinutes=active,totalMinutes=total,basis='Editorial estimate using safely cooked protein and prepared grains/beans; cooking protein from raw adds time. Not timed in a kitchen.'))
 descriptions={
 'beef-black-bean-chili':'A hearty beef and bean chili with tomatoes, peppers and warm spices.',
 'ginger-beef-rice-bowl':'Ginger-garlic ground beef with rice, broccoli and carrots.',
 'tuna-white-bean-potato-salad':'Flaked tuna, white beans and potatoes with a lemon dressing.',
 'tomato-cod-potato-plate':'Flaky cod in tomato-zucchini sauce with tender potatoes.',
 'turkey-pinto-breakfast-hash':'Ground turkey, pinto beans and potatoes in a warm breakfast skillet.',
 'shrimp-cucumber-lime-cups':'Chilled shrimp and tomato on crisp cucumber rounds with lime.',
 'egg-spinach-potato-plate':'Sliced eggs over warm potatoes and spinach with fresh tomato.',
 'cottage-cheese-berry-bowl':'Cottage cheese, mixed berries and oats for a quick chilled meal.',
 'banana-yogurt-protein-shake':'Banana, yogurt, milk and oats blended into a creamy protein shake.',
 'berry-yogurt-protein-shake':'Strawberries and blueberries blended with yogurt and milk.',
 'chocolate-banana-protein-shake':'A cocoa-banana shake with protein from yogurt and milk.',
 'spinach-tomato-omelet':'A folded three-egg omelet filled with spinach and tomato.',
 'soft-scrambled-eggs':'Tender scrambled egg curds with a little milk.',
 'eggs-over-easy':'Two gently flipped eggs; choose soft or fully set yolks.',
 'crisp-potato-hash-browns':'Golden shredded-potato patties with onion, served as a breakfast side.'}
 dish['description']=descriptions[id]
 dishes=[d for d in dishes if d['id']!=id]+[dish]
p.write_text(json.dumps(dishes,indent=2)+'\n')
print(f'{len(dishes)} dishes; {len(recipes)} protein-variety recipes added')
