// End-to-end check of the Product Tour in a real browser. Run: node tests/tour-e2e.mjs
// The manifest, video host and database are MOCKED (4 synthetic videos, short generated test patterns); none of it is product content.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'tour-'));
execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=30:duration=6', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', join(tmp, 't.mp4')]);
const MP4 = readFileSync(join(tmp, 't.mp4')), THUMB = readFileSync(join(ROOT, 'product-tour/thumbnails/episode-01.png'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const srv = createServer((req, res) => {   // static files + the same rewrite as vercel.json
  let p = decodeURIComponent(req.url.split('?')[0]); if (/^\/product-tour\/[a-z0-9-]+$/.test(p)) p = '/product-tour';
  let f = join(ROOT, p === '/' ? 'index.html' : p); if (!existsSync(f) || !extname(f)) f = existsSync(f + '.html') ? f + '.html' : f;
  if (!existsSync(f) || !extname(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
}).listen(8124);

const V = (slug, part, title, category, extra = {}) => ({ slug, kind: 'part', part, title, subtitle: 'Hinglish line for ' + title, description: 'About ' + title + '.', category, seconds: 6, language: 'Hindi-English', sources: [slug], chapters: [], date: '2026-12-0' + part, ...extra });
const PARTS = [V('overview', 1, 'Legal Staff Overview', 'Getting Started'), V('cases', 2, 'Cases and the Case Workspace', 'Cases & Orders'), V('court-orders', 3, 'Court Orders', 'Cases & Orders'), V('directory', 4, 'Exploring the Advocate Directory', 'Directory')];
const TOUR = { slug: 'complete-product-tour', kind: 'guide', title: 'Legal Staff – Complete Product Tour', subtitle: 'Poora product tour', description: 'The whole product in 4 videos.', category: 'Getting Started', seconds: 24, language: 'Hindi-English', sources: PARTS.map(p => p.slug), chapters: PARTS.map((p, i) => ({ at: i * 6, label: p.title })), date: '2026-12-05' };
const MANIFEST = { videos: [TOUR, ...PARTS] };
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected true'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--autoplay-policy=no-user-gesture-required'] });
async function open(path, { manifest = MANIFEST, base = 'https://cdn.test/tour', rows = [], vp = { width: 1360, height: 900 } } = {}) {
  const ctx = await b.newContext({ viewport: vp }), pg = await ctx.newPage(), media = [];
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.LS_CONFIG={googleClientId:"",supabaseUrl:"https://db.test",supabaseKey:"k",tourVideoBase:${JSON.stringify(base)}};` }));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.route('**/static/tour-manifest.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(manifest) }));
  await ctx.route('**/assets/tour/thumbs/*.webp', r => r.fulfill({ contentType: 'image/png', body: THUMB }));
  await ctx.route('https://db.test/rest/v1/product_tour_videos*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(rows) }));
  await ctx.route('https://cdn.test/**', r => { const u = r.request().url(); media.push(u); const rg = r.request().headers().range, cors = { 'access-control-allow-origin': '*' };
    if (u.endsWith('.mp4')) { const m = rg && rg.match(/bytes=(\d+)-(\d*)/), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : MP4.length - 1; return r.fulfill(m ? { status: 206, headers: { ...cors, 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${MP4.length}` }, body: MP4.subarray(a, z + 1) } : { headers: { ...cors, 'content-type': 'video/mp4', 'accept-ranges': 'bytes' }, body: MP4 }); }
    r.fulfill({ headers: { ...cors, 'content-type': 'image/png' }, body: THUMB }); });
  await pg.goto('http://localhost:8124' + path, { waitUntil: 'networkidle' });
  return { ctx, pg, media };
}
const mp4s = m => m.filter(u => u.endsWith('.mp4'));

await t('home: hidden while no video host is configured', async () => { const { ctx, pg } = await open('/', { base: '' }); await pg.waitForTimeout(900); ok(!(await pg.locator('#product-tour').isVisible())); await ctx.close(); });
await t('home: hidden when the manifest has no videos', async () => { const { ctx, pg } = await open('/', { manifest: { videos: [] } }); await pg.waitForTimeout(900); ok(!(await pg.locator('#product-tour').isVisible())); await ctx.close(); });
await t('home: complete-tour tile, chapter cards, buttons; no video file requested', async () => {
  const { ctx, pg, media } = await open('/'); await pg.waitForSelector('#product-tour .tour-big', { state: 'visible' });
  ok((await pg.locator('#product-tour h2').innerText()).includes('Explore Legal Staff – Complete Product Tour'), 'heading');
  ok((await pg.locator('.tour-big').innerText()).includes('Complete Product Tour'), 'tile title'); ok((await pg.locator('.tour-big .tour-dur').innerText()) === '0:24', 'tour length');
  eq(await pg.locator('#tour-home .tour-hcards .tour-vc').count(), 4, 'chapter cards');
  ok((await pg.locator('#tour-home a:has-text("Watch the full tour")').getAttribute('href')) === '/product-tour/complete-product-tour');
  ok((await pg.locator('#tour-home a:has-text("See all 5 videos")').count()) === 1, 'see all');
  ok(await pg.locator('#tour-home .tour-vc img').first().getAttribute('loading') === 'lazy', 'lazy thumbs'); ok(!mp4s(media).length, 'no video on the home page'); await ctx.close();
});
await t('home: still rendered after the page template settles', async () => { const { ctx, pg } = await open('/'); await pg.waitForTimeout(2500); eq(await pg.locator('#tour-home .tour-vc').count(), 4); await ctx.close(); });
await t('library: grid, category chips with counts, search, sort', async () => {
  const { ctx, pg } = await open('/product-tour'); await pg.waitForSelector('#tg .tour-vc');
  eq(await pg.locator('#tg .tour-vc').count(), 5); ok((await pg.locator('.tour-chip').first().innerText()).includes('(5)'), 'count in chip');
  await pg.locator('[data-cat="Cases & Orders"]').click(); eq(await pg.locator('#tg .tour-vc').count(), 2);
  await pg.locator('[data-cat=""]').click(); await pg.fill('#tq', 'court'); eq(await pg.locator('#tg .tour-vc').count(), 1);
  await pg.fill('#tq', 'chapter 04'); eq(await pg.locator('#tg .tour-vc b').allInnerTexts(), ['Exploring the Advocate Directory']);
  await pg.fill('#tq', 'zzz'); ok((await pg.locator('#tg').innerText()).includes('No video matches')); await pg.fill('#tq', '');
  await pg.selectOption('#ts', 'latest'); eq((await pg.locator('#tg .tour-vc b').allInnerTexts())[0], 'Legal Staff – Complete Product Tour');
  await pg.selectOption('#ts', 'order'); eq((await pg.locator('#tg .tour-vc b').allInnerTexts())[0], 'Legal Staff – Complete Product Tour'); await ctx.close();
});
await t('watch (complete tour): file requested only after play; plays part after part; chapters jump', async () => {
  const { ctx, pg, media } = await open('/product-tour/complete-product-tour'); await pg.waitForSelector('#pl');
  eq(await pg.locator('#tour-h1').innerText(), 'Legal Staff – Complete Product Tour'); ok(!mp4s(media).length, 'no video before play');
  eq(await pg.locator('.tour-chap button').count(), 4, 'chapter buttons');
  const ld = JSON.parse(await pg.locator('#tour-ld').innerHTML()); eq(ld['@type'], 'VideoObject'); eq(ld.hasPart.length, 4); ok(!ld.contentUrl, 'a guide has clips, not one file'); eq(ld.duration, 'PT24S');
  await pg.click('#pl'); await pg.waitForSelector('video'); await pg.waitForTimeout(600); ok(mp4s(media).some(u => u.endsWith('/overview.mp4')), 'part 1 requested');
  await pg.locator('.tour-chap button').nth(2).click(); await pg.waitForTimeout(900); ok(mp4s(media).some(u => u.endsWith('/court-orders.mp4')), 'chapter jump loads part 3');
  ok((await pg.locator('#pn').innerText()).includes('video 3 of 4'), 'now-playing line');
  await pg.evaluate(() => { const v = document.querySelector('video'); v.currentTime = Math.max(0, v.duration - 0.3); v.play(); });
  await pg.waitForFunction(() => /video 4 of 4/.test(document.querySelector('#pn').textContent), null, { timeout: 9000 }); ok(mp4s(media).some(u => u.endsWith('/directory.mp4')), 'auto-advanced to part 4'); await ctx.close();
});
await t('watch (part): Up next list, navigation without reload, one file with contentUrl, speed', async () => {
  const { ctx, pg, media } = await open('/product-tour/cases'); await pg.waitForSelector('#pl');
  eq(await pg.locator('.tour-up .tour-vc').count(), 4, 'up next'); const ld = JSON.parse(await pg.locator('#tour-ld').innerHTML()); ok(ld.contentUrl === 'https://cdn.test/tour/cases.mp4', 'contentUrl');
  ok((await pg.title()).startsWith('Cases and the Case Workspace |'));
  await pg.click('#pl'); await pg.waitForSelector('video'); await pg.selectOption('#sp', '1.5'); eq(await pg.evaluate(() => document.querySelector('video').playbackRate), 1.5);
  await pg.locator('.tour-up .tour-vc', { hasText: 'Court Orders' }).click(); await pg.waitForFunction(() => location.pathname === '/product-tour/court-orders'); eq(await pg.locator('#tour-h1').innerText(), 'Court Orders');
  await pg.goBack(); await pg.waitForFunction(() => location.pathname === '/product-tour/cases'); ok((await pg.locator('.tour-box a:has-text("free trial")').getAttribute('href')) === '/#pricing'); await ctx.close();
});
await t('?t= starts inside the tour; progress is remembered and shown as Continue watching', async () => {
  const { ctx, pg, media } = await open('/product-tour/complete-product-tour?t=13'); await pg.waitForSelector('#rs'); ok((await pg.locator('#rs').innerText()).includes('0:13'));
  await pg.click('#pl'); await pg.waitForSelector('video'); await pg.waitForTimeout(900); ok(mp4s(media).some(u => u.endsWith('/court-orders.mp4')), 'started in part 3 (at 12 s)');
  await pg.evaluate(() => { const v = document.querySelector('video'); v.pause(); });
  await pg.goto('http://localhost:8124/product-tour', { waitUntil: 'networkidle' }); await pg.waitForSelector('#tg .tour-vc'); ok((await pg.locator('main').innerText()).includes('Continue watching')); await ctx.close();
});
await t('unknown video: clear message and noindex', async () => { const { ctx, pg } = await open('/product-tour/nope'); await pg.waitForSelector('.tour-empty'); ok((await pg.locator('#tour-root').innerText()).includes('not available')); eq(await pg.locator('meta[name=robots]').getAttribute('content'), 'noindex, follow'); await ctx.close(); });
await t('library: empty states', async () => { const { ctx, pg } = await open('/product-tour', { base: '' }); ok((await pg.locator('#tour-root').innerText()).includes('being recorded')); await ctx.close(); });
await t('data is escaped', async () => { const evil = { videos: [{ ...PARTS[0], title: '<img src=x onerror="window.__x=1">Bad', description: '<script>window.__x=1</script>' }] }; const { ctx, pg } = await open('/product-tour', { manifest: evil }); await pg.waitForSelector('#tg .tour-vc'); eq(await pg.evaluate(() => window.__x), undefined); ok((await pg.locator('#tg b').innerText()).includes('<img')); await ctx.close(); });
await t('rows published in Supabase are added to the library; rows without a file or https are ignored', async () => {
  const rows = [{ slug: 'db-one', episode_number: 9, title: 'From the database', description: 'd', category: 'Directory', thumbnail_url: 'https://cdn.test/t.png', video_url: 'https://cdn.test/db-one.mp4', duration_seconds: 5, language: 'Hinglish', published_at: '2026-12-09T00:00:00Z' }, { slug: 'bad', title: 'No file', video_url: '', thumbnail_url: 'https://cdn.test/t.png', duration_seconds: 5 }, { slug: 'bad2', title: 'http', video_url: 'http://x/v.mp4', thumbnail_url: 'https://cdn.test/t.png', duration_seconds: 5 }];
  const { ctx, pg } = await open('/product-tour', { rows }); await pg.waitForSelector('#tg .tour-vc'); eq(await pg.locator('#tg .tour-vc').count(), 6); ok((await pg.locator('#tg').innerText()).includes('From the database')); await ctx.close();
});
await t('mobile 390px: no horizontal scroll on home, library and watch page', async () => {
  for (const path of ['/', '/product-tour', '/product-tour/complete-product-tour']) { const { ctx, pg } = await open(path, { vp: { width: 390, height: 800 } }); await pg.waitForTimeout(1500); const w = await pg.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); ok(w[0] <= w[1] + 1, path + ' scrollWidth ' + w[0]); await ctx.close(); }
});
await b.close(); srv.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
