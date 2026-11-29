#!/usr/bin/env bash
# Records the overview and every chapter, then joins them into one complete tour. Needs Playwright, ffmpeg, edge-tts.
# Set SKIP_OVERVIEW=1 to reuse an existing saas-overview.mp4.
cd "$(dirname "$0")/../.."
[ -z "$SKIP_OVERVIEW" ] && node product-tour/scripts/make-saas-overview.mjs
node product-tour/scripts/record-chapter.mjs product-tour/chapters/ep08.mjs || echo "FAILED ep08"
for id in $(node -e "import('./product-tour/chapters/practice.mjs').then(m=>console.log(m.chapters.map(c=>c.id).join(' ')))"); do
  node product-tour/scripts/record-chapter.mjs product-tour/chapters/practice.mjs "$id" || echo "FAILED $id"
done
node product-tour/scripts/join-tour.mjs
