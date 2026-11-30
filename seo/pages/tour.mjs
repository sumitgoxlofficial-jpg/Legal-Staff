// /product-tour: shell for the video library and the episode player. static/tour.js fills it from the published rows of
// product_tour_videos in the browser. Episode URLs (/product-tour/episode-NN) are served by this same file (see vercel.json).
import { page, seoHead, ld, esc, icon, breadcrumbs } from '../lib.mjs';
import { TOUR_LIVE } from '../data/tour.mjs';

export function pages() {
  const title = 'Product Tour', description = 'Step-by-step video tutorials for Legal Staff: setting up your firm, reading court orders, the diary, AI tools and the advocate directory.';
  const head = seoHead({
    title: 'Product Tour — Legal Staff video tutorials', description, path: '/product-tour', noindex: !TOUR_LIVE,
    jsonld: [ld.breadcrumb([{ name: 'Home', path: '/' }, { name: title, path: '/product-tour' }])]
  }) + '\n<link rel="stylesheet" href="/static/tour.css">';
  const body = `<section class="hero"><div class="hero-bg" aria-hidden="true"><div class="hero-grid"></div><div class="hero-glow"></div></div>
  <div class="wrap hero-in"><div class="hero-copy">${breadcrumbs([{ name: 'Home', path: '/' }, { name: title, path: '/product-tour' }])}
    <p class="kicker light lh" id="tour-kicker" style="--d:60ms">Explore Legal Staff</p>
    <h1 class="h1 lh" id="tour-h1" style="--d:120ms">Legal Staff Product Tour</h1>
    <p class="lead lh" id="tour-lead" style="--d:220ms">Simple Hindi-English videos of the real product. Watch the complete tour, or jump to the chapter you need.</p>
  </div></div></section>
<section class="tour-sec ls-tour"><div class="tour-wrap in-page"><div id="tour-root" aria-live="polite"><noscript><div class="tour-empty">The Product Tour needs JavaScript to play videos. You can still read how each feature works on the <a href="/features"><u>Features</u></a> page.</div></noscript></div></div></section>`;
  return [{ path: '/product-tour', html: page({ head, body, active: '', scripts: ['/static/tour.js', '/static/tour-boot.js'] }), priority: 0.5, changefreq: 'weekly', noindex: !TOUR_LIVE }];
}
