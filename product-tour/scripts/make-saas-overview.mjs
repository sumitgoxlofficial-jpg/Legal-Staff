// Records "Legal Staff in 90 seconds": a real screen recording of the public landing page (local checkout, no account, no data),
// with brand title cards and captions injected as overlays. Output: product-tour/videos/saas-overview.mp4 (1920x1080, 30 fps, H.264 + AAC).
// Voice-over: Microsoft neural Hindi voice hi-IN-SwaraNeural via the `edge-tts` package (same approach as the Medoro product tour):
// spoken line in Devanagari with English product terms, Hinglish (Roman) subtitle burned in, scene length follows the narration.
// Needs Playwright, ffmpeg and `pip install edge-tts` (network access to speech.platform.bing.com).
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { SCENES } from './saas-overview-script.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OUT = join(ROOT, 'product-tour', 'videos'), TMP = join(OUT, '.rec');
mkdirSync(TMP, { recursive: true });
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets', 'ls-mark-white.png')).toString('base64');
const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', f]).toString());
const proxy = process.env.HTTPS_PROXY ? ['--proxy', process.env.HTTPS_PROXY] : [];
SCENES.forEach((sc, i) => { sc.file = join(TMP, `n${i}.mp3`); execFileSync('edge-tts', [...proxy, '--voice', 'hi-IN-SwaraNeural', '--text', sc.say, '--write-media', sc.file]); sc.len = dur(sc.file); });
const srv = spawn('python3', ['-m', 'http.server', '8127', '--directory', ROOT], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1000));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } } });
await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LS_CONFIG={googleClientId:"",supabaseUrl:"",supabaseKey:""};' }));
const T0 = Date.now();   // recording starts at page creation
const pg = await ctx.newPage();
await pg.goto('http://localhost:8127/', { waitUntil: 'networkidle' });
await pg.evaluate(() => { document.querySelectorAll('[class*=consent],[id*=consent]').forEach(e => e.remove()); });
await pg.evaluate(logo => {
  const s = document.createElement('style'); s.textContent = `html{scroll-behavior:smooth}
  #vo-card{position:fixed;inset:0;z-index:99999;background:#0A0A0A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;font-family:'Instrument Sans',system-ui,sans-serif;text-align:center;padding:0 160px;transition:opacity .6s}
  #vo-card img{width:96px}#vo-card h1{font-size:84px;line-height:1.06;letter-spacing:-.035em;font-weight:700;margin:0;max-width:1400px}#vo-card p{font-size:34px;color:#BDBDBD;margin:0}
  #vo-cap{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:99998;background:rgba(10,10,10,.92);color:#fff;font:600 40px/1.25 'Instrument Sans',system-ui,sans-serif;padding:20px 40px;border-radius:16px;max-width:1500px;text-align:center;opacity:0;transition:opacity .5s;box-shadow:0 12px 40px rgba(0,0,0,.35)}`;
  document.head.appendChild(s);
  const c = document.createElement('div'); c.id = 'vo-card'; c.innerHTML = `<img src="${logo}" alt=""><h1></h1><p></p>`; document.body.appendChild(c);
  const k = document.createElement('div'); k.id = 'vo-cap'; document.body.appendChild(k);
  window.__card = (h, p, on) => { c.querySelector('h1').textContent = h; c.querySelector('p').textContent = p || ''; c.style.opacity = on ? 1 : 0; c.style.pointerEvents = on ? 'auto' : 'none'; };
  window.__cap = t => { k.textContent = t || ''; k.style.opacity = t ? 1 : 0; };
}, logo);
const wait = ms => pg.waitForTimeout(ms);
const starts = [];
const sub = t => pg.evaluate(c => window.__cap(c), t);
for (let i = 0; i < SCENES.length; i++) {
  const sc = SCENES[i], hold = Math.max(sc.len + 1.2, 4) * 1000;
  if (sc.card) { await pg.evaluate(([h, p]) => { window.scrollTo(0, 0); window.__card(h, p, true); }, [sc.card[0], sc.card[1]]); starts.push(Date.now() - T0); await wait(hold); if (i < SCENES.length - 1) { await pg.evaluate(() => window.__card('', '', false)); await wait(900); } continue; }
  await pg.evaluate(([s]) => { const e = document.querySelector(s); window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); }, [sc.sel]); await wait(1200);
  await sub(sc.sub); starts.push(Date.now() - T0); await wait(hold); await sub(''); await wait(400);
}
await pg.close(); await ctx.close(); await b.close(); srv.kill();
const webm = join(TMP, readdirSync(TMP).find(f => f.endsWith('.webm'))), mp4 = join(OUT, 'saas-overview.mp4');
// subtitles as SRT (same timeline as the audio)
const ts = ms => new Date(ms).toISOString().slice(11, 23).replace('.', ',');
writeFileSync(join(OUT, 'saas-overview.hinglish.srt'), SCENES.map((sc, i) => `${i + 1}\n${ts(starts[i])} --> ${ts(starts[i] + sc.len * 1000)}\n${sc.sub || sc.card.join(' ')}\n`).join('\n'));
// mix: each narration at its scene start, normalised to -16 LUFS
const ins = SCENES.flatMap(sc => ['-i', sc.file]);
const filt = SCENES.map((sc, i) => `[${i + 1}:a]adelay=${Math.round(starts[i])}|${Math.round(starts[i])},apad[a${i}]`).join(';') + ';' + SCENES.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${SCENES.length}:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`;
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', webm, ...ins, '-filter_complex', filt, '-map', '0:v', '-map', '[aout]', '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', mp4]);
rmSync(TMP, { recursive: true, force: true });
console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration,size', '-of', 'default=nw=1', mp4]).toString());
