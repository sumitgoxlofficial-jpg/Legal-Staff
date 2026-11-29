// Records one training chapter in the real Legal Staff app using the fictional browser-only demo account (product-tour/demo).
// Usage: node product-tour/scripts/record-chapter.mjs product-tour/chapters/ep08.mjs
// A chapter exports { id, title, number, scenes: [{ card? | sub, say, run?(pg, h) }] }. Each scene: the Swara voice (edge-tts, Devanagari),
// a Hinglish subtitle, and optional real actions with a visible cursor and click ripple. Scene length follows the narration.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { demoContext } from '../demo/demo-session.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OUT = join(ROOT, 'product-tour', 'videos');
const mod = await import(pathToFileURL(resolve(process.argv[2])).href);
const chapter = mod.chapters ? mod.chapters.find(c => c.id === process.argv[3]) : mod;
if (!chapter) throw new Error('chapter not found');
const TMP = join(OUT, '.rec-' + chapter.id); mkdirSync(TMP, { recursive: true });
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets', 'ls-mark-white.png')).toString('base64');
const proxy = process.env.HTTPS_PROXY ? ['--proxy', process.env.HTTPS_PROXY] : [];
const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', f]).toString());
const S = chapter.scenes;
S.forEach((sc, i) => { sc.file = join(TMP, `n${i}.mp3`); execFileSync('edge-tts', [...proxy, '--voice', 'hi-IN-SwaraNeural', '--text', sc.say, '--write-media', sc.file]); sc.len = dur(sc.file); });

const srv = spawn('python3', ['-m', 'http.server', '8128', '--directory', ROOT], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1000));
const b = await chromium.launch();
const ctx = await demoContext(b, 'http://localhost:8128', { plan: chapter.plan, extra: { recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } } } });
await ctx.addInitScript(logo => {
  const init = () => {
  const s = document.createElement('style'); s.textContent = `#vo-card{pointer-events:none;position:fixed;inset:0;z-index:99999;background:#0A0A0A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;font-family:'Instrument Sans',system-ui,sans-serif;text-align:center;padding:0 160px;transition:opacity .6s}
  #vo-card img{width:96px}#vo-card h1{font-size:84px;line-height:1.06;letter-spacing:-.035em;font-weight:700;margin:0;max-width:1500px}#vo-card p{font-size:34px;color:#BDBDBD;margin:0}
  #vo-cap{position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:99998;background:rgba(10,10,10,.92);color:#fff;font:600 36px/1.25 'Instrument Sans',system-ui,sans-serif;padding:18px 36px;border-radius:16px;max-width:1500px;text-align:center;opacity:0;transition:opacity .4s;box-shadow:0 12px 40px rgba(0,0,0,.35);pointer-events:none}
  #vo-cur{position:fixed;z-index:100000;width:26px;height:26px;border-radius:50%;background:rgba(10,10,10,.85);border:3px solid #fff;box-shadow:0 0 0 2px rgba(10,10,10,.5);pointer-events:none;left:-50px;top:-50px;transform:translate(-50%,-50%)}
  .vo-rip{position:fixed;z-index:99999;width:20px;height:20px;border-radius:50%;border:4px solid #0A0A0A;pointer-events:none;transform:translate(-50%,-50%);animation:vorip .6s ease-out forwards}@keyframes vorip{to{width:90px;height:90px;opacity:0}}`; document.head.appendChild(s);
  const c = document.createElement('div'); c.id = 'vo-card'; const first = !sessionStorage.getItem('vo-seen'); sessionStorage.setItem('vo-seen', '1'); c.style.opacity = first ? 1 : 0; c.style.transition = 'none'; setTimeout(() => { c.style.transition = ''; }, 100); c.innerHTML = `<img src="${logo}" alt=""><h1></h1><p></p>`; document.body.appendChild(c);
  const k = document.createElement('div'); k.id = 'vo-cap'; document.body.appendChild(k); const u = document.createElement('div'); u.id = 'vo-cur'; document.body.appendChild(u);
  document.addEventListener('mousemove', e => { u.style.left = e.clientX + 'px'; u.style.top = e.clientY + 'px'; }, true);
  document.addEventListener('mousedown', e => { const r = document.createElement('div'); r.className = 'vo-rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
  window.__card = (h, p, on) => { c.querySelector('h1').textContent = h; c.querySelector('p').textContent = p || ''; c.style.opacity = on ? 1 : 0; };
  window.__cap = t => { k.textContent = t || ''; k.style.opacity = t ? 1 : 0; };
  };
  if (document.body) init(); else addEventListener('DOMContentLoaded', init);
}, logo);
const T0 = Date.now();                       // the recording starts when the page is created, so every timestamp is relative to this
const pg = await ctx.newPage();
await pg.goto('http://localhost:8128/app.html', { waitUntil: 'networkidle' }); await pg.waitForTimeout(1500);
await pg.evaluate(c => window.__card(c[0], c[1], true), S[0].card || ['Legal Staff', '']);   // set-up happens behind the title card
if (chapter.demoData) { await pg.getByRole('button', { name: 'Load demo data' }).click(); await pg.waitForTimeout(2500); }
if (chapter.setup) await chapter.setup(pg);
// helpers for real, visible actions
const h = {
  async move(loc) { const bb = await loc.boundingBox(); await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 28 }); await pg.waitForTimeout(250); },
  async click(loc) { await loc.scrollIntoViewIfNeeded(); await h.move(loc); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(500); },
  async type(loc, text) { await loc.scrollIntoViewIfNeeded(); await h.move(loc); await pg.mouse.down(); await pg.mouse.up(); await loc.pressSequentially(text, { delay: 55 }); await pg.waitForTimeout(250); },
  async select(loc, label) { await loc.scrollIntoViewIfNeeded(); await h.move(loc); await loc.selectOption({ label }); await pg.waitForTimeout(400); },
  wait: ms => pg.waitForTimeout(ms)
};
const starts = [];
for (let i = 0; i < S.length; i++) {
  const sc = S[i], t = Date.now();
  starts.push(t - T0);
  if (sc.card) { await pg.evaluate(([a, c]) => window.__card(a, c, true), sc.card); await pg.waitForTimeout(Math.max(sc.len + 1, 4) * 1000); await pg.evaluate(() => window.__card('', '', false)); await pg.waitForTimeout(700); continue; }
  await pg.evaluate(c => window.__cap(c), sc.sub);
  if (sc.run) await sc.run(pg, h);
  const left = sc.len * 1000 + 800 - (Date.now() - t); if (left > 0) await pg.waitForTimeout(left);
  await pg.evaluate(() => window.__cap('')); await pg.waitForTimeout(300);
}
await pg.close(); await ctx.close(); await b.close(); srv.kill();
const webm = join(TMP, readdirSync(TMP).find(f => f.endsWith('.webm'))), base = join(OUT, chapter.id);
const ts = ms => new Date(ms).toISOString().slice(11, 23).replace('.', ',');
writeFileSync(base + '.hinglish.srt', S.map((sc, i) => `${i + 1}\n${ts(starts[i] + 400)} --> ${ts(starts[i] + 400 + sc.len * 1000)}\n${sc.sub || sc.card.join(' ')}\n`).join('\n'));
const ins = S.flatMap(sc => ['-i', sc.file]);
const filt = S.map((sc, i) => `[${i + 1}:a]adelay=${starts[i] + 400}|${starts[i] + 400},apad[a${i}]`).join(';') + ';' + S.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${S.length}:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`;
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', webm, ...ins, '-filter_complex', filt, '-map', '0:v', '-map', '[aout]', '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', base + '.mp4']);
rmSync(TMP, { recursive: true, force: true });
console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration,size', '-of', 'default=nw=1', base + '.mp4']).toString());
