import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { start } from '../serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await start(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const enabled of [false, true]) {
    const page = await browser.newPage({viewport:{width:375,height:810}});
    page.setDefaultTimeout(8000);
    const errors = [];
    const videos = [];
    if (enabled) await page.emulateMedia({ reducedMotion: 'reduce' });
    page.on('request', r => { if (r.url().includes('directory-hero.mp4')) videos.push(r.url()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.addInitScript(opt => {
      window.lsDirectoryAnalyticsConsent = opt;
      window.events = [];
      window.addEventListener('ls-directory-event', e => window.events.push(e.detail));
    }, enabled);
    await page.goto(origin + '/directory');
    await page.locator('#dq').waitFor();
    assert.equal(await page.locator('h1').count(),1);
    assert.equal(await page.locator('h1').innerText(), 'Discover Advocates Across India');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en-IN');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),375);
    await page.locator('#dq').fill('sensitive search must stay local');
    await page.locator('#dq').press('Enter');
    await page.getByRole('heading', {name:'Advocates', exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(() => window.events),enabled ? ['directory_view','search'] : []);
    await page.goto(origin + '/directory');
    await page.getByText(/List your profile for ₹49/).first().click();
    await page.locator('#dq').waitFor({state:'hidden'});
    assert.deepEqual(await page.evaluate(() => window.events), enabled ? ['directory_view','registration_started'] : []);
    if (enabled) {
      assert.deepEqual(videos, []);
      assert.equal(await page.locator('.lh-vid video source').count(), 0);
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const plain = await browser.newPage({javaScriptEnabled:false});
  await plain.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.abort());
  await plain.goto(origin + '/directory');
  assert.match(await plain.locator('body').innerText(), /Confirm current enrolment/);
  const guide = '/guide/find-an-advocate-in-india';
  await plain.getByRole('link', {name:'Read the advocate search guide'}).click();
  assert.equal(plain.url(), origin + guide);
  assert.equal(await plain.locator('link[rel=canonical]').getAttribute('href'), 'https://legalstaff.in' + guide);
  const article = await plain.locator('script[type="application/ld+json"]').evaluateAll(
    nodes => nodes.map(n => JSON.parse(n.textContent)).find(x => x['@type'] === 'Article'));
  assert.equal(article.headline, await plain.locator('h1').textContent());
  assert.equal(article.url, 'https://legalstaff.in' + guide);
  await plain.getByRole('link', {name:'Search the advocate directory'}).click();
  assert.equal(plain.url(), origin + '/directory');
  console.log('Mobile directory, search, registration entry, event privacy and no-JS fallback passed');
} finally {
  await browser.close();
  server.close();
}
