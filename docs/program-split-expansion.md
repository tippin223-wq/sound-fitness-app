# PPL and mixed-split catalog additions

Added 17 local editorial programs in `catalog.splits.json`; original catalog versions are unchanged. These appear through the existing catalog API as review previews. No publication or database sync was performed.

| Category | PPL | Mixed | Total added |
|---|---:|---:|---:|
| Build Muscle | 2 (3/6 days) | 2 (3/4 days) | 4 |
| Build Strength | 2 (3/6 days) | 2 (3/4 days) | 4 |
| General Fitness | 1 (3 days) | 2 (3/4 days) | 3 |
| Muscular Endurance | 1 (3 days) | 2 (3/4 days) | 3 |
| Powerlifting | 1 (3 days) | 2 (3/4 days) | 3 |

PPL uses distinct pushing, pulling and leg sessions. Mixed uses upper, lower and full-body sessions rather than labeling identical full-body workouts as a split. Upper/lower/full-body hybrids now classify as Mixed split. Categories, days and split counts use these actual sessions.

Programs include authored two-week effort phases, controlled progression and a final reduced-volume phase. Six-day options are for experienced lifters, with limited per-session volume, not the default recommendation. Strength/powerlifting use lower repetitions on main lifts and longer rest; endurance uses higher repetitions; other programs use moderate repetition ranges. Difficulty and intended effort are separate editorial ratings. All exercise names resolve to the existing library/media system.

Generate with `node scripts/expand-split-programs.cjs`; verify with `node --test scripts/test-split-programs.cjs scripts/test-program-taxonomy.cjs scripts/test-program-week-progression.cjs`.

## Source guidance

- [2024 split versus full-body systematic review](https://pubmed.ncbi.nlm.nih.gov/38595233/): no universal split advantage when volume is equated.
- [2026 ACSM resistance training overview](https://doi.org/10.1249/MSS.0000000000003897): general resistance-training evidence and prescription context.

The exact templates, phase durations and difficulty ratings are Sound Fitness editorial choices, not protocols validated by those sources. Metadata retains direct source links per program.
