#!/usr/bin/env bash
# Records the overview and every chapter, then joins them into one complete tour. Needs Playwright, ffmpeg, edge-tts.
set -e
cd "$(dirname "$0")/../.."
node product-tour/scripts/make-saas-overview.mjs
node product-tour/scripts/record-chapter.mjs product-tour/chapters/ep08.mjs
for id in $(node -e "import('./product-tour/chapters/practice.mjs').then(m=>console.log(m.chapters.map(c=>c.id).join(' ')))"); do
  node product-tour/scripts/record-chapter.mjs product-tour/chapters/practice.mjs "$id"
done
node product-tour/scripts/join-tour.mjs
