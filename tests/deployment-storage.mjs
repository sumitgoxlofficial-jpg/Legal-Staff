import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const files = dir => readdirSync(dir, {recursive:true}).filter(f => statSync(dir+'/'+f).isFile());
const size = paths => paths.reduce((n, f) => n + statSync('dist/'+f).size, 0);
function build(env) {
  execFileSync(process.execPath, ['scripts/build-static.mjs'], {
    env: {...process.env, VERCEL_ENV:env, INCLUDE_TOUR_VIDEOS:'0'}
  });
  for (const path of ['directory.html','admin.html','app.html','product-tour.html','sitemap.xml','robots.txt','static/tour.js'])
    assert.equal(read('dist/'+path),read(path));
  for (const path of ['supabase','tests','api','scripts','seo','server','local','.env'])
    assert(!existsSync('dist/'+path));
  return files('dist').sort();
}
const production = build('production');
const bytes = size(production);
assert.equal(read('dist/config.js'),read('config.js'));
const manifest = JSON.parse(read('static/tour-manifest.json'));
for (const video of manifest.videos)
  for (const slug of video.sources?.length ? video.sources : [video.slug])
    assert(production.includes('static/tour-videos/'+slug+'.mp4'), slug);
const preview = build('preview');
assert.deepEqual(preview, production.filter(f => !f.startsWith('static/tour-videos/')));
assert(read('dist/config.js').includes("tourVideoBase: 'https://legalstaff.in/static/tour-videos'"));
assert(read('vercel.json').includes('https://legalstaff.in/static/tour-videos/'));
console.log({productionBytes:bytes, previewBytes:size(preview)});
