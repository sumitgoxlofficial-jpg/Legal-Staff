const { reviewedSearch, searchPublic, esc, SITE } = require('./_lib.js');
const shard = /^[a-f0-9]{2}$/;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const reviewed = reviewedSearch();
    const bucket = req.query?.bucket;
    if (bucket !== undefined && (!reviewed || typeof bucket !== 'string' || !shard.test(bucket))) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    const rows = await searchPublic(bucket ? { p_bucket: bucket } : {});
    const flat = !reviewed || !!bucket;
    const pattern = flat ? /^[A-Za-z0-9_-]{3,40}$/ : shard;
    if (!Array.isArray(rows) || rows.length > (flat ? 40000 : 256) || new Set(rows).size !== rows.length ||
        rows.some(x => typeof x !== 'string' || !pattern.test(x))) throw Error('Invalid sitemap data');
    if (bucket && !rows.length) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    const root = flat || !rows.length ? 'urlset' : 'sitemapindex';
    const entries = rows.map(x => flat
      ? '<url><loc>' + esc(SITE + '/advocate/' + x) + '</loc></url>'
      : '<sitemap><loc>' + esc(SITE + '/advocates-sitemap-' + x + '.xml') + '</loc></sitemap>');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.end('<?xml version="1.0" encoding="UTF-8"?>\n<' + root +
      ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</' + root + '>');
  } catch {
    res.setHeader('Retry-After', '300');
    res.statusCode = 503;
    res.end('Temporarily unavailable.');
  }
};
