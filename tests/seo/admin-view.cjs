const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

test('admin comparison keeps unavailable and all-channel data separate', async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
  try {
    const page = await browser.newPage();
    const html = readFileSync('admin.html', 'utf8');
    const source = html.slice(html.indexOf('VIEWS.seo ='), html.indexOf('VIEWS.overview ='));
    await page.setContent('<main></main>');
    await page.evaluate(async code => {
      const views = {};
      const api = async (action, {days}) => {
        if (action === 'directory_metrics') return {
          asOf:'2026-01-01', current:{applications:3,markedPaid:2}, previous:{applications:1,markedPaid:0}
        };
        if (days === 7) return {state:'connected', periods:[
          {startDate:'2026-01-08',endDate:'2026-01-14',metrics:{clicks:0,impressions:20,ctr:'0.00%',position:'8.00'}},
          {startDate:'2026-01-01',endDate:'2026-01-07',metrics:null}]};
        return {state:days === 28 ? 'disconnected' : 'unavailable'};
      };
      new Function('VIEWS','api','esc',code)(views,api,String);
      await views.seo(document.querySelector('main'));
    }, source);
    const panel = page.locator('#india-search');
    assert.match(await panel.innerText(), /Not connected/);
    await page.selectOption('select','7');
    assert.deepEqual(await panel.locator('tbody tr').first().locator('td').allTextContents(), ['0','Unavailable']);
    await page.selectOption('select','90');
    assert.match(await panel.innerText(), /Data unavailable/);
    assert.match(await page.locator('[role=status]').first().innerText(), /Applications created/);
  } finally { await browser.close(); }
});
