// Uploads the Product Tour videos to a public Supabase Storage bucket, the way Medoro does (bucket tour-videos + upload-to-supabase.sh).
// Run it on YOUR computer with your own project key (Supabase → Project Settings → API Keys → secret key, or the legacy service_role key). The key is never printed and never leaves your machine.
// Re-running is safe: files are overwritten (x-upsert) and cached for a year (Cache-Control), so a changed video must keep its name only if you can wait for caches; otherwise rename it.
//   SUPABASE_URL=https://<project>.supabase.co SUPABASE_SERVICE_KEY=<service_role key> node upload-to-supabase.mjs <folder with the .mp4 files>
// Creates the public bucket "product-tour" if it is missing (MP4 and images only, 200 MB limit), uploads every .mp4 (replacing same-named files),
// and prints the address to put in config.js as tourVideoBase. Needs Node 18+. No dependencies.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const URL_ = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), KEY = process.env.SUPABASE_SERVICE_KEY, DIR = process.argv[2];
if (!URL_ || !KEY || !DIR) { console.error('Usage: SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node upload-to-supabase.mjs <folder>'); process.exit(1); }
const H = { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: 'Bearer ' + KEY } : {}) }, BUCKET = 'product-tour';   // new sb_secret_ keys go in apikey only; legacy service_role JWTs also need Authorization
const b = await fetch(`${URL_}/storage/v1/bucket`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 209715200, allowed_mime_types: ['video/mp4', 'image/jpeg', 'image/png', 'image/webp', 'text/vtt'] }) });
console.log('bucket:', b.status === 200 ? 'created' : b.status === 400 || b.status === 409 ? 'already exists' : 'HTTP ' + b.status + ' ' + (await b.text()));
let ok = 0, bad = 0;
for (const f of readdirSync(DIR).filter(f => f.endsWith('.mp4')).sort()) {
  const size = statSync(join(DIR, f)).size;
  const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${f}`, { method: 'POST', headers: { ...H, 'Content-Type': 'video/mp4', 'x-upsert': 'true', 'Cache-Control': 'max-age=31536000' }, body: readFileSync(join(DIR, f)) });
  if (r.ok) { ok++; console.log('uploaded', f, (size / 1048576).toFixed(1) + ' MB'); } else { bad++; console.log('FAILED', f, r.status, await r.text()); }
}
console.log(`\n${ok} uploaded, ${bad} failed.\nPut this in config.js:  tourVideoBase: '${URL_}/storage/v1/object/public/${BUCKET}'`);
process.exit(bad ? 1 : 0);
