# Weekly editorial review — November 23, 2026

**62 reviewable local drafts. Nothing published and no shared records changed.**

## Prepared content

The pack retains all 61 previous source identities and adds one timely Health & Recovery article about [World AMR Awareness Week, November 18–24](https://www.who.int/news-room/events/detail/2026/11/18/default-calendar/world-amr-awareness-week-2026). Its original summary links directly to WHO and [CDC antibiotic-use guidance](https://www.cdc.gov/antibiotic-use/about/index.html). It is an international awareness article, not a Sound Fitness event or treatment service. Its publication timestamp stays blank until actual publication.

Local draft counts: Training 10; Nutrition 10; Health & Recovery 11; Fitness Tech 10; Sports 10; Community 11. Source identities are unique. No story was copied merely to reach the count.

Six existing educational refreshes were rechecked against CDC activity, meal-planning, relative-effort and social-support guidance, NHLBI sleep guidance and Apple Watch calibration instructions. Their review dates are November 23; original story publication dates remain unchanged. The earlier World Diabetes Day draft remains explicitly after-observance guidance, with its same source identity and historical photo.

## Photos and links

All 61 existing suitable photos and their credits, source URLs and licenses were retained. The new article uses CDC PHIL image 8584, a public-domain 1930s handwashing photograph with CDC/Minnesota Department of Health library attribution. It is visually reviewed and explicitly labeled historical in both article text and image description. It is not represented as a photo of the 2026 campaign. License evidence and checksum are in `new-photo-license.json`.

All 62 local image paths and SHA-256 hashes are unique. The new photo has no byte-identical match elsewhere in `public/`. All 16 distinct editorial source links returned HTTP 200. No stock-image purchase occurred. A Wikimedia image candidate returned HTTP 429 and was not used.

## Current live state and publishing blocker

Read-only inspection found nine shared admin drafts, nine shared publications and nine production member-feed records. Production `/admin` redirected to `/admin/login`; no authenticated admin publication session is available. The screenshot is `test-results/news-admin-login-blocker-20261123.jpg`. No import, migration, direct database write or publication bypass was performed.

Live topic counts remain: Training 2; Nutrition 1; Health & Recovery 3; Fitness Tech 1; Sports 0; Community 2. The live feed does not meet the ten-per-topic requirement. Its five distinct image paths return HTTP 200, but several legacy records share images and all nine lack a `Source URL` field. These legacy issues are recorded for review; historical events and announcements were preserved, not re-promoted or assumed valid for future reuse.

An authenticated admin needs to review/import absent source keys into **Content > News & events**, retain any newer draft revisions, and publish through the normal workflow. Re-read the bank immediately before writing. Existing records must remain untouched unless their changes are explicitly reviewed. The new image asset must be deployed before its draft is published. Original brief dates remain historical; the new AMR story receives its actual publication date only when published. Then verify source links, photos and topic counts in both member and shared website consumers. Neither consumer received new content during this run.

## Evidence

- `draft-pack.json`: 62 distinct review drafts and revision-aware create-if-absent instructions.
- `existing-drafts.json`, `existing-publications.json`: read-only shared snapshots.
- `member-feed.json`, `live-access-check.json`: unchanged live feed and sign-in blocker.
- `source-link-checks.json`: 16 reachable primary links.
- `checks.json`, `verification.json`: topic/photo checks, legacy shortfalls and five passing focused news/content tests.
- `prepare-drafts.cjs`: repeatable local preparation and read-only shared inspection; no publication or shared writes.

Featured-carousel exclusion is unchanged; the feed tests preserve separation from the grid below. No comments/reaction migration activation or production deployment is claimed.
