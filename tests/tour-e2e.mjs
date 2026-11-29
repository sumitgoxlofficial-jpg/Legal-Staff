// End-to-end check of the Product Tour in a real browser. Run: node tests/tour-e2e.mjs
// The database and media are MOCKED here (3 synthetic rows, a 20-second generated test pattern as the "video"); nothing in this
// file is product content and none of it is ever published. Needs Playwright and ffmpeg.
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
execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=30:duration=20', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=20', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', join(tmp, 't.mp4')]);
const MP4 = readFileSync(join(tmp, 't.mp4'));
const VTT = 'WEBVTT\n\n00:00:00.000 --> 00:00:03.000\nTest caption line\n';
const png = n => readFileSync(join(ROOT, 'product-tour/thumbnails', `episode-0${n}.png`));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = createServer((req, res) => {   // static files + the same rewrite as vercel.json
  let p = decodeURIComponent(req.url.split('?')[0]); if (/^\/product-tour\/[a-z0-9-]+$/.test(p)) p = '/product-tour';
  let f = join(ROOT, p === '/' ? 'index.html' : p); if (!existsSync(f) || !extname(f)) f = existsSync(f + '.html') ? f + '.html' : f;
  if (!existsSync(f) || !extname(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
}).listen(8124);

const ROWS = [
  { id: '1', episode_number: 1, title: 'What Is Legal Staff?', slug: 'episode-01', description: 'Introduction to the product.', category: 'Getting Started', series_name: 'Series 01', thumbnail_url: 'https://media.test/t1.png', video_url: 'https://media.test/v1.mp4', duration_seconds: 20, language: 'Hinglish', subtitles_url: 'https://media.test/s.vtt', subtitles_hi_url: '', is_featured: false, display_order: 10, published_at: '2026-12-01T10:00:00Z' },
  { id: '2', episode_number: 2, title: 'Reading a Court Order', slug: 'episode-02', description: 'Read and confirm the next date.', category: 'Cases & Orders', series_name: 'Series 03', thumbnail_url: 'https://media.test/t2.png', video_url: 'https://media.test/v2.mp4', duration_seconds: 20, language: 'Hinglish', subtitles_url: 'https://media.test/s.vtt', subtitles_hi_url: '', is_featured: true, display_order: 20, published_at: '2026-12-03T10:00:00Z' },
  { id: '3', episode_number: 3, title: 'Exploring the Directory', slug: 'episode-03', description: 'The public advocate directory.', category: 'Directory', series_name: 'Series 05', thumbnail_url: 'https://media.test/t3.png', video_url: 'https://media.test/v3.mp4', duration_seconds: 20, language: 'Hinglish', subtitles_url: '', subtitles_hi_url: '', is_featured: false, display_order: 30, published_at: '2026-12-02T10:00:00Z' }
];
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected true'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };

const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
async function open(rows, path, vp = { width: 1360, height: 900 }) {
  const ctx = await b.newContext({ viewport: vp }), pg = await ctx.newPage(), media = [];
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LS_CONFIG={googleClientId:"",supabaseUrl:"https://db.test",supabaseKey:"k"};' }));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.route('https://db.test/rest/v1/product_tour_videos*', r => rows === 'fail' ? r.fulfill({ status: 500, body: '{}' }) : r.fulfill({ contentType: 'application/json', body: JSON.stringify(rows) }));
  await ctx.route('https://media.test/**', r => { const u = r.request().url(); media.push(u); const cors = { 'access-control-allow-origin': '*' }, rg = r.request().headers().range;
    if (u.endsWith('.mp4')) { const m = rg && rg.match(/bytes=(\d+)-(\d*)/), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : MP4.length - 1; return r.fulfill(m ? { status: 206, headers: { ...cors, 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${MP4.length}` }, body: MP4.subarray(a, z + 1) } : { headers: { ...cors, 'content-type': 'video/mp4', 'accept-ranges': 'bytes' }, body: MP4 }); }
    r.fulfill(u.endsWith('.vtt') ? { headers: { ...cors, 'content-type': 'text/vtt' }, body: VTT } : { headers: { ...cors, 'content-type': 'image/png' }, body: png(Number(u.match(/t(\d)/)[1])) }); });
  await pg.goto('http://localhost:8124' + path, { waitUntil: 'networkidle' });
  return { ctx, pg, media };
}

await t('home: section hidden when nothing is published', async () => { const { ctx, pg } = await open([], '/'); await pg.waitForTimeout(800); ok(!(await pg.locator('#product-tour').isVisible())); await ctx.close(); });
await t('home: section hidden when the database cannot be reached', async () => { const { ctx, pg } = await open('fail', '/'); await pg.waitForTimeout(800); ok(!(await pg.locator('#product-tour').isVisible())); await ctx.close(); });
await t('home: featured video, count, grid and filters; no video file is requested', async () => {
  const { ctx, pg, media } = await open(ROWS, '/'); await pg.waitForSelector('#product-tour .tour-feat', { state: 'visible' });
  ok((await pg.locator('#product-tour h2').innerText()).includes('Explore Legal Staff – Complete Product Tour'), 'heading');
  ok((await pg.locator('.tour-feat h3').innerText()).includes('Reading a Court Order'), 'the featured row leads');
  ok((await pg.locator('.tour-count').innerText()).replace(/\s+/g, ' ').includes('3 published episodes'), 'count');
  eq(await pg.locator('#tour-home .tour-card').count(), 3);
  await pg.locator('#tour-home [data-cat="Directory"]').click(); eq(await pg.locator('#tour-home .tour-card').count(), 1);
  await pg.locator('#tour-home [data-cat=""]').click(); eq(await pg.locator('#tour-home .tour-card').count(), 3);
  ok(await pg.locator('#tour-home .tour-card img').first().getAttribute('loading') === 'lazy', 'lazy');
  ok(!media.some(u => u.endsWith('.mp4')), 'home page must not load video files');
  ok((await pg.locator('#tour-home a:has-text("Browse all episodes")').getAttribute('href')).startsWith('/product-tour'), 'browse link');
  await ctx.close();
});
await t('home: still renders after the page template finishes (React does not wipe the section)', async () => { const { ctx, pg } = await open(ROWS, '/'); await pg.waitForTimeout(2500); eq(await pg.locator('#tour-home .tour-card').count(), 3); await ctx.close(); });
await t('library: grid, search by title, by episode number, category, sort', async () => {
  const { ctx, pg } = await open(ROWS, '/product-tour'); await pg.waitForSelector('#tg .tour-card');
  eq(await pg.locator('#tg .tour-card').count(), 3);
  await pg.fill('#tq', 'court'); eq(await pg.locator('#tg .tour-card').count(), 1);
  await pg.fill('#tq', '3'); eq(await pg.locator('#tg .tour-card h3').allInnerTexts(), ['Exploring the Directory']);
  await pg.fill('#tq', 'ep 02'); eq(await pg.locator('#tg .tour-card h3').allInnerTexts(), ['Reading a Court Order']);
  await pg.fill('#tq', 'zzz'); ok((await pg.locator('#tg').innerText()).includes('No videos match'));
  await pg.fill('#tq', ''); await pg.locator('[data-cat="Cases & Orders"]').click(); eq(await pg.locator('#tg .tour-card').count(), 1);
  await pg.locator('[data-cat=""]').click(); await pg.selectOption('#ts', 'latest'); eq((await pg.locator('#tg .tour-card h3').allInnerTexts())[0], 'Reading a Court Order');
  await pg.selectOption('#ts', 'featured'); eq((await pg.locator('#tg .tour-card h3').allInnerTexts())[0], 'Reading a Court Order');
  await pg.selectOption('#ts', 'episode'); eq((await pg.locator('#tg .tour-card h3').allInnerTexts())[0], 'What Is Legal Staff?');
  await ctx.close();
});
await t('player: deep link opens the episode; the video is requested only after pressing play', async () => {
  const { ctx, pg, media } = await open(ROWS, '/product-tour/episode-02'); await pg.waitForSelector('#pl');
  eq(await pg.locator('#tour-h1').innerText(), 'Reading a Court Order'); ok((await pg.title()).startsWith('Episode 2: Reading a Court Order'));
  ok(!media.some(u => u.endsWith('.mp4')), 'no video before play');
  eq(await pg.locator('.tour-items li').count(), 3); eq(await pg.locator('.tour-item[aria-current="true"]').count(), 1);
  ok((await pg.locator('.tour-item[aria-current="true"]').innerText()).includes('Reading a Court Order'));
  const ld = JSON.parse(await pg.locator('#tour-ld').innerHTML()); eq(ld['@type'], 'VideoObject'); eq(ld.duration, 'PT20S'); eq(ld.uploadDate, '2026-12-03T10:00:00Z');
  await pg.click('#pl'); await pg.waitForSelector('video'); await pg.waitForTimeout(600);
  ok(media.some(u => u.endsWith('v2.mp4')), 'video requested after click'); ok(media.some(u => u.endsWith('.vtt')), 'captions loaded');
  eq(await pg.locator('video track').count(), 1); eq(await pg.locator('video').getAttribute('controls') !== null, true);
  await pg.selectOption('#sp', '1.5'); eq(await pg.evaluate(() => document.querySelector('video').playbackRate), 1.5);
  await ctx.close();
});
await t('player: previous / next / playlist navigation without reload; first has no previous, last no next', async () => {
  const { ctx, pg } = await open(ROWS, '/product-tour/episode-01'); await pg.waitForSelector('#pl');
  ok(await pg.locator('main .tour-ctrl a:has-text("Previous")').getAttribute('disabled') !== null);
  await pg.locator('main .tour-ctrl a:has-text("Next")').click(); await pg.waitForFunction(() => location.pathname === '/product-tour/episode-02'); eq(await pg.locator('#tour-h1').innerText(), 'Reading a Court Order');
  await pg.locator('.tour-item', { hasText: 'Exploring the Directory' }).click(); await pg.waitForFunction(() => location.pathname === '/product-tour/episode-03');
  ok(await pg.locator('main .tour-ctrl a:has-text("Next")').getAttribute('disabled') !== null);
  await pg.goBack(); await pg.waitForFunction(() => location.pathname === '/product-tour/episode-02'); eq(await pg.locator('#tour-h1').innerText(), 'Reading a Court Order');
  ok((await pg.locator('.tour-cta a').getAttribute('href')) === '/#pricing');
  await ctx.close();
});
await t('player: progress is remembered, shown as Continue watching, and resumes', async () => {
  const { ctx, pg } = await open(ROWS, '/product-tour/episode-01'); await pg.click('#pl'); await pg.waitForSelector('video');
  await pg.evaluate(async () => { const v = document.querySelector('video'); await new Promise(r => { v.addEventListener('loadedmetadata', r, { once: true }); if (v.readyState > 0) r(); }); v.currentTime = 12; v.pause(); });
  await pg.waitForTimeout(300);
  await pg.goto('http://localhost:8124/product-tour', { waitUntil: 'networkidle' }); await pg.waitForSelector('#tg .tour-card');
  ok((await pg.locator('main').innerText()).includes('Continue watching'));
  await pg.goto('http://localhost:8124/product-tour/episode-01', { waitUntil: 'networkidle' }); await pg.waitForSelector('#rs'); ok((await pg.locator('#rs').innerText()).includes('0:12'));
  await pg.click('#pl'); await pg.waitForSelector('video'); await pg.waitForTimeout(800); ok(await pg.evaluate(() => document.querySelector('video').currentTime) >= 11, 'resumed near 12s');
  await ctx.close();
});
await t('player: finishing an episode marks it watched and offers the next one (no autoplay)', async () => {
  const { ctx, pg } = await open(ROWS, '/product-tour/episode-01'); await pg.click('#pl'); await pg.waitForSelector('video');
  await pg.evaluate(() => { const v = document.querySelector('video'); v.currentTime = Math.max(0, (v.duration || 4) - 0.3); v.play(); });
  await pg.waitForSelector('#nx .tour-next', { timeout: 8000 }); ok((await pg.locator('#nx').innerText()).includes('Reading a Court Order'));
  const prog = JSON.parse(await pg.evaluate(() => localStorage.getItem('ls_tour_progress_v1'))); ok(prog['episode-01'].done);
  await ctx.close();
});
await t('player: unknown or unpublished episode shows a clear message and noindex', async () => {
  const { ctx, pg } = await open(ROWS, '/product-tour/episode-99'); await pg.waitForSelector('.tour-empty');
  ok((await pg.locator('#tour-root').innerText()).includes('not available')); eq(await pg.locator('meta[name=robots]').getAttribute('content'), 'noindex, follow'); await ctx.close();
});
await t('library: empty and failing states are explained', async () => {
  let c = await open([], '/product-tour'); ok((await c.pg.locator('#tour-root').innerText()).includes('being recorded')); await c.ctx.close();
  c = await open('fail', '/product-tour'); ok((await c.pg.locator('#tour-root').innerText()).includes('could not be loaded')); await c.ctx.close();
});
await t('data is escaped: markup in a title is shown as text, not run', async () => {
  const evil = [{ ...ROWS[0], title: '<img src=x onerror="window.__x=1">Bad', description: '<script>window.__x=1</script>' }];
  const { ctx, pg } = await open(evil, '/product-tour'); await pg.waitForSelector('#tg .tour-card'); eq(await pg.evaluate(() => window.__x), undefined); ok((await pg.locator('#tg h3').innerText()).includes('<img')); await ctx.close();
});
await t('rows without a video, thumbnail, duration or https links are never shown', async () => {
  const bad = [{ ...ROWS[0], video_url: '' }, { ...ROWS[1], thumbnail_url: 'http://x/t.png' }, { ...ROWS[2], duration_seconds: null }];
  const { ctx, pg } = await open(bad, '/product-tour'); ok((await pg.locator('#tour-root').innerText()).includes('being recorded')); await ctx.close();
});
await t('mobile 390px: no horizontal scroll on home, library and player', async () => {
  for (const path of ['/', '/product-tour', '/product-tour/episode-02']) {
    const { ctx, pg } = await open(ROWS, path, { width: 390, height: 800 }); await pg.waitForTimeout(1500);
    const w = await pg.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); ok(w[0] <= w[1] + 1, path + ' scrollWidth ' + w[0]); await ctx.close();
  }
});
await b.close(); srv.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
