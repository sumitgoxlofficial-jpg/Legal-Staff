// After recording: builds the website's manifest and thumbnails from the rendered videos.
//   static/tour-manifest.json            what the Product Tour pages list (no video files, only metadata)
//   assets/tour/thumbs/<slug>.webp       1280x720 thumbnail: Legal Staff layout + a real frame from the recording
//   product-tour/videos/tour-files/      the MP4s renamed <slug>.mp4, ready to upload to the video host (not committed)
// The host's address is set in config.js as tourVideoBase; until it is set the pages show nothing.
// Usage: node product-tour/scripts/build-tour-assets.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), V = join(ROOT, 'product-tour', 'videos');
const THUMBS = join(ROOT, 'assets', 'tour', 'thumbs'), FILES = join(V, 'tour-files'), TMP = join(V, '.frames');
for (const d of [THUMBS, FILES, TMP]) mkdirSync(d, { recursive: true });
const meta = JSON.parse(readFileSync(join(ROOT, 'product-tour', 'chapters', 'meta.json'), 'utf8'));
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets', 'ls-mark-white.png')).toString('base64');
const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', f]).toString());
const firstSub = id => { const f = join(V, id + '.hinglish.srt'); if (!existsSync(f)) return ''; const b = readFileSync(f, 'utf8').trim().split(/\n\n+/)[0].split('\n'); return b.slice(2).join(' '); };
const slugOf = id => id === 'saas-overview' ? 'legal-staff-overview' : id.replace(/^ep\d+-/, '');
const ids = Object.keys(meta).filter(id => existsSync(join(V, id + '.mp4'))).sort((a, b) => meta[a].n - meta[b].n);

const videos = []; let at = 0; const chapters = [];
for (const id of ids) {
  const m = meta[id], seconds = Math.round(dur(join(V, id + '.mp4'))), slug = slugOf(id);
  copyFileSync(join(V, id + '.mp4'), join(FILES, slug + '.mp4'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(Math.max(3, seconds * 0.45)), '-i', join(V, id + '.mp4'), '-frames:v', '1', join(TMP, slug + '.png')]);
  videos.push({ slug, kind: 'part', part: m.n, title: m.title, subtitle: firstSub(id), description: m.description, category: m.category, seconds, language: 'Hindi-English', sources: [slug], chapters: [], date: new Date().toISOString().slice(0, 10) });
  chapters.push({ at, label: m.title }); at += seconds;
}
if (videos.length > 1) {
  const slug = 'complete-product-tour';
  videos.unshift({ slug, kind: 'guide', title: 'Legal Staff – Complete Product Tour', subtitle: 'Poora product tour: sign-up se lekar cases, court orders, AI tools aur directory tak', description: `The whole of the Legal Staff practice software in ${videos.length} short videos, played one after another. Recorded on a demo firm with made-up data.`, category: 'Getting Started', seconds: at, sources: videos.map(v => v.slug), chapters, date: new Date().toISOString().slice(0, 10), language: 'Hindi-English' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', '40', '-i', join(V, ids[0] + '.mp4'), '-frames:v', '1', join(TMP, slug + '.png')]);
}
// thumbnails
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
for (const v of videos) {
  const img = 'data:image/png;base64,' + readFileSync(join(TMP, v.slug + '.png')).toString('base64');
  const label = v.kind === 'guide' ? 'COMPLETE TOUR' : (v.part === 1 ? 'OVERVIEW' : 'CHAPTER ' + String(v.part).padStart(2, '0'));
  await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500;600;700&display=swap" rel="stylesheet"><style>
  *{box-sizing:border-box;margin:0}html,body{width:1280px;height:720px;background:#0A0A0A;overflow:hidden;font-family:'Instrument Sans',system-ui,sans-serif;color:#fff}
  body{position:relative;background:radial-gradient(900px 500px at 78% 40%,#1c1c1c,#0A0A0A 70%)}
  .grid{position:absolute;inset:0;background-image:linear-gradient(#ffffff0d 1px,transparent 1px),linear-gradient(90deg,#ffffff0d 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(90deg,#000,transparent 85%)}
  .brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:12px;font-weight:600;font-size:26px}.brand img{width:34px;height:34px}.brand span{color:#9A9A9A;font-weight:500;margin-left:6px;font-size:20px;letter-spacing:.14em;text-transform:uppercase}
  .ep{position:absolute;left:64px;top:150px;font-size:30px;font-weight:700;letter-spacing:.14em;background:#fff;color:#0A0A0A;padding:6px 20px;border-radius:10px}
  h1{position:absolute;left:64px;top:228px;width:590px;font-size:${v.title.length > 36 ? 52 : 62}px;line-height:1.06;letter-spacing:-.035em;font-weight:700;text-wrap:balance}
  .cat{position:absolute;left:64px;bottom:56px;font-size:22px;color:#CFCFCF;border:1.5px solid #444;border-radius:999px;padding:8px 20px;font-weight:500}
  .frame{position:absolute;left:690px;top:96px;width:540px;height:528px;border-radius:20px;background:#fff;overflow:hidden;box-shadow:0 30px 80px #000a,0 0 0 1.5px #3a3a3a}
  .frame .bar{height:34px;background:#ECECEA;display:flex;align-items:center;gap:7px;padding:0 14px}.frame .bar i{width:10px;height:10px;border-radius:50%;background:#C9C9C6}
  .frame{position:absolute}.frame .w{width:540px;height:494px;overflow:hidden}.frame img.s{display:block;height:650px;width:auto;max-width:none}</style></head><body><div class="grid"></div>
  <div class="brand"><img src="${logo}" alt="">Legal Staff<span>Product Tour</span></div><div class="ep">${label}</div><h1>${v.title.replace(/&/g, '&amp;')}</h1><div class="cat">${v.category}</div>
  <div class="frame"><div class="bar"><i></i><i></i><i></i></div><div class="w"><img class="s" src="${img}" alt=""></div></div></body></html>`, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: join(TMP, v.slug + '-t.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(r'${join(TMP, v.slug + '-t.png')}').convert('RGB').save(r'${join(THUMBS, v.slug + '.webp')}','WEBP',quality=82)`]);
}
await b.close();
writeFileSync(join(ROOT, 'static', 'tour-manifest.json'), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), videos }, null, 1) + '\n');
console.log(videos.length + ' videos in the manifest; upload product-tour/videos/tour-files/*.mp4 to the video host');
