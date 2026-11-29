import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { demoContext } from './demo-session.mjs';
const b = await chromium.launch(); const ctx = await demoContext(b, 'http://localhost:8123', { viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('http://localhost:8123/app.html', { waitUntil: 'networkidle' }); await pg.waitForTimeout(3500);
await pg.screenshot({ path: process.argv[2] }); console.log((await pg.innerText('body')).slice(0, 300).replace(/\n+/g, ' | '), errs);
await b.close();
