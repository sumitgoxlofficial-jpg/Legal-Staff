// Builds one 1280x720 thumbnail per planned episode (product-tour/thumbnails/episode-NN.png).
// Where a PUBLIC page of the real product shows the episode's subject, a live screenshot of it is placed in the frame
// (taken from the local checkout, with no account or data involved). Where the subject sits behind sign-in
// (dashboard, cases, etc.) no screenshot is faked: the frame shows the module names as a plain typographic panel.
// Usage: node product-tour/scripts/make-thumbnails.mjs   (needs the Playwright that ships with the environment; serves the repo on :8123)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'product-tour', 'thumbnails');
mkdirSync(OUT, { recursive: true });
const plan = JSON.parse(readFileSync(join(ROOT, 'product-tour', 'episodes.json'), 'utf8'));
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets', 'ls-mark-white.png')).toString('base64');

// episode -> real public page + optional scroll target / action. Everything else is a typographic panel.
const SHOTS = {
  1: { url: '/' }, 4: { url: '/', scroll: '#pricing' }, 5: { url: '/app.html' },
  9: { url: '/features/ai-court-order-reader.html', scroll: '.hero' }, 11: { url: '/tools/limitation-period-calculator.html', scroll: 'form' },
  13: { url: '/features/ai-legal-research-workspace.html' }, 14: { url: '/features/ai-legal-research-workspace.html', scroll: '#how-it-works, .section:nth-of-type(3)' },
  17: { url: '/directory.html' }, 18: { url: '/directory.html', scroll: 'input[type=search], input' }, 19: { url: '/directory.html', click: 'Apply for a profile' }, 20: { url: '/directory.html', click: 'Check status' },
  21: { url: '/features/chamber-team-chat.html' }
};
const PANEL = { 2: ['Advocate', 'Chamber', 'Law firm', 'Corporate team'], 3: ['Practice', 'AI', 'Firm', 'Overview'], 6: ['Firm name', 'Who you are', 'Area of law'], 7: ['Hearings today', 'Pending orders', 'Quick actions'], 8: ['Clients CRM', 'Cases'], 10: ['Hearings', 'Daily Causelist'], 12: ['Documents', 'Evidence'], 15: ['Drafting Studio'], 16: ['E-signing', 'Audit trail'], 22: ['Billing & Finance'], 23: ['Subscription', 'UPI', 'Invoice'] };

const srv = spawn('python3', ['-m', 'http.server', '8123', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LS_CONFIG={googleClientId:"",supabaseUrl:"",supabaseKey:""};' }));
const shot = {};
for (const [n, s] of Object.entries(SHOTS)) {
  const pg = await ctx.newPage();
  try {
    await pg.goto('http://localhost:8123' + s.url, { waitUntil: 'networkidle', timeout: 30000 });
    await pg.evaluate(() => { try { localStorage.setItem('ls_consent', '1'); } catch (e) {} document.querySelectorAll('[class*=consent],[id*=consent]').forEach(e => e.remove()); });
    const ok = pg.getByRole('button', { name: /^OK$/ }); if (await ok.count()) await ok.first().click().catch(() => {});
    if (s.click) { await pg.getByText(s.click, { exact: false }).first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(600); }
    if (s.scroll) await pg.evaluate(sel => { const e = document.querySelector(sel); if (e) e.scrollIntoView(); }, s.scroll);
    await pg.waitForTimeout(1800);   // let entrance animations settle
    shot[n] = 'data:image/png;base64,' + (await pg.screenshot({ type: 'png' })).toString('base64');
  } catch (e) { console.log('screenshot failed for episode', n, e.message); }
  await pg.close();
}
const manifest = [];
const html = (ep, img) => `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500;600;700&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}html,body{width:1280px;height:720px;background:#0A0A0A;overflow:hidden;font-family:'Instrument Sans',system-ui,sans-serif;color:#fff}
body{position:relative;background:radial-gradient(900px 500px at 78% 40%,#1c1c1c,#0A0A0A 70%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(#ffffff0d 1px,transparent 1px),linear-gradient(90deg,#ffffff0d 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(90deg,#000,transparent 85%)}
.brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:12px;font-weight:600;font-size:26px;letter-spacing:-.01em}.brand img{width:34px;height:34px}.brand span{color:#9A9A9A;font-weight:500;margin-left:6px;font-size:20px;letter-spacing:.14em;text-transform:uppercase}
.ep{position:absolute;left:64px;top:150px;font-size:34px;font-weight:700;letter-spacing:.14em;background:#fff;color:#0A0A0A;padding:6px 20px;border-radius:10px}
h1{position:absolute;left:64px;top:232px;width:600px;font-size:${ep.title.length > 38 ? 54 : 64}px;line-height:1.06;letter-spacing:-.035em;font-weight:700;text-wrap:balance}
.cat{position:absolute;left:64px;bottom:56px;font-size:22px;color:#CFCFCF;border:1.5px solid #444;border-radius:999px;padding:8px 20px;font-weight:500}
.frame{position:absolute;left:716px;top:96px;width:500px;height:528px;border-radius:20px;background:#fff;overflow:hidden;box-shadow:0 30px 80px #000a,0 0 0 1.5px #3a3a3a}
.frame .bar{height:34px;background:#ECECEA;display:flex;align-items:center;gap:7px;padding:0 14px}.frame .bar i{width:10px;height:10px;border-radius:50%;background:#C9C9C6}
.frame img.s{display:block;width:500px;height:494px;object-fit:cover;object-position:left top}
.panel{width:500px;height:494px;background:#141414;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:40px}.panel b{font-size:22px;font-weight:600;padding:16px 20px;border-radius:12px;background:#1e1e1e;border:1.5px solid #333;color:#E5E5E5}.panel b:first-child{background:#fff;color:#0A0A0A}
.play{position:absolute;left:640px;top:520px;width:150px;height:150px;display:grid;place-items:center}.play div{width:116px;height:116px;border-radius:50%;background:#0A0A0Acc;border:4px solid #fff;display:grid;place-items:center}.play svg{margin-left:8px}
</style></head><body><div class="grid"></div>
<div class="brand"><img src="${logo}" alt="">Legal Staff<span>Product Tour</span></div>
<div class="ep">EP ${String(ep.n).padStart(2, '0')}</div><h1>${ep.title}</h1><div class="cat">${ep.category}</div>
<div class="frame"><div class="bar"><i></i><i></i><i></i></div>${img ? `<img class="s" src="${img}" alt="">` : `<div class="panel">${(PANEL[ep.n] || [ep.short]).map(x => `<b>${x}</b>`).join('')}</div>`}</div>
<div class="play"><div><svg width="46" height="46" viewBox="0 0 24 24" fill="#fff"><path d="M7 4.5v15l13-7.5z"/></svg></div></div></body></html>`;
const pg = await ctx.newPage(); await pg.setViewportSize({ width: 1280, height: 720 });
for (const ep of plan.episodes) {
  await pg.setContent(html(ep, shot[ep.n]), { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  const f = `episode-${String(ep.n).padStart(2, '0')}.png`;
  await pg.screenshot({ path: join(OUT, f), type: 'png', clip: { x: 0, y: 0, width: 1280, height: 720 } });
  manifest.push({ episode: ep.n, file: f, source: shot[ep.n] ? 'live screenshot of ' + SHOTS[ep.n].url + (SHOTS[ep.n].click ? ' after clicking "' + SHOTS[ep.n].click + '"' : '') : 'typographic panel (feature is behind sign-in; no screenshot faked)' });
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
await b.close(); srv.kill();
console.log(manifest.map(m => m.episode + ': ' + m.source).join('\n'));
