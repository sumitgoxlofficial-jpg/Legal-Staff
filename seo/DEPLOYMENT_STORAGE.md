# Deployment storage

The free team reported 10 GB used. Vercel may automatically prune older deployments. Local build sizes measure static files only. They do not establish team usage, deduplication or remaining rollback history.

The build copies public files into dist. Vercel handles api/ separately. Add new public directories to scripts/build-static.mjs. Keep private records outside public directories. Production and local builds keep all tour recordings. Preview builds reference https://legalstaff.in/static/tour-videos/ for published recordings. For new recordings set INCLUDE_TOUR_VIDEOS=1 on the relevant preview branch before deploying. No new storage service is needed.

Run node tests/deployment-storage.mjs to compare both outputs. The last output is a preview. Run VERCEL_ENV=production node scripts/build-static.mjs before serving a production build. Test /product-tour, chapter playback and seeking, /directory, /robots.txt, /sitemap.xml and /advocates-sitemap.xml on preview before release. Verify the project build command and output directory honor vercel.json and VERCEL_ENV is exposed. Check Deployment Storage in the owning team's Usage dashboard after deployment. Review Settings → Deployment Retention before changing any retention policy. Keep the current production deployment and a known-good rollback.

Revert this commit to restore the original deployment layout. No existing deployments, database records or video sources are removed by this change.
