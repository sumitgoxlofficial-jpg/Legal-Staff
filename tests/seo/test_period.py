import sys
import unittest
from unittest.mock import patch
from datetime import date
sys.path.insert(0, 'scripts/seo')
import period_report as reports


class Period(unittest.TestCase):
    @patch.object(reports, 'api')
    def test_period(self, api):
        api.side_effect = [{'rows': [dict(clicks=2, impressions=20, ctr=.1, position=3)]},
                           {'rows': [dict(keys=['private'], position=5)]}, {}]
        now, old = reports.report('test', date(2026, 3, 1), 7)
        self.assertEqual(old['end'], '2026-02-22')
        self.assertFalse(old['available'])
        self.assertEqual((now['top3'], now['top10'], now['opportunities']), (0, 1, 1))
        self.assertNotIn('private', str(now))
