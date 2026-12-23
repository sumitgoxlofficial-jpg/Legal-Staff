const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const report = require('../../scripts/seo/ga4-report.cjs');

function fixture() {
  const context = {
    navigator:{}, location:new URL('https://legalstaff.in/directory?name=private#profile/secret'),
    dataLayer:[], LS_CONFIG:{directoryAnalytics:true}, lsDirectoryAnalyticsConsent:true,
    CustomEvent: class { constructor(type, init) { this.detail = init.detail; } },
    dispatchEvent() {}
  };
  vm.runInNewContext(fs.readFileSync('static/directory-metrics.js','utf8'), context);
  return context;
}

test('Only allowlisted names cross the consent boundary', () => {
  const c = fixture(), metrics = c.LSDirectoryMetrics;
  metrics.emit('search', {query:'private'});
  metrics.emit('search/private');
  metrics.emit({event:'profile_view'});
  metrics.emit('constructor');
  assert.equal(JSON.stringify(c.dataLayer), '[{"event":"ls_search"}]');
  c.lsDirectoryAnalyticsConsent = false;
  metrics.emit('search');
  assert.equal(c.dataLayer.length, 1);
});

test('Consent, feature flag, origin, route and browser privacy settings all gate delivery', () => {
  for (const change of [
    c => delete c.lsDirectoryAnalyticsConsent,
    c => c.lsDirectoryAnalyticsConsent = 'true',
    c => c.LS_CONFIG.directoryAnalytics = false,
    c => c.navigator.globalPrivacyControl = true,
    c => c.navigator.doNotTrack = '1',
    c => c.location = new URL('https://preview.vercel.app/directory'),
    c => c.location.pathname = '/admin',
    c => c.dispatchEvent = () => { c.lsDirectoryAnalyticsConsent = false; }
  ]) {
    const c = fixture();
    change(c);
    c.LSDirectoryMetrics.emit('directory_view');
    assert.equal(c.dataLayer.length, 0);
  }
});

test('Payment and document results exclude failures, duplicates and all payload fields', () => {
  const c = fixture(), m = c.LSDirectoryMetrics;
  m.payment({success:false});
  m.payment({success:true,duplicate:true});
  m.payment({success:true,order_no:'private',utr:'private'});
  m.verification({status:'info'});
  m.verification({status:'verified',note:'private'});
  assert.equal(JSON.stringify(c.dataLayer),'[{"event":"ls_payment_confirmed"},{"event":"ls_verification_completed"}]');
  c.dataLayer.push = () => { throw Error('tag failed'); };
  assert.doesNotThrow(() => m.payment({success:true}));
});

const env = {GA4_PROPERTY_ID:'123',GA4_ACCESS_TOKEN:'test'};
test('Private report is aggregate-only and rejects unexpected rows', async () => {
  const calls = [];
  const output = await report(env, async (url, args) => {
    assert.equal(url, 'https://analyticsdata.googleapis.com/v1beta/properties/123:runReport');
    assert.equal(args.redirect, 'error');
    const query = JSON.parse(args.body);
    assert.deepEqual(query.dimensions, [{name:'eventName'}]);
    assert.deepEqual(query.metrics, [{name:'eventCount'}]);
    calls.push(query.dateRanges[0]);
    const row = (name,count) => ({dimensionValues:[{value:name}],metricValues:[{value:count}]});
    return Response.json({rows:[row('ls_search',String(calls.length)),row('private','300')]});
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].endDate,'29daysAgo');
  assert.equal(calls[1].startDate,'28daysAgo');
  assert.match(output,/ls_search \| 1 \| 2/);
  assert.match(output,/ls_payment_confirmed \| Unavailable/);
  assert.doesNotMatch(output,/private|test|300/);
});

test('No GA4 request on CI, invalid property or missing credentials', async () => {
  let requests = 0;
  const request = () => { requests++; };
  assert.match(await report({},request), /Not connected/);
  await assert.rejects(report({...env,CI:'true'},request));
  await assert.rejects(report({...env,GA4_PROPERTY_ID:'123?private'},request));
  assert.equal(requests, 0);
});

function component() {
  const window = fixture();
  window.scrollTo = () => {};
  const script = fs.readFileSync('directory.html', 'utf8').split('data-dc-script>')[1].split('</script>')[0];
  const app = vm.runInNewContext(script + '\nnew Component()', {window, DCLogic:class {}});
  app.sb = () => true;
  app.state.user = {};
  app.setState = patch => Object.assign(app.state, patch);
  app.refreshStatus = () => {};
  return {app, window};
}

test('Validated registration steps count once per attempt, excluding edits', () => {
  const {app, window} = component();
  app.validateStep = () => ({field:'private'});
  app.nextStep();
  assert.equal(window.dataLayer.length, 0);
  app.validateStep = () => ({});
  app.nextStep();
  app.state.step = 0;
  for (let i=0; i<4; i++) app.nextStep();
  app.state.editingId = 'private';
  app.registrationProgress = 0;
  app.state.step = 0;
  app.nextStep();
  assert.deepEqual(window.dataLayer.map(e => e.event), [
    'ls_enrolment_reached', 'ls_practice_reached', 'ls_documents_reached', 'ls_review_reached'
  ]);
});

test('Verification attempt and verified response are distinct', async () => {
  const {app, window} = component();
  app.fnCall = async () => ({error:'private'});
  await app.verifyDocuments('private');
  app.fnCall = async () => ({data:{status:'verified',note:'private'}});
  await app.verifyDocuments('private');
  assert.deepEqual(window.dataLayer.map(e => e.event), [
    'ls_verification_submitted', 'ls_verification_submitted', 'ls_verification_completed'
  ]);
});

test('Payment initiation requires checkout and confirmation requires server success', async () => {
  const {app, window} = component();
  app.state.screen = 'pay';
  let options;
  window.Razorpay = class {
    constructor(opts) { options = opts; }
    on() {}
    open() {}
  };
  app.fnCall = async () => ({error:'declined'});
  await app.payRazorpay('private');
  assert.equal(window.dataLayer.length,0);
  app.fnCall = async () => ({data:{order_id:'private'}});
  await app.payRazorpay('private');
  app.fnCall = async () => ({data:{success:true,order_no:'private',utr:'private'}});
  await options.handler({});
  assert.deepEqual(window.dataLayer.map(e => e.event), ['ls_payment_initiated','ls_payment_confirmed']);
});
