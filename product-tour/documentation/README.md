# Legal Staff Product Tour – project documentation

## Status (honest summary)
| Item | State |
| --- | --- |
| Homepage section, /product-tour library, episode player and playlists | Built and browser-tested against mocked data |
| Database table, RLS, storage bucket (`supabase/migrations/0025_product_tour.sql`) | Written, **not applied** to production |
| Admin "Product Tour" tab and `tour_*` actions in `functions/admin` | Built; **not deployed**; not exercised against a live Supabase |
| 23 unique 1280×720 thumbnails | Generated (`thumbnails/`, see `thumbnails/manifest.json`) |
| Hinglish narration scripts | Drafted for all 23 (`scripts/narration/`) – need a fact-check against the recording |
| Narrated video files, subtitles | **None produced – 0 episodes published** |

## Why there are no videos
This build environment has no text-to-speech voice (ElevenLabs is not authorised; model hosts such as Hugging Face and Microsoft TTS are blocked; no local TTS installed) and the signed-in app cannot be recorded without a real or seeded account. Narrated tutorials were therefore not faked. The site keeps the Product Tour hidden until an episode is genuinely published.

## Audit result: what changed from the proposed 30 episodes
See `episodes.json` → `dropped`. In short: no advocate-profile editor, no partner/referral program, no verifiable ₹49 listing (the directory says there are no paid listings), and the Super Admin console is internal. The plan is 23 episodes in 6 categories (Getting Started, Registration, Cases & Orders, AI Workspace, Directory, Team & Billing). The requested filters Advocate Profiles, Listing and Payments, Partners and Administration are intentionally not offered.

## Episode list
| Ep | Title | Category | State |
| --- | --- | --- | --- |
| 01 | What Is Legal Staff? | Getting Started | thumbnail ready · script draft · video **pending** |
| 02 | Who Can Use Legal Staff? | Getting Started | thumbnail ready · script draft · video **pending** |
| 03 | Platform Overview | Getting Started | thumbnail ready · script draft · video **pending** |
| 04 | Choose a Plan and Start Your Free Trial | Registration | thumbnail ready · script draft · video **pending** |
| 05 | Signing In with Google or Email Code | Registration | thumbnail ready · script draft · video **pending** |
| 06 | Setting Up Your Firm and Practice Area | Registration | thumbnail ready · script draft · video **pending** |
| 07 | Understanding Your Dashboard | Registration | thumbnail ready · script draft · video **pending** |
| 08 | Adding Clients and Cases | Cases & Orders | thumbnail ready · script draft · video **pending** |
| 09 | Reading a Court Order and Confirming the Next Date | Cases & Orders | thumbnail ready · script draft · video **pending** |
| 10 | Hearings Calendar and Daily Causelist | Cases & Orders | thumbnail ready · script draft · video **pending** |
| 11 | Legal Deadlines and the Limitation Tracker | Cases & Orders | thumbnail ready · script draft · video **pending** |
| 12 | Documents and Evidence | Cases & Orders | thumbnail ready · script draft · video **pending** |
| 13 | AI Case Brain | AI Workspace | thumbnail ready · script draft · video **pending** |
| 14 | AI Legal Research | AI Workspace | thumbnail ready · script draft · video **pending** |
| 15 | AI Drafting Studio | AI Workspace | thumbnail ready · script draft · video **pending** |
| 16 | Electronic Signing | AI Workspace | thumbnail ready · script draft · video **pending** |
| 17 | Exploring the Advocate Directory | Directory | thumbnail ready · script draft · video **pending** |
| 18 | Searching the Directory and Using Filters | Directory | thumbnail ready · script draft · video **pending** |
| 19 | Applying for a Directory Profile | Directory | thumbnail ready · script draft · video **pending** |
| 20 | Checking Your Application Status | Directory | thumbnail ready · script draft · video **pending** |
| 21 | Team and Team Chat | Team & Billing | thumbnail ready · script draft · video **pending** |
| 22 | Billing and Finance | Team & Billing | thumbnail ready · script draft · video **pending** |
| 23 | Your Subscription and UPI Payment | Team & Billing | thumbnail ready · script draft · video **pending** |

## How to publish the first episode (runbook)
1. Apply `supabase/migrations/0025_product_tour.sql` (Supabase SQL editor or CLI) – review it first.
2. Deploy the whole `supabase/functions/` folder (`admin` imports `_shared/tour-logic.js`), JWT verification off like the other functions.
3. Record the episode (fictional demo firm), add Hinglish voice-over, export MP4 H.264/AAC 1080p30, and write English (and Hindi) `.vtt`.
4. Admin → **Product Tour** → New episode: fill title/description/category, upload thumbnail (`thumbnails/episode-NN.png`), video, subtitles; set the duration; **Preview**; then **Publish**. The database refuses to publish a row without video, thumbnail and duration.
5. Set `TOUR_LIVE = true` in `seo/data/tour.mjs` and run `node seo/build.mjs` (it also regenerates dates in other pages and the sitemap – commit only the intended diff; `robots.txt` in git has a hand edit the generator would drop), then add `/product-tour` to the sitemap. Deploy.
6. Verify on a Vercel preview that `/product-tour/episode-01` serves the page (rewrite in `vercel.json`; only emulated locally).

## Storage, limits and cost
- Bucket `product-tour` (public read by URL, no listing, uploads only through admin-issued signed URLs). Allowed: JPG/PNG/WebP ≤ 2 MB, MP4 ≤ 200 MB, VTT ≤ 512 KB.
- Supabase caps one object at 50 MB on the free plan (up to 5 GB on paid plans) and counts storage and egress against the plan (see current Supabase pricing). A 3-minute 1080p video is roughly 20–40 MB at 1.5–2.5 Mbit/s; 23 episodes ≈ 0.5–1 GB, so egress, not storage, will drive cost. For high traffic use an external video host or CDN: add its https prefix to the function secret `TOUR_VIDEO_HOSTS` (comma-separated, trailing slash). Hosts must send CORS headers when subtitles are used.
- Large media is never committed to Git; `product-tour/` is excluded from deployment by `.vercelignore`.

## Player behaviour
Native browser controls (play/pause, volume, fullscreen, seek, captions) plus previous/next, playback speed, playlist, related videos, resume. No autoplay; the video file is requested only after the visitor presses play. Progress is stored only in the visitor's own browser (`localStorage`); nothing is sent to the server.

## Security
Public read policy returns only `is_published` rows; browser roles have no write grants on the table or bucket; all writes go through `functions/admin` (Super Admin check on every call, input sanitised, https + allow-listed hosts only, MIME/size whitelist, SVG not accepted). No keys in frontend code.
