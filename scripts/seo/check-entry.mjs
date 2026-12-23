// Exercise the anonymous mobile UI. Never submit data, retain cookies or log page content.
import { createRequire } from 'node:module';
import { start } from '../../tests/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const local = process.argv.includes('--local');
const server = local ? await start(0) : null;
const origin = local ? 'http://127.0.0.1:' + server.address().port : 'https://legalstaff.in';
let browser, stage = 'browser launch';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const page = await browser.newPage({ viewport: {width:375,height:812}, serviceWorkers:'block', reducedMotion:'reduce' });
  page.setDefaultTimeout(15000);
  let error = false;
  page.on('pageerror', () => { error = true; });
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    return url.origin === origin && req.method() === 'GET' && !url.pathname.startsWith('/api/')
      ? route.continue() : route.abort();
  });
  stage = 'directory response';
  const res = await page.goto(origin + '/directory', {waitUntil:'domcontentloaded'});
  if (res.status() !== 200 || res.request().redirectedFrom()) throw Error();
  stage = 'mobile layout';
  await page.locator('#dq').waitFor();
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error();
  stage = 'registration entry';
  await page.getByText(/List your profile for ₹49/).first().click();
  await page.locator('h1').filter({hasText:/directory profile/i}).waitFor();
  if (new URL(page.url()).hash !== '#apply' || error) throw Error();
  console.log('Mobile directory and anonymous registration entry passed. No forms submitted.');
} catch {
  console.error('Directory check failed at ' + stage);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
