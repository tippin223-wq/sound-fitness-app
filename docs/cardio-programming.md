# Cardio program session programming

Cardio uses days per week and duration/difficulty preferences; it does not require a resistance-training split. The shared structure screen and navigation readiness follow that rule, including custom cardio routines.

`withCardioProgramming` supplies concrete catalog exercise rows for the six original empty cardio/5K previews and normalizes aerobic activities with vague rep-based doses into timed work and explicit recoveries. Main-work prescriptions progress by two-week blocks, with an easier closing block for longer programs. Mixed sessions retain their actual resistance movements. Custom user programs and user-added blank workout slots are not populated automatically.

This is original editorial programming informed by conversational-effort and gradual progression guidance, not a copy or certification of an NHS plan. Warm-ups and cool-downs remain separate editable program-review sections.

Sources:
- NHS running-plan guidance: https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/
- CDC intensity/talk-test guidance: https://www.cdc.gov/physical-activity-basics/measuring/index.html

The catalog API exposes a new review preview version for programmed cardio definitions. Existing source JSON and published/enrolled database versions are not rewritten. Older catalog selections get a non-mutating programmed view in the builder and information pop-ups; saving creates the user's own workout snapshots. No shared program was published by this change.

Verification: `scripts/test-cardio-programming.cjs` audits all catalog workout rows, checks all cardio library matches and validates interval progression and source immutability. The scheduler/materialization suite checks that the rows can become real saved workout templates.

The shared library now exposes Strength, Cardio, Mobility and Recovery sections. Main-work add/replace pickers are scoped by the program domain: Cardio only, Strength plus Mobility, and Recovery plus Mobility. Dedicated warm-up/cool-down preparation lists remain separate. Starter mobility entries are shared with the library; recovery includes original written foam-rolling and breathing entries without invented demonstration media.

The Integrated column includes a two/three-movement composer. It stores ordered component IDs/names and guidance as a custom exercise through the existing custom-exercise store. Custom integrated exercises appear in strength pickers and retain their component metadata when materialized into saved workouts. The composer does not create new shared/public catalog entries.

Athletic/sport preparation now appears under Cardio > Athletic Training (tennis, basketball, football, golf, volleyball, pickleball, racquet endurance and controlled power). Speed & Agility stays a separate Cardio category. Dedicated strength support such as off-bike strength, hiking strength and swimming dryland stays in Strength. This is browsing taxonomy: saved IDs and definitions are preserved. Athletic prescriptions bypass aerobic rewriting, and their exercise picker allows the strength/cardio/mobility mix required by those sessions.
