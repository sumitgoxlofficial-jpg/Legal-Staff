/* Legal Staff — Product Tour (video library), laid out like Medoro's /videos:
     LSTour.home(el)     home-page section: the complete tour as a large tile with its chapters, six chapter cards, "See all" link
     LSTour.library(el)  /product-tour (filters, search, grid) and /product-tour/<slug> (watch page: player, chapters, up next)
   Where the videos come from:
     - static/tour-manifest.json lists every recorded video (title, length, chapters, thumbnail). The MP4 files themselves are NOT in the
       website: they sit in a storage bucket / CDN whose address is LS_CONFIG.tourVideoBase (config.js). While that is empty nothing is
       shown, so no episode can appear without a real file behind it.
     - Rows published in Supabase (table product_tour_videos, managed in Admin → Product Tour) are added on top when that table exists.
   A video file is requested only when a visitor presses play. Watch progress stays in this browser (localStorage). */
(function () {
  'use strict';
  var CFG = window.LS_CONFIG || {};
  var BASE = '/product-tour';
  var KEY = 'ls_tour_progress_v2';
  var CATS = ['Getting Started', 'Cases & Orders', 'Court Tools', 'AI Workspace', 'Directory', 'Firm & Billing'];
  var DB_FIELDS = 'id,episode_number,title,slug,description,category,series_name,thumbnail_url,video_url,duration_seconds,language,subtitles_url,is_featured,display_order,published_at';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clock(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
  function iso(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + (x || (!h && !m) ? x + 'S' : ''); }
  function pad(n) { return String(n).padStart(2, '0'); }
  var PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

  /* ---------- progress (this browser only) ---------- */
  function readProg() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveProg(slug, patch) { try { var p = readProg(); p[slug] = Object.assign({}, p[slug], patch, { at: Date.now() }); localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode: not kept */ } }

  /* ---------- data ---------- */
  var cache = null;
  function base() { return String(CFG.tourVideoBase || '').replace(/\/+$/, ''); }
  function fileUrl(slug) { return base() + '/' + slug + '.mp4'; }
  function okHttps(u) { return /^https:\/\//.test(u || ''); }
  function fromManifest(m) {
    var b = base(); if (!b || !(okHttps(b + '/') || /^\/[A-Za-z0-9_\/.-]*$/.test(b)) || !m || !Array.isArray(m.videos)) return [];   // an https host, or a path on this site
    return m.videos.filter(function (v) { return v && /^[a-z0-9-]+$/.test(v.slug || '') && v.title && v.seconds > 0; }).map(function (v) {
      v.sources = (v.sources && v.sources.length ? v.sources : [v.slug]); v.chapters = v.chapters || []; v.kind = v.kind || 'part'; v.language = v.language || 'Hindi-English'; v.subtitle = v.subtitle || ''; v.description = v.description || '';
      v.thumb = v.thumb || ('/assets/tour/thumbs/' + v.slug + '.webp'); v.src = null; return v;
    });
  }
  function fromRows(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && /^[a-z0-9-]+$/.test(r.slug || '') && r.title && okHttps(r.video_url) && okHttps(r.thumbnail_url) && r.duration_seconds > 0; }).map(function (r) {
      return { slug: r.slug, kind: 'part', part: r.episode_number, title: r.title, subtitle: '', description: r.description || '', category: r.category, seconds: r.duration_seconds, language: r.language || 'Hindi-English', sources: [r.slug], chapters: [], thumb: r.thumbnail_url, src: r.video_url, featured: !!r.is_featured, date: r.published_at, order: r.display_order };
    });
  }
  function load() {
    if (cache) return cache;
    var man = fetch('/static/tour-manifest.json', { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).then(fromManifest).catch(function () { return []; });
    var db = (CFG.supabaseUrl && CFG.supabaseKey)
      ? fetch(CFG.supabaseUrl + '/rest/v1/product_tour_videos?select=' + DB_FIELDS + '&is_published=eq.true&order=display_order.asc,episode_number.asc', { headers: { apikey: CFG.supabaseKey, Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : []; }).then(fromRows).catch(function () { return []; })
      : Promise.resolve([]);
    cache = Promise.all([man, db]).then(function (a) { var seen = {}; return a[0].concat(a[1]).filter(function (v) { if (seen[v.slug]) return false; seen[v.slug] = 1; return true; }); });
    return cache;
  }
  function bySlug(list, s) { return list.filter(function (v) { return v.slug === s; })[0]; }
  function guides(list) { return list.filter(function (v) { return v.kind === 'guide'; }); }
  function parts(list) { return list.filter(function (v) { return v.kind !== 'guide'; }); }
  function href(v) { return BASE + '/' + v.slug; }
  function srcOf(list, slug) { var v = bySlug(list, slug); return v ? (v.src || fileUrl(slug)) : ''; }

  /* ---------- pieces ---------- */
  function meta(v) { return v.kind === 'guide' ? 'Full tour · ' + (v.sources.length) + ' videos' : (v.part ? 'Chapter ' + pad(v.part) + ' · ' : '') + esc(v.language); }
  function card(v, size) {
    var p = readProg()[v.slug], pct = p && p.d ? Math.min(100, Math.round(p.t / p.d * 100)) : 0;
    return '<a data-tour-link class="tour-vc' + (size === 'sm' ? ' sm' : '') + '" href="' + href(v) + '"><span class="tour-th"><img src="' + esc(v.thumb) + '" alt="" loading="lazy" decoding="async" width="1280" height="720">' +
      '<span class="tour-hov"><span class="tour-pb">' + PLAY + '</span></span><span class="tour-dur">' + clock(v.seconds) + '</span>' +
      (p && p.done ? '<span class="tour-done">Watched</span>' : '') + (pct && !(p && p.done) ? '<span class="tour-bar"><i style="width:' + pct + '%"></i></span>' : '') + '</span>' +
      '<span class="tour-vt"><b>' + esc(v.title) + '</b>' + (v.subtitle && size !== 'sm' ? '<small>' + esc(v.subtitle) + '</small>' : '') + '<em>' + meta(v) + '</em></span></a>';
  }
  function cats(list) { var have = {}; list.forEach(function (v) { if (v.category) have[v.category] = 1; }); var out = CATS.filter(function (c) { return have[c]; }); Object.keys(have).forEach(function (c) { if (out.indexOf(c) < 0) out.push(c); }); return out; }
  function chips(list, active) { return '<div class="tour-chips" role="group" aria-label="Filter by topic"><button type="button" class="tour-chip" data-cat="" aria-pressed="' + (!active) + '">All videos <span>(' + list.length + ')</span></button>' + cats(list).map(function (c) { return '<button type="button" class="tour-chip" data-cat="' + esc(c) + '" aria-pressed="' + (active === c) + '">' + esc(c) + ' <span>(' + list.filter(function (v) { return v.category === c; }).length + ')</span></button>'; }).join('') + '</div>'; }

  /* ---------- SEO (client side; the shell ships noindex until TOUR_LIVE is switched on) ---------- */
  function setMeta(o) {
    document.title = o.title; var q = function (s) { return document.querySelector(s); };
    var d = q('meta[name="description"]'); if (d) d.setAttribute('content', o.description);
    var c = q('link[rel="canonical"]'); if (c) c.setAttribute('href', location.origin + o.path);
    [['meta[property="og:title"]', o.title], ['meta[property="og:description"]', o.description], ['meta[property="og:url"]', location.origin + o.path], ['meta[property="og:image"]', o.image]].forEach(function (p) { var e = q(p[0]); if (e && p[1]) e.setAttribute('content', p[1]); });
    var old = document.getElementById('tour-ld'); if (old) old.remove();
    if (o.ld) { var s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'tour-ld'; s.textContent = JSON.stringify(o.ld).replace(/</g, '\\u003c'); document.head.appendChild(s); }
  }
  function videoLd(v, list) {
    if (!v.date) return null;
    var thumb = /^https?:/.test(v.thumb) ? v.thumb : location.origin + v.thumb;
    var o = { '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.description || v.title, thumbnailUrl: [thumb], uploadDate: v.date, duration: iso(v.seconds), url: location.origin + href(v), inLanguage: 'hi-Latn', publisher: { '@type': 'Organization', name: 'Legal Staff', url: 'https://legalstaff.in' } };
    if (v.kind !== 'guide') o.contentUrl = srcOf(list, v.slug);
    else if (v.chapters.length > 1) o.hasPart = v.chapters.map(function (c, k) { return { '@type': 'Clip', name: c.label, startOffset: c.at, endOffset: v.chapters[k + 1] ? v.chapters[k + 1].at : v.seconds, url: location.origin + href(v) + '?t=' + c.at }; });
    return o;
  }

  /* ---------- home-page section ---------- */
  function home(el, show) {
    if (!el) return;
    load().then(function (list) {
      el.removeAttribute('data-busy');
      if (!list.length) { el.setAttribute('data-busy', '1'); return; }          // nothing published: the section stays hidden
      var tour = guides(list)[0] || list[0], cards = parts(list).filter(function (v) { return v !== tour; }).slice(0, 6), n = list.length;
      el.innerHTML = '<div class="tour-hgrid"><a data-tour-link class="tour-big" href="' + href(tour) + '" aria-label="Play ' + esc(tour.title) + '"><span class="tour-th big"><img src="' + esc(tour.thumb) + '" alt="" loading="lazy" decoding="async" width="1280" height="720"><span class="tour-hov on"><span class="tour-pb lg">' + PLAY + '</span></span><span class="tour-dur">' + clock(tour.seconds) + '</span></span>' +
        '<b>' + esc(tour.title) + '</b><small>' + (tour.kind === 'guide' ? 'All ' + tour.sources.length + ' videos in one tour, with chapters you can jump to.' : esc(tour.description)) + '</small></a>' +
        '<div class="tour-hcards">' + cards.map(function (v) { return card(v); }).join('') + '</div></div>' +
        '<div class="tour-actions"><a class="tour-btn dark" href="' + href(tour) + '">▶ Watch the full tour</a><a class="tour-btn line" href="' + BASE + '">See all ' + n + ' videos →</a></div>';
      el.addEventListener('click', function (e) { var a = e.target.closest('[data-tour-link]'); if (a) { e.preventDefault(); location.href = a.getAttribute('href'); } });
      if (show) show();
    });
  }

  /* ---------- library + watch page ---------- */
  function library(root) {
    if (!root) return;
    var h1 = document.getElementById('tour-h1'), kick = document.getElementById('tour-kicker'), lead = document.getElementById('tour-lead');
    var state = { cat: '', q: '', sort: 'order', list: null, speed: 1 }, ctl = null;
    var H1 = h1 ? h1.textContent : '', LEAD = lead ? lead.textContent : '', KICK = kick ? kick.textContent : '';
    function slugNow() { var m = location.pathname.replace(/\/+$/, '').match(/\/product-tour\/([a-z0-9-]+)$/); return m ? m[1] : ''; }
    function go(url) { history.pushState({}, '', url); render(); window.scrollTo(0, 0); }
    function empty(a, b) { root.innerHTML = '<div class="tour-empty"><p style="margin:0 0 6px;font-weight:600;color:#0A0A0A">' + esc(a) + '</p><p style="margin:0">' + esc(b) + '</p></div>'; }
    function render() {
      if (ctl) { ctl(); ctl = null; }
      var list = state.list, slug = slugNow();
      if (!list.length) { setMeta({ title: 'Product Tour | Legal Staff', description: 'Video tutorials for Legal Staff.', path: BASE, image: '' }); return empty('The first tutorial videos are being recorded.', 'Nothing is published yet. Meanwhile, read how each feature works on the Features page.'); }
      if (slug) { var v = bySlug(list, slug); return v ? watch(v) : notFound(); }
      libraryView();
    }
    function notFound() {
      if (h1) h1.textContent = 'Video not available'; if (lead) lead.textContent = 'This video is not published or the link is wrong.'; if (kick) kick.textContent = '';
      var r = document.querySelector('meta[name="robots"]'); if (r) r.setAttribute('content', 'noindex, follow');
      empty('That video is not available.', 'It may not be published yet.'); root.innerHTML += '<p><a class="tour-btn dark" data-tour-link href="' + BASE + '">See all videos</a></p>';
    }

    function libraryView() {
      if (h1) h1.textContent = H1; if (lead) lead.textContent = LEAD; if (kick) kick.textContent = KICK;
      var L = state.list, prog = readProg(), tour = guides(L)[0];
      setMeta({ title: 'Product Tour — Legal Staff video tutorials', description: 'Simple Hindi-English video tutorials of the real Legal Staff product: setting up your firm, cases, court orders, the diary, AI tools and the advocate directory.', path: BASE, image: tour ? tour.thumb : '' });
      var cont = L.filter(function (v) { var p = prog[v.slug]; return p && !p.done && p.t > 5; }).sort(function (a, b) { return prog[b.slug].at - prog[a.slug].at; }).slice(0, 4);
      var P = parts(L), done = P.filter(function (v) { return prog[v.slug] && prog[v.slug].done; }).length, pct = P.length ? Math.round(done / P.length * 100) : 0;
      root.innerHTML = (tour ? '<a data-tour-link class="tour-feat2" href="' + href(tour) + '"><span class="tour-th big"><img src="' + esc(tour.thumb) + '" alt="" decoding="async" width="1280" height="720"><span class="tour-hov on"><span class="tour-pb lg">' + PLAY + '</span></span><span class="tour-dur">' + clock(tour.seconds) + '</span></span><span class="tour-ft"><em>The complete product tour</em><b>' + esc(tour.title) + '</b><small>' + esc(tour.description) + '</small></span></a>' : '') +
        (cont.length ? '<section><div class="tour-sub"><h3>Continue watching</h3></div><div class="tour-grid" style="margin-top:14px">' + cont.map(function (v) { return card(v); }).join('') + '</div></section>' : '') +
        '<section id="episodes"><div class="tour-sub"><h3>All videos</h3><span>' + L.length + ' videos · ' + done + ' of ' + P.length + ' chapters watched</span></div><div class="tour-progress" style="margin-top:10px" role="progressbar" aria-label="Chapters watched" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div></section>' +
        '<div class="tour-bar2">' + chips(L, state.cat) + '<div class="tour-tools"><input type="search" id="tq" placeholder="Search: cases, court orders, hearings…" aria-label="Search videos" value="' + esc(state.q) + '"><select id="ts" aria-label="Sort videos"><option value="order">Tour order</option><option value="latest">Latest</option><option value="short">Shortest first</option></select></div></div><div class="tour-grid" id="tg"></div>';
      root.querySelector('#ts').value = state.sort;
      function grid() {
        var words = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean), out = L.filter(function (v) {
          var hay = (v.title + ' ' + v.subtitle + ' ' + v.description + ' ' + (v.part ? 'chapter ' + v.part + ' ep ' + pad(v.part) : '')).toLowerCase();
          return (!state.cat || v.category === state.cat) && words.every(function (w) { return hay.indexOf(w) >= 0; });
        });
        out = out.slice().sort(function (a, b) { return state.sort === 'latest' ? String(b.date || '').localeCompare(String(a.date || '')) : state.sort === 'short' ? a.seconds - b.seconds : L.indexOf(a) - L.indexOf(b); });
        root.querySelector('#tg').innerHTML = out.length ? out.map(function (v) { return card(v); }).join('') : '<div class="tour-empty" style="grid-column:1/-1">No video matches “' + esc(state.q) + '”.</div>';
      }
      grid();
      root.querySelector('#tq').addEventListener('input', function (e) { state.q = e.target.value; grid(); });
      root.querySelector('#ts').addEventListener('change', function (e) { state.sort = e.target.value; grid(); });
      root.querySelectorAll('[data-cat]').forEach(function (b) { b.addEventListener('click', function () { state.cat = b.getAttribute('data-cat'); libraryView(); root.querySelector('#episodes').scrollIntoView(); }); });
    }

    function watch(v) {
      var L = state.list, i = L.indexOf(v), prog = readProg(), saved = prog[v.slug] || {};
      var seq = v.sources.map(function (s, k) { var pv = bySlug(L, s) || v; return { slug: s, src: srcOf(L, s), title: pv.title, at: (v.chapters[k] && v.chapters[k].at) || 0 }; });
      if (h1) h1.textContent = v.title; if (kick) kick.textContent = v.kind === 'guide' ? 'Complete product tour' : (v.part ? 'Chapter ' + pad(v.part) : 'Video'); if (lead) lead.textContent = v.subtitle || v.description;
      setMeta({ title: v.title + ' | Legal Staff Product Tour', description: (v.description || v.title) + ' Hindi-English, ' + clock(v.seconds) + '.', path: href(v), image: v.thumb, ld: videoLd(v, L) });
      var next = L.slice(i + 1).concat(L.slice(0, i)).filter(function (x) { return x !== v; }).slice(0, 12);
      var chap = v.kind === 'guide' && v.chapters.length > 1 ? '<div class="tour-chap" role="list" aria-label="Chapters">' + v.chapters.map(function (c, k) { return '<button type="button" role="listitem" data-k="' + k + '"><span>' + clock(c.at) + '</span> ' + esc(c.label) + '</button>'; }).join('') + '</div>' : '';
      root.innerHTML = '<div class="tour-watch"><div class="tour-main"><div class="tour-stage" id="stage"><button type="button" class="poster" id="pl" aria-label="Play: ' + esc(v.title) + '"><img src="' + esc(v.thumb) + '" alt="" width="1280" height="720"><span class="tour-hov on"><span class="tour-pb lg">' + PLAY + '</span></span></button></div>' +
        '<div class="tour-pnow" id="pn" hidden></div>' +
        '<h2 class="tour-title">' + esc(v.title) + '</h2>' + (v.subtitle ? '<p class="tour-sub2">' + esc(v.subtitle) + '</p>' : '') +
        '<p class="tour-info">' + clock(v.seconds) + ' · ' + esc(v.language) + ' with Hinglish subtitles' + (v.date ? ' · Published ' + new Date(v.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '') + '</p>' +
        '<div class="tour-box"><p class="tour-desc">' + esc(v.description) + '</p>' + chap + '<p class="tour-note">Recorded on a demo firm with made-up data. Court rules, limitation and the Acts change; always check the source before relying on any date.</p>' +
        '<div class="tour-actions"><a class="tour-btn dark" href="/#pricing">Start your 7-day free trial</a><a class="tour-btn line" data-tour-link href="' + BASE + '">All ' + L.length + ' videos</a>' + '<label class="tour-spd">Speed <select id="sp"><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>2</option></select></label></div></div></div>' +
        '<aside class="tour-up" aria-label="Up next"><h3>Up next</h3>' + next.map(function (x) { return card(x, 'sm'); }).join('') + '</aside></div>';
      var video = null, idx = 0, last = 0, startAt = 0;
      function locate(t) { var k = 0; seq.forEach(function (p, j) { if (p.at <= t) k = j; }); return { k: k, at: t - seq[k].at }; }
      function show(k, at, play) {
        idx = k; var st = root.querySelector('#stage');
        if (!video) {
          video = document.createElement('video'); video.controls = true; video.playsInline = true; video.preload = 'metadata'; video.poster = v.thumb; video.setAttribute('aria-label', v.title);
          st.innerHTML = ''; st.appendChild(video); video.playbackRate = state.speed;
          video.addEventListener('timeupdate', function () {
            var now = seq[idx].at + video.currentTime; var pn = root.querySelector('#pn'); if (pn && seq.length > 1) pn.textContent = 'Playing video ' + (idx + 1) + ' of ' + seq.length + ': ' + seq[idx].title + '  ·  ' + clock(now) + ' / ' + clock(v.seconds);
            var n = Date.now(); if (n - last > 4000) { last = n; saveProg(v.slug, { t: now, d: v.seconds }); }
          });
          video.addEventListener('pause', function () { if (!video.ended) saveProg(v.slug, { t: seq[idx].at + video.currentTime, d: v.seconds }); });
          video.addEventListener('ended', function () { if (idx < seq.length - 1) show(idx + 1, 0, true); else saveProg(v.slug, { t: 0, d: v.seconds, done: true }); });
          video.addEventListener('error', function () { var pn = root.querySelector('#pn'); if (pn) { pn.hidden = false; pn.textContent = 'This video could not load right now. Please try again in a moment.'; } });
        }
        var pn2 = root.querySelector('#pn'); if (pn2 && seq.length > 1) pn2.hidden = false;
        video.src = seq[k].src; if (at > 1) video.addEventListener('loadedmetadata', function f() { video.removeEventListener('loadedmetadata', f); try { video.currentTime = at; } catch (e) { /* ignore */ } });
        video.playbackRate = state.speed; if (play) video.play().catch(function () { /* the visitor can press play */ });
      }
      var q = Number(new URLSearchParams(location.search).get('t')) || 0;
      if (q > 0) startAt = q; else if (saved.t > 5 && !saved.done && saved.t < v.seconds - 5) startAt = saved.t;
      if (startAt) { var lc = locate(startAt); var note = document.createElement('p'); note.className = 'tour-note'; note.id = 'rs'; note.textContent = (q > 0 ? 'Starts at ' : 'You stopped at ') + clock(startAt) + '. Press play.'; root.querySelector('.tour-info').after(note); }
      root.querySelector('#pl').addEventListener('click', function () { var s = startAt ? locate(startAt) : { k: 0, at: 0 }; show(s.k, s.at, true); var rs = root.querySelector('#rs'); if (rs) rs.remove(); });   // the file is requested only now
      root.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('click', function () { var k = Number(b.getAttribute('data-k')); show(locate(v.chapters[k].at).k, 0, true); window.scrollTo({ top: root.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' }); }); });
      root.querySelector('#sp').addEventListener('change', function (e) { state.speed = Number(e.target.value); if (video) video.playbackRate = state.speed; });
      ctl = function () { if (video) { try { if (!(readProg()[v.slug] || {}).done) saveProg(v.slug, { t: seq[idx].at + video.currentTime, d: v.seconds }); video.pause(); } catch (e) { } } };
    }

    document.addEventListener('click', function (e) { var a = e.target.closest('a[data-tour-link]'); if (!a || !root.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(a.getAttribute('href')); });
    window.addEventListener('popstate', render);
    root.innerHTML = '<div class="tour-empty">Loading videos…</div>';
    load().then(function (list) { state.list = list; render(); if (location.hash === '#episodes') { var el = document.getElementById('episodes'); if (el) el.scrollIntoView(); } });
  }
  window.LSTour = { home: home, library: library, _clock: clock, _iso: iso };
})();
