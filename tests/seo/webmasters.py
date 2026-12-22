"""Offline protocol tests. No requests to search providers or production."""
from contextlib import redirect_stdout
from email.message import Message
from io import StringIO
import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/seo'))
import webmasters as w


class SearchTests(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.headers = Message()
        self.headers['Content-Type'] = 'text/html'
        self.page = (ROOT / 'directory.html').read_bytes()
        self.xml = (ROOT / 'sitemap.xml').read_bytes()
        self.key = (ROOT / (w.KEY + '.txt')).read_bytes()
        self.status = 200
        fake = patch.object(w, 'request', self.fetch)
        fake.start()
        self.addCleanup(fake.stop)

    def fetch(self, url, method='GET', body=None, token=None):
        self.calls.append((url, method, body, token))
        if url == w.SITEMAP:
            return 200, self.headers, self.xml
        if url in w.PAGES.values():
            return self.status, self.headers, self.page
        if url == w.SITE + '/' + w.KEY + '.txt':
            return 200, self.headers, self.key
        if url == 'https://api.indexnow.org/indexnow':
            return 202, self.headers, b''
        if url == w.GOOGLE:
            return 200, self.headers, b'{"permissionLevel":"siteFullUser"}'
        if 'urlInspection' in url:
            return 200, self.headers, b'{"inspectionResult":{"indexStatusResult":{"verdict":"PASS"}}}'
        if url.startswith(w.BING + 'GetFeeds?'):
            return 200, self.headers, b'{"d":[]}'
        if url.startswith(w.BING + 'SubmitFeed?'):
            return 200, self.headers, b'{"d":null}'
        if url.startswith(w.GOOGLE + '/'):
            return 200, self.headers, b'{}'
        self.fail('Unexpected endpoint')

    def test_pages(self):
        for name, url in w.PAGES.items():
            self.page = (ROOT / (url[len(w.SITE)+1:] + '.html')).read_bytes()
            w.main(name)
            self.assertEqual(self.calls[-1][2]['urlList'], [url])
            self.assertEqual(self.calls[-1][1], 'POST')

    def test_reject(self):
        for url in ['/admin', '/advocate/123', '/directory?q=name', '/directory#profile', '/app']:
            with self.assertRaises(ValueError):
                w.notify(w.SITE + url)
        self.assertFalse(self.calls)

    def test_fail_closed(self):
        for field, value in [('status', 302), ('key', b'wrong'),
                             ('page', self.page.replace(b'index, follow', b'noindex, follow')),
                             ('page', self.page.replace(b'/directory"', b'/incorrect"')),
                             ('xml', self.xml.replace(b'/directory<', b'/private<'))]:
            with self.subTest(field=field), patch.object(self, field, value):
                with self.assertRaises(ValueError):
                    w.main('directory')
        self.headers['X-Robots-Tag'] = 'noindex'
        with self.assertRaises(ValueError):
            w.main('directory')
        self.assertTrue(all(call[1] == 'GET' for call in self.calls))

    def test_reports_do_not_submit(self):
        w.google('test')
        w.bing('test')
        periods = [c[2] for c in self.calls if c[0].endswith('/searchAnalytics/query')]
        self.assertEqual(len(periods), 2)
        self.assertLess(periods[1]['endDate'], periods[0]['startDate'])
        self.assertFalse(any(c[1] == 'PUT' or 'SubmitFeed' in c[0] for c in self.calls))

    def test_public_actions_hide_metrics(self):
        def response(url, *args, **kwargs):
            if url.endswith('/searchAnalytics/query'):
                return {'rows': [dict(clicks=123456, impressions=654321, ctr=.18, position=9.75)]}
            return {'permissionLevel':'siteFullUser', 'inspectionResult':{}}
        for public in [True, False]:
            output = StringIO()
            with patch.dict(os.environ, {'GITHUB_ACTIONS':str(public).lower()}), \
                    patch.object(w, 'api', side_effect=response), redirect_stdout(output):
                w.google('test')
            self.assertEqual('123456 clicks' in output.getvalue(), not public)
            self.assertEqual('654321 impressions' in output.getvalue(), not public)

    def test_sitemaps(self):
        w.google('test', True)
        self.assertEqual(self.calls[-1][1], 'PUT')
        self.assertTrue(self.calls[-1][0].endswith('legalstaff.in%2Fsitemap.xml'))
        w.bing('test', True)
        self.assertEqual(self.calls[-1][2]['feedUrl'], w.SITEMAP)

    def test_without_credentials(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(w.main('report'), 0)
            for action in ['submit-google', 'submit-bing']:
                with self.assertRaises(ValueError):
                    w.main(action)
        self.assertFalse(self.calls)

    def test_private_errors(self):
        output = StringIO()
        error = HTTPError('https://example.invalid/?apikey=private', 403, 'private', {}, None)
        with patch.dict(os.environ, {'BING_WEBMASTER_KEY': 'private'}, clear=True), \
                patch.object(w, 'request', side_effect=error), redirect_stdout(output):
            self.assertEqual(w.main('report'), 1)
        self.assertNotIn('private', output.getvalue())


if __name__ == '__main__':
    with redirect_stdout(StringIO()):
        unittest.main()
