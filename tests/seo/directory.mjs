import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { start } from '../serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await start(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  // A visitor should get working navigation before the directory runtime arrives.
  for (const failure of [false, true]) {
    const page = await browser.newPage({viewport:{width:375,height:810}});
    page.setDefaultTimeout(12000);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/support.js') {
        await gate;
        if (failure) return route.abort();
      }
      return route.continue();
    });
    const loaded = page.goto(origin + '/directory');
    const intro = page.locator('#directory-intro');
    try {
      await intro.getByRole('heading', {name:'Discover Advocates Across India'}).waitFor();
      assert.equal(await intro.getByRole('link', {name:'Read the advocate search guide'}).getAttribute('href'), '/guide/find-an-advocate-in-india');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),375);
      await intro.getByRole('link', {name:'Legal Staff', exact:true}).focus();
    } finally { release(); }
    await loaded;
    if (failure) {
      assert.ok(await intro.isVisible());
      await intro.getByRole('link', {name:'Read the advocate search guide'}).click();
      assert.equal(page.url(),origin + '/guide/find-an-advocate-in-india');
    } else {
      await page.locator('#dq').waitFor();
      assert.equal(await intro.count(),0);
      assert.equal(await page.getByRole('main').count(),1);
      assert.equal(await page.locator(':focus').innerText(), 'Skip to advocate search');
    }
    await page.close();
  }
  for (const enabled of [false, true]) {
    const page = await browser.newPage({viewport:{width:375,height:810}});
    page.setDefaultTimeout(8000);
    const errors = [];
    const videos = [];
    const remoteFonts = [];
    page.on('request', r => {
      if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(new URL(r.url()).hostname)) remoteFonts.push(r.url());
    });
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
    assert.ok(await page.evaluate(async () => {
      const faces = await document.fonts.load('600 36px "Instrument Sans"', 'Discover');
      return faces.some(face => face.status === 'loaded');
    }));
    assert.deepEqual(remoteFonts, []);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').innerText(), 'Skip to advocate search');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'dq');
    assert.equal(page.url(), origin + '/directory');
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
  // Stub playback only, so this also runs on CI Chromium without H.264 support.
  const media = await browser.newPage({viewport:{width:375,height:810}});
  media.setDefaultTimeout(8000);
  await media.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.abort());
  await media.addInitScript(() => {
    HTMLVideoElement.prototype.play = function () {
      this.dataset.playing = document.readyState;
      return Promise.resolve();
    };
    HTMLVideoElement.prototype.pause = function () { this.dataset.playing = 'paused'; };
    window.testNetwork = Object.assign(new EventTarget(), {saveData:true});
    Object.defineProperty(navigator, 'connection', {value:window.testNetwork});
  });
  await media.goto(origin + '/directory');
  const hero = media.locator('.lh-vid video');
  await hero.waitFor();
  const waitState = state => media.waitForFunction(
    expected => document.querySelector('.lh-vid video')?.dataset.playing === expected, state);
  await waitState('paused');
  assert.equal(await hero.getAttribute('src'), null);
  await media.evaluate(() => {
    window.testNetwork.saveData = false;
    window.testNetwork.dispatchEvent(new Event('change'));
  });
  await waitState('complete');
  assert.equal(await hero.getAttribute('src'), 'assets/directory-hero.mp4');
  await media.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await waitState('paused');
  await media.evaluate(() => scrollTo(0, 0));
  await waitState('complete');
  for (const hidden of [true, false]) {
    await media.evaluate(value => {
      Object.defineProperty(document, 'hidden', {value, configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await waitState(hidden ? 'paused' : 'complete');
  }
  await media.emulateMedia({reducedMotion:'reduce'});
  await waitState('paused');
  assert.equal(await hero.getAttribute('src'), null);
  await media.close();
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
  const pricing = plain.locator('.site-footer .f-brand a.btn-light');
  for (const state of ['default', 'hover', 'focus']) {
    if (state === 'hover') await pricing.hover();
    if (state === 'focus') {
      await plain.mouse.move(0, 0);
      await pricing.focus();
      await plain.keyboard.press('Tab');
      await plain.keyboard.press('Shift+Tab');
      assert.ok(await pricing.evaluate(el => el.matches(':focus-visible')));
    }
    const ratio = await pricing.evaluate(el => {
      function luminance(rgb) {
        const channels = rgb.match(/\d+/g).slice(0, 3).map(n => Number(n) / 255)
          .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      }
      const style = getComputedStyle(el);
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
    });
    assert.ok(ratio >= 4.5, 'Footer contrast on ' + state + ' was ' + ratio);
  }
  await plain.getByRole('link', {name:'Search the advocate directory'}).click();
  assert.equal(plain.url(), origin + '/directory');
  console.log('Mobile directory, search, registration entry, event privacy and no-JS fallback passed');
} finally {
  await browser.close();
  server.close();
}
