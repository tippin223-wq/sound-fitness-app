# Exercise workload attribution (model v1)

This is a reusable planning estimate, not measured muscle activation, mechanical force, hypertrophy stimulus, medical advice, or injury risk. Numbers are original editorial assumptions. Source research informs which muscles are involved; it does **not** establish the exact percentages in this model.

## Files and use

- `lib/training/exerciseWorkloadModel.ts`: typed muscle profiles, primary/secondary/stabilizer roles, support adjustments, normalization, and demand scores.
- `lib/training/exerciseWorkloadRatings.json`: versioned, reproducible per-exercise snapshot for every existing library exercise, canonical movement card, and named semantic variation (341 entries at introduction).
- `lib/training/exerciseWorkload.ts`: lookup by library ID or name; unfamiliar names use the same rules and remain explicitly unmapped when there is insufficient information. Custom exercises can be rated with their supplied muscle metadata using `rateExerciseWorkload`.
- `scripts/build-exercise-workload-ratings.cjs`: regenerate after changing the library or model. It reports unmapped entries for review.
- `/api/program-exercises`: includes a `workloads` record beside existing media references, ready for a future exercise-level display.
- `programBodyEmphasis`: sums the current per-session exercise sets multiplied by muscle percentages; includes removals/additions and chosen replacements. It excludes warm-ups/cool-downs from the working-set emphasis chart. Existing completed-workout heat/recovery calculations are unchanged.

## Interpretation

Each mapped exercise distributes exactly 100% of its **assigned emphasis** among detailed muscles. Largest-remainder rounding conserves that total. An isolation may allocate 100% to its target (for example a seated leg extension to quadriceps), but isolation does not automatically mean no synergists or stabilizers. Standing/unilateral versions can include trunk stabilization. Supported versions reduce it.

Lower-back and core demand scores are separate 0–10 editorial indices, derived from their allocation shares and capped at 10. They describe relative involvement; they do not establish a safe load or quantify pain, injury risk, or readiness.

Examples of initial unrounded editorial profiles:

| Exercise | Allocation |
| --- | --- |
| Hip thrust | Glutes 60%, hamstrings 10%, quads 5%, lower back 15%, abs 10% |
| Romanian deadlift | Hamstrings 35%, glutes 25%, lower back 25%, abs 10%, upper back 5% |
| Split squat | Quads 40%, glutes 30%, hamstrings 5%, adductors 5%, lower back 8%, abs 12% |
| Cable hip abduction | Glutes 90%, abs 5%, lower back 5% |

Support, seated positioning, and unilateral modifiers can adjust these assumptions. Load, technique, range, fatigue, and anatomy are not captured well enough to claim individualized precision. Cardio/mobility profiles indicate muscular distribution only; their sets are not equivalent to loaded resistance sets.

The initial Glute Building Foundations review template now allocates roughly 13% to lower back rather than the older broad matcher’s roughly 9%. This is a consequence of individual profiles—not a target imposed on every glute program. Rounded chart shares may sum to 99% or 101%; unrounded allocations conserve the total. The outer radar edge remains the program's highest-emphasis area, not a validated training threshold.

## Evidence informing muscle involvement

- [Andersen et al., deadlift/hex-bar/hip-thrust cross-over study](https://pubmed.ncbi.nlm.nih.gov/28151780/): compares gluteus maximus, biceps femoris, and erector spinae during these movements.
- [Delgado et al., back squat/RDL/hip thrust comparison](https://pubmed.ncbi.nlm.nih.gov/31356511/): compares selected leg/hip muscle activity under specific loads.
- [Coratella et al., RDL variation analysis](https://pubmed.ncbi.nlm.nih.gov/35162922/): investigates excitation differences between related hinge variations.

These studies are not endorsements of this application's percentage allocations. Calibration against coach review and better exercise-specific data can revise the model version later.

## Verification

Run `node --test scripts/test-exercise-workload.cjs scripts/test-program-assessment.cjs` and TypeScript checks. Coverage includes all profile totals, bounds, unmapped handling, supported-versus-standing comparisons, glute/hinge differentiation, and program recalculation after replacements/removals.
