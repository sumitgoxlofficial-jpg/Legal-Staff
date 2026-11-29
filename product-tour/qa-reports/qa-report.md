# QA report – Product Tour

Date: 2026-11-29 · Environment: Linux container, headless Chromium (Playwright), local static server emulating the `vercel.json` rewrite.

## Automated
| Suite | Result |
| --- | --- |
| `node tests/tour-logic.test.mjs` (validation, sanitising, upload whitelist) | 9/9 pass |
| `node tests/tour-e2e.mjs` (browser, **mocked** database and a generated test video) | 14/14 pass |
| `tests/court-logic.test.mjs`, `tests/esign-logic.test.mjs` (existing) | 35/35, 20/20 pass |

E2E covers: home section hidden when nothing is published or the database fails; featured video, count, category filter, lazy thumbnails and **no video request on the home page**; library search (title, episode number, "ep 02"), category, three sort orders; deep link to an episode, video requested only after play, captions, speed; previous/next/playlist/back button; resume, continue-watching, completed state, up-next without autoplay; unknown episode → noindex message; HTML in titles is escaped; rows lacking video/thumbnail/duration/https are never shown; 390 px width has no horizontal scroll.

## Not tested (be aware)
- Real Supabase: migration 0025, RLS, storage bucket, signed uploads, and the `tour_*` admin actions were not run against a database. The admin UI was only syntax-checked.
- Real Vercel routing of `/product-tour/:slug`; real MP4 playback of produced videos (none exist); fullscreen and Safari/iOS behaviour; tablet width visually.
- Existing flows (registration, login, payments, directory submission, admin panel): not browser-regression-tested beyond confirming the home page and admin script still load; only additive changes were made to `index.html`, `admin.html`, `vercel.json`, `admin` function.
- Accessibility audit and Hinglish narration quality: not done.

## Known limitations
- Episode pages are client-rendered (title, canonical and VideoObject JSON-LD are set by script), so SEO depends on Google rendering JS. The shell is `noindex` and out of the sitemap until `TOUR_LIVE` is switched on.
- Admin-uploaded thumbnails should follow the thumbnail design (they carry their own play button and number).
- Deleting an episode leaves its files in storage.
