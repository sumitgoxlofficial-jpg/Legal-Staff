// Unit tests for supabase/functions/_shared/tour-logic.js. Run: node tests/tour-logic.test.mjs
import * as L from '../supabase/functions/_shared/tour-logic.js';
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('  ok   ' + n); } catch (e) { fail++; console.log('  FAIL ' + n + '\n       ' + e.message); } };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected true'); };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };
const P = ['https://x.supabase.co/storage/v1/object/public/product-tour/'];
const base = { episode_number: 1, title: 'What Is Legal Staff?', category: 'Getting Started' };
const media = { video_url: P[0] + 'episode-01/video-1.mp4', thumbnail_url: P[0] + 'episode-01/thumbnail-1.png', duration_seconds: 120 };

t('a draft needs only number, title and category', () => { const r = L.validateVideo(base, { prefixes: P }); ok(r.ok); eq(r.value.slug, 'episode-01'); eq(r.value.is_published, false); eq(r.value.display_order, 10); });
t('metadata is sanitised: tags and control characters removed', () => { const r = L.validateVideo({ ...base, title: '<script>alert(1)</script>Intro\u0000 <b>one</b>', description: 'a <img src=x onerror=1> b' }, { prefixes: P }); eq(r.value.title, 'alert(1)Intro one'); ok(!/[<>]/.test(r.value.description)); });
t('cannot publish without video, thumbnail and duration', () => { const r = L.validateVideo({ ...base, is_published: true }, { prefixes: P }); ok(!r.ok); ok(r.errors.video_url && r.errors.thumbnail_url && r.errors.duration_seconds); });
t('can publish with all three', () => ok(L.validateVideo({ ...base, ...media, is_published: true }, { prefixes: P }).ok));
t('video URL must be https and from an allowed prefix', () => { for (const u of ['http://x.supabase.co/storage/v1/object/public/product-tour/a.mp4', 'https://evil.example/a.mp4', 'javascript:alert(1)', 'https://user:pw@x.supabase.co/storage/v1/object/public/product-tour/a.mp4']) ok(!L.validateVideo({ ...base, video_url: u }, { prefixes: P }).ok, u); });
t('episode number and duration are range checked', () => { for (const n of [0, 1000, 1.5, 'x']) ok(!L.validateVideo({ ...base, episode_number: n }, { prefixes: P }).ok); ok(!L.validateVideo({ ...base, duration_seconds: 99999 }, { prefixes: P }).ok); });
t('slug is normalised', () => eq(L.slugify(' Episode 05: Hello World! '), 'episode-05-hello-world'));
t('upload: only whitelisted types and sizes', () => {
  ok(L.planUpload({ kind: 'thumbnail', contentType: 'image/png', size: 1000, episode: 3, now: 1 }).path === 'episode-03/thumbnail-1.png');
  ok(!L.planUpload({ kind: 'thumbnail', contentType: 'image/svg+xml', size: 1000, episode: 3 }).ok, 'svg can carry scripts');
  ok(!L.planUpload({ kind: 'video', contentType: 'video/x-matroska', size: 1000, episode: 3 }).ok);
  ok(!L.planUpload({ kind: 'video', contentType: 'video/mp4', size: 300 * 1048576, episode: 3 }).ok);
  ok(!L.planUpload({ kind: 'subtitles', contentType: 'text/html', size: 100, episode: 3 }).ok);
  ok(!L.planUpload({ kind: 'thumbnail', contentType: 'image/png', size: 0, episode: 3 }).ok);
  ok(!L.planUpload({ kind: 'thumbnail', contentType: 'image/png', size: 10, episode: 0 }).ok);
  ok(!L.planUpload({ kind: 'script', contentType: 'image/png', size: 10, episode: 1 }).ok);
});
t('upload path cannot be steered by the client (episode is validated as a number)', () => { ok(!L.planUpload({ kind: 'video', contentType: 'video/mp4', size: 10, episode: '../../x' }).ok); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
