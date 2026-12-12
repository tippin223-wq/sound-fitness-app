# Comprehensive food index

The tracking index is distinct from the authored recipe catalog and from meal recommendations. No foods are excluded by calorie direction, carbohydrate amount or dietary preference. Names, preparation state, source IDs, source dates, portions and unreported nutrients are retained. Generic food records are not presented as photographed recipes or assigned invented cooking instructions or cuisine tags.

## Imported coverage

Run `python scripts/build-usda-food-index.py` to recreate the server-only index. Official archives are cached in the OS temporary directory. The shipped compact JSON includes 5,432 FNDDS 2021–2023 records (published October 2024), 424 Foundation foods (October 2026), and 7,793 SR Legacy records (April 2018): 13,649 unique FDC records. Source IDs, not loosely matched names, identify foods. Different preparations and source records remain distinct. Values are per 100 g of edible food; portions carry USDA gram weights. Energy uses USDA 1008 when supplied, otherwise the reported 2048/2047 energy value; no nutrient values are invented from macro arithmetic. Missing values remain null.

Official downloads: https://fdc.nal.usda.gov/download-datasets/ . Data types: https://fdc.nal.usda.gov/data-documentation/ . USDA API: https://fdc.nal.usda.gov/api-guide/ . USDA public-domain data is attributed in each record; original record URLs are shown in the UI.

## Entry points

- `/nutrition/library/foods` searches the index and stages selected portions in the existing meal log. An existing meal draft is never overwritten. This is a draft only, not an eaten-meal record; the member must save it in the meal log. Source, amount and record URL are stored in notes, with calorie/protein/carbohydrate/fat totals for the selected portion. Existing history and account/conflict protections are reused.
- Add meal has separate Recipes and Food database tabs. The food tab does not inherit recipe cuisine or dietary filters. It can add a USDA food or a manually entered custom food to the selected day and time.
- Meal ingredient editing can search the same database, preserving the selected reference and quantity. Source snapshots persist in `mealIngredients` through the existing program-change format. Nutrients are calculated from this saved per-100-g reference; upstream changes cannot alter past selections.
- Custom food entry accepts the name, portion grams, and optional nutrition values for that portion. Unreported values remain unknown. Custom entries persist with the plan/log; they are not published as verified USDA records.

## Branded products and limits

Set server-only `FDC_API_KEY` (or `USDA_API_KEY`) to enable live USDA Branded Foods name/brand/barcode search. Never use `NEXT_PUBLIC_` or expose keys to clients. The current environment has no such key, so this source shows a clear configuration message while local search remains functional. No demo key is shipped, no API access is claimed when absent, and failed/rate-limited upstream searches show a recoverable message. Follow USDA rate limits and use a dedicated production key. This is broad USDA coverage, not a claim that every product or restaurant meal exists.

Open Food Facts is not merged into this index. Its optional barcode coverage would require separate provenance, quality controls and compliance with ODbL/database-contents and image licenses. Restaurant-specific entries require manufacturer-provided nutrition or explicitly labeled custom data; similar generic dishes are not silently treated as exact matches.

## Validation

`node --test scripts/test-food-catalog.cjs` verifies coverage, ordinary food searches, paging, portion math, unknown nutrients, source snapshots, plan round-trips and absent-key behavior. The food index is imported only by the server search route; the client downloads six results at a time, not the full dataset.
