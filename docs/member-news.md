# Member News & Events

- The dashboard has 60 original educational briefs: ten each in Training, Nutrition, Health & Recovery, Fitness Tech, Sports and Community. These are not presented as newly discovered research. Events require confirmed business records.
- `lib/localData/weeklyNews.ts` combines the brief library with article-specific images. `public/news/article-photos.json` records the 52 new photos, original source, credit, license and checksum. Eight already distinct images remain. All 60 displayed image paths and image checksums are unique. New images were visually reviewed and checked against the app's 77 other image assets. Serve local files; do not fetch photo searches for member visits.
- The main featured slot has one story per topic in All, and up to five stories within a topic. Its set is excluded from the grid below. Blips support click, wheel and Left/Right; arrows wrap. The slot retains its height. All sixty stories remain reachable without duplicate article cards.
- Titles open an article reader. Admin's optional `Article text` field supports longer articles; otherwise the entire original brief is shown, with its primary source link. Comments follow article text. Photo attribution is available through the photo's info icon.
- Publishing uses Admin Content > News & events. Credits are part of the draft/publication fields. The import script is read-only unless `--apply` is passed and preserves existing records. Editing an imported story retains its discussion identity.

## Account feedback activation

`20261107210000_news_discussions.sql` stages registered article IDs, one reaction per member/article, authenticated comment reads/writes, ownership-protected comment deletion and a five-comments-per-minute limit. Publishing registers new article discussion IDs. One batched reaction snapshot is loaded per feed; comments load only when opening an article. Failed writes do not show success or discard typed comment text.

**Not applied to the shared database as of November 7, 2026.** A read-only check returned HTTP 404 / PGRST202 for `member_news_comments`. Live reaction/comment saving remains blocked until the migration is applied through authorized database access. Do not claim it is enabled or replace missing shared data with fake counts. No production deployment was performed for these edits.

Verification: `node --test scripts/test-news-feed.cjs scripts/test-news-discussions.mjs scripts/test-content-publications.mjs scripts/test-content-banks.mjs`; TypeScript; focused ESLint; browser carousel/keyboard/wheel, no duplicates, phone layout and reader checks. Screenshots are in `test-results/news-feature-carousel-feedback.jpg`, `news-feature-mobile.jpg` and `news-article-comments-bottom.jpg`.

## November 9 weekly editorial run

Read-only inspection found nine shared admin drafts and nine live publications; the 60-brief local library has not been imported into that live bank. A 61-item local review pack, six refreshed briefs, one timely WHO campaign article, image-license evidence and source checks are saved in `docs/editorial/2026-11-09/`. No shared records were changed or published. Authenticated admin publication remains required; see that folder's README before importing or claiming updated member/website content.

## November 16 weekly editorial run

The shared bank and production member feed still contain nine records. Production admin access redirected to `/admin/login`; no authenticated publishing session was available. `docs/editorial/2026-11-16/` contains an updated 61-item local review pack, current shared snapshots, all 14 source-link checks, and photo-uniqueness checks. The unpublished WHO campaign draft now reflects that November 14 has passed; it retains its source identity and historical photo. Six evergreen refreshes were rechecked, original publication dates and all 61 unique photos/credits/licenses were retained, and five focused news/content tests passed. No shared writes or publication occurred; the live topic-count shortfall remains until authorized publication through the existing admin workflow.

## November 23 weekly editorial run

The production admin route still redirects to `/admin/login`; authenticated publication remains blocked. Read-only snapshots again show nine drafts and nine live publications, with topic counts Training 2, Nutrition 1, Health & Recovery 3, Fitness Tech 1, Sports 0 and Community 2. `docs/editorial/2026-11-23/` contains 62 reviewable local drafts: the 61 prior identities plus a timely WHO World AMR Awareness Week article with CDC prevention guidance, an attributed public-domain archival handwashing photo and license evidence. Six evergreen refreshes were rechecked, original dates and all existing photos were preserved, all 16 editorial source links and all 62 unique photo hashes passed checks, and five focused news/content tests passed. No shared records, business announcements or events were changed; no publication or deployment occurred. An authenticated admin must review/import and publish through Content > News & events, deploy the new photo asset, and verify both live consumers. See the run README for legacy live-feed source/image issues and exact evidence.

## November 30 weekly editorial run

`docs/editorial/2026-11-30/` contains 62 refreshed review drafts (at least ten per topic), retaining all source identities, original dates, unique photos, credits and licenses. The AMR draft now describes the November 18–24 observance in the past tense. All 16 source links and 62 photo hashes passed checks; five focused news/content tests passed. Read-only shared inspection still shows nine drafts and nine publications; the member feed still has nine records, below the topic targets. The production admin HTTP check redirects to login and authenticated publishing access was not established. No shared writes, publication or deployment occurred. An authenticated admin must review and publish through Content > News & events and verify both consumers. See the run README for evidence and the outstanding live source/image limitations.

## December 7 weekly editorial run

`docs/editorial/2026-12-07/` retains 62 reviewable local drafts with at least ten per topic. Six evergreen review dates were refreshed; campaign drafts retain past-observance wording, identities and truthful dates. All 16 source links returned HTTP 200 and all 62 photo hashes remain unique; retained fields, credits and licenses were checked against the November 30 pack. Five focused tests passed. Read-only inspection still shows nine shared drafts and nine publications; production admin redirects to login, so authenticated publication was not established. No shared writes, publication, deployment or business-record changes occurred. The live feed remains below topic targets. See the run README and verification evidence before admin review/import/publication.
