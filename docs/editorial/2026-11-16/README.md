# Weekly editorial review — November 16, 2026

**Reviewable local drafts; nothing published or changed in the shared database.**

The existing bank was inspected before preparation: nine shared drafts, nine shared publications, and nine records returned by the production member content endpoint. Existing records, historical announcements and events were preserved. No business dates, prices, capacity or promotions were inferred.

`draft-pack.json` carries forward 61 distinct source identities from the November 9 review pack: Training 10, Nutrition 10, Health & Recovery 10, Fitness Tech 10, Sports 10, Community 11. Six educational refreshes were rechecked against their primary guidance. The previously unpublished WHO World Diabetes Day draft now reads as an after-observance awareness resource, rather than advertising November 14 as upcoming. Its source identity and historical-photo disclosure remain intact. It is not a duplicate new story. Existing publication dates were retained; the unpublished campaign's publication date remains blank.

All 14 distinct primary source URLs returned HTTP 200 during this run. The WHO campaign's early-action theme was checked against its official 2026 page. Other guidance was checked against the CDC adult activity page, NHLBI sleep guidance and Apple Support calibration guidance, with direct source links retained in every draft. Evergreen guidance is not labeled breaking news.

All 61 existing suitable local photo paths and byte hashes remain unique. No photos were redownloaded. Each draft retains its original credit, source URL, license and license URL; the campaign's original license evidence is in `../2026-11-09/new-photo-license.json`. The original eight legacy Unsplash assets still disclose that photographer names were not recorded rather than inventing credits.

## Publishing blocker

Opening the production `/admin` route redirected to `/admin/login`. No authenticated admin session was available. This run did not bypass the admin Content > News & events publish workflow, run import/migration writes, or claim live publication. Read-only database inspection used a read-only transaction.

An authorized admin must review/import absent source keys through the normal bank and publish workflow. Re-read draft revisions before changes, preserve the nine existing entries and any newer edits, retain blank publication timestamps until publication, and deploy any required assets before publishing. The 60-brief local library and this 61-item review pack still have not been activated in the shared feed. The live member feed therefore does **not** meet the six-topic minimum yet. Verify topic counts and both member/website consumers after authorized publication.

## Evidence and checks

- `existing-drafts.json`, `existing-publications.json`: current read-only shared snapshots.
- `member-feed.json`, `live-access-check.json`: production member endpoint and admin sign-in blocker.
- `source-link-checks.json`: all 14 direct primary links reachable.
- `checks.json`: six-topic counts, unique source IDs, unique local photo paths/hashes, no shared publication.
- `prepare-drafts.cjs`: repeatable, read-only preparation; never writes shared records.
- Five focused news/content tests passed: topic/photo coverage, carousel/grid exclusion, revised identity/credits, ownership and stale-revision publication protections, feedback persistence/rate limits.

Featured-carousel exclusion is unchanged; featured stories must remain excluded from the grid below.
