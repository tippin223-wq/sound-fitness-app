"""Explicit editorial timing estimates, not measured cooking-performance data."""
import ast,json,re
from pathlib import Path
timings={
 'overnight':(10,480),'porridge':(8,10),'cold':(5,5),'hash':(15,25),
 'scramble':(12,15),'cakes':(20,30),'congee':(12,50),'salad':(12,15),
 'roast-salad':(15,40),'soup':(15,30),'stew':(15,30),'skillet':(15,20),
 'tray':(15,45),'roast-bowl':(15,35),'stuffed':(20,45),'stuffed-zucchini':(20,40),
 'stuffed-potato':(15,60),'stir-fry':(15,25),'dip':(8,8),'roast-snack':(8,30),'oat-bake':(10,30),
}
protein_timings={'egg-bowl':(15,30),'salad':(15,20),'roast':(20,45),'skillet':(18,25),'stew':(18,35),'dip':(8,8),'yogurt':(5,5)}
by_title={}
for file,lookup in [('expand-meal-routines.py',timings),('expand-cuisine-protein-meals.py',protein_timings)]:
 tree=ast.parse(Path('scripts',file).read_text())
 recipes=next(ast.literal_eval(node.value) for node in tree.body if isinstance(node,ast.Assign) and any(isinstance(target,ast.Name) and target.id=='recipes' for target in node.targets))
 for title,cuisine,slot,ingredients,method in recipes:by_title[title]=lookup[method]
original=[(12,18),(8,12),(12,18),(12,15),(12,15),(15,35),(15,45),(15,30),(15,40),(5,5),(5,5),(8,35),(12,45),(12,20),(10,15),(15,25),(12,15),(15,25),(15,25),(15,25),(15,25),(5,10),(3,3),(15,25),(8,12),(12,18),(12,18),(12,15),(15,25),(15,35),(10,15),(15,35),(5,5),(10,15),(12,25),(20,40),(15,40),(5,5)]
path=Path('lib/nutrition/dishCatalog.json');dishes=json.loads(path.read_text())
for index,dish in enumerate(dishes):
 active,total=by_title.get(dish['title'],original[index] if index<len(original) else (15,25))
 dish['prep']={'activeMinutes':active,'totalMinutes':total,'basis':'Editorial estimate for one recipe serving, using prepared staples where specified. Not timed in a kitchen; skill, equipment, batch cooking and parallel preparation change actual time.'}
path.write_text(json.dumps(dishes,indent=2)+'\n')
print(f'{len(dishes)} recipes have explicit active and elapsed preparation estimates')
