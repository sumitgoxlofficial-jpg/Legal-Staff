// Product Tour: pure validation for video metadata and uploads (used by functions/admin, unit-tested in tests/tour-logic.test.mjs).
// No network, no Deno or Node APIs.

export const UPLOAD_KINDS = {
  thumbnail: { types: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }, maxBytes: 2 * 1024 * 1024 },
  video: { types: { 'video/mp4': 'mp4' }, maxBytes: 200 * 1024 * 1024 },
  subtitles: { types: { 'text/vtt': 'vtt' }, maxBytes: 512 * 1024 },
};

/** Plain text only: tags, control characters and runs of spaces removed; trimmed and cut to max characters. */
export const cleanText = (v, max) => String(v ?? '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max);

export const slugify = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const defaultSlug = n => 'episode-' + String(n).padStart(2, '0');

/** A media URL is accepted only on https and only from an allowed prefix (our storage bucket or an approved video host). */
export function urlAllowed(u, prefixes) {
  if (!u) return true;
  let parsed; try { parsed = new URL(u); } catch { return false; }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
  return (prefixes || []).some(p => u.startsWith(p));
}

/**
 * Validate an admin's video form. Returns { ok, errors: {field: message}, value }.
 * opts.prefixes: allowed URL prefixes. Publishing needs a video, a thumbnail and a duration, so a placeholder can never go public.
 */
export function validateVideo(input, opts = {}) {
  const e = {}, i = input || {};
  const n = Number(i.episode_number);
  if (!Number.isInteger(n) || n < 1 || n > 999) e.episode_number = 'Episode number must be a whole number from 1 to 999.';
  const title = cleanText(i.title, 140); if (title.length < 3) e.title = 'Give the episode a title of at least 3 characters.';
  const slug = slugify(i.slug) || (Number.isInteger(n) ? defaultSlug(n) : ''); if (!slug) e.slug = 'Slug is required.';
  const description = cleanText(i.description, 1000);
  const category = cleanText(i.category, 60); if (category.length < 2) e.category = 'Choose a category.';
  const series_name = cleanText(i.series_name, 120), language = cleanText(i.language || 'Hinglish', 30) || 'Hinglish';
  let duration = null;
  if (i.duration_seconds !== '' && i.duration_seconds != null) { duration = Number(i.duration_seconds); if (!Number.isInteger(duration) || duration < 1 || duration > 14400) e.duration_seconds = 'Duration must be 1 to 14400 seconds.'; }
  const urls = {};
  for (const f of ['thumbnail_url', 'video_url', 'subtitles_url', 'subtitles_hi_url']) {
    const u = String(i[f] ?? '').trim(); urls[f] = u;
    if (u && !urlAllowed(u, opts.prefixes)) e[f] = 'Use an https link from Legal Staff storage or an approved video host.';
  }
  const is_published = !!i.is_published, is_featured = !!i.is_featured;
  if (is_published) {
    if (!urls.video_url) e.video_url = 'A video file is required before publishing.';
    if (!urls.thumbnail_url) e.thumbnail_url = 'A thumbnail is required before publishing.';
    if (duration == null && !e.duration_seconds) e.duration_seconds = 'The duration is required before publishing.';
  }
  const order = Number.isInteger(Number(i.display_order)) ? Number(i.display_order) : (Number.isInteger(n) ? n * 10 : 0);
  return { ok: !Object.keys(e).length, errors: e, value: { episode_number: n, title, slug, description, category, series_name, language, duration_seconds: duration, ...urls, is_published, is_featured, display_order: order } };
}

/** Check an upload request and name the object. Returns { ok, error } or { ok, path, ext }. */
export function planUpload({ kind, contentType, size, episode, now = Date.now() }) {
  const k = UPLOAD_KINDS[kind]; if (!k) return { ok: false, error: 'Unknown upload type.' };
  const ext = k.types[String(contentType || '').toLowerCase()]; if (!ext) return { ok: false, error: `A ${kind} must be ${Object.values(k.types).join(', ').toUpperCase()}.` };
  const sz = Number(size); if (!Number.isFinite(sz) || sz <= 0) return { ok: false, error: 'The file is empty.' };
  if (sz > k.maxBytes) return { ok: false, error: `That ${kind} is ${(sz / 1048576).toFixed(1)} MB; the limit is ${k.maxBytes / 1048576} MB.` };
  const n = Number(episode); if (!Number.isInteger(n) || n < 1 || n > 999) return { ok: false, error: 'Save the episode number first.' };
  return { ok: true, ext, path: `episode-${String(n).padStart(2, '0')}/${kind}-${now}.${ext}` };
}
