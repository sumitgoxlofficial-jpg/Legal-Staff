// /advocate/:id → a crawlable, shareable page for one listed profile (see vercel.json rewrites).
const { searchPublic, profilePage, notFound } = require('./_lib.js');
module.exports = async (req, res) => {
  const id = typeof req.query?.id === 'string' ? req.query.id : '';
  try {
    const p = /^[A-Za-z0-9_-]{3,40}$/.test(id) ? await searchPublic({ p_id: id }) : null;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (!p || p.id !== id || p.verified !== true) { res.statusCode = 404; res.setHeader('Cache-Control', 'no-store'); return res.end(notFound()); }
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 200; res.end(profilePage(p));
  } catch { res.setHeader('Retry-After', '300'); res.statusCode = 503; res.setHeader('Cache-Control', 'no-store'); res.end('Temporarily unavailable.'); }
};
