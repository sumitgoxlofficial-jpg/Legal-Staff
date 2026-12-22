"""Production-only search reports and explicit notifications. No raw responses in logs."""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree

SITE = 'https://legalstaff.in'
PROPERTY = 'sc-domain:legalstaff.in'
GOOGLE = 'https://www.googleapis.com/webmasters/v3/sites/' + quote(PROPERTY, safe='')
BING = 'https://ssl.bing.com/webmaster/api.svc/json/'
SITEMAP = SITE + '/sitemap.xml'
PAGES = {'directory': SITE + '/directory', 'guide': SITE + '/guide/find-an-advocate-in-india'}
KEY = 'dc1c7443c7eb96925f273196084a101d'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(url, method='GET', body=None, token=None):
    headers = {'User-Agent': 'LegalStaff-SEO/1.0'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    data = None
    if body is not None:
        headers['Content-Type'] = 'application/json; charset=utf-8'
        data = json.dumps(body).encode()
    req = Request(url, data=data, headers=headers, method=method)
    with build_opener(NoRedirect()).open(req, timeout=20) as response:
        payload = response.read(4_000_001)
        if len(payload) > 4_000_000:
            raise ValueError('Oversized response')
        return response.status, response.headers, payload


def api(*args, **kwargs):
    _, _, raw = request(*args, **kwargs)
    data = json.loads(raw) if raw.strip() else {}
    if not isinstance(data, dict) or 'error' in data or 'ErrorCode' in data:
        raise ValueError('Unexpected response')
    return data


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.robots = []
        self.ended = False

    def handle_endtag(self, tag):
        if tag == 'head':
            self.ended = True

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'link' and a.get('rel') == 'canonical' and not self.ended:
            self.canonicals.append(a.get('href'))
        if tag == 'meta' and a.get('name', '').lower() in ('robots', 'bingbot', 'googlebot'):
            self.robots.append(a.get('content', ''))


def check_live(page):
    if page not in PAGES.values():
        raise ValueError('Outside allowlist')
    status, headers, xml = request(SITEMAP)
    root = ElementTree.fromstring(xml)
    if status != 200 or root.tag != '{http://www.sitemaps.org/schemas/sitemap/0.9}urlset':
        raise ValueError('Invalid sitemap')
    locations = [x.text for x in root.findall('./{*}url/{*}loc')]
    local = ElementTree.parse(Path(__file__).resolve().parents[2] / 'sitemap.xml')
    expected = [x.text for x in local.findall('./{*}url/{*}loc')]
    if sorted(locations) != sorted(expected) or page not in locations:
        raise ValueError('Sitemap differs from audited revision')
    status, headers, html = request(page)
    head = Head()
    head.feed(html.decode())
    head.robots.extend(headers.get_all('X-Robots-Tag', []))
    if (status != 200 or headers.get_content_type() != 'text/html' or head.canonicals != [page]
            or re.search(r'\b(noindex|none)\b', ' '.join(head.robots), re.I)):
        raise ValueError('Page ineligible')


def notify(page):
    check_live(page)
    location = SITE + '/' + KEY + '.txt'
    status, _, content = request(location)
    if status != 200 or content.decode().strip() != KEY:
        raise ValueError('Ownership file mismatch')
    status, _, _ = request('https://api.indexnow.org/indexnow', 'POST',
                           {'host': 'legalstaff.in', 'key': KEY, 'keyLocation': location, 'urlList': [page]})
    if status not in (200, 202):
        raise ValueError('Unexpected IndexNow status')
    print('IndexNow HTTP', status, 'for', page, '— indexing unconfirmed')


def google(token, submit=False):
    if not token:
        raise ValueError('Missing Google credentials')
    permission = api(GOOGLE, token=token).get('permissionLevel')
    if permission not in ('siteOwner', 'siteFullUser', 'siteRestrictedUser'):
        raise ValueError('Property inaccessible')
    if submit:
        if permission == 'siteRestrictedUser':
            raise ValueError('Insufficient permissions')
        check_live(PAGES['directory'])
        api(GOOGLE + '/sitemaps/' + quote(SITEMAP, safe=''), 'PUT', token=token)
        print('Google received sitemap request. Indexing unconfirmed.')
        return
    maps = api(GOOGLE + '/sitemaps', token=token).get('sitemap', [])
    print('Google static sitemap listed:', any(m.get('path') == SITEMAP for m in maps))
    inspection = api('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', 'POST',
                     {'inspectionUrl': PAGES['directory'], 'siteUrl': PROPERTY}, token)
    verdict = inspection['inspectionResult'].get('indexStatusResult', {}).get('verdict')
    print('Google directory inspection:', verdict if verdict in ('PASS', 'FAIL', 'PARTIAL', 'NEUTRAL') else 'Unavailable')
    end = datetime.now(timezone.utc).date() - timedelta(days=4)
    for offset in (0, 28):
        last = end - timedelta(days=offset)
        first = last - timedelta(days=27)
        query = {'startDate': str(first), 'endDate': str(last), 'type': 'web', 'dataState': 'final',
                 'dimensionFilterGroups': [{'filters': [{'dimension': 'page', 'operator': 'equals',
                                                         'expression': PAGES['directory']}]}]}
        rows = api(GOOGLE + '/searchAnalytics/query', 'POST', query, token).get('rows', [])
        if os.getenv('GITHUB_ACTIONS') == 'true':
            print(first, 'to', last, '— metrics available privately' if rows else '— no data returned')
        elif rows:
            row = rows[0]
            print(f'{first} to {last} — {int(row["clicks"])} clicks, {int(row["impressions"])} impressions, '
                  f'{float(row["ctr"]):.2%} CTR, average position {float(row["position"]):.2f}')
        else:
            print(first, 'to', last, '— no data returned')


def bing(key, submit=False):
    if not key:
        raise ValueError('Missing Bing credentials')
    site = SITE + '/'
    params = urlencode({'siteUrl': site, 'apikey': key})
    feeds = api(BING + 'GetFeeds?' + params)['d']
    if not isinstance(feeds, list):
        raise ValueError('Unexpected feed response')
    print('Bing static sitemap listed:', any(f.get('Url') == SITEMAP for f in feeds))
    if submit:
        check_live(PAGES['directory'])
        result = api(BING + 'SubmitFeed?' + urlencode({'apikey': key}), 'POST',
                     {'siteUrl': site, 'feedUrl': SITEMAP})
        if result.get('d') is False:
            raise ValueError('Bing declined submission')
        print('Bing received sitemap request. Indexing unconfirmed.')


def main(action):
    google_token = os.getenv('GSC_ACCESS_TOKEN')
    bing_key = os.getenv('BING_WEBMASTER_KEY')
    if action == 'report':
        failed = False
        for fn, secret in [(google, google_token), (bing, bing_key)]:
            if not secret:
                print(fn.__name__, '— Not connected')
                continue
            try:
                fn(secret)
            except Exception as exc:
                failed = True
                print(fn.__name__, '— Data unavailable', type(exc).__name__)
        return int(failed)
    if action == 'submit-google':
        google(google_token, True)
    elif action == 'submit-bing':
        bing(bing_key, True)
    elif action in PAGES:
        notify(PAGES[action])
    else:
        raise ValueError('Unknown action')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', nargs='?', default='report', choices=['report', 'submit-google', 'submit-bing', *PAGES])
    try:
        sys.exit(main(parser.parse_args().action))
    except Exception as exc:
        # Bing keys appear in request URLs. Never log exceptions, headers or response bodies.
        print('Stopped:', type(exc).__name__, exc.code if isinstance(exc, HTTPError) else 'Check access and production eligibility')
        sys.exit(1)
