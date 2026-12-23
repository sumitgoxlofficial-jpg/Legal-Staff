// Shared by the advocate profile page and its sitemap. Switch only after staging migrations 0056 and 0057 and reviewing the preflight counts.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ihbbfgzzbpxznbpspyam.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_JFuccB-z-0I1zRlzuAi0VA_-84zj94g';   // the publishable key is public (it is in config.js)
const SITE = (process.env.SITE_URL || 'https://legalstaff.in').replace(/\/$/, '');
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = v => Array.isArray(v) ? v.map(String) : String(v || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

function reviewedSearch() {
  const mode = process.env.DIRECTORY_REVIEWED_SEARCH;
  if (mode === '1') return true;
  if (mode === undefined || mode === '0') return false;
  // Misconfiguration or an explicit hold must never return legacy profiles.
  throw new Error('Search publication unavailable');
}
async function directoryRequest(url, args) {
  const r = await fetch(url.toString(), { method: 'POST', redirect: 'error', cache: 'no-store', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('directory unavailable (' + r.status + ')');
  return r.json();
}

async function categoryData(args) {
  if (process.env.DIRECTORY_CATEGORIES !== '1' || !reviewedSearch()) return null;
  return directoryRequest(new URL('/rest/v1/rpc/directory_category_public', SUPABASE_URL), args);
}

async function searchPublic(args) {
  const reviewed = reviewedSearch();
  const rpc = reviewed ? 'directory_search_public' : 'directory_profiles';
  const url = new URL('/rest/v1/rpc/' + rpc, SUPABASE_URL);
  if (!reviewed) {
    // Apply PostgREST filters before the API row cap and omit photos and documents.
    if (args.p_id) {
      url.searchParams.set('id', 'eq.' + args.p_id);
      url.searchParams.set('limit', '1');
      url.searchParams.set('select', 'id,name,city,year,verified,details');
    } else {
      url.searchParams.set('select', 'id,verified');
    }
  }
  const data = await directoryRequest(url, reviewed ? args : {});
  if (reviewed) return data;
  if (!Array.isArray(data)) throw Error('Invalid directory response');
  const listed = data.filter(p => p.verified === true && /^[A-Za-z0-9_-]{3,40}$/.test(p.id));
  return args.p_id ? listed.find(p => p.id === args.p_id) : listed.map(p => p.id);
}

/** The page for one profile: real head tags and visible text for search engines and link previews; people can open the directory app. */
function profilePage(p) {
  const d = p.details || {}, id = String(p.id);
  const areas = list(d.areas), courts = list(d.courts), langs = list(d.langs);
  const city = p.city || d.city || '', where = [city, d.district && d.district !== city ? d.district : ''].filter(Boolean).join(', ');
  const name = String(p.name || 'Advocate');
  const verified = !!p.verified;
  const title = clip(`${name}, Advocate${city ? ' in ' + city : ''}${areas.length ? ' · ' + areas.slice(0, 2).join(', ') : ''} | Legal Staff Directory`, 70);
  const desc = clip(`${name} is an advocate${city ? ' in ' + city : ''}${areas.length ? ' practising ' + areas.slice(0, 4).join(', ') : ''}${courts.length ? ' before ' + courts.slice(0, 3).join(', ') : ''}. ${verified ? 'Legal Staff has checked the enrolment documents (not a Bar Council certificate).' : 'Enrolment documents not checked yet.'} Send a contact request through the Legal Staff Directory.`, 300);
  const url = `${SITE}/advocate/${encodeURIComponent(id)}`, app = `${SITE}/directory#profile/${encodeURIComponent(id)}`;
  const ld = { '@context': 'https://schema.org', '@type': 'ProfilePage', url,
    mainEntity: { '@type': 'Person', name, jobTitle: 'Advocate', url, ...(langs.length ? { knowsLanguage: langs } : {}) },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Directory', item: SITE + '/directory' },
      { '@type': 'ListItem', position: 2, name, item: url }
    ] } };
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">
<meta name="robots" content="${verified ? 'index, follow, max-image-preview:large' : 'noindex, follow'}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Legal Staff"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${SITE}/assets/ls-logo-black.png">
<meta name="twitter:card" content="summary"><link rel="icon" type="image/png" href="/assets/ls-favicon.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>body{margin:0;font:16px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;color:#0A0A0A;background:#fff}main{max-width:720px;margin:0 auto;padding:40px 20px}h1{font-size:30px;letter-spacing:-.02em;margin:0 0 6px}.m{color:#5E5E5E}.chip{display:inline-block;font-size:13px;background:#F0F0EF;border-radius:8px;padding:2px 10px;margin:0 6px 6px 0}a.btn{display:inline-block;margin-top:22px;background:#0A0A0A;color:#fff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:10px}</style></head>
<body><main><nav aria-label="Breadcrumb"><a href="/directory" style="color:inherit">Legal Staff Directory</a> / ${esc(name)}</nav>
<h1>${esc(name)}</h1><p class="m">Advocate${where ? ' · ' + esc(where) : ''}${p.year ? ' · enrolled ' + esc(p.year) : ''}</p>
<p>${verified ? '<span class="chip">Documents checked by Legal Staff</span>' : '<span class="chip">Documents not checked yet</span>'}</p>
<p class="m" style="font-size:14px">${verified ? 'Legal Staff has checked this advocate\'s enrolment documents. This is not a Bar Council certificate: confirm the enrolment number with the State Bar Council.' : 'Legal Staff has not checked this advocate\'s documents yet. Confirm the enrolment number with the State Bar Council before relying on this profile.'}</p>
${areas.length ? `<h2 style="font-size:18px">Practice areas</h2><p>${areas.map(a => `<span class="chip">${esc(a)}</span>`).join('')}</p>` : ''}
${courts.length ? `<h2 style="font-size:18px">Courts</h2><p>${esc(courts.join('; '))}</p>` : ''}
${langs.length ? `<h2 style="font-size:18px">Languages</h2><p>${esc(langs.join(', '))}</p>` : ''}
<a class="btn" href="${esc(app)}">Open in the directory</a><p><a href="/data-rights">Request correction or removal</a></p></main>
</body></html>`;
}
const notFound = () => `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Profile not found | Legal Staff Directory</title></head><body style="font:16px/1.6 system-ui;margin:0"><main style="max-width:520px;margin:12vh auto;padding:0 20px;text-align:center"><h1>Profile not found</h1><p>This advocate is not listed in the Legal Staff Directory (or the link is wrong).</p><p><a href="/directory">Search the directory</a></p></main></body></html>`;

module.exports = { categoryData, reviewedSearch, searchPublic, profilePage, notFound, esc, SITE };
