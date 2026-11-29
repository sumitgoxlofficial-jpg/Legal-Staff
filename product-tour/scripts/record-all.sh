#!/usr/bin/env bash
# Records every chapter and then joins them (with the landing-page overview first) into one complete tour.
set -e
cd "$(dirname "$0")/../.."
node product-tour/scripts/record-chapter.mjs product-tour/chapters/ep08.mjs
for id in $(node -e "import('./product-tour/chapters/practice.mjs').then(m=>console.log(m.chapters.map(c=>c.id).join(' ')))"); do
  node product-tour/scripts/record-chapter.mjs product-tour/chapters/practice.mjs "$id"
done
