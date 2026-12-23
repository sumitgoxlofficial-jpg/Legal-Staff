import { faqBlock, breadcrumbs, ld, page, seoHead } from '../lib.mjs';

export function pages() {
  const path = '/guide/find-an-advocate-in-india';
  const title = 'How to find an advocate in India and check enrolment';
  const description = 'Use city, court and practice filters, distinguish namesakes, and confirm an enrolment number with the relevant State Bar Council before sharing case details.';
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Advocate directory', path: '/directory' }, { name: 'Search guide', path }];
  const modified = '2026-12-23';
  const questions = [
    { q: 'Which court name should I search for?', a: 'Read the court heading on your latest hearing notice. Start with the court name and district. Leave out the case number, party names and hearing date. If the notice lists a bench, check its city before narrowing the results.' },
    { q: 'What if two advocates have the same name?', a: 'Compare the court and city first. Ask each office for the issuing council and enrolment number, including the year. Confirm the entry with that council before sharing any papers.' },
    { q: 'What should I prepare for a first call?', a: 'Write down your next hearing date, the court and the question you want answered. Ask about availability, the consultation fee and which documents to bring. Keep this note offline and out of the directory search box.' }
  ];
  const head = seoHead({ title, description, path, type: 'article', jsonld: [
    ld.faqPage(questions),
    ld.breadcrumb(crumbs),
    ld.article({ title, description, path, modified, section: 'Directory guide', keywords: ['advocate search', 'advocate enrolment verification'] })
  ] });
  const body = `<section class="hero post-hero">
    <div class="hero-bg" aria-hidden="true"><div class="hero-grid"></div><div class="hero-glow"></div></div>
    <div class="wrap hero-in"><div class="hero-copy">
      ${breadcrumbs(crumbs)}
      <h1 class="h1">${title}</h1>
      <p class="lead">Start with the court or city where you need help. Once you have a name, check the enrolment number and year with the State Bar Council that issued it.</p>
    </div></div>
  </section>
  <article class="wrap prose post-body" style="max-width:760px;padding-block:42px">
    <p>By Legal Staff · Updated <time datetime="${modified}">23 December 2026</time></p>
    <h2>Which search filter should I use first?</h2>
    <ul>
      <li><strong>You have a hearing notice.</strong> Read the court name and district at the top. Open the <a href="/directory">advocate directory</a> and choose the court if it appears. Keep the case number and the names of the parties out of the search box.</li>
      <li><strong>You know the location.</strong> Choose a city in the location menu. The directory groups cities by enrolment council region. One council can serve several states, and an advocate may practise outside that region.</li>
      <li><strong>You have a name.</strong> Start with the surname. If several entries match, compare the council and enrolment year before deciding which person to contact.</li>
    </ul>
    <p>For example, if a search for a family matter in Ranchi returns no matches, clear the practice filter first. Then try the court alone. A missing result tells you only about the current directory listings.</p>
    <h2>How do I check an advocate’s enrolment number?</h2>
    <ol>
      <li>Ask for the full name as enrolled, the issuing State Bar Council, and the complete number including its year and any prefix.</li>
      <li>Find the council’s official contact details independently. The <a href="https://www.barcouncilofindia.org/">Bar Council of India</a> is a starting point. Use the issuing council’s roll search if it offers one.</li>
      <li>Compare the returned name, number and year. If details differ or no online roll is available, ask the council how to confirm the entry and current status. A spelling difference alone does not establish misconduct.</li>
    </ol>
    <h2>What does the blue tick confirm?</h2>
    <p>A photo ID helps establish identity. An enrolment certificate records an entry on a council roll. The Legal Staff tick indicates a check of submitted documents. Only the relevant authority can confirm the current official record. The tick says nothing about case outcomes.</p>
    <h2>Before sharing documents</h2>
    <p>Use the <a href="/guide/first-advocate-consultation">first consultation checklist</a> to organize a timeline, fees and document handover.</p>
    <p>Ask who will handle the matter, what a consultation costs, and which secure channel to use. Keep identity numbers, private addresses and unredacted documents out of public messages. For a directory error, use the <a href="/data-rights">correction or removal process</a>.</p>
    <p><a class="btn btn-dark" href="/directory">Search the advocate directory</a></p>
  </article>
  ${faqBlock(questions, 'Court search and first consultation questions')}`;
  return [{ path, html: page({ head, body }), lastmod: modified, changefreq: 'monthly' }];
}
