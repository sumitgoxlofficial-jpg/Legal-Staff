import runpy
import sys
import unittest
from unittest.mock import patch, MagicMock
from urllib.error import HTTPError


class Release(unittest.TestCase):
    def audit(self, opener):
        with patch.object(sys, 'argv', ['audit.py', '--live']), patch('time.sleep'), patch(
                'urllib.request.build_opener', return_value=opener):
            runpy.run_path('scripts/seo/audit.py')

    def test_duplicate_headers(self):
        opener = MagicMock()
        response = opener.open.return_value.__enter__.return_value
        response.status = 200
        response.url = 'https://legalstaff.in/robots.txt'
        response.headers.get_all.return_value = ['follow', 'Googlebot: NONE']
        with self.assertRaisesRegex(SystemExit, 'blocked by HTTP header'):
            self.audit(opener)

    def test_error_redaction(self):
        opener = MagicMock()
        opener.open.side_effect = HTTPError('private', 302, 'private', {}, None)
        with self.assertRaisesRegex(SystemExit, '^Production HTTP 302$'):
            self.audit(opener)
