import { breadcrumbs, ld, page, seoHead } from '../lib.mjs';

export function pages() {
  const path = '/guide/first-advocate-consultation';
  const title = 'How to prepare for a first advocate consultation in India';
  const description = 'Use a one-page timeline, a document index and a short fee checklist to prepare for a first conversation with an advocate. Keep case details out of public searches.';
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Advocate directory', path: '/directory' }, { name: 'Consultation checklist', path }];
  const modified = '2026-12-23';
  const head = seoHead({ title, description, path, type: 'article', jsonld: [
    ld.breadcrumb(crumbs),
    ld.article({ title, description, path, modified, section: 'Directory guide', keywords: ['first advocate consultation', 'consultation checklist'] })
  ] });
  const body = `<section class="hero post-hero"><div class="wrap hero-in"><div class="hero-copy">
    ${breadcrumbs(crumbs)}
    <h1 class="h1">${title}</h1>
    <p class="lead">Bring a timeline, a list of documents and the questions you want answered. If a date is approaching, mention it when scheduling the call.</p>
  </div></div></section>
  <article class="wrap prose post-body" style="max-width:760px;padding-block:42px">
    <p>By Legal Staff · Updated <time datetime="${modified}">23 December 2026</time></p>
    <h2>Make a private one-page timeline</h2>
    <p>Write one sentence about what you want to understand. Then list events in date order. For each event, note the document that supports it and the page where the date appears.</p>
    <p>For example, a notice might be dated 3 June and reach you on 8 June. Write down both dates. Label the notice A and the delivery confirmation B. Ask the advocate which date matters. Mark uncertain dates as estimates.</p>
    <h2>Which court details should I bring?</h2>
    <p>Copy the court name, bench or district and next listed date from the most recent notice or order. Where available, compare the entry with <a href="https://services.ecourts.gov.in/">eCourts Services</a>. If two dates differ, bring both records and ask the advocate to confirm the next step promptly.</p>
    <h2>Questions for the first call</h2>
    <ul>
      <li>Who will review my papers, and what does the initial consultation fee cover?</li>
      <li>Which copies should I prepare? Will you need to see any originals?</li>
      <li>Which channel should I use to send documents, and who will have access?</li>
      <li>What can I expect after the consultation, and which further steps need a separate fee agreement?</li>
    </ul>
    <h2>Before sending a file</h2>
    <p>Use the <a href="/guide/find-an-advocate-in-india">search and enrolment guide</a> to distinguish namesakes. Confirm the recipient independently. Keep your timeline offline and out of search boxes. Share only the requested copies through the agreed channel and keep the originals unchanged.</p>
    <h2>After the conversation</h2>
    <p>Write down the next action, who will take it and the agreed date. Ask the office to confirm what it has agreed to do. A directory search does not establish an engagement.</p>
    <p><a class="btn btn-dark" href="/directory">Search the advocate directory</a></p>
  </article>`;
  return [{ path, html: page({ head, body }), lastmod: modified, changefreq: 'monthly' }];
}
