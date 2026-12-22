const { searchPublic, esc, SITE } = require('./_lib.js');
const shard = /^[a-f0-9]{2}$/;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const bucket = req.query?.bucket;
  if (bucket !== undefined && (typeof bucket !== 'string' || !shard.test(bucket))) {
    res.statusCode = 404;
    return res.end('Not found');
  }
  try {
    const rows = await searchPublic(bucket ? { p_bucket: bucket } : {});
    const pattern = bucket ? /^[A-Za-z0-9_-]{3,40}$/ : shard;
    if (!Array.isArray(rows) || rows.length > 40000 ||
        rows.some(x => typeof x !== 'string' || !pattern.test(x))) throw Error('Invalid sitemap data');
    if (bucket && !rows.length) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    const root = bucket || !rows.length ? 'urlset' : 'sitemapindex';
    const entries = rows.map(x => bucket
      ? '<url><loc>' + esc(SITE + '/advocate/' + x) + '</loc></url>'
      : '<sitemap><loc>' + esc(SITE + '/advocates-sitemap-' + x + '.xml') + '</loc></sitemap>');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.end('<?xml version="1.0" encoding="UTF-8"?>\n<' + root +
      ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</' + root + '>');
  } catch {
    res.statusCode = 503;
    res.end('Temporarily unavailable.');
  }
};
