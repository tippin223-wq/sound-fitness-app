# Meal recipe images

The 34 built-in cuisine dishes have individually generated illustrative images in `public/images/meals/`. They were made with the built-in image generation tool, not the fallback CLI, and visually checked against their ingredient lists. These are generated illustrations, not photographs of cooked or weighed recipe servings. The app labels them as illustrative.

`lib/nutrition/dishCatalog.json` contains each recipe, example serving amounts, instructions, image identity, alt text and credit. The final prompt set is in `docs/meal-images-prompts.json`. Images are encoded as optimized WebP assets for local delivery; originals remain in the Codex generated-images directory.

Recipe lookup is exact after removing the program's dietary-preparation suffix. Unknown and edited dishes do not inherit a loosely matched recipe or image. Reusing an existing named recipe reuses that recipe's image. These examples do not claim allergen-free preparation, religious certification, measured nutritional values, or automatic portion scaling to a calorie target.

Verification: `node --test scripts/test-meal-dishes.cjs scripts/test-dietary-nutrition-programs.cjs`. Coverage checks every meal in every current program rotation, recipe completeness, unique images, local WebP delivery and custom-dish isolation.
