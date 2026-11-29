#!/usr/bin/env bash
# Records the overview and every chapter, then joins them into one complete tour. Needs Playwright, ffmpeg, edge-tts.
# SKIP_OVERVIEW=1 reuses saas-overview.mp4; ONLY="file.mjs" limits to one chapter file; set SKIP_EXISTING=1 to keep finished chapters.
cd "$(dirname "$0")/../.."
[ -z "$SKIP_OVERVIEW" ] && node product-tour/scripts/make-saas-overview.mjs
run() { [ -n "$SKIP_EXISTING" ] && ls product-tour/videos/$2.mp4 >/dev/null 2>&1 && return 0; node product-tour/scripts/record-chapter.mjs $1 $3 || echo "FAILED $2"; }
[ -z "$SKIP_EXISTING" ] && node product-tour/scripts/record-chapter.mjs product-tour/chapters/ep08.mjs || true
for f in practice practice2 practice3; do
  for id in $(node -e "import('./product-tour/chapters/$f.mjs').then(m=>console.log(m.chapters.map(c=>c.id).join(' ')))"); do
    run product-tour/chapters/$f.mjs $id $id
  done
done
node product-tour/scripts/join-tour.mjs
