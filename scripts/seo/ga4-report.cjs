// Local-only aggregate counts. Never request query strings or user-level dimensions.
const { events } = require('../../static/directory-metrics.js');
const names = events.map(name => 'ls_' + name);

async function report(env = process.env, request = fetch) {
  if (env.CI || env.GITHUB_ACTIONS) throw Error('Private report only');
  const { GA4_PROPERTY_ID: id, GA4_ACCESS_TOKEN: token } = env;
  if (!id || !token) return 'GA4 — Not connected';
  if (!/^[1-9][0-9]*$/.test(id)) throw Error('Invalid property ID');
  const periods = [{startDate:'56daysAgo', endDate:'29daysAgo'}, {startDate:'28daysAgo', endDate:'yesterday'}];
  const columns = [];
  for (const period of periods) {
    const response = await request('https://analyticsdata.googleapis.com/v1beta/properties/' + id + ':runReport', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dateRanges: [period], dimensions: [{name:'eventName'}], metrics: [{name:'eventCount'}],
        dimensionFilter: {filter: {fieldName:'eventName', inListFilter: {values:names, caseSensitive:true}}}
      })
    });
    if (!response.ok) throw Error('Data unavailable');
    const data = await response.json();
    const counts = new Map();
    for (const row of data.rows || []) {
      const name = row.dimensionValues[0].value, count = row.metricValues[0].value;
      if (names.includes(name) && /^\d+$/.test(count)) counts.set(name, count);
    }
    columns.push(counts);
  }
  return ['Event counts | previous 28 days | last 28 days through yesterday',
    ...names.map(name => [name, ...columns.map(col => col.get(name) ?? 'Unavailable')].join(' | '))].join('\n');
}

module.exports = report;
if (require.main === module) report().then(console.log).catch(() => {
  console.error('GA4 data unavailable. Check local access and property settings.');
  process.exitCode = 1;
});
