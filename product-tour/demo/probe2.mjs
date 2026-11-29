import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { demoContext } from './demo-session.mjs';
const S = '/tmp/claude-0/-home-user-Legal-Staff/a64bf9fa-491e-5c8a-8411-1ca2408455bb/scratchpad/';
const b = await chromium.launch(); const ctx = await demoContext(b, '', { viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('http://localhost:8123/app.html', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2500);
await pg.getByRole('button', { name: 'Load demo data' }).click(); await pg.waitForTimeout(2000);
const dump = async (name) => { await pg.waitForTimeout(1200); await pg.screenshot({ path: S + 'pr-' + name + '.png' }); console.log('==', name, '|', (await pg.locator('form label, [role=dialog] label').allInnerTexts()).join(' || ').slice(0, 400), '|', (await pg.locator('form button, [role=dialog] button').allInnerTexts()).join(' | ').slice(0, 200)); };
// order paste
await pg.getByText('Court Orders', { exact: true }).first().click(); await pg.waitForTimeout(1000);
await pg.getByRole('button', { name: /Add court order/ }).first().click(); await dump('order');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
await pg.getByRole('button', { name: /Close|×/ }).first().click().catch(() => {});
// limitation
await pg.goto('http://localhost:8123/app.html', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2000);
await pg.getByText('Calculate limitation').first().click(); await dump('limit');
await pg.goto('http://localhost:8123/app.html', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2000);
await pg.getByText('AI Drafting Studio', { exact: true }).first().click(); await dump('draft');
await pg.getByText('AI Legal Research', { exact: true }).first().click(); await dump('research');
await pg.getByText('AI Agents', { exact: true }).first().click(); await dump('agents');
console.log(errs);
await b.close();
