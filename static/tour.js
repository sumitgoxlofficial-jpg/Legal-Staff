/* Legal Staff — Product Tour. Reads PUBLISHED episodes from Supabase (RLS exposes nothing else) and renders:
   LSTour.home(el)     the home-page section (featured episode, filters, thumbnail grid)
   LSTour.library(el)  /product-tour (library) and /product-tour/<slug> (player with playlist)
   Video files load only when a visitor presses play. Watch progress is kept in this browser only (localStorage). */
(function () {
  'use strict';
  var CFG = window.LS_CONFIG || {};
  var BASE = '/product-tour';
  var CATS = ['Getting Started', 'Registration', 'Cases & Orders', 'AI Workspace', 'Directory', 'Team & Billing'];
  var KEY = 'ls_tour_progress_v1';
  var FIELDS = 'id,episode_number,title,slug,description,category,series_name,thumbnail_url,video_url,duration_seconds,language,subtitles_url,subtitles_hi_url,is_featured,display_order,published_at';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
  function iso(s) { var m = Math.floor(s / 60); return 'PT' + (m ? m + 'M' : '') + (s % 60 ? (s % 60) + 'S' : (m ? '' : '0S')); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateIN(d) { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  // Every thumbnail carries its own play button, episode number and title (see product-tour/scripts/make-thumbnails.mjs), so the UI adds only the duration, watched state and progress.

  /* ---------- progress (this browser only) ---------- */
  function readProg() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeProg(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode: progress is simply not kept */ } }
  function saveProg(slug, patch) { var p = readProg(); p[slug] = Object.assign({}, p[slug], patch, { at: Date.now() }); writeProg(p); }

  /* ---------- data ---------- */
  function validRow(r) {
    return r && r.slug && /^[a-z0-9-]+$/.test(r.slug) && r.title && /^https:\/\//.test(r.video_url || '') && /^https:\/\//.test(r.thumbnail_url || '') && r.duration_seconds > 0;
  }
  var cache = null;
  function load() { return cache || (cache = fetchRows()); }
  function fetchRows() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey) return Promise.resolve(null);
    var url = CFG.supabaseUrl + '/rest/v1/product_tour_videos?select=' + FIELDS + '&is_published=eq.true&order=display_order.asc,episode_number.asc';
    return fetch(url, { headers: { apikey: CFG.supabaseKey, Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) { return Array.isArray(rows) ? rows.filter(validRow) : []; }).catch(function () { return null; });
  }

  /* ---------- pieces ---------- */
  function href(v) { return BASE + '/' + v.slug; }
  function thumb(v, o) {
    o = o || {}; var p = readProg()[v.slug], pct = p && p.d ? Math.min(100, Math.round(p.t / p.d * 100)) : 0;
    return '<span class="thumb"><img src="' + esc(v.thumbnail_url) + '" alt="' + (o.decorative ? '' : 'Thumbnail for episode ' + v.episode_number + ': ' + esc(v.title)) + '" ' + (o.eager ? '' : 'loading="lazy" ') + 'decoding="async" width="1280" height="720">' +
      '<span class="dur">' + fmt(v.duration_seconds) + '</span>' +
      (p && p.done ? '<span class="done">Watched</span>' : '') + (pct && !(p && p.done) ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : '') + '</span>';
  }
  function card(v) {
    return '<article class="tour-card"><a data-tour-link href="' + href(v) + '" aria-label="Watch episode ' + v.episode_number + ': ' + esc(v.title) + '">' + thumb(v) + '</a><div class="body">' +
      '<h3><a data-tour-link href="' + href(v) + '">' + esc(v.title) + '</a></h3><p>' + esc(v.description) + '</p>' +
      '<div class="tour-meta"><span class="tour-pill">Episode ' + pad(v.episode_number) + '</span><span class="tour-pill">' + esc(v.category) + '</span><span class="tour-pill">' + esc(v.language) + '</span><span class="tour-pill ok">Published' + (v.published_at ? ' · ' + dateIN(v.published_at) : '') + '</span></div></div></article>';
  }
  function cats(list) { var have = {}; list.forEach(function (v) { have[v.category] = 1; }); var out = CATS.filter(function (c) { return have[c]; }); Object.keys(have).forEach(function (c) { if (out.indexOf(c) < 0) out.push(c); }); return out; }
  function chips(list, active) { return '<div class="tour-chips" role="group" aria-label="Filter by category"><button type="button" class="tour-chip" data-cat="" aria-pressed="' + (!active) + '">All Videos</button>' + cats(list).map(function (c) { return '<button type="button" class="tour-chip" data-cat="' + esc(c) + '" aria-pressed="' + (active === c) + '">' + esc(c) + '</button>'; }).join('') + '</div>'; }
  function featured(list) { return list.filter(function (v) { return v.is_featured; })[0] || list[0]; }

  /* ---------- SEO (client side; the shell ships noindex until the first episode is live) ---------- */
  function setMeta(o) {
    document.title = o.title; var q = function (s) { return document.querySelector(s); };
    var d = q('meta[name="description"]'); if (d) d.setAttribute('content', o.description);
    var c = q('link[rel="canonical"]'); if (c) c.setAttribute('href', location.origin + o.path);
    [['meta[property="og:title"]', o.title], ['meta[property="og:description"]', o.description], ['meta[property="og:url"]', location.origin + o.path], ['meta[property="og:image"]', o.image]].forEach(function (p) { var e = q(p[0]); if (e && p[1]) e.setAttribute('content', p[1]); });
    var old = document.getElementById('tour-ld'); if (old) old.remove();
    if (o.ld) { var s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'tour-ld'; s.textContent = JSON.stringify(o.ld).replace(/</g, '\\u003c'); document.head.appendChild(s); }
  }
  function videoLd(v) {
    if (!v.published_at) return null;
    var o = { '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.description || v.title, thumbnailUrl: [v.thumbnail_url], uploadDate: v.published_at, duration: iso(v.duration_seconds), contentUrl: v.video_url, inLanguage: v.language === 'Hinglish' ? 'hi-Latn' : 'en-IN', publisher: { '@type': 'Organization', name: 'Legal Staff', url: 'https://legalstaff.in' } };
    return o;
  }

  /* ---------- home-page section ---------- */
  function home(el, show) {
    if (!el) return;
    load().then(function (list) {
      el.removeAttribute('data-busy');
      if (!list || !list.length) { el.setAttribute('data-busy', '1'); return; }   // nothing published (or no connection): the section stays hidden
      var sec = el.closest('[data-tour-section]'), f = featured(list), cat = '';
      function grid() {
        var shown = list.filter(function (v) { return !cat || v.category === cat; }), more = shown.length > 6;
        el.querySelector('[data-grid]').innerHTML = shown.slice(0, 6).map(card).join('') || '<div class="tour-empty">No episodes in this category yet.</div>';
        el.querySelector('[data-more]').textContent = more ? 'Showing 6 of ' + shown.length + ' episodes' : shown.length + ' episode' + (shown.length === 1 ? '' : 's');
      }
      el.innerHTML = '<div class="tour-feat"><a data-tour-link href="' + href(f) + '" aria-label="Play featured episode: ' + esc(f.title) + '">' + thumb(f, { eager: false }) + '</a><div><p class="tour-kicker">Featured · Episode ' + pad(f.episode_number) + '</p><h3>' + esc(f.title) + '</h3><p>' + esc(f.description) + '</p>' +
        '<div class="tour-count"><b style="color:#fff">' + list.length + '</b> published episode' + (list.length === 1 ? '' : 's') + ' · ' + esc(f.language) + ' narration</div><div class="tour-actions"><a class="tour-btn light" data-tour-link href="' + href(f) + '">▶ Play episode</a><a class="tour-btn ghost" href="' + BASE + '#episodes">Browse all episodes</a></div></div></div>' +
        '<div class="tour-bar">' + chips(list, '') + '<span class="tour-note" data-more></span></div><div class="tour-grid" data-grid></div>' +
        '<div class="tour-actions"><a class="tour-btn dark" href="' + href(list[0]) + '">View complete series</a></div>';
      grid();
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (!b) return; cat = b.getAttribute('data-cat'); el.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); grid(); });
      el.addEventListener('click', function (e) { var a = e.target.closest('[data-tour-link]'); if (a) { e.preventDefault(); location.href = a.getAttribute('href'); } });  // plain navigation from the home page
      if (show) show(); else if (sec) sec.style.display = '';
    });
  }

  /* ---------- library + player ---------- */
  function library(root) {
    if (!root) return;
    var h1 = document.getElementById('tour-h1'), kick = document.getElementById('tour-kicker'), lead = document.getElementById('tour-lead');
    var state = { cat: '', q: '', sort: 'episode', list: null, speed: 1 }, ctl = null;
    var H1 = h1 ? h1.textContent : '', LEAD = lead ? lead.textContent : '', KICK = kick ? kick.textContent : '';
    function slugNow() { var m = location.pathname.replace(/\/+$/, '').match(/\/product-tour\/([a-z0-9-]+)$/); return m ? m[1] : ''; }
    function go(url) { history.pushState({}, '', url); render(); window.scrollTo(0, 0); }

    function empty(msg) { root.innerHTML = '<div class="tour-empty"><p style="margin:0 0 6px;font-weight:600;color:#0A0A0A">' + esc(msg[0]) + '</p><p style="margin:0">' + esc(msg[1]) + '</p></div>'; }
    function render() {
      if (ctl) { ctl(); ctl = null; }
      var list = state.list, slug = slugNow();
      if (list === null) return empty(['Tutorial videos could not be loaded.', 'Check your connection and reload the page.']);
      if (!list.length) { setMeta({ title: 'Product Tour | Legal Staff', description: 'Video tutorials for Legal Staff.', path: BASE, image: '' }); return empty(['The first tutorial videos are being recorded.', 'Nothing is published yet. Meanwhile, read how each feature works on the Features page.']); }
      if (slug) { var v = list.filter(function (x) { return x.slug === slug; })[0]; return v ? watch(v) : notFound(); }
      libraryView();
    }
    function notFound() {
      if (h1) h1.textContent = 'Episode not available'; if (lead) lead.textContent = 'This episode is not published or the link is wrong.'; if (kick) kick.textContent = '';
      var r = document.querySelector('meta[name="robots"]'); if (r) r.setAttribute('content', 'noindex, follow');
      empty(['That episode is not available.', 'It may not be published yet.']); root.innerHTML += '<p><a class="tour-btn dark" data-tour-link href="' + BASE + '">See all episodes</a></p>';
    }

    function libraryView() {
      if (h1) h1.textContent = H1; if (lead) lead.textContent = LEAD; if (kick) kick.textContent = KICK;
      setMeta({ title: 'Product Tour — Legal Staff video tutorials', description: 'Step-by-step video tutorials for Legal Staff: setting up your firm, reading court orders, the diary, AI tools and the advocate directory.', path: BASE, image: (state.list[0] || {}).thumbnail_url });
      var prog = readProg(), L = state.list;
      var cont = L.filter(function (v) { var p = prog[v.slug]; return p && !p.done && p.t > 5; }).sort(function (a, b) { return prog[b.slug].at - prog[a.slug].at; }).slice(0, 4);
      var done = L.filter(function (v) { return prog[v.slug] && prog[v.slug].done; }).length, pct = Math.round(done / L.length * 100);
      root.innerHTML = (cont.length ? '<section><div class="tour-sub"><h3>Continue watching</h3></div><div class="tour-grid" style="margin-top:14px">' + cont.map(card).join('') + '</div></section>' : '') +
        '<section id="episodes"><div class="tour-sub"><h3>All episodes</h3><span>' + L.length + ' published · ' + done + ' watched</span></div><div class="tour-progress" style="margin-top:10px" role="progressbar" aria-label="Series progress" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div></section>' +
        '<div class="tour-bar">' + chips(L, state.cat) + '<div class="tour-tools"><input type="search" id="tq" placeholder="Search title or episode number" aria-label="Search videos" value="' + esc(state.q) + '"><select id="ts" aria-label="Sort videos"><option value="episode">Episode order</option><option value="latest">Latest published</option><option value="featured">Featured first</option></select></div></div>' +
        '<div class="tour-grid" id="tg"></div><div class="tour-actions"><a class="tour-btn dark" data-tour-link href="' + href(L[0]) + '">▶ Watch all episodes in order</a></div>';
      root.querySelector('#ts').value = state.sort;
      function grid() {
        var q = state.q.trim().toLowerCase().replace(/^(ep|episode)\s*/, ''), out = L.filter(function (v) {
          return (!state.cat || v.category === state.cat) && (!q || v.title.toLowerCase().indexOf(q) >= 0 || String(v.episode_number) === q.replace(/^0+/, '') || pad(v.episode_number) === q || v.description.toLowerCase().indexOf(q) >= 0);
        });
        out = out.slice().sort(function (a, b) { return state.sort === 'latest' ? String(b.published_at).localeCompare(String(a.published_at)) : state.sort === 'featured' ? (b.is_featured - a.is_featured) || (a.episode_number - b.episode_number) : a.episode_number - b.episode_number; });
        root.querySelector('#tg').innerHTML = out.length ? out.map(card).join('') : '<div class="tour-empty" style="grid-column:1/-1">No videos match your search.</div>';
      }
      grid();
      root.querySelector('#tq').addEventListener('input', function (e) { state.q = e.target.value; grid(); });
      root.querySelector('#ts').addEventListener('change', function (e) { state.sort = e.target.value; grid(); });
      root.querySelectorAll('[data-cat]').forEach(function (b) { b.addEventListener('click', function () { state.cat = b.getAttribute('data-cat'); libraryView(); root.querySelector('#episodes').scrollIntoView(); }); });
    }

    function watch(v) {
      var L = state.list, i = L.indexOf(v), prev = L[i - 1], next = L[i + 1], prog = readProg(), p = prog[v.slug] || {};
      if (h1) h1.textContent = v.title; if (kick) kick.textContent = 'Episode ' + pad(v.episode_number) + (v.series_name ? ' · ' + v.series_name : ''); if (lead) lead.textContent = v.description;
      setMeta({ title: 'Episode ' + v.episode_number + ': ' + v.title + ' | Legal Staff Product Tour', description: v.description || v.title, path: href(v), image: v.thumbnail_url, ld: videoLd(v) });
      var related = L.filter(function (x) { return x !== v && x.category === v.category; }).slice(0, 3);
      var done = L.filter(function (x) { return prog[x.slug] && prog[x.slug].done; }).length;
      root.innerHTML = '<div class="tour-watch"><div><div class="tour-stage" id="stage"><button type="button" class="poster" id="pl" aria-label="Play: ' + esc(v.title) + '"><img src="' + esc(v.thumbnail_url) + '" alt="" width="1280" height="720"></button></div>' +
        '<h2 class="tour-title">' + esc(v.title) + '</h2><div class="tour-info"><span class="tour-pill">Episode ' + pad(v.episode_number) + '</span><span class="tour-pill">' + esc(v.category) + '</span><span>' + fmt(v.duration_seconds) + '</span><span>·</span><span>' + esc(v.language) + (v.subtitles_url ? ' · captions' : '') + '</span>' + (v.published_at ? '<span>· Published ' + dateIN(v.published_at) + '</span>' : '') + '</div>' +
        '<p class="tour-desc">' + esc(v.description) + '</p>' + (p.t > 5 && !p.done ? '<p class="tour-note" id="rs">You stopped at ' + fmt(p.t) + '. Press play to resume.</p>' : '') +
        '<div class="tour-ctrl"><a class="tour-btn line" ' + (prev ? 'data-tour-link href="' + href(prev) + '"' : 'disabled aria-disabled="true"') + '>← Previous</a><a class="tour-btn line" ' + (next ? 'data-tour-link href="' + href(next) + '"' : 'disabled aria-disabled="true"') + '>Next →</a>' +
        '<label>Speed <select id="sp"><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>2</option></select></label></div><div id="nx"></div>' +
        (related.length ? '<h3 class="tour-title" style="font-size:20px;margin-top:28px">Related videos</h3><div class="tour-grid" style="margin-top:12px">' + related.map(card).join('') + '</div>' : '') +
        '<div class="tour-cta"><div><b>Ready to try Legal Staff?</b><span>Start a 7-day free trial. No payment needed.</span></div><a class="tour-btn light" href="/#pricing">Start free</a></div></div>' +
        '<aside class="tour-list" aria-label="Episode playlist"><header><b>Legal Staff Product Tour</b><small>' + done + ' of ' + L.length + ' watched</small></header><ol class="tour-items">' +
        L.map(function (x) { return '<li><a class="tour-item" data-tour-link href="' + href(x) + '"' + (x === v ? ' aria-current="true"' : '') + '>' + thumb(x, { decorative: true }) + '<span><b>' + pad(x.episode_number) + '. ' + esc(x.title) + '</b><small>' + esc(x.category) + '</small></span></a></li>'; }).join('') + '</ol></aside></div>';
      var cur = root.querySelector('[aria-current="true"]'); if (cur && cur.scrollIntoView) { var box = root.querySelector('.tour-items'); box.scrollTop = Math.max(0, cur.offsetTop - box.offsetTop - 8); }
      var video = null, last = 0;
      root.querySelector('#sp').addEventListener('change', function (e) { state.speed = Number(e.target.value); if (video) video.playbackRate = state.speed; });
      root.querySelector('#pl').addEventListener('click', function () {
        // the video file is requested only now, on the visitor's own click
        var st = root.querySelector('#stage'); video = document.createElement('video'); video.controls = true; video.playsInline = true; video.preload = 'metadata'; video.poster = v.thumbnail_url; video.setAttribute('aria-label', v.title);
        var src = document.createElement('source'); src.src = v.video_url; src.type = 'video/mp4'; video.appendChild(src);
        [[v.subtitles_url, 'en', 'English'], [v.subtitles_hi_url, 'hi', 'हिन्दी']].forEach(function (t) { if (t[0] && /^https:\/\//.test(t[0])) { var tr = document.createElement('track'); tr.kind = 'captions'; tr.src = t[0]; tr.srclang = t[1]; tr.label = t[2]; if (t[1] === 'en') tr.default = true; video.appendChild(tr); } });
        if (video.querySelector('track')) video.crossOrigin = 'anonymous';   // caption files are fetched with CORS; the media host must allow it (Supabase Storage does)
        st.innerHTML = ''; st.appendChild(video); video.playbackRate = state.speed;
        video.addEventListener('loadedmetadata', function () { if (p.t > 5 && !p.done && p.t < video.duration - 3) video.currentTime = p.t; });
        video.addEventListener('timeupdate', function () { var n = Date.now(); if (n - last > 4000) { last = n; saveProg(v.slug, { t: video.currentTime, d: video.duration || v.duration_seconds }); } });
        video.addEventListener('pause', function () { if (!video.ended) saveProg(v.slug, { t: video.currentTime, d: video.duration || v.duration_seconds }); });
        video.addEventListener('ended', function () {
          saveProg(v.slug, { t: 0, d: video.duration || v.duration_seconds, done: true });
          root.querySelector('#nx').innerHTML = next ? '<div class="tour-next"><div><div class="tour-note">Up next · Episode ' + pad(next.episode_number) + '</div><b>' + esc(next.title) + '</b></div><a class="tour-btn dark" data-tour-link href="' + href(next) + '">Play next episode</a></div>' : '<div class="tour-next"><b>You have finished the series.</b><a class="tour-btn dark" href="/#pricing">Start free</a></div>';
        });
        video.play().catch(function () { /* the visitor can press play on the controls */ });
        var rs = root.querySelector('#rs'); if (rs) rs.remove();
      });
      ctl = function () { if (video) { try { if (!(readProg()[v.slug] || {}).done) saveProg(v.slug, { t: video.currentTime, d: video.duration || v.duration_seconds }); video.pause(); } catch (e) { } } };
    }

    document.addEventListener('click', function (e) { var a = e.target.closest('a[data-tour-link]'); if (!a || !root.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(a.getAttribute('href')); });
    window.addEventListener('popstate', render);
    root.innerHTML = '<div class="tour-empty">Loading episodes…</div>';
    load().then(function (list) { state.list = list; render(); if (location.hash === '#episodes') { var el = document.getElementById('episodes'); if (el) el.scrollIntoView(); } });
  }
  window.LSTour = { home: home, library: library, _esc: esc, _fmt: fmt, _iso: iso };
})();
