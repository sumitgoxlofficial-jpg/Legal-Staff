const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const handler = require('../../api/directory-category.js');

const category = {view:'category',kind:'state',slug:'jharkhand'};
const groups = ['state','city','district','court','practice'].map((kind,i) => ({
  kind, slug:['jharkhand','ranchi','ranchi-district','jharkhand-high-court','civil-law'][i],
  label:['Jharkhand','Ranchi','Ranchi district','Jharkhand High Court','Civil law'][i]
}));
const sample = {label:'Jharkhand',guidance:'Private browser test fixture. <script>unsafe</script>',
  items:Array.from({length:21}, (_,i) => ({id:'TEST-'+i,name:'Test entry '+i,phone:'private-number'}))};
const calls = [];
let payload;
global.fetch = async (url, init) => {
  calls.push({url, body:JSON.parse(init.body)});
  if (payload === undefined) return new Response('',{status:500});
  return Response.json(payload);
};
async function run(query, data) {
  payload = data;
  const res = {statusCode:200, headers:{},setHeader(k,v){this.headers[k]=v;},end(body){this.body=body;}};
  await handler({query},res);
  assert.equal(res.headers['Cache-Control'],'no-store');
  return res;
}
function enable() {
  process.env.DIRECTORY_CATEGORIES = '1';
  process.env.DIRECTORY_REVIEWED_SEARCH = '1';
}

test('catalogue covers all 36 state and UT slugs without seeding listings', () => {
  const sql = fs.readFileSync('supabase/migrations/0058_directory_categories.sql','utf8');
  const slugs = sql.split("kind <> 'state' or slug in (")[1].split('))')[0].match(/'[a-z-]+'/g);
  assert.equal(new Set(slugs).size,36);
  assert.doesNotMatch(sql,/insert into/i);
});

test('disabled by default, no legacy fallback, only valid routes', async () => {
  delete process.env.DIRECTORY_CATEGORIES;
  assert.equal((await run(category,sample)).statusCode,404);
  process.env.DIRECTORY_CATEGORIES='1';
  process.env.DIRECTORY_REVIEWED_SEARCH='0';
  assert.equal((await run(category,sample)).statusCode,404);
  enable();
  for (const patch of [{kind:'admin'},{slug:'../x'},{page:'01'},{page:['1']},{slug:'Delhi'},{page:'0'}])
    assert.equal((await run({...category,...patch},sample)).statusCode,404);
  assert.equal(calls.length,0);
});

test('missing, withdrawn, broken or malformed inventory never renders', async () => {
  enable();
  for (const data of [null,{...sample,items:[]}]) {
    const r = await run(category,data);
    assert.equal(r.statusCode,404);
    assert.equal(r.headers['X-Robots-Tag'],'noindex');
  }
  assert.equal((await run({view:'sitemap'},[])).statusCode,404);
  for (const data of [undefined,{...sample,items:[{id:'bad/id',name:'test'}]}])
    assert.equal((await run(category,data)).statusCode,503);
});

test('hub and sitemap expose canonical reviewed categories only', async () => {
  enable();
  const hub = await run({view:'browse'},groups);
  const xml = await run({view:'sitemap'},groups);
  assert.equal((xml.body.match(/<loc>/g)||[]).length,6);
  for (const {kind,slug} of groups) {
    assert.ok(hub.body.includes('href="/directory/'+kind+'/'+slug+'"'));
    assert.ok(xml.body.includes('/directory/'+kind+'/'+slug+'</loc>'));
  }
  assert.doesNotMatch(xml.body,/page=|private-number/);
});

test('SSR escapes text, omits private data and limits indexing to the first page', async () => {
  enable();
  const r = await run(category,sample);
  assert.equal(r.statusCode,200);
  assert.ok(calls.at(-1).url.endsWith('/rpc/directory_category_public'));
  assert.deepEqual(calls.at(-1).body,{p_kind:'state',p_slug:'jharkhand',p_page:1});
  assert.doesNotMatch(r.body,/private-number|<script>unsafe|TEST-20/);
  const ld=JSON.parse(r.body.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(ld.mainEntity.itemListElement.length,20);
  assert.equal(ld.breadcrumb.itemListElement.length,3);
  assert.match(r.body,/jharkhand\?page=2/);
  const next=await run({...category,page:'2'},{...sample,items:sample.items.slice(20)});
  assert.match(next.body,/noindex, follow/);
  assert.match(next.body,/href="\/directory\/state\/jharkhand">Previous page/);
});

test('mobile filtering stays local and no-script links work', async () => {
  enable();
  const html=(await run(category,sample)).body;
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  const origin='http://localhost:8000';
  try {
    for (const javaScriptEnabled of [true,false]) {
      const page = await browser.newPage({javaScriptEnabled,viewport:{width:360,height:800}});
      const requests=[];
      await page.route('**/*', r => {
        const u=new URL(r.request().url());
        requests.push(u.href);
        if (u.pathname==='/directory/state/jharkhand') return r.fulfill({contentType:'text/html',body:html});
        if (['/static/directory-category.js','/static/site.css'].includes(u.pathname))
          return r.fulfill({path:'.'+u.pathname});
        return r.abort();
      });
      await page.goto(origin+'/directory/state/jharkhand');
      assert.equal(await page.locator('h1').count(),1);
      assert.equal(await page.locator('[data-entry] a:visible').count(),20);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
      if (javaScriptEnabled) {
        const old=requests.length;
        await page.locator('#category-filter').fill('entry 19');
        assert.equal(await page.locator('[data-entry] a:visible').count(),1);
        assert.equal(requests.length,old);
        assert.equal(page.url(),origin+'/directory/state/jharkhand');
      } else assert.equal(await page.locator('#category-filter').isVisible(),false);
      await page.close();
    }
  } finally {await browser.close();}
});
