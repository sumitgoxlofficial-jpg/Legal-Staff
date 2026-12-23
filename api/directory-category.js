const { categoryData, SITE, esc } = require('./_lib.js');
const hub = '/directory/browse';
const kinds = { state: 'State or union territory', city: 'City', district: 'District', court: 'Court', practice: 'Practice area' };
const valid = (kind, slug) => typeof kind === 'string' && Object.hasOwn(kinds, kind) &&
  typeof slug === 'string' && slug.length <= 100 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
const route = ({kind,slug}) => '/directory/' + kind + '/' + slug;
const link = (path, name) => '<a href="' + esc(path) + '">' + esc(name) + '</a>';
const url = (path, page) => path + (page > 1 ? '?page=' + page : '');

function render({heading, description, path, entries, page, next, browse}) {
  const canonical = SITE + url(path, page);
  const title = heading + (page > 1 ? ' — Page ' + page : '') + ' | Legal Staff';
  const crumbs = [['/directory', 'Advocate directory']];
  if (!browse) crumbs.push([hub, 'Browse']);
  crumbs.push([url(path, page), heading]);
  const schema = {
    '@context':'https://schema.org', '@type':'CollectionPage', url:canonical, name:heading, description,
    breadcrumb:{'@type':'BreadcrumbList', itemListElement:crumbs.map(([path,name],i) =>
      ({'@type':'ListItem', position:i+1, name, item:SITE+path}))},
    mainEntity:{'@type':'ItemList', itemListOrder:'https://schema.org/ItemListUnordered',
      itemListElement:entries.map(([path,name],i) => ({'@type':'ListItem', position:i+1, name, url:SITE+path}))}
  };
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><link rel="canonical" href="${esc(canonical)}">
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${page === 1 ? 'index' : 'noindex'}, follow">
<meta property="og:title" content="${esc(title)}"><meta property="og:type" content="website">
<meta property="og:url" content="${esc(canonical)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(SITE)}/assets/ls-logo-black.png">
<meta name="twitter:card" content="summary">
<link rel="stylesheet" href="/static/site.css">
<style>
body{overflow-wrap:anywhere}header{background:#0a0a0a;color:white;padding:24px 0 40px}
header a:focus-visible{outline-color:white}h1{font-size:clamp(30px,5vw,52px);line-height:1.1;margin:30px 0 0}
main.wrap{max-width:940px;padding-block:32px}nav{display:flex;flex-wrap:wrap;gap:12px}
ul{list-style:none;padding:0;margin:20px 0}li a{display:block;border-top:1px solid #ddd;padding:16px 0;font-weight:600}
main [hidden]{display:none!important}
input{display:block;width:100%;margin:8px 0;padding:12px;border:1px solid #767676;border-radius:10px}
</style>
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<script src="/static/directory-category.js" defer></script></head>
<body><header><div class="wrap"><nav aria-label="Breadcrumb">${crumbs.slice(0,-1).map(c => link(...c)).join(' / ')}
<span aria-current="page">${esc(heading)}</span></nav><h1>${esc(heading)}</h1></div></header>
<main class="wrap"><p>${esc(description)}</p>
<p>Coverage depends on available listings. ${link('/guide/find-an-advocate-in-india','How to check enrolment')}</p>
<label hidden>Filter ${browse ? 'categories' : 'advocates'} on this page<input id="category-filter" type="search" autocomplete="off"></label>
<span id="match-count" role="status"></span>
<ul>${entries.map(c => '<li data-entry>'+link(...c)+'</li>').join('')}</ul>
<nav aria-label="Pagination">${page > 1 ? link(url(path,page-1),'Previous page') : ''}
${next ? link(url(path,page+1),'Next page') : ''}</nav>
<p>${link('/directory','Search all advocates')} · ${link('/data-rights','Request a correction or removal')}</p></main></body></html>`;
}

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  const missing = () => {
    res.statusCode = 404;
    res.setHeader('X-Robots-Tag','noindex');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end('<!doctype html><html lang="en-IN"><title>Category unavailable | Legal Staff</title><h1>Category unavailable</h1><a href="/directory">Search the directory</a></html>');
  };
  const {view,kind,slug,page='1'} = req.query || {};
  const category = view === 'category';
  if (typeof page !== 'string' || !/^[1-9][0-9]{0,4}$/.test(page) || Number(page)>25000 ||
      (category ? !valid(kind,slug) : !['browse','sitemap'].includes(view) || page!=='1' || kind || slug)) return missing();
  try {
    const data = await categoryData(category ? {p_kind:kind,p_slug:slug,p_page:Number(page)} : {});
    if (data === null) return missing();
    let props;
    if (!category) {
      if (!Array.isArray(data) || data.length>10000 ||
          data.some(c => !valid(c.kind,c.slug) || typeof c.label !== 'string' || !c.label.trim()) ||
          new Set(data.map(route)).size !== data.length) throw Error();
      if (!data.length) return missing();
      if (view === 'sitemap') {
        res.setHeader('Content-Type','application/xml; charset=utf-8');
        return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          [hub,...data.map(route)].map(p => '<url><loc>'+esc(SITE+p)+'</loc></url>').join('')+'</urlset>');
      }
      props = {heading:'Browse the advocate directory',path:hub,browse:true,page:1,
        description:'Explore locations, courts and practice areas with available advocate profiles. Use the page filter to narrow the list.',
        entries:data.map(c => [route(c),kinds[c.kind]+' · '+c.label])};
    } else {
      if (!Array.isArray(data.items) || data.items.length>21 || typeof data.label !== 'string' || !data.label.trim() ||
          typeof data.guidance !== 'string' || !data.guidance.trim() ||
          data.items.some(p => typeof p.id !== 'string' || !/^[A-Za-z0-9_-]{3,40}$/.test(p.id) || typeof p.name !== 'string' || !p.name.trim()) ||
          new Set(data.items.map(p => p.id)).size !== data.items.length) throw Error();
      if (!data.items.length) return missing();
      props = {heading:data.label+' — '+kinds[kind]+' advocate directory',path:route({kind,slug}),
        description:data.guidance,page:Number(page),next:data.items.length>20,
        entries:data.items.slice(0,20).map(p => ['/advocate/'+p.id,p.name])};
    }
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(render(props));
  } catch {
    res.statusCode=503;
    res.setHeader('Retry-After','300');
    res.end('Temporarily unavailable.');
  }
};
