"""Run from repository root. --live checks public production responses only."""
import json, re, sys, time
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from xml.etree import ElementTree as XML

BASE = 'https://legalstaff.in'
live = '--live' in sys.argv
errors, titles, links, external = [], {}, set(), set()
graph = defaultdict(set)


def unique(pairs):
    assert len(dict(pairs)) == len(pairs), 'duplicate JSON key'
    return dict(pairs)


def read(path):
    if live:
        time.sleep(.35)
        with urlopen(BASE + path, timeout=15) as response:
            assert response.url == BASE + path, 'unexpected redirect'
            assert 'noindex' not in response.headers.get('X-Robots-Tag', '').lower()
            return response.read().decode()
    return Path(path.lstrip('/')).read_text()


class Page(HTMLParser):
    def __init__(self, path, source):
        super().__init__()
        self.path, self.meta, self.images = path, {}, 0
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            self.meta[a.get('name')] = a.get('content', '')
        if a.get('rel') == 'canonical':
            self.meta['canonical'] = a.get('href')
        if tag == 'img' and 'alt' not in a:
            errors.append((self.path, 'missing alt'))
        if tag != 'a' or not a.get('href') or '{' in a['href']:
            return
        u = urlsplit(urljoin(BASE + self.path, a['href']))
        if u.netloc == 'legalstaff.in':
            target = re.sub(r'\.html$', '', u.path or '/')
            links.add(target)
            if self.path != target:
                graph[self.path].add(target)
        elif u.scheme in ('https', 'http'):
            external.add(u.netloc)


def check(path, condition, reason):
    if not condition:
        errors.append((path, reason))


cfg = json.loads(Path('vercel.json').read_text(), object_pairs_hook=unique)
routes = {x['source'] for x in cfg['rewrites']}
assert {'/advocate/:id', '/advocates-sitemap.xml', '/product-tour/:slug', '/api/whatsapp/:path*'} <= routes
robots = read('/robots.txt')
assert 'Sitemap: ' + BASE + '/sitemap.xml' in robots
urls = [n.text for n in XML.fromstring(read('/sitemap.xml')).findall('.//{*}loc')]
assert BASE + '/directory' in urls and len(set(urls)) == len(urls)
for url in urls:
    assert url.startswith(BASE + '/')
    path = url[len(BASE):]
    check(path, not re.match(
        r'^/(?:admin|app|sign|unsubscribe|api|404|partners/(?:dashboard|referrals|earnings|payouts|profile|resources|support|login))(?:/|$)',
        path, re.I), 'private or non-indexable route')
    assert '?' not in path and '#' not in path
    for disallowed in re.findall(r'^Disallow: (/.+)$', robots, re.M):
        check(path, not path.startswith(disallowed), 'robots exclusion')
    html = read(path if live else ('/index' if path == '/' else path) + '.html')
    page = Page(path, html)
    title = re.search(r'<title>([^<]+)</title>', html, re.I)
    check(path, title and title[1].strip() and title[1] not in titles, 'missing or duplicate title')
    if title:
        titles[title[1]] = path
    check(path, page.meta.get('description', '').strip(), 'missing description')
    check(path, page.meta.get('canonical') == url, 'canonical')
    check(path, 'noindex' not in page.meta.get('robots', '').lower(), 'noindex')
    check(path, re.search(r'<html[^>]+lang=', html), 'language')
    for block in re.findall(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S):
        data = json.loads(block, object_pairs_hook=unique)
        check(path, '@context' in data and ('@type' in data or '@graph' in data), 'schema root')
    if path == '/directory':
        check(path, 'CollectionPage' in html and 'id="dq"' in html and 'goRegister' in html, 'directory unavailable')
        check(path, len(html.encode()) < 350000, 'directory size budget')
for path in sorted(links):
    exists = path == '/' or Path(path[1:] + '.html').is_file() or Path(path[1:]).is_file()
    check(path, exists or path.startswith('/product-tour/') or path in {x['source'] for x in cfg['redirects']}, 'broken link')
if live:
    root = XML.fromstring(read('/advocates-sitemap.xml'))
    assert root.tag.endswith(('sitemapindex', 'urlset'))
    shards = [x.text for x in root.findall('.//{*}loc')]
    if shards:
        shard = shards[time.gmtime().tm_yday % len(shards)]
        profile = shard
        if root.tag.endswith('sitemapindex'):
            assert re.fullmatch(re.escape(BASE) + '/advocates-sitemap-[a-f0-9]{2}.xml', shard)
            profile = XML.fromstring(read(shard[len(BASE):])).find('.//{*}loc').text
        assert re.fullmatch(re.escape(BASE) + '/advocate/[A-Za-z0-9_-]{3,40}', profile)
        assert 'ProfilePage' in read(profile[len(BASE):])
print(len(urls), 'URLs,', len(links), 'link paths,', len(external), 'external hosts')
# An isolated group of pages can link to each other yet have no path from home.
depth = {'/': 0}
queue = ['/']
for source in queue:
    for target in graph.get(source, ()):
        if target not in depth:
            depth[target] = depth[source] + 1
            queue.append(target)
for url in urls:
    check(url[len(BASE):], url[len(BASE):] in depth, 'unreachable from homepage')
print('Static link depth from home:', {p: depth.get(p) for p in
      ['/directory', '/guide/find-an-advocate-in-india']})
print('Failures:', len(errors), errors[:15])
sys.exit(bool(errors))
