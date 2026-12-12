import type {ProgramActivity,SharedProgram} from './types';
import dishes from '../nutrition/dishCatalog.json';
import foods from '../nutrition/foodReference.json';

const sources={
 balanced:'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-eatwell-guide/',
 vegetarian:'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegetarian-diet/',
 vegan:'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegan-diet/',
 fish:'https://www.fda.gov/food/consumers/advice-about-eating-fish',
 allergy:'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies',
 gluten:'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/questions-and-answers-gluten-free-food-labeling-final-rule',
 halal:'https://ifanca.org/resources/halal-shoppers-guide-to-ingredients/',
 kosher:'https://www.ok.org/consumers/kosher-basics/meat-dairy-pareve/',
};
type Diet={id:string;label:string;tags:string[];exclude:string[];breakfast:string[];lunch:string[];dinner:string[];snack:string[];practice:string;source:string};
const diets:Diet[]=[
 {id:'vegetarian',label:'Vegetarian',tags:['Vegetarian'],exclude:['Meat','Poultry','Fish','Animal gelatin'],breakfast:['Porridge with milk and berries','Eggs, wholegrain toast and tomatoes','Plain yogurt with oats and fruit'],lunch:['Lentil and roasted vegetable rice bowl','Chickpea salad with wholegrain pita','Egg and white-bean potato salad'],dinner:['Tofu and vegetable stir-fry with rice','Bean chili with brown rice','Lentil pasta with tomato sauce and spinach'],snack:['Yogurt and fruit','Hummus and carrots','Cottage cheese and berries'],practice:'Rotate beans, lentils, tofu, eggs and dairy as tolerated; pair plant iron sources with vegetables or fruit containing vitamin C. Check cheeses and sauces for animal-derived ingredients.',source:sources.vegetarian},
 {id:'vegan',label:'Vegan',tags:['Vegan','Vegetarian','Dairy-free'],exclude:['Meat','Poultry','Fish','Eggs','Dairy','Honey','Animal gelatin'],breakfast:['Oats with fortified soy drink and berries','Tofu scramble with potatoes and peppers','Fortified soy yogurt with oats and fruit'],lunch:['Lentil rice bowl with tomatoes','Chickpea and vegetable pita','Edamame quinoa salad'],dinner:['Tofu and broccoli with rice','Black-bean chili with potatoes','Chickpea and spinach curry with rice'],snack:['Fortified soy yogurt and fruit','Hummus and vegetables','Roasted chickpeas and fruit'],practice:'Use reliable vitamin B12-fortified foods or an appropriate supplement, and check calcium, iodine, vitamin D and protein sources. Choose fortified plant drinks rather than assuming all alternatives supply the same nutrients.',source:sources.vegan},
 {id:'pescatarian',label:'Pescatarian',tags:['Pescatarian'],exclude:['Meat','Poultry'],breakfast:['Oats with milk and berries','Eggs on toast with tomatoes','Yogurt with oats and fruit'],lunch:['Chickpea and quinoa salad','White-bean vegetable soup with bread','Lentil and roasted vegetable rice bowl'],dinner:['Salmon with potatoes and green beans','Tofu and vegetable rice bowl','Lentil tomato pasta'],snack:['Yogurt and fruit','Hummus and carrots','Cottage cheese and fruit'],practice:'Use varied plant proteins, eggs or dairy between fish meals. Choose fish using the FDA/EPA species guidance and local catch advisories; these meal examples do not require fish every day.',source:sources.fish},
 {id:'gluten-free',label:'Gluten-free',tags:['Gluten-free'],exclude:['Wheat','Barley','Rye','Unverified oats','Malt-containing sauces'],breakfast:['Labeled gluten-free oats with milk and berries','Eggs with potatoes and tomatoes','Plain yogurt, fruit and labeled gluten-free cereal'],lunch:['Chicken and quinoa vegetable bowl','Chickpea rice salad','Lentil soup made with labeled gluten-free stock'],dinner:['Salmon, rice and broccoli','Tofu stir-fry with labeled gluten-free tamari and rice','Bean chili with potatoes and labeled gluten-free seasonings'],snack:['Plain yogurt and fruit','Vegetables with checked gluten-free hummus','Labeled gluten-free rice cakes and cottage cheese'],practice:'Check gluten-free labels on oats, stock, sauces and seasonings. Use clean preparation surfaces and avoid shared toasters or utensils that introduce gluten. Gluten-free and wheat-allergy requirements are not identical.',source:sources.gluten},
 {id:'dairy-free',label:'Dairy-free',tags:['Dairy-free'],exclude:['Milk','Butter','Cheese','Yogurt from animal milk','Whey','Casein'],breakfast:['Oats with fortified soy drink and berries','Eggs with toast and avocado','Fortified dairy-free soy yogurt with fruit'],lunch:['Chicken and rice vegetable bowl','Chickpea and quinoa salad','Lentil soup with dairy-free bread'],dinner:['Salmon with potatoes and greens cooked in olive oil','Tofu and vegetable stir-fry with rice','Bean chili without cheese or sour cream'],snack:['Fortified dairy-free soy yogurt','Hummus and vegetables','Roasted chickpeas and fruit'],practice:'Choose calcium- and vitamin D-fortified alternatives and check their protein content. Check labels for milk, whey and casein; lactose-free dairy is not dairy-free. Milk-allergy requirements include cross-contact checks.',source:sources.allergy},
 {id:'nut-free',label:'Nut-free',tags:['Nut-free'],exclude:['Peanuts','Tree nuts','Nut oils and nut butters','Unverified shared-equipment foods'],breakfast:['Eggs, toast and fruit from checked products','Plain yogurt with fruit and verified nut-free cereal','Oats from a verified nut-free supplier with milk and berries'],lunch:['Chicken, rice and vegetable bowl with checked seasonings','White-bean potato salad without pesto','Lentil soup with verified nut-free bread'],dinner:['Salmon with potatoes and greens','Beef and bean tomato chili without nut-based toppings','Chicken and vegetable rice skillet'],snack:['Plain yogurt from a checked supplier','Fresh fruit and cheese from checked products','Plain roasted chickpeas from a verified supplier'],practice:'Exclude both peanuts and tree nuts in this template. Verify every packaged ingredient and preparation process for the person’s specific allergy; missing precautionary wording is not a guarantee against cross-contact. Do not assume seeds or substitutes are safe for everyone.',source:sources.allergy},
 {id:'halal',label:'Halal',tags:['Halal'],exclude:['Pork','Alcohol-containing cooking ingredients','Unverified meat and animal-derived ingredients'],breakfast:['Oats with halal-verified milk and berries','Eggs with bread from checked ingredients','Halal-certified plain yogurt with fruit'],lunch:['Halal-certified chicken, rice and vegetable bowl','Lentil and vegetable soup using halal-verified stock','Chickpea salad with checked bread and dressing'],dinner:['Halal-certified beef and bean stew with rice','Halal-certified chicken with potatoes and vegetables','Chickpea and spinach curry with checked ingredients'],snack:['Halal-certified yogurt and fruit','Hummus and vegetables made with checked ingredients','Fruit and halal-certified cheese'],practice:'Use halal-certified meat and verify stocks, cheese, gelatin, flavorings and cooking ingredients with an accepted certifier or supplier. Avoid pork and alcohol-containing cooking products. A recipe title is not halal certification.',source:sources.halal},
 {id:'kosher',label:'Kosher',tags:['Kosher'],exclude:['Unverified animal products','Meat and dairy combinations','Non-kosher fish and shellfish'],breakfast:['Kosher-certified oats with a pareve fortified drink and fruit','Eggs with kosher-certified pareve bread and tomatoes','Fruit with kosher-certified pareve soy yogurt'],lunch:['Lentil rice bowl with checked produce and kosher-certified ingredients','Chickpea salad with kosher-certified pareve pita','White-bean potato salad prepared with pareve utensils'],dinner:['Kosher-certified chicken with rice and vegetables using meat-designated equipment','Pareve tofu and vegetable stir-fry with certified ingredients','Lentil and bean tomato stew prepared pareve'],snack:['Fresh fruit and checked vegetables','Kosher-certified pareve hummus and vegetables','Kosher-certified pareve soy yogurt'],practice:'Use products and equipment consistent with the person’s kosher practice. Keep meat and dairy preparation separate; choose appropriate certification for packaged foods and animal products. These examples are not Passover plans or a substitute for the person’s certification and timing requirements.',source:sources.kosher},
];
const directions=[
 {id:'fat-loss',label:'Fat Loss',goal:'Lose Fat',instruction:'Use your saved, individualized fat-loss calorie target. Retain regular meals and protein; adjust portions to the target rather than skipping meals or applying an extra deficit.'},
 {id:'sustainable',label:'Sustainable Eating',goal:'Maintain',instruction:'Use your saved maintenance intake as a starting point and review hunger, satisfaction and energy. Build repeatable meals that fit your daily routine.'},
 {id:'muscle-gain',label:'Muscle Gain',goal:'Build Muscle',instruction:'Use your saved muscle-gain intake and protein targets. Spread suitable protein sources across meals and use an additional tolerated meal component or snack only when needed to reach that target.'},
];
const formats=[
 {id:'balanced-routine',label:'Balanced Routine',weeks:4,step:'Plan a consistent breakfast, lunch and dinner and use the meal rotation as a starting template.'},
 {id:'batch-prep',label:'Batch-Prep Kitchen',weeks:6,step:'Batch-cook a grain, a protein and vegetables on a preparation day; portion and safely store them for the next meals.'},
 {id:'busy-day',label:'Busy-Day Meals',weeks:8,step:'Choose quick assemblies, safely stored leftovers or checked convenience foods; keep a backup meal for a busy day.'},
];
const weeklyTasks=['Inventory suitable ingredients and choose two repeatable meals.','Prepare a shopping list and plan safe substitutions.','Review meal satisfaction and how the routine fits your schedule.','Review appetite, energy and progress against the saved target; do not automatically cut or add calories.'];

const cuisines=[
 {name:'Mediterranean',breakfast:['Tomato and chickpea breakfast bowl','Cinnamon oats with berries','White beans with tomatoes and herbs'],lunch:['Lemon lentil rice salad','Chickpea cucumber quinoa bowl','White-bean roasted vegetable bowl'],dinner:['Lemon herb chickpea and potato tray bake','Tomato lentil stew with rice','Rosemary white beans with roasted vegetables'],snack:['Fruit and checked hummus','Fresh fruit','Roasted chickpeas']},
 {name:'East Asian',breakfast:['Savory rice porridge with mushrooms','Ginger tofu rice bowl','Warm rice with edamame and greens'],lunch:['Ginger tofu and vegetable rice bowl','Edamame cucumber rice salad','Mushroom tofu soup with rice'],dinner:['Garlic tofu and broccoli with rice','Ginger edamame vegetable skillet','Tofu and cabbage rice bowl'],snack:['Steamed edamame','Fresh fruit','Plain soy yogurt from a checked supplier']},
 {name:'Latin American',breakfast:['Black beans with potatoes and tomatoes','Cinnamon oats with fruit','Pinto bean breakfast rice bowl'],lunch:['Black-bean corn and rice bowl','Lime chickpea cabbage salad','Pinto bean and roasted pepper rice bowl'],dinner:['Smoky lentil and sweet potato stew','Black beans with rice and tomato salsa','Pinto bean vegetable chili with potatoes'],snack:['Fresh fruit with lime','Roasted chickpeas','Corn and black-bean salad']},
 {"name":"American","breakfast":["Egg potato and black-bean breakfast bowl"],"lunch":["Chicken quinoa chopped salad"],"dinner":["Roast chicken potato and broccoli plate"],"snack":["Strawberry Greek-yogurt oat cup"]},
 {"name":"Mexican","breakfast":["Huevos with black beans and potatoes"],"lunch":["Chicken fajita rice bowl"],"dinner":["Smoky chicken pinto bean chili"],"snack":["Black-bean tofu lime dip"]},
 {"name":"Italian","breakfast":["Italian-style tomato tofu breakfast skillet"],"lunch":["Lemon chicken white-bean salad"],"dinner":["Chicken cacciatore-style tomato skillet"],"snack":["Lemon berry Greek yogurt"]},
 {"name":"French","breakfast":["Herbed eggs with lentils and tomatoes"],"lunch":["Warm chicken lentil salad"],"dinner":["Rosemary chicken with white beans"],"snack":["Apple cinnamon Greek-yogurt bowl"]},
 {"name":"North African","breakfast":["Cumin chickpea tofu breakfast"],"lunch":["Paprika chicken chickpea quinoa bowl"],"dinner":["Moroccan-inspired chickpea tofu tagine"],"snack":["Orange cinnamon Greek yogurt"]},
 {"name":"Indian","breakfast":["Cumin tofu potato bhurji-style scramble"],"lunch":["Tomato lentil tofu dal"],"dinner":["Chana tofu masala-inspired stew"],"snack":["Cumin lime edamame chaat"]},
 {"name":"Middle Eastern","breakfast":["Cumin white beans with eggs"],"lunch":["Shawarma-style chicken quinoa salad"],"dinner":["Lemon chickpea chicken tray"],"snack":["Herbed yogurt cucumber bowl"]},
 {"name":"Caribbean","breakfast":["Sweet potato tofu black-bean hash"],"lunch":["Lime chicken black-bean rice bowl"],"dinner":["Paprika salmon with rice and beans"],"snack":["Banana cinnamon Greek-yogurt parfait"]},
];
/** A full-day routine appears at most four times in an authored program. */
const proteinByFood=new Map(foods.map(food=>[food.id,food.per100g.protein]));
const proteinDishes=new Set(dishes.filter(dish=>dish.ingredientItems.reduce((sum,item)=>sum+(proteinByFood.get(item.foodId)||0)*item.grams/100,0)>=25).map(dish=>dish.title));
export function nutritionCuisineIndex(title:string){return Math.max(0,cuisines.findIndex(cuisine=>title.startsWith(cuisine.name+' ')));}
export function nutritionRoutineMeals(programDay:number,totalDays:number,cuisineIndex=0,restrictions:readonly string[]=[],proteinFocus=false,allCuisines=true):string[]{
 const cuisine=cuisines[cuisineIndex%cuisines.length],diet=new Set(restrictions.map(value=>value.toLowerCase()));
 const plant=diet.has('vegan')||diet.has('halal')||diet.has('kosher');
 const blocked=new Set<string>(plant?['egg-raw','egg','chicken-breast','salmon','greek-yogurt','beef-ground','tuna','cod','turkey-ground','shrimp','milk','cottage-cheese']:[]);
 if(diet.has('vegetarian')){['chicken-breast','salmon','beef-ground','tuna','cod','turkey-ground','shrimp'].forEach(id=>blocked.add(id));}
 if(diet.has('pescatarian'))['chicken-breast','beef-ground','turkey-ground'].forEach(id=>blocked.add(id));
 if(diet.has('dairy-free'))['greek-yogurt','milk','cottage-cheese'].forEach(id=>blocked.add(id));
 const types=['Breakfast','Lunch','Dinner','Snack'],keys=['breakfast','lunch','dinner','snack'] as const;
 const animal=['Egg and black-bean breakfast bowl','Chicken rice and vegetable bowl','Lemon salmon with potatoes and broccoli','Greek yogurt with berries'];
 const pools=types.map((type,slot)=>{
  const preferred=[...cuisine[keys[slot]],animal[slot]];
  return dishes.filter(dish=>(allCuisines||!('cuisine' in dish)||['Mediterranean','East Asian','Latin American'].includes(dish.cuisine||''))&&dish.mealTypes.includes(type)&&!dish.ingredientItems.some(row=>blocked.has(row.foodId))).sort((a,b)=>{
   const rank=(dish:typeof a)=>preferred.includes(dish.title)?preferred.indexOf(dish.title):('cuisine' in dish&&dish.cuisine===cuisine.name?10:20);
   return (proteinFocus?Number(proteinDishes.has(b.title))-Number(proteinDishes.has(a.title)):0)||rank(a)-rank(b);
  });
 });
 const routineCount=Math.max(1,Math.ceil(totalDays/4)),index=(programDay-1)%routineCount,minPool=Math.min(...pools.map(pool=>pool.length));
 return pools.map((pool,slot)=>pool[(index+Math.floor(index/minPool)*slot)%pool.length].title);
}

function cuisineMeals(index:number,diet:Diet){
 const cuisine=cuisines[index];
 // Plant-based foundations keep the cuisine examples compatible with every listed
 // restriction; the diet policy still requires ingredient and preparation checks.
 const checked=(meal:string)=>`${meal} (use ingredients and preparation verified for ${diet.label.toLowerCase()})`;
 return {breakfast:cuisine.breakfast.map(checked),lunch:cuisine.lunch.map(checked),dinner:cuisine.dinner.map(checked),snack:cuisine.snack.map(checked)};
}

const adaptableDiet:Diet={...diets[1],id:'adaptable',label:'selected dietary requirements',tags:diets.map(diet=>diet.label),exclude:[...new Set(diets.flatMap(diet=>diet.exclude))],practice:diets.map(diet=>diet.practice).join(' ')};
export function createDietaryNutritionPrograms(legacy=false,consolidated=true,omnivore=true,fullDayRoutines=true,boundedRoutines=true,expandedCuisines=true):SharedProgram[]{
 const compact=consolidated&&!legacy;
 const programFormats=compact&&omnivore&&fullDayRoutines&&boundedRoutines&&expandedCuisines?cuisines.map((cuisine,index)=>formats[index]||{...formats[0],id:cuisine.name.toLowerCase().replace(/ /g,'-'),step:'Use a cuisine-inspired rotation with regional dishes and shared pantry meals; adjust portions to your saved targets.'}):formats;
 return (compact?[adaptableDiet]:diets).flatMap(diet=>directions.flatMap(direction=>programFormats.map((format,formatIndex)=>{
  const plantMenu=legacy?diet:cuisineMeals(formatIndex,diet);
  const menu=compact&&omnivore?{...plantMenu,breakfast:[...plantMenu.breakfast,'Egg and black-bean breakfast bowl'],lunch:[...plantMenu.lunch,'Chicken rice and vegetable bowl'],dinner:[...plantMenu.dinner,'Lemon salmon with potatoes and broccoli'],snack:[...plantMenu.snack,'Greek yogurt with berries']}:plantMenu,version=legacy?1:compact?(omnivore?(fullDayRoutines?(boundedRoutines?(expandedCuisines?7:6):5):4):3):2;
  const id=compact?`nutrition-cuisine-${formatIndex}-${direction.id}`:`nutrition-${diet.id}-${direction.id}-${format.id}`,activities:ProgramActivity[]=[];
  for(let week=1;week<=format.weeks;week++)for(let day=1;day<=7;day++){
   const rotation=(day-1+formatIndex+(week-1)%3)%menu.breakfast.length;
   const routine=compact&&omnivore&&boundedRoutines?nutritionRoutineMeals((week-1)*7+day,format.weeks*7,formatIndex,[],expandedCuisines&&direction.goal==='Build Muscle',expandedCuisines):null;
   const meals=`Breakfast: ${routine?.[0]||menu.breakfast[rotation]}. Lunch: ${routine?.[1]||menu.lunch[(rotation+formatIndex)%menu.lunch.length]}. Dinner: ${routine?.[2]||menu.dinner[(rotation+(compact&&omnivore&&fullDayRoutines?formatIndex+1:week-1))%menu.dinner.length]}. Optional snack to meet your target: ${routine?.[3]||menu.snack[(rotation+1)%menu.snack.length]}.`;
   const activity=(kind:ProgramActivity['kind'],title:string,prescription:string,points:number):ProgramActivity=>({id:`${id}:v${version}:w${week}:d${day}:${kind}`,week,day,kind,title,prescription,points,signal:{title,action:kind==='hydration'?'Log hydration':kind==='review'?'Review meal plan':'Log meal practice',evidence:'A saved record linked to this scheduled activity; repeated logging does not add credit.'}});
   activities.push(activity('meal',`${compact&&omnivore?"Omnivore":diet.label} daily meal plan`,`${meals} ${direction.instruction} ${format.step} ${compact&&omnivore?"Choose the dietary adaptation that fits your needs; otherwise follow the regular omnivore menu.":diet.practice}`,25));
   activities.push(activity('hydration','Daily hydration','Follow your saved hydration target and any individual fluid guidance. Keep drinks accessible with meals and record actual intake; do not force extra intake to earn credit.',25));
   if(day===7)activities.push(activity('review','Weekly meal planning',`${weeklyTasks[(week-1)%weeklyTasks.length]} ${format.step} ${compact&&omnivore?"Choose the dietary adaptation that fits your needs; otherwise follow the regular omnivore menu.":diet.practice}`,50));
  }
  const totalLevels=activities.reduce((sum,a)=>sum+a.points,0)/100;
  const currencies=[{asset:'coins',amount:50},{asset:'bolts',amount:5},{asset:'sapphire',amount:1},{asset:'topaz',amount:1},{asset:'ruby',amount:1}];
  return {id,version,title:legacy?`${diet.label} ${direction.label} — ${format.label}`:compact?`${cuisines[formatIndex].name} ${direction.label}`:`${cuisines[formatIndex].name} ${diet.label} ${direction.label}`,category:legacy?'nutrition':direction.label,goal:direction.goal,weeks:format.weeks,sessionsPerWeek:0,totalLevels,pointsPerLevel:100,status:'review',audience:`Adult ${compact&&omnivore?"omnivore":diet.label.toLowerCase()} meal-planning template; portions follow saved individual calorie and nutrient targets.`,equipment:[],progression:[weeklyTasks[0],weeklyTasks[1],weeklyTasks[2],weeklyTasks[3]],activities,dietaryPreferences:compact&&omnivore?['Omnivore']:diet.tags,...(compact&&omnivore?{supportedDietaryPreferences:diet.tags}:{}),exclusions:diet.exclude,nutritionPolicy:`Meal examples, not a verified allergen-free kitchen or certified religious product. ${compact&&omnivore?"Default: unrestricted omnivore menu. The following ingredient checks apply only to the dietary adaptation selected. ":""}${diet.practice} ${direction.instruction} Hydration is included every day.`,sources:[sources.balanced,...(compact?Object.values(sources):[diet.source]),...(['Nut-free','Dairy-free','Gluten-free'].includes(diet.label)?[sources.allergy]:[])],rewards:Array.from({length:totalLevels},(_,i)=>{const level=i+1;return level%5===0?{id:`${id}:v${version}:level:${level}`,level,kind:'cosmetic' as const,asset:`${id}-milestone-${level}`,name:`Meal routine milestone ${level}`,amount:1,fulfillment:'design' as const}:{id:`${id}:v${version}:level:${level}`,level,kind:'currency' as const,name:`Meal routine level ${level}`,fulfillment:'ready' as const,...currencies[i%currencies.length]};})};
 })));
}
export const dietaryNutritionPrograms=createDietaryNutritionPrograms();

export const legacyDietaryNutritionPrograms=createDietaryNutritionPrograms(true);

export const legacyPlantCuisineNutritionPrograms=createDietaryNutritionPrograms(false,true,false);

export const legacyCuisineNutritionPrograms=createDietaryNutritionPrograms(false,false);

export const legacyOmnivoreCuisineNutritionPrograms=createDietaryNutritionPrograms(false,true,true,false);

export const legacyFourRoutineNutritionPrograms=createDietaryNutritionPrograms(false,true,true,true,false);

export const legacyExpandedMealNutritionPrograms=createDietaryNutritionPrograms(false,true,true,true,true,false);
