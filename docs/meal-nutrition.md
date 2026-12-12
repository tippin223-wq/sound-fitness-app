# Meal ingredient estimates

`foodReference.json` is a small, attributed subset of USDA FoodData Central SR Legacy (April 2018). Source archive: https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip . Dataset documentation: https://fdc.nal.usda.gov/download-datasets/ . Rebuild with `python scripts/import-meal-food-reference.py`; the downloaded archive stays in the system temporary directory.

Each reference retains its FDC identifier, source description and link. Values are per 100 grams of edible food. Recipe ingredient amounts use household-measure reference weights where available, with explicit approximate herb, spice, liquid and whole-item weights in the importer. Fruit and berry blends use equal edible-weight component averages. Prepared foods such as hummus, broth and plain soy yogurt are representative references, not verified product-label values.

Ingredient estimate = source per 100 g × ingredient grams / 100. Meal estimates sum unrounded ingredient values and round only for display. Unavailable values stay unavailable; unknown custom dishes do not receive fabricated totals. These example portions are not automatically scaled to linked goal targets. Daily/weekly planned calories are still goal targets and are labeled separately.

Ingredient edits live on the activity under a stable meal key: breakfast/lunch/dinner/snack, or the added meal ID. They affect one meal on one day and round-trip through the existing plan change serializer. Quantity changes recalculate calories and macros; a change to the set of foods suppresses the original recipe illustration rather than implying that it depicts different ingredients.

Run `node --test scripts/test-meal-nutrition.cjs scripts/test-meal-dishes.cjs scripts/test-dietary-nutrition-programs.cjs`.
