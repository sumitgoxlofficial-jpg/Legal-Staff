// Records "Legal Staff in 90 seconds": a real screen recording of the public landing page (local checkout, no account, no data),
// with brand title cards and captions injected as overlays. Output: product-tour/videos/saas-overview.mp4 (1920x1080, 30 fps, H.264 + AAC).
// There is NO voice-over (no TTS available); the audio track is silent so a narration can be mixed in later. Needs Playwright + ffmpeg.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OUT = join(ROOT, 'product-tour', 'videos'), TMP = join(OUT, '.rec');
mkdirSync(TMP, { recursive: true });
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets', 'ls-mark-white.png')).toString('base64');
const srv = spawn('python3', ['-m', 'http.server', '8127', '--directory', ROOT], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1000));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } } });
await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LS_CONFIG={googleClientId:"",supabaseUrl:"",supabaseKey:""};' }));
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
const scene = async (sel, cap, ms, off = 0) => { await pg.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90 + o, behavior: 'smooth' }); }, [sel, off]); await wait(1200); await pg.evaluate(c => window.__cap(c), cap); await wait(ms); await pg.evaluate(() => window.__cap('')); await wait(500); };
await pg.evaluate(() => { window.scrollTo(0, 0); window.__card('Legal Staff', 'Practice management for Indian advocates and law firms', true); });
await wait(4500);
await pg.evaluate(() => window.__card('', '', false)); await wait(900);
await scene('#top', 'Every case, order and hearing date in one place', 6500);
await scene('#platform', 'One workspace for your whole practice: cases, orders, diary, documents, clients and billing', 8000);
await scene('#new', 'Your chamber can work and talk together in one place', 7000);
await scene('#workflow', 'From a new order to a reminder, without entering anything twice', 7500);
await scene('#ai', 'Ask about a case and see where each answer comes from', 7500);
await scene('#security', "Your firm's records stay private to your firm", 7000);
await scene('#pricing', 'Solo, Professional and Firm plans. Every plan starts with a 7-day free trial, no payment needed', 8500);
await pg.evaluate(() => window.__card('Start your free trial', 'legalstaff.in', true)); await wait(5000);
await pg.close(); await ctx.close(); await b.close(); srv.kill();
const webm = join(TMP, readdirSync(TMP).find(f => f.endsWith('.webm')));
const mp4 = join(OUT, 'saas-overview.mp4');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', webm, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', mp4]);
rmSync(TMP, { recursive: true, force: true });
console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration,size', '-of', 'default=nw=1', mp4]).toString());
