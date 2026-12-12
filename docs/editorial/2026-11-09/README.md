# Weekly editorial review — November 9, 2026

**Local review drafts only. Nothing was published or changed in the shared database.**

`draft-pack.json` contains 61 distinct articles: Training 10, Nutrition 10, Health & Recovery 10 (`recovery`), Fitness Tech 10 (`gear`), Sports 10 and Community 11. It preserves the 60 existing original briefs, refreshes six of them with reviewed primary guidance, and adds one timely World Diabetes Day story. Existing story IDs and publication dates are retained. The new story's publication date is intentionally blank until an admin publishes it.

## Refreshes

- Training: achievable weekly strength and aerobic scheduling — CDC.
- Nutrition: practical meal planning and deliberate portions — CDC.
- Health & Recovery: consistent sleep schedules — NHLBI.
- Fitness Tech: Apple Watch calibration steps — Apple Support.
- Sports: relative effort in singles and doubles tennis — CDC.
- Community: scheduling a manageable activity with a friend — CDC.
- New Community story: WHO's November 14, 2026 World Diabetes Day campaign. This is an international awareness article, not a Sound Fitness business event or screening offer.

## Photography and verification

All 61 image files exist locally and have distinct SHA-256 hashes. Suitable existing photos were retained. The new Government of Italy photograph is licensed CC BY 3.0 IT, visually reviewed, and clearly labeled as a historical 2024 illustration. Attribution, source and license are in `new-photo-license.json` and the draft fields. The eight legacy Unsplash assets retain their original source URLs and license; the original manifest did not record photographer names, which is disclosed rather than invented.

All 14 distinct primary source links returned HTTP 200; see `source-link-checks.json`. Both existing news-feed tests passed, including carousel/grid duplicate exclusion and revised-story identity preservation; see `feed-tests.log`.

## Publishing access and live-bank discrepancy

The existing admin drafts and shared publications were read first. Both currently contain only nine older records, including four historical event records, rather than the 60-brief local library. Existing records were preserved without alteration; their dates, claims, prices and availability were not assumed valid for reuse.

The production member-facing content endpoint returned nine publications. The publication endpoint requires an authenticated admin token and returned HTTP 401 to this run's unauthenticated request. No authenticated admin publishing session was available to the run; no publication is claimed. Evidence: `live-access-check.json`, `existing-drafts.json`, and `existing-publications.json`.

Review these drafts in Admin Content > News & events before publishing through the normal workflow. Creation must remain conditional on source-key absence, and existing draft revisions must be re-read before edits. The newly added image must accompany the app asset deployment. Retain featured-carousel exclusion; do not publish imported evergreen guidance as newly discovered research. Verify six-topic counts in the shared member and website consumers after publication. Do not replay broad migration/import scripts or overwrite the nine existing entries to force the count.
