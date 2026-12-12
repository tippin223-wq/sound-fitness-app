# Ingredient thumbnail images

The meal ingredient rows use exact food-reference IDs to select an image from `lib/nutrition/ingredientImages.json`. The 54 locally saved assets are in `public/images/ingredients/`. Each ingredient row places its info button first, then a square thumbnail, then its name and calorie estimate. Unknown IDs have no guessed photo.

These are AI-generated illustrative images, not brand or package photographs. The built-in image generation tool produced 51 ingredient-specific assets. Three existing suitable illustrations were reused for plain soy yogurt, cooked shelled edamame, and the apple/orange/grape mix. Raw rice, cooked white rice, and cooked brown rice have separate images, as do the different bean and berry types. All assets were visually reviewed and encoded as small WebP thumbnails for lazy loading.

Final prompts, credits and reused source paths are recorded in `docs/ingredient-images-prompts.json`. Generated originals remain in the Codex generated-images directory. The image bank does not imply allergy, religious-product or supplier certification.

Coverage and local image checks: `node --test scripts/test-meal-nutrition.cjs`.
